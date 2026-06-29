import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const pagesString = formData.get('pages') as string;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    if (!pagesString) {
      return NextResponse.json({ error: 'Pages to extract are required.' }, { status: 400 });
    }

    // Parse the pages string into an array of integers (1-indexed input)
    const pagesToExtract = pagesString.split(',').map((num) => parseInt(num.trim(), 10));

    if (pagesToExtract.some((num) => isNaN(num) || num < 1)) {
      return NextResponse.json({ error: 'Invalid page format. Must be comma-separated numbers (e.g. 1, 4, 10).' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const originalPdf = await PDFDocument.load(arrayBuffer);
    const totalPages = originalPdf.getPageCount();

    if (pagesToExtract.some((num) => num > totalPages)) {
      return NextResponse.json({ error: `Some requested pages exceed the document's total page count (${totalPages}).` }, { status: 400 });
    }

    const newPdf = await PDFDocument.create();
    
    // pdf-lib is 0-indexed
    const pageIndices = pagesToExtract.map((num) => num - 1);

    const copiedPages = await newPdf.copyPages(originalPdf, pageIndices);
    copiedPages.forEach((page) => {
      newPdf.addPage(page);
    });

    const pdfBytes = await newPdf.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="extracted-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Extract Pages API Error:', error);
    return NextResponse.json({ error: 'Failed to extract pages from the PDF file.' }, { status: 500 });
  }
}
