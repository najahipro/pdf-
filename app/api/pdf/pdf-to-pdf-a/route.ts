import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300; // Allow up to 5 minutes on Vercel

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://127.0.0.1:8000';
const TIMEOUT_MS = 300_000; // 300 seconds

export async function POST(request: NextRequest) {
  try {
    const incomingForm = await request.formData();
    const file = incomingForm.get('file') as File | null;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append('file', file);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      const targetUrl = `${PYTHON_API_URL}/convert/pdf-to-pdf-a`;
      console.log('[pdf-to-pdf-a] Fetching URL:', targetUrl);
      response = await fetch(targetUrl, {
        method: 'POST',
        body: pythonFormData,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      console.error('[pdf-to-pdf-a] Fetch to Hugging Face failed directly:', fetchErr);
      return NextResponse.json({ error: `Connection to processing server failed: ${fetchErr.message}` }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[pdf-to-pdf-a] Hugging Face server failed with status:', response.status);
      console.error('[pdf-to-pdf-a] Hugging Face error details:', errorText);

      let errorMsg = 'Failed to convert PDF to PDF/A on the processing server.';
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.detail) errorMsg = typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail);
        else if (parsed.error) errorMsg = parsed.error;
      } catch {}
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    const pdfBuffer = await response.arrayBuffer();
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${file.name.replace(/\.pdf$/i, '_archive.pdf')}"`,
      },
    });

  } catch (err: any) {
    if (err.name === 'AbortError') {
      console.error('[pdf-to-pdf-a] PDF/A Conversion request timed out after 300 seconds.');
      return NextResponse.json({ error: 'PDF/A Conversion timed out. Please try again.' }, { status: 504 });
    }
    console.error('[pdf-to-pdf-a] error:', err);
    return NextResponse.json({ error: 'Failed to convert PDF to PDF/A. Please try again.' }, { status: 500 });
  }
}
