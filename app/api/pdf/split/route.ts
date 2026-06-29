import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const range = formData.get('range') as string;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    if (!range) {
      return NextResponse.json({ error: 'Page range is required (e.g., 1-3).' }, { status: 400 });
    }

    const [startStr, endStr] = range.split('-');
    const start = parseInt(startStr, 10);
    const end = parseInt(endStr, 10);

    if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
      return NextResponse.json({ error: 'Invalid range format.' }, { status: 400 });
    }

    // Read the PDF into memory
    const arrayBuffer = await file.arrayBuffer();
    const originalPdf = await PDFDocument.load(arrayBuffer);
    const pageCount = originalPdf.getPageCount();

    if (end > pageCount) {
      return NextResponse.json({ error: `Document only has ${pageCount} pages.` }, { status: 400 });
    }

    // Create a new blank PDF
    const newPdf = await PDFDocument.create();

    // pdf-lib uses 0-based indices
    const pageIndices = [];
    for (let i = start - 1; i <= end - 1; i++) {
      pageIndices.push(i);
    }

    // Copy the selected pages
    const copiedPages = await newPdf.copyPages(originalPdf, pageIndices);
    
    // Add the copied pages to the new document
    copiedPages.forEach((page) => {
      newPdf.addPage(page);
    });

    // Serialize the split document to a Uint8Array
    const pdfBytes = await newPdf.save();

    // Return the generated PDF directly as a response
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="split-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Split API Error:', error);
    return NextResponse.json({ error: 'Failed to split the PDF file.' }, { status: 500 });
  }
}
