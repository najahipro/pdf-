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

    // Request the completed binary file from the .NET backend service
    const res = await fetch(`${MICROSERVICE_URL}/api/pdf/jobs/${jobId}/download`, {
      method: 'GET',
      cache: 'no-store'
    });

    if (res.status === 404) {
      return NextResponse.json({ error: 'Completed file not found on the microservice.' }, { status: 404 });
    }

    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to retrieve processed file from microservice.' }, { status: 502 });
    }

    // Stream the binary data back to the user without fully storing it in serverless function memory
    const fileBuffer = await res.arrayBuffer();

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="najahipro_async_processed_${jobId}.pdf"`,
      },
    });

  } catch (error: any) {
    console.error('[async-download] Exception:', error);
    return NextResponse.json({ error: 'Failed to download file from microservice.' }, { status: 500 });
  }
}
