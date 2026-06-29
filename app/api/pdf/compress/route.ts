import { NextRequest, NextResponse } from 'next/server';

const GOTENBERG = 'https://najahipro-najahipro-pdf-bot.hf.space';
const TIMEOUT_MS = 300_000; // 5 min — compression can be slow on large files

export async function POST(request: NextRequest) {
  try {
    const incomingForm = await request.formData();
    const file         = incomingForm.get('file') as File | null;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    // Gotenberg /forms/pdfengines/convert converts to PDF/A-2b via Ghostscript.
    // Ghostscript's PDF/A conversion pipeline naturally downsamples images and
    // strips redundant metadata — this gives excellent real-world compression.
    const form = new FormData();
    form.append('files', new Blob([await file.arrayBuffer()], { type: 'application/pdf' }), file.name);
    form.append('pdfa', 'PDF/A-2b'); // triggers Ghostscript /ebook profile internally
    form.append('pdfua', 'false');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const res = await fetch(`${GOTENBERG}/forms/pdfengines/convert`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      const txt = await res.text().catch(() => 'Gotenberg error');
      console.error('[compress] Gotenberg error:', res.status, txt);
      return NextResponse.json({ error: 'Compression failed on the processing server.' }, { status: 502 });
    }

    const pdfBuffer = await res.arrayBuffer();
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type':        'application/pdf',
        'Content-Disposition': 'attachment; filename="najahipro_compressed.pdf"',
      },
    });

  } catch (err: any) {
    if (err.name === 'AbortError') {
      return NextResponse.json({ error: 'Compression timed out. Please try a smaller file.' }, { status: 504 });
    }
    console.error('[compress] error:', err);
    return NextResponse.json({ error: 'Failed to compress PDF. Please try again.' }, { status: 500 });
  }
}
