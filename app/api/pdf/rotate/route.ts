import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, degrees } from 'pdf-lib';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const angleString = formData.get('angle') as string;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    let angle = 90;
    if (angleString) {
      angle = parseInt(angleString, 10);
      if (![90, 180, 270].includes(angle)) {
        return NextResponse.json({ error: 'Invalid rotation angle. Must be 90, 180, or 270.' }, { status: 400 });
      }
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    
    const pages = pdfDoc.getPages();
    pages.forEach((page) => {
      const currentRotation = page.getRotation().angle;
      page.setRotation(degrees(currentRotation + angle));
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="rotated-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Rotate PDF API Error:', error);
    return NextResponse.json({ error: 'Failed to rotate the PDF file.' }, { status: 500 });
  }
}
