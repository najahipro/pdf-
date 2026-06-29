import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

interface RateLimitInfo {
  count: number;
  resetTime: number;
}

// In-memory rate limit map
const rateLimitMap = new Map<string, RateLimitInfo>();
const MAX_REQUESTS = 60; // Max 60 requests per minute
const WINDOW_MS = 60000; // 1 minute window

let lastCleanup = Date.now();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  
  // Passive memory cleanup to prevent memory leaks (runs at most once every 5 minutes)
  if (now - lastCleanup > 300000) {
    lastCleanup = now;
    for (const [key, value] of rateLimitMap.entries()) {
      if (now > value.resetTime) {
        rateLimitMap.delete(key);
      }
    }
  }

  const info = rateLimitMap.get(ip);

  if (!info) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + WINDOW_MS });
    return false;
  }

  if (now > info.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + WINDOW_MS });
    return false;
  }

  info.count += 1;
  return info.count > MAX_REQUESTS;
}

export default function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Protect all API routes with rate limits
  if (pathname.startsWith('/api/')) {
    // Extract IP address from common headers or fallback
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 
               request.headers.get('x-real-ip') || 
               '127.0.0.1';

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again in a minute.' },
        { 
          status: 429,
          headers: {
            'Retry-After': '60',
            'Content-Type': 'application/json'
          }
        }
      );
    }
    
    return NextResponse.next();
  }

  // Handle locale routing for standard pages
  return intlMiddleware(request);
}

export const config = {
  // Apply middleware to localized page paths and API routes
  matcher: [
    '/', 
    '/(en|fr|es|ar|tr)/:path*',
    '/api/:path*'
  ]
};
