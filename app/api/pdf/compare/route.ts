import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300; // Allow function to run for up to 5 minutes on Vercel

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://127.0.0.1:8000';
const TIMEOUT_MS = 300_000; // 300 seconds

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file1 = formData.get('file1') as File;
    const file2 = formData.get('file2') as File;

    if (!file1 || file1.type !== 'application/pdf' || !file2 || file2.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Two valid PDF documents are required.' }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append('file1', file1);
    pythonFormData.append('file2', file2);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${PYTHON_API_URL}/convert/compare`, {
        method: 'POST',
        body: pythonFormData,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      console.error('[pdf-compare] Fetch to Hugging Face failed directly:', fetchErr);
      return NextResponse.json({ error: `Connection to comparison server failed: ${fetchErr.message}` }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[pdf-compare] Hugging Face server failed with status:', response.status);
      console.error('[pdf-compare] Hugging Face error details:', errorText);
      
      let errorMsg = 'Failed to compare documents with Python service.';
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.detail) errorMsg = typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail);
        else if (parsed.error) errorMsg = parsed.error;
      } catch {}
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    const comparedPdfBuffer = await response.arrayBuffer();

    return new NextResponse(comparedPdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${file2.name.replace(/\.pdf$/i, '_compared.pdf')}"`,
      },
    });

  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('[pdf-compare] Comparison request timed out.');
      return NextResponse.json({ error: 'Comparison timed out. Please try smaller files.' }, { status: 504 });
    }
    console.error('[pdf-compare] API Proxy Error:', error);
    return NextResponse.json({ error: 'Failed to compare PDF documents.' }, { status: 500 });
  }
}
