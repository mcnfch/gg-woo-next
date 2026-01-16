import { NextRequest, NextResponse } from 'next/server';
import { jwtManager } from '@/lib/jwt-refresh';

declare global {
  var __lastCronCall: number | undefined;
}

// This endpoint can be called by external cron services like cron-job.org or Vercel Cron
export async function GET(request: NextRequest) {
  try {
    // REQUIRED: Strong authentication for cron endpoint
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      return NextResponse.json({ error: 'Cron endpoint not properly configured' }, { status: 500 });
    }

    const providedSecret = authHeader?.replace('Bearer ', '') ||
                         request.nextUrl.searchParams.get('secret');

    if (!providedSecret || providedSecret !== cronSecret) {
      console.warn(`Unauthorized cron access attempt from IP: ${request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'}`);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Additional security: Rate limiting (simple in-memory)
    const now = Date.now();
    const lastCall = global.__lastCronCall || 0;
    if (now - lastCall < 60000) { // 1 minute minimum between calls
      return NextResponse.json({ error: 'Rate limited' }, { status: 429 });
    }
    global.__lastCronCall = now;

    console.log(`[${new Date().toISOString()}] Cron job: JWT token refresh started`);

    const result = await jwtManager.refreshToken(true);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'JWT token refreshed successfully',
        timestamp: new Date().toISOString()
      });
    } else {
      return NextResponse.json({
        success: false,
        error: result.error,
        timestamp: new Date().toISOString()
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Cron JWT refresh error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}