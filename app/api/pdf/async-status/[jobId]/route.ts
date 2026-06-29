import { NextRequest, NextResponse } from 'next/server';

const MICROSERVICE_URL = process.env.DOTNET_PDF_MICROSERVICE_URL || 'http://localhost:5000';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required.' }, { status: 400 });
    }

    // Fetch the job progress/status from the .NET backend service
    const res = await fetch(`${MICROSERVICE_URL}/api/pdf/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      cache: 'no-store', // Disable caching to fetch fresh progress percentages
    });

    if (res.status === 404) {
      return NextResponse.json({ error: `Job ${jobId} not found.` }, { status: 404 });
    }

    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to retrieve job status.' }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json(data);

  } catch (error: any) {
    console.error('[async-status] Exception:', error);
    return NextResponse.json({ error: 'Failed to query microservice status.' }, { status: 500 });
  }
}
