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
      return NextResponse.json({ error: 'Pages to remove are required.' }, { status: 400 });
    }

    // Parse the pages string into an array of integers (1-indexed input)
    const pagesToRemove = pagesString.split(',').map((num) => parseInt(num.trim(), 10));

    if (pagesToRemove.some((num) => isNaN(num) || num < 1)) {
      return NextResponse.json({ error: 'Invalid page format. Must be comma-separated numbers (e.g. 1, 4, 10).' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    const totalPages = pdfDoc.getPageCount();

    if (pagesToRemove.some((num) => num > totalPages)) {
      return NextResponse.json({ error: `Some requested pages exceed the document's total page count (${totalPages}).` }, { status: 400 });
    }

    // pdf-lib removes by 0-index.
    // However, removing pages alters the indices of subsequent pages!
    // Instead, it's much safer to create a new PDF and copy over all pages EXCEPT the ones to remove.
    const newPdf = await PDFDocument.create();
    
    const pagesToKeep0Indexed: number[] = [];
    for (let i = 0; i < totalPages; i++) {
      if (!pagesToRemove.includes(i + 1)) {
        pagesToKeep0Indexed.push(i);
      }
    }

    if (pagesToKeep0Indexed.length === 0) {
      return NextResponse.json({ error: 'You cannot remove all pages from the document.' }, { status: 400 });
    }

    const copiedPages = await newPdf.copyPages(pdfDoc, pagesToKeep0Indexed);
    copiedPages.forEach((page) => {
      newPdf.addPage(page);
    });

    const pdfBytes = await newPdf.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="reduced-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Remove Pages API Error:', error);
    return NextResponse.json({ error: 'Failed to remove pages from the PDF file.' }, { status: 500 });
  }
}
