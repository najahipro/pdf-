import { NextRequest, NextResponse } from 'next/server';

// Persist session store across hot-reloads in Next.js development mode
const globalScanSessions = (globalThis as any).scanSessions || {};
(globalThis as any).scanSessions = globalScanSessions;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { session, image } = body;

    if (!session || !image) {
      return NextResponse.json({ error: 'Session ID and image content are required.' }, { status: 400 });
    }

    if (!globalScanSessions[session]) {
      globalScanSessions[session] = [];
    }

    globalScanSessions[session].push(image);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[scan-upload] Error uploading image:', err);
    return NextResponse.json({ error: 'Failed to upload scanned image.' }, { status: 500 });
  }
}
