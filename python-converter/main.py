import os
import shutil
import tempfile
import urllib.parse
import zipfile
import asyncio

MAX_CONCURRENT_JOBS = 10
concurrency_semaphore = asyncio.Semaphore(MAX_CONCURRENT_JOBS)
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from multiprocessing import Process, Queue

# PDF to Excel extraction
import pdfplumber
import pandas as pd

# PDF to Office/Image generation
from pdf2image import convert_from_path
from pptx import Presentation
from pptx.util import Inches
from pypdf import PdfReader, PdfWriter

app = FastAPI(
    title="NajahiPro PDF Office Converter API",
    description="Microservice to convert PDF files to Word, Excel, PowerPoint, JPG, and perform security & repair operations.",
    version="1.0.0"
)

# Enable CORS for all domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def cleanup_temp_files(paths: list[str]):
    """Remove temporary files and directories."""
    for path in paths:
        if path and os.path.exists(path):
            try:
                if os.path.isdir(path):
                    shutil.rmtree(path)
                else:
                    os.remove(path)
            except Exception as e:
                print(f"Error deleting temp resource {path}: {e}")

def safe_stream_and_cleanup(file_path: str, temp_dir: str):
    """Generates file chunks and guarantees cleanup after streaming completes."""
    try:
        if os.path.exists(file_path):
            with open(file_path, "rb") as f:
                while True:
                    chunk = f.read(65536) # 64KB chunks
                    if not chunk:
                        break
                    yield chunk
    finally:
        cleanup_temp_files([temp_dir])

def docx_conversion_worker(input_pdf: str, output_docx: str, queue: Queue):
    """Worker process to isolate pdf2docx and prevent segmentation faults from crashing the main server."""
    try:
        from pdf2docx import Converter
        cv = Converter(input_pdf)
        cv.convert(output_docx, start=0, end=None)
        cv.close()
        queue.put((True, None))
    except Exception as e:
        import traceback
        queue.put((False, f"{str(e)}\n{traceback.format_exc()}"))

def fallback_docx_conversion_worker(input_pdf: str, output_docx: str, temp_dir: str):
    """Fallback converter that renders pages as full-screen images inside DOCX in case pdf2docx fails."""
    from docx import Document
    from docx.shared import Inches

    images = convert_from_path(input_pdf, dpi=150)
    doc = Document()
    
    # Set page size to A4 and margins to 0 for a native layout presentation
    for section in doc.sections:
        section.top_margin = Inches(0)
        section.bottom_margin = Inches(0)
        section.left_margin = Inches(0)
        section.right_margin = Inches(0)
        section.page_width = Inches(8.27)
        section.page_height = Inches(11.69)

    for idx, img in enumerate(images):
        img_path = os.path.join(temp_dir, f"page_fallback_{idx}.png")
        img.save(img_path, "PNG")
        
        # Add page break for subsequent pages
        if idx > 0:
            doc.add_page_break()
            # Reset margins for the new section
            new_section = doc.sections[-1]
            new_section.top_margin = Inches(0)
            new_section.bottom_margin = Inches(0)
            new_section.left_margin = Inches(0)
            new_section.right_margin = Inches(0)
            new_section.page_width = Inches(8.27)
            new_section.page_height = Inches(11.69)
            
        doc.add_picture(img_path, width=Inches(8.27))

    doc.save(output_docx)

@app.get("/")
def health_check():
    return {"status": "healthy", "service": "pdf-to-office-converter"}

@app.post("/convert/word")
async def convert_pdf_to_word(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_docx_path = os.path.join(temp_dir, "converted.docx")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # 1. Try standard layout conversion
        print("Starting layout-aware PDF-to-Word conversion...")
        queue = Queue()
        process = Process(target=docx_conversion_worker, args=(input_pdf_path, output_docx_path, queue))
        process.start()
        process.join(timeout=180) # 3 minutes

        success = False
        if process.is_alive():
            process.terminate()
            process.join()
            print("Layout conversion timed out. Falling back to visual rendering...")
        elif process.exitcode != 0:
            print(f"Layout engine crashed (Exit Code {process.exitcode}). Falling back to visual rendering...")
        else:
            if not queue.empty():
                success, err_details = queue.get()
                if not success:
                    print(f"Layout engine failed: {err_details}. Falling back to visual rendering...")
            else:
                print("Layout engine finished unexpectedly. Falling back to visual rendering...")

        # 2. Trigger fallback visual image-based document conversion if layout parsing failed
        if not success or not os.path.exists(output_docx_path):
            print("Executing visual fallback converter...")
            fallback_docx_conversion_worker(input_pdf_path, output_docx_path, temp_dir)

        if not os.path.exists(output_docx_path):
            raise Exception("Failed to generate Word document during primary and fallback attempts.")

        safe_filename = file.filename.rsplit('.', 1)[0] + ".docx"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_docx_path, temp_dir),
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        trace = traceback.format_exc()
        print(f"Word Conversion Error:\n{trace}")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/excel")
async def convert_pdf_to_excel(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_excel_path = os.path.join(temp_dir, "extracted.xlsx")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        tables_found = False
        
        with pd.ExcelWriter(output_excel_path, engine='openpyxl') as writer:
            with pdfplumber.open(input_pdf_path) as pdf:
                for idx, page in enumerate(pdf.pages):
                    page_tables = page.extract_tables()
                    for t_idx, table in enumerate(page_tables):
                        if table and len(table) > 0:
                            tables_found = True
                            df = pd.DataFrame(table)
                            if df.shape[0] > 1:
                                df.columns = df.iloc[0]
                                df = df[1:].reset_index(drop=True)
                            
                            sheet_name = f"Page{idx+1}_Table{t_idx+1}"[:31]
                            df.to_excel(writer, sheet_name=sheet_name, index=False)

        if not tables_found:
            text_lines = []
            with pdfplumber.open(input_pdf_path) as pdf:
                for page in pdf.pages:
                    text = page.extract_text()
                    if text:
                        text_lines.extend([[line] for line in text.split('\n')])
            
            if text_lines:
                df = pd.DataFrame(text_lines, columns=["Raw Text"])
                df.to_excel(output_excel_path, sheet_name="Extracted Text", index=False)
            else:
                df = pd.DataFrame([["No content found"]])
                df.to_excel(output_excel_path, sheet_name="Empty", index=False)

        safe_filename = file.filename.rsplit('.', 1)[0] + ".xlsx"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_excel_path, temp_dir),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        trace = traceback.format_exc()
        print(f"Excel Extraction Error:\n{trace}")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/pptx")
async def convert_pdf_to_pptx(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pptx_path = os.path.join(temp_dir, "converted.pptx")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Convert PDF pages to images
        images = convert_from_path(input_pdf_path, dpi=150)
        
        prs = Presentation()
        prs.slide_width = Inches(10)
        prs.slide_height = Inches(7.5)
        
        blank_slide_layout = prs.slide_layouts[6]

        for idx, img in enumerate(images):
            img_path = os.path.join(temp_dir, f"page_{idx}.png")
            img.save(img_path, "PNG")
            
            slide = prs.slides.add_slide(blank_slide_layout)
            slide.shapes.add_picture(img_path, Inches(0), Inches(0), width=Inches(10), height=Inches(7.5))

        prs.save(output_pptx_path)

        safe_filename = file.filename.rsplit('.', 1)[0] + ".pptx"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pptx_path, temp_dir),
            media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        trace = traceback.format_exc()
        print(f"PPTX Conversion Error:\n{trace}")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/pdf-to-jpg")
@app.post("/convert/jpg")
async def convert_pdf_to_jpg(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_zip_path = os.path.join(temp_dir, "images.zip")

    try:
        import fitz
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Open PDF with PyMuPDF
        doc = fitz.open(input_pdf_path)
        if len(doc) == 0:
            raise Exception("No pages could be extracted from this PDF.")

        # Save pages as JPG and pack into ZIP archive
        with zipfile.ZipFile(output_zip_path, 'w') as zipf:
            for idx, page in enumerate(doc):
                pix = page.get_pixmap(dpi=150)
                img_name = f"page_{idx+1}.jpg"
                img_path = os.path.join(temp_dir, img_name)
                pix.save(img_path)
                zipf.write(img_path, img_name)

        doc.close()

        safe_filename = file.filename.rsplit('.', 1)[0] + "_images.zip"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_zip_path, temp_dir),
            media_type="application/zip",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"JPG Conversion Error:\n{traceback.format_exc()}")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/repair")
async def repair_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "repaired.pdf")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Rebuild PDF structure by reading and saving with pypdf
        reader = PdfReader(input_pdf_path)
        writer = PdfWriter()
        
        # Check if the PDF has pages or is completely unreadable
        if len(reader.pages) == 0:
            raise HTTPException(status_code=422, detail="This PDF is too severely damaged to be recovered.")
            
        for page in reader.pages:
            writer.add_page(page)
            
        with open(output_pdf_path, "wb") as f:
            writer.write(f)

        safe_filename = file.filename.rsplit('.', 1)[0] + "_repaired.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Repair Error:\n{traceback.format_exc()}")
        # Check if it was already an HTTPException
        if isinstance(e, HTTPException):
            raise e
        return JSONResponse(status_code=422, content={"error": "This PDF is too severely damaged to be recovered."})

@app.post("/convert/protect")
async def protect_pdf(file: UploadFile = File(...), password: str = Form(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    if not password or not password.strip():
        raise HTTPException(status_code=400, detail="A password is required.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "protected.pdf")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        reader = PdfReader(input_pdf_path)
        writer = PdfWriter()
        
        for page in reader.pages:
            writer.add_page(page)

        writer.encrypt(user_password=password, owner_password=password)
        
        with open(output_pdf_path, "wb") as f:
            writer.write(f)

        safe_filename = file.filename.rsplit('.', 1)[0] + "_protected.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Protect Error:\n{traceback.format_exc()}")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/unlock")
async def unlock_pdf(file: UploadFile = File(...), password: str = Form(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    if not password or not password.strip():
        raise HTTPException(status_code=400, detail="A password is required.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "unlocked.pdf")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        reader = PdfReader(input_pdf_path)
        
        if reader.is_encrypted:
            decrypt_res = reader.decrypt(password)
            if decrypt_res == 0:
                raise HTTPException(status_code=401, detail="Incorrect password. Please try again.")

        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)
            
        with open(output_pdf_path, "wb") as f:
            writer.write(f)

        safe_filename = file.filename.rsplit('.', 1)[0] + "_unlocked.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Unlock Error:\n{traceback.format_exc()}")
        if isinstance(e, HTTPException):
            raise e
        return JSONResponse(status_code=401, content={"error": "Incorrect password. Please try again."})

@app.post("/convert/repair")
async def repair_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "repaired.pdf")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        import fitz
        try:
            doc = fitz.open(input_pdf_path)
        except Exception:
            raise HTTPException(status_code=400, detail="The PDF file is too severely damaged and cannot be opened or repaired.")

        # Rebuild cross-reference tables and clean up dead objects
        doc.save(output_pdf_path, garbage=4, deflate=True)
        doc.close()

        safe_filename = file.filename.rsplit('.', 1)[0] + "_repaired.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Repair Error:\n{traceback.format_exc()}")
        if isinstance(e, HTTPException):
            raise e
        return JSONResponse(status_code=500, content={"error": str(e)})

def parse_pages_string(pages_str: str, max_pages: int) -> set:
    if not pages_str or pages_str.strip().lower() == 'all':
        return set(range(max_pages))
    
    selected_pages = set()
    parts = pages_str.split(',')
    for part in parts:
        part = part.strip()
        if not part:
            continue
        if '-' in part:
            try:
                start_str, end_str = part.split('-')
                start = int(start_str.strip()) - 1
                end = int(end_str.strip()) - 1
                start = max(0, min(start, max_pages - 1))
                end = max(0, min(end, max_pages - 1))
                if start <= end:
                    selected_pages.update(range(start, end + 1))
                else:
                    selected_pages.update(range(end, start + 1))
            except ValueError:
                pass
        else:
            try:
                p = int(part) - 1
                if 0 <= p < max_pages:
                    selected_pages.add(p)
            except ValueError:
                pass
    return selected_pages

@app.post("/convert/crop")
async def crop_pdf(
    file: UploadFile = File(...),
    x0: float = Form(...),
    y0: float = Form(...),
    x1: float = Form(...),
    y1: float = Form(...),
    ref_width: float = Form(...),
    ref_height: float = Form(...),
    pages: str = Form("all")
):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "cropped.pdf")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        import fitz
        try:
            doc = fitz.open(input_pdf_path)
        except Exception:
            raise HTTPException(status_code=400, detail="The PDF file is corrupted or cannot be opened.")

        # Calculate relative percentages based on the first page reference dimensions
        left_pct = x0 / ref_width
        top_pct = y0 / ref_height
        right_pct = x1 / ref_width
        bottom_pct = y1 / ref_height

        selected_pages = parse_pages_string(pages, len(doc))

        for idx, page in enumerate(doc):
            if idx not in selected_pages:
                continue

            w = page.rect.width
            h = page.rect.height
            
            # Compute new coordinates for the cropbox
            new_x0 = left_pct * w
            new_y0 = top_pct * h
            new_x1 = right_pct * w
            new_y1 = bottom_pct * h
            
            page.set_cropbox(fitz.Rect(new_x0, new_y0, new_x1, new_y1))

        doc.save(output_pdf_path)
        doc.close()

        safe_filename = file.filename.rsplit('.', 1)[0] + "_cropped.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Crop Error:\n{traceback.format_exc()}")
        if isinstance(e, HTTPException):
            raise e
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/pdf-to-pdf-a")
async def convert_pdf_to_pdf_a(
    file: UploadFile = File(...)
):
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "archive.pdf")

    try:
        # Save uploaded PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        import fitz
        try:
            doc = fitz.open(input_pdf_path)
        except Exception:
            raise HTTPException(status_code=400, detail="The PDF file is corrupted or cannot be opened.")

        # PDF/A Sanitization: Remove open actions (like scripts, javascript)
        try:
            if hasattr(doc, "set_open_action"):
                doc.set_open_action(None)
            elif hasattr(doc, "open_action"):
                if callable(doc.open_action):
                    try:
                        doc.open_action(None)
                    except Exception:
                        pass
                else:
                    doc.open_action = None
        except Exception as e:
            print(f"Warning: Could not clear open action: {e}")
        
        # Remove document-level JavaScript
        if hasattr(doc, "js"):
            try:
                for key in list(doc.js.keys()):
                    del doc.js[key]
            except Exception:
                pass

        # Strip all pages of interactive widgets, scripts, annotations, and external links
        for page in doc:
            # Clean page contents stream
            page.clean_contents()

            # Delete widgets (forms)
            for widget in list(page.widgets()):
                try:
                    page.delete_widget(widget)
                except Exception:
                    pass

            # Delete links
            for link in list(page.links()):
                try:
                    page.delete_link(link)
                except Exception:
                    pass

            # Delete interactive annotations (comments, highlights, stamps)
            for annot in list(page.annots()):
                try:
                    page.delete_annot(annot)
                except Exception:
                    pass

        # Save with garbage collection, deflating streams, and cleaning structure
        doc.save(
            output_pdf_path,
            garbage=4,
            deflate=True,
            clean=True,
            expand_images=False,
            linear=True
        )
        doc.close()

        safe_filename = file.filename.rsplit('.', 1)[0] + "_archive.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)

        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"PDF/A Conversion Error:\n{traceback.format_exc()}")
        if isinstance(e, HTTPException):
            raise e
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/compare")
async def compare_pdf(
    file1: UploadFile = File(...),
    file2: UploadFile = File(...)
):
    import fitz
    
    temp_dir = tempfile.mkdtemp()
    input1_path = os.path.join(temp_dir, "input1.pdf")
    input2_path = os.path.join(temp_dir, "input2.pdf")
    output_path = os.path.join(temp_dir, "compared.pdf")
    
    try:
        # Save input PDFs
        with open(input1_path, "wb") as buffer:
            shutil.copyfileobj(file1.file, buffer)
        with open(input2_path, "wb") as buffer:
            shutil.copyfileobj(file2.file, buffer)
            
        doc1 = fitz.open(input1_path)
        doc2 = fitz.open(input2_path)
        
        # Compare page by page
        min_pages = min(len(doc1), len(doc2))
        
        for page_num in range(min_pages):
            page1 = doc1[page_num]
            page2 = doc2[page_num]
            
            words1 = page1.get_text("words")
            words2 = page2.get_text("words")
            
            text1_set = {w[4].strip().lower() for w in words1}
            text2_set = {w[4].strip().lower() for w in words2}
            
            # Highlight added words in green on page2
            for w in words2:
                word_str = w[4].strip().lower()
                if word_str not in text1_set:
                    rect = fitz.Rect(w[0], w[1], w[2], w[3])
                    annot = page2.add_highlight_annot(rect)
                    if annot:
                        annot.set_colors(stroke=(0.7, 1.0, 0.7)) # light green
                        annot.update()
                        
            # Highlight deleted words in red on page2
            for w in words1:
                word_str = w[4].strip().lower()
                if word_str not in text2_set:
                    rect = fitz.Rect(w[0], w[1], w[2], w[3])
                    annot = page2.add_highlight_annot(rect)
                    if annot:
                        annot.set_colors(stroke=(1.0, 0.7, 0.7)) # light red
                        annot.update()
                        
        # Append extra pages of doc2 as fully added
        for page_num in range(min_pages, len(doc2)):
            page2 = doc2[page_num]
            words2 = page2.get_text("words")
            for w in words2:
                rect = fitz.Rect(w[0], w[1], w[2], w[3])
                annot = page2.add_highlight_annot(rect)
                if annot:
                    annot.set_colors(stroke=(0.7, 1.0, 0.7))
                    annot.update()
                    
        # Append extra pages of doc1 as fully deleted
        for page_num in range(min_pages, len(doc1)):
            doc2.insert_pdf(doc1, from_page=page_num, to_page=page_num)
            page2 = doc2[-1]
            words2 = page2.get_text("words")
            for w in words2:
                rect = fitz.Rect(w[0], w[1], w[2], w[3])
                annot = page2.add_highlight_annot(rect)
                if annot:
                    annot.set_colors(stroke=(1.0, 0.7, 0.7))
                    annot.update()
                    
        doc2.save(output_path)
        doc1.close()
        doc2.close()
        
        safe_filename = file2.filename.rsplit('.', 1)[0] + "_compared.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)
        
        return StreamingResponse(
            safe_stream_and_cleanup(output_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Compare Error:\n{traceback.format_exc()}")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/convert/redact")
async def redact_pdf(
    file: UploadFile = File(...),
    annotations: str = Form(...) # JSON list of annotations
):
    import json
    import fitz
    
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
        
    temp_dir = tempfile.mkdtemp()
    input_pdf_path = os.path.join(temp_dir, "input.pdf")
    output_pdf_path = os.path.join(temp_dir, "redacted.pdf")
    
    try:
        # Save input PDF
        with open(input_pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        doc = fitz.open(input_pdf_path)
        
        # Parse annotations
        try:
            annots = json.loads(annotations)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid annotations JSON format.")
            
        for ann in annots:
            page_idx = ann.get("pageIndex", 0)
            if page_idx < 0 or page_idx >= len(doc):
                continue
            
            page = doc[page_idx]
            
            x = float(ann.get("x", 0))
            y = float(ann.get("y", 0))
            width = float(ann.get("width", 0))
            height = float(ann.get("height", 0))
            
            rect = fitz.Rect(x, y, x + width, y + height)
            page.add_redact_annot(rect, fill=(0, 0, 0))
            
        for page in doc:
            page.apply_redactions()
            
        doc.save(output_pdf_path)
        doc.close()
        
        safe_filename = file.filename.rsplit('.', 1)[0] + "_redacted.pdf"
        encoded_filename = urllib.parse.quote(safe_filename)
        
        return StreamingResponse(
            safe_stream_and_cleanup(output_pdf_path, temp_dir),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
    except Exception as e:
        cleanup_temp_files([temp_dir])
        import traceback
        print(f"Redact Error:\n{traceback.format_exc()}")
        return JSONResponse(status_code=500, content={"error": str(e)})
