import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const widthString = formData.get('width') as string;
    const heightString = formData.get('height') as string;

    if (!file || !file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Valid image file is required.' }, { status: 400 });
    }

    const width = widthString ? parseInt(widthString, 10) : null;
    const height = heightString ? parseInt(heightString, 10) : null;

    if (!width && !height) {
      return NextResponse.json({ error: 'At least width or height must be provided.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const resizeOptions: any = {
      fit: 'contain',
      withoutEnlargement: false,
      background: { r: 255, g: 255, b: 255, alpha: 0 }
    };
    
    if (width && !isNaN(width)) resizeOptions.width = width;
    if (height && !isNaN(height)) resizeOptions.height = height;

    const resizedBuffer = await sharp(buffer)
      .resize(resizeOptions)
      .toBuffer();
      
    // Read metadata of original for content type
    const metadata = await sharp(buffer).metadata();
    const format = metadata.format || 'jpeg';

    return new NextResponse(resizedBuffer as any, {
      headers: {
        'Content-Type': `image/${format}`,
        'Content-Disposition': `attachment; filename="resized-${file.name}"`,
      },
    });

  } catch (error: any) {
    console.error('Image Resize API Error:', error);
    return NextResponse.json({ error: 'Failed to resize the image.' }, { status: 500 });
  }
}
