import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300; // Allow up to 5 minutes on Vercel

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'https://najahipro-saas.hf.space';
const TIMEOUT_MS = 300_000; // 300 seconds

export async function POST(request: NextRequest) {
  try {
    const incomingForm = await request.formData();
    const file = incomingForm.get('file') as File | null;
    const password = incomingForm.get('password') as string | null;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }
    if (!password || password.trim() === '') {
      return NextResponse.json({ error: 'A password is required to protect the PDF.' }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append('file', file);
    pythonFormData.append('password', password);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${PYTHON_API_URL}/convert/protect`, {
        method: 'POST',
        body: pythonFormData,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      console.error('[protect] Fetch to Hugging Face failed directly:', fetchErr);
      return NextResponse.json({ error: `Connection to protection server failed: ${fetchErr.message}` }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[protect] Hugging Face server failed with status:', response.status);
      console.error('[protect] Hugging Face error details:', errorText);

      let errorMsg = 'Failed to protect PDF on the processing server.';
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
        'Content-Disposition': `attachment; filename="${file.name.replace(/\.pdf$/i, '_protected.pdf')}"`,
      },
    });

  } catch (err: any) {
    if (err.name === 'AbortError') {
      console.error('[protect] Protection request timed out after 300 seconds.');
      return NextResponse.json({ error: 'Request timed out. Please try a smaller file.' }, { status: 504 });
    }
    console.error('[protect] error:', err);
    return NextResponse.json({ error: 'Failed to protect PDF. Please try again.' }, { status: 500 });
  }
}
