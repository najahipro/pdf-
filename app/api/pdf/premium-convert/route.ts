import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const format = formData.get('format') as string;

    if (!file || !format) {
      return NextResponse.json({ error: 'File and format are required' }, { status: 400 });
    }

    const secret = process.env.CONVERT_API_KEY;
    if (!secret) {
      console.warn('CONVERT_API_KEY is not set. Simulating a quota failure to trigger the Gotenberg fallback.');
      return NextResponse.json({ error: 'ConvertAPI Key Missing' }, { status: 429 });
    }

    // ConvertAPI requires the 'File' parameter in the FormData
    const convertApiData = new FormData();
    convertApiData.append('File', file, file.name);

    // Call the ConvertAPI endpoint dynamically based on format (docx, xlsx, pptx)
    const response = await fetch(`https://v2.convertapi.com/convert/${format}/to/pdf?Secret=${secret}`, {
      method: 'POST',
      body: convertApiData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('ConvertAPI Error:', errorText);
      return NextResponse.json({ error: 'ConvertAPI conversion failed' }, { status: response.status });
    }

    const data = await response.json();
    
    // ConvertAPI returns base64 encoded file data
    if (!data.Files || data.Files.length === 0) {
      return NextResponse.json({ error: 'No file returned from ConvertAPI' }, { status: 500 });
    }

    const fileData = data.Files[0].FileData;
    const pdfBuffer = Buffer.from(fileData, 'base64');

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="converted.pdf"`,
      },
    });

  } catch (error: any) {
    console.error('Premium Convert API Error:', error.message);
    return NextResponse.json({ error: 'Internal server error during premium conversion.' }, { status: 500 });
  }
}
