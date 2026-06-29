import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No image files provided.' }, { status: 400 });
    }

    // Create a new blank PDF document
    const pdfDoc = await PDFDocument.create();

    // Iterate through all uploaded images
    for (const file of files) {
      const type = file.type;
      if (type !== 'image/jpeg' && type !== 'image/png') {
        return NextResponse.json({ error: 'Invalid file type. Only JPG and PNG are allowed.' }, { status: 400 });
      }

      // Read file into memory
      const arrayBuffer = await file.arrayBuffer();
      let image;
      
      // Embed image based on type
      if (type === 'image/jpeg') {
        image = await pdfDoc.embedJpg(arrayBuffer);
      } else {
        image = await pdfDoc.embedPng(arrayBuffer);
      }
      
      // Standard A4 page size in points (width: 595.28, height: 841.89)
      const A4_WIDTH = 595.28;
      const A4_HEIGHT = 841.89;

      // Scale the image to fit the A4 page while preserving aspect ratio
      const { width, height } = image.scaleToFit(A4_WIDTH - 40, A4_HEIGHT - 40);

      // Create an A4 page
      const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      
      // Calculate position to center the image on the page
      const x = (A4_WIDTH - width) / 2;
      const y = (A4_HEIGHT - height) / 2;

      // Draw the image onto the page
      page.drawImage(image, {
        x,
        y,
        width,
        height,
      });
    }

    // Serialize the document to a Uint8Array
    const pdfBytes = await pdfDoc.save();

    // Return the generated PDF directly as a response
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="images-converted.pdf"',
      },
    });

  } catch (error: any) {
    console.error('JPG to PDF API Error:', error);
    return NextResponse.json({ error: 'Failed to convert images to PDF.' }, { status: 500 });
  }
}
