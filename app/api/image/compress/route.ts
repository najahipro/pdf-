import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const qualityString = formData.get('quality') as string;

    if (!file || !file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Valid image file is required.' }, { status: 400 });
    }

    const quality = qualityString ? parseInt(qualityString, 10) : 60;
    if (isNaN(quality) || quality < 1 || quality > 100) {
      return NextResponse.json({ error: 'Quality must be between 1 and 100.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let sharpInstance = sharp(buffer);
    const metadata = await sharpInstance.metadata();
    const format = metadata.format || 'jpeg';

    // Compress based on format
    if (format === 'jpeg') {
      sharpInstance = sharpInstance.jpeg({ quality });
    } else if (format === 'png') {
      sharpInstance = sharpInstance.png({ quality });
    } else if (format === 'webp') {
      sharpInstance = sharpInstance.webp({ quality });
    } else {
      sharpInstance = sharpInstance.webp({ quality }); // fallback
    }

    const compressedBuffer = await sharpInstance.toBuffer();

    return new NextResponse(compressedBuffer as any, {
      headers: {
        'Content-Type': `image/${format === 'jpeg' ? 'jpeg' : format === 'png' ? 'png' : 'webp'}`,
        'Content-Disposition': `attachment; filename="compressed-${file.name}"`,
      },
    });

  } catch (error: any) {
    console.error('Image Compression API Error:', error);
    return NextResponse.json({ error: 'Failed to compress the image.' }, { status: 500 });
  }
}
