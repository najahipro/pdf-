import { NextRequest, NextResponse } from 'next/server';

const MICROSERVICE_URL = process.env.DOTNET_PDF_MICROSERVICE_URL || 'http://localhost:5000';

export async function POST(request: NextRequest) {
  try {
    const incomingForm = await request.formData();
    const file = incomingForm.get('file') as File | null;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Valid PDF file is required.' }, { status: 400 });
    }

    // Forward the file as multipart/form-data to the .NET Microservice
    const forwardForm = new FormData();
    // Convert File object to a Blob for compatibility with standard fetch
    const fileBlob = new Blob([await file.arrayBuffer()], { type: 'application/pdf' });
    forwardForm.append('file', fileBlob, file.name);
    forwardForm.append('operationType', 'compress');

    // Call the .NET Core Microservice. It will register the job and return 202 Accepted immediately
    const res = await fetch(`${MICROSERVICE_URL}/api/pdf/jobs`, {
      method: 'POST',
      body: forwardForm,
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => 'Failed to queue job.');
      console.error('[async-compress] .NET Microservice error:', res.status, errorText);
      return NextResponse.json({ error: 'Failed to queue the PDF compression job.' }, { status: 502 });
    }

    const data = await res.json();
    
    // Return jobId and status back to the client immediately
    return NextResponse.json({
      jobId: data.jobId,
      status: data.status,
      message: 'Job enqueued successfully.'
    });

  } catch (error: any) {
    console.error('[async-compress] Exception:', error);
    return NextResponse.json({ error: 'Failed to communicate with processing microservice.' }, { status: 500 });
  }
}
