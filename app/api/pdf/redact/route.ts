import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300; // Allow function to run for up to 5 minutes on Vercel

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'https://najahipro-saas.hf.space';
const TIMEOUT_MS = 300_000; // 300 seconds

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const annotations = formData.get('annotations') as string;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF document is required.' }, { status: 400 });
    }
    if (!annotations) {
      return NextResponse.json({ error: 'Redaction coordinates annotations are required.' }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append('file', file);
    pythonFormData.append('annotations', annotations);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${PYTHON_API_URL}/convert/redact`, {
        method: 'POST',
        body: pythonFormData,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      console.error('[pdf-redact] Fetch to Hugging Face failed directly:', fetchErr);
      return NextResponse.json({ error: `Connection to redaction server failed: ${fetchErr.message}` }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[pdf-redact] Hugging Face server failed with status:', response.status);
      console.error('[pdf-redact] Hugging Face error details:', errorText);
      
      let errorMsg = 'Failed to redact document with Python service.';
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.detail) errorMsg = typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail);
        else if (parsed.error) errorMsg = parsed.error;
      } catch {}
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    const redactedPdfBuffer = await response.arrayBuffer();

    return new NextResponse(redactedPdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${file.name.replace(/\.pdf$/i, '_redacted.pdf')}"`,
      },
    });

  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('[pdf-redact] Redaction request timed out.');
      return NextResponse.json({ error: 'Redaction timed out. Please try a smaller file.' }, { status: 504 });
    }
    console.error('[pdf-redact] API Proxy Error:', error);
    return NextResponse.json({ error: 'Failed to redact PDF document.' }, { status: 500 });
  }
}
