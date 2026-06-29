import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const url = formData.get('url') as string;

    if (!url) {
      return NextResponse.json({ error: 'URL is required.' }, { status: 400 });
    }

    // Basic URL validation
    let validUrl: URL;
    try {
      validUrl = new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch (_) {
      return NextResponse.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    // Launch headless browser
    const browser = await puppeteer.launch({
      headless: true,
      pipe: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    
    const page = await browser.newPage();
    
    // Set viewport to a standard desktop size
    await page.setViewport({ width: 1280, height: 800 });

    try {
      // Navigate to the URL and wait for network to be idle
      await page.goto(validUrl.toString(), {
        waitUntil: 'networkidle2',
        timeout: 30000, // 30 second timeout
      });
    } catch (navError) {
      await browser.close();
      return NextResponse.json({ error: 'Failed to reach the website or it timed out.' }, { status: 400 });
    }

    // Generate PDF buffer
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        bottom: '20px',
        left: '20px',
        right: '20px'
      }
    });

    await browser.close();

    // Next.js Response with the PDF buffer
    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="webpage.pdf"',
      },
    });

  } catch (error: any) {
    console.error('HTML to PDF API Error:', error);
    return NextResponse.json({ error: 'Failed to convert website to PDF. Ensure the URL is accessible.' }, { status: 500 });
  }
}
