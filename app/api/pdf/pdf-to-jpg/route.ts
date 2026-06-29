import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300; // Allow up to 5 minutes on Vercel

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'https://najahipro-saas.hf.space';
const TIMEOUT_MS = 300_000; // 300 seconds

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF document is required.' }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append('file', file);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${PYTHON_API_URL}/convert/pdf-to-jpg`, {
        method: 'POST',
        body: pythonFormData,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      console.error('[pdf-to-jpg] Fetch to Hugging Face failed directly:', fetchErr);
      return NextResponse.json({ error: `Connection to conversion server failed: ${fetchErr.message}` }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[pdf-to-jpg] Hugging Face server failed with status:', response.status);
      console.error('[pdf-to-jpg] Hugging Face error details:', errorText);

      let errorMsg = 'Failed to convert PDF to JPG.';
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.detail) errorMsg = typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail);
        else if (parsed.error) errorMsg = parsed.error;
      } catch {}
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    const zipBuffer = await response.arrayBuffer();

    return new NextResponse(zipBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${file.name.replace(/\.pdf$/i, '_images.zip')}"`,
      },
    });

  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('[pdf-to-jpg] Conversion request timed out after 300 seconds.');
      return NextResponse.json({ error: 'Conversion timed out. Please try a smaller file.' }, { status: 504 });
    }
    console.error('[pdf-to-jpg] API Proxy Error:', error);
    return NextResponse.json({ error: 'Failed to convert PDF document to JPG.' }, { status: 500 });
  }
}
