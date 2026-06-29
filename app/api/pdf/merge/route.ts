import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No PDF files provided.' }, { status: 400 });
    }

    // Create a new blank PDF document
    const mergedPdf = await PDFDocument.create();

    // Iterate through all uploaded files
    for (const file of files) {
      if (file.type !== 'application/pdf') {
        return NextResponse.json({ error: 'Invalid file type. Only PDFs are allowed.' }, { status: 400 });
      }

      // Read file into memory
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      
      // Copy all pages from the loaded PDF
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      
      // Add each copied page to the new document
      copiedPages.forEach((page) => {
        mergedPdf.addPage(page);
      });
    }

    // Serialize the merged document to a Uint8Array
    const pdfBytes = await mergedPdf.save();

    // Return the generated PDF directly as a response
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="merged-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Merge API Error:', error);
    return NextResponse.json({ error: 'Failed to merge PDF files.' }, { status: 500 });
  }
}
