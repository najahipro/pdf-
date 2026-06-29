import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 300; // Allow up to 5 minutes on Vercel

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://127.0.0.1:8000';
const TIMEOUT_MS = 300_000; // 300 seconds

export async function POST(request: NextRequest) {
  try {
    const incomingForm = await request.formData();
    const file = incomingForm.get('file') as File | null;
    const x0 = incomingForm.get('x0');
    const y0 = incomingForm.get('y0');
    const x1 = incomingForm.get('x1');
    const y1 = incomingForm.get('y1');
    const ref_width = incomingForm.get('ref_width');
    const ref_height = incomingForm.get('ref_height');
    const pages = incomingForm.get('pages') || 'all';

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }
    if (x0 === null || y0 === null || x1 === null || y1 === null || ref_width === null || ref_height === null) {
      return NextResponse.json({ error: 'Crop boundaries coordinates are required.' }, { status: 400 });
    }

    const pythonFormData = new FormData();
    pythonFormData.append('file', file);
    pythonFormData.append('x0', String(x0));
    pythonFormData.append('y0', String(y0));
    pythonFormData.append('x1', String(x1));
    pythonFormData.append('y1', String(y1));
    pythonFormData.append('ref_width', String(ref_width));
    pythonFormData.append('ref_height', String(ref_height));
    pythonFormData.append('pages', String(pages));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${PYTHON_API_URL}/convert/crop`, {
        method: 'POST',
        body: pythonFormData,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      console.error('[crop] Fetch to Hugging Face failed directly:', fetchErr);
      return NextResponse.json({ error: `Connection to crop server failed: ${fetchErr.message}` }, { status: 502 });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[crop] Hugging Face server failed with status:', response.status);
      console.error('[crop] Hugging Face error details:', errorText);

      let errorMsg = 'Failed to crop PDF on the processing server.';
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
        'Content-Disposition': `attachment; filename="${file.name.replace(/\.pdf$/i, '_cropped.pdf')}"`,
      },
    });

  } catch (err: any) {
    if (err.name === 'AbortError') {
      console.error('[crop] Crop request timed out after 300 seconds.');
      return NextResponse.json({ error: 'Crop timed out. Please try again.' }, { status: 504 });
    }
    console.error('[crop] error:', err);
    return NextResponse.json({ error: 'Failed to crop PDF. Please try again.' }, { status: 500 });
  }
}
