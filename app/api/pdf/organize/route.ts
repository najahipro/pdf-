import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const orderString = formData.get('order') as string;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    if (!orderString) {
      return NextResponse.json({ error: 'Page order sequence is required.' }, { status: 400 });
    }

    // Parse the order string into an array of integers (1-indexed input)
    const order = orderString.split(',').map((num) => parseInt(num.trim(), 10));

    if (order.some((num) => isNaN(num) || num < 1)) {
      return NextResponse.json({ error: 'Invalid order format. Must be comma-separated numbers.' }, { status: 400 });
    }

    // Read the PDF into memory
    const arrayBuffer = await file.arrayBuffer();
    const originalPdf = await PDFDocument.load(arrayBuffer);
    const pageCount = originalPdf.getPageCount();

    if (order.some((num) => num > pageCount)) {
      return NextResponse.json({ error: `Some pages requested exceed the document page count (${pageCount}).` }, { status: 400 });
    }

    // Create a new blank PDF
    const newPdf = await PDFDocument.create();

    // pdf-lib uses 0-based indices
    const pageIndices = order.map((num) => num - 1);

    // Copy the selected pages in the requested order
    const copiedPages = await newPdf.copyPages(originalPdf, pageIndices);
    
    // Add the copied pages to the new document
    copiedPages.forEach((page) => {
      newPdf.addPage(page);
    });

    // Serialize the document to a Uint8Array
    const pdfBytes = await newPdf.save();

    // Return the generated PDF directly as a response
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="organized-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Organize API Error:', error);
    return NextResponse.json({ error: 'Failed to organize the PDF file.' }, { status: 500 });
  }
}
