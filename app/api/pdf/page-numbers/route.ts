import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

type Position = 'bottom-left' | 'bottom-center' | 'bottom-right';

function getX(position: Position, pageWidth: number, textWidth: number): number {
  const MARGIN = 30;
  switch (position) {
    case 'bottom-left':   return MARGIN;
    case 'bottom-right':  return pageWidth - textWidth - MARGIN;
    case 'bottom-center':
    default:              return pageWidth / 2 - textWidth / 2;
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file     = formData.get('file') as File;
    const position = (formData.get('position') as Position) ?? 'bottom-center';

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc      = await PDFDocument.load(arrayBuffer);
    const font        = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const pages    = pdfDoc.getPages();
    const fontSize = 12;
    const Y_MARGIN = 25; // points from the bottom edge

    pages.forEach((page, index) => {
      const { width } = page.getSize();
      const text      = `${index + 1}`;
      const textWidth = font.widthOfTextAtSize(text, fontSize);

      page.drawText(text, {
        x:    getX(position, width, textWidth),
        y:    Y_MARGIN,
        size: fontSize,
        font: font,
        color: rgb(0.3, 0.3, 0.3), // soft dark-gray
      });
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type':        'application/pdf',
        'Content-Disposition': 'attachment; filename="numbered-document.pdf"',
      },
    });

  } catch (error: any) {
    console.error('Page Numbers API Error:', error);
    return NextResponse.json({ error: 'Failed to add page numbers to the PDF file.' }, { status: 500 });
  }
}
