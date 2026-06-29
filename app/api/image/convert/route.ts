import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const format = formData.get('format') as string;

    if (!file || !file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Valid image file is required.' }, { status: 400 });
    }

    if (!format || !['jpeg', 'png', 'webp'].includes(format.toLowerCase())) {
      return NextResponse.json({ error: 'Valid target format (jpeg, png, webp) is required.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let sharpInstance = sharp(buffer);
    const targetFormat = format.toLowerCase();

    if (targetFormat === 'jpeg') {
      sharpInstance = sharpInstance.jpeg({ quality: 90 });
    } else if (targetFormat === 'png') {
      sharpInstance = sharpInstance.png({ quality: 90 });
    } else if (targetFormat === 'webp') {
      sharpInstance = sharpInstance.webp({ quality: 90 });
    }

    const convertedBuffer = await sharpInstance.toBuffer();

    return new NextResponse(convertedBuffer as any, {
      headers: {
        'Content-Type': `image/${targetFormat}`,
        'Content-Disposition': `attachment; filename="converted-image.${targetFormat}"`,
      },
    });

  } catch (error: any) {
    console.error('Image Convert API Error:', error);
    return NextResponse.json({ error: 'Failed to convert the image.' }, { status: 500 });
  }
}
