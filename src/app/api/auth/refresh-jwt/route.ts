import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';

interface JWTResponse {
  token?: string;
  data?: {
    token?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    // SECURITY: Only allow localhost access for manual refresh
    const host = request.headers.get('host');
    if (!host?.includes('localhost') && !host?.includes('127.0.0.1')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Additional IP check
    const forwarded = request.headers.get('x-forwarded-for');
    const realIP = request.headers.get('x-real-ip');
    const ip = forwarded?.split(',')[0] || realIP || 'unknown';

    if (!['127.0.0.1', '::1', 'localhost'].includes(ip) && !ip.startsWith('192.168.') && !ip.startsWith('10.')) {
      return NextResponse.json({ error: 'Access denied from IP: ' + ip }, { status: 403 });
    }

    const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
    const username = process.env.WP_ADMIN_USERNAME;
    const password = process.env.WP_ADMIN_PASSWORD;

    if (!base || !username || !password) {
      return NextResponse.json({
        error: 'Missing WordPress configuration',
        details: 'WP_ADMIN_USERNAME and WP_ADMIN_PASSWORD must be set'
      }, { status: 500 });
    }

    console.log('Refreshing JWT token...');

    const response = await fetch(`${base}/wp-json/jwt-auth/v1/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'NextJS-JWT-Refresh/1.0'
      },
      body: JSON.stringify({ username, password }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('JWT refresh failed:', response.status, errorText);
      return NextResponse.json({
        error: 'JWT token refresh failed',
        status: response.status,
        details: errorText
      }, { status: response.status });
    }

    const data: JWTResponse = await response.json();
    const token = data.token || data.data?.token;

    if (!token) {
      return NextResponse.json({
        error: 'No token in response',
        response: data
      }, { status: 500 });
    }

    // Update .env.local file
    try {
      const envPath = join(process.cwd(), '.env.local');
      const fs = await import('fs');
      let envContent = '';

      try {
        envContent = fs.readFileSync(envPath, 'utf8');
      } catch {
        console.log('Creating new .env.local file');
      }

      // Update or add WP_JWT_TOKEN
      const tokenRegex = /^WP_JWT_TOKEN=.*$/m;
      const newTokenLine = `WP_JWT_TOKEN=${token}`;

      if (tokenRegex.test(envContent)) {
        envContent = envContent.replace(tokenRegex, newTokenLine);
      } else {
        envContent += envContent.endsWith('\n') ? newTokenLine + '\n' : '\n' + newTokenLine + '\n';
      }

      fs.writeFileSync(envPath, envContent);
      console.log('JWT token updated in .env.local');

      return NextResponse.json({
        success: true,
        message: 'JWT token refreshed successfully',
        token_preview: `${token.substring(0, 20)}...`,
        updated_at: new Date().toISOString()
      });

    } catch (error) {
      console.error('Failed to update .env.local:', error);
      return NextResponse.json({
        success: true,
        token: token,
        warning: 'Token obtained but failed to update .env.local',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

  } catch (error) {
    console.error('JWT refresh error:', error);
    return NextResponse.json({
      error: 'Server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}