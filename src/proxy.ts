import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );
  // Content Security Policy - allows inline styles/scripts for Next.js, images from self and WooCommerce
  // Build CSP connect sources based on configuration
  const wooOrigin = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL
    ? new URL(process.env.NEXT_PUBLIC_WOOCOMMERCE_URL).origin
    : '';
  const baseOrigin = process.env.NEXT_PUBLIC_BASE_URL
    ? new URL(process.env.NEXT_PUBLIC_BASE_URL).origin
    : '';
  const connectList = ["'self'", 'https://api.stripe.com'];
  if (baseOrigin) connectList.push(baseOrigin);
  if (wooOrigin) connectList.push(wooOrigin);
  connectList.push('https://challenges.cloudflare.com');

  const csp = `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src ${connectList.join(' ')}; frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self';`;
  response.headers.set('Content-Security-Policy', csp);
  // Remove X-Powered-By header
  response.headers.delete('X-Powered-By');

  // Add stale-while-revalidate headers for product and category pages
  if (
    request.nextUrl.pathname.startsWith('/pdp/') ||
    request.nextUrl.pathname.startsWith('/category/')
  ) {
    response.headers.set(
      'Cache-Control',
      'public, s-maxage=1800, stale-while-revalidate=3600'
    );
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|images/|video/).*)',
  ],
};
