import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { execFile } from 'child_process';
import { promisify } from 'util';

/**
 * Controller to merge multiple PDF files in-memory
 */
export const mergePdf = async (req, res, next) => {
  try {
    const files = req.files;
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files provided for merging.' });
    }

    // Create a new blank PDF document
    const mergedPdf = await PDFDocument.create();

    for (const file of files) {
      // Load the PDF from the memory buffer
      const pdf = await PDFDocument.load(file.buffer);
      
      // Copy all pages from the loaded PDF
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      
      // Add each copied page to the new document
      copiedPages.forEach((page) => {
        mergedPdf.addPage(page);
      });
    }

    // Save the merged document as a Uint8Array
    const pdfBytes = await mergedPdf.save();
    
    // Set response headers and send the buffer directly
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=merged.pdf');
    res.setHeader('Content-Length', pdfBytes.length);
    
    return res.end(Buffer.from(pdfBytes));

  } catch (error) {
    next(error);
  }
};

/**
 * Controller to convert images to PDF in-memory
 */
export const imageToPdf = async (req, res, next) => {
  try {
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No images provided for conversion.' });
    }

    // Create a new PDF document
    const pdfDoc = await PDFDocument.create();

    for (const file of files) {
      // Optimize and standardize the image via sharp before embedding (optional but recommended for size & safety)
      const imageBuffer = await sharp(file.buffer)
        .jpeg({ quality: 85 })
        .toBuffer();

      // Embed the standardized JPEG image
      const image = await pdfDoc.embedJpg(imageBuffer);
      const dims = image.scale(1); // Standard scaling

      // Create a page with the dimensions of the image
      const page = pdfDoc.addPage([dims.width, dims.height]);

      // Draw the image onto the page
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: dims.width,
        height: dims.height,
      });
    }

    // Save the document
    const pdfBytes = await pdfDoc.save();

    // Set response headers and send buffer
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=images-converted.pdf');
    res.setHeader('Content-Length', pdfBytes.length);

    return res.end(Buffer.from(pdfBytes));

  } catch (error) {
    next(error);
  }
};
/**
 * Controller to compress a PDF using image-based resampling per compression level.
 * Levels map to jpeg quality: less=82, recommended=60, extreme=35
 */
export const compressPdf = async (req, res, next) => {
  try {
    const file  = req.file;
    const level = req.body.compressionLevel ?? 'recommended';

    if (!file) {
      return res.status(400).json({ error: 'No PDF file provided.' });
    }

    // Quality map: higher value = less compression / bigger file
    const QUALITY_MAP = {
      less:        82,   // high quality, mild size reduction
      recommended: 60,   // balanced
      extreme:     30,   // aggressive – smallest file, noticeable loss
    };
    const jpegQuality = QUALITY_MAP[level] ?? QUALITY_MAP.recommended;

    // Load the source PDF
    const srcDoc   = await PDFDocument.load(file.buffer);
    const totalPages = srcDoc.getPageCount();
    const outDoc   = await PDFDocument.create();

    for (let i = 0; i < totalPages; i++) {
      // Build a single-page sub-document to get its bytes
      const singleDoc    = await PDFDocument.create();
      const [copiedPage] = await singleDoc.copyPages(srcDoc, [i]);
      singleDoc.addPage(copiedPage);
      const singleBytes  = await singleDoc.save();

      // Use sharp to rasterise at 150 DPI, then re-encode as JPEG
      const rasterBuffer = await sharp(singleBytes, { density: 150 })
        .jpeg({ quality: jpegQuality, mozjpeg: true })
        .toBuffer();

      // Embed the resampled image back into the output PDF
      const embeddedImg = await outDoc.embedJpg(rasterBuffer);
      const { width: iW, height: iH } = embeddedImg;

      const outPage = outDoc.addPage([iW, iH]);
      outPage.drawImage(embeddedImg, { x: 0, y: 0, width: iW, height: iH });
    }

    const outBytes = await outDoc.save();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="compressed.pdf"');
    res.setHeader('Content-Length', outBytes.length);
    return res.end(Buffer.from(outBytes));

  } catch (error) {
    next(error);
  }
};
