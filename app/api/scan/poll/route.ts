import { NextRequest, NextResponse } from 'next/server';

// Persist session store across hot-reloads in Next.js development mode
const globalScanSessions = (globalThis as any).scanSessions || {};
(globalThis as any).scanSessions = globalScanSessions;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const session = searchParams.get('session');

    if (!session) {
      return NextResponse.json({ error: 'Session ID is required.' }, { status: 400 });
    }

    const images = globalScanSessions[session] || [];
    // Reset the array after fetching so the desktop client receives each image exactly once
    globalScanSessions[session] = [];

    return NextResponse.json({ images });
  } catch (err: any) {
    console.error('[scan-poll] Error polling session:', err);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
