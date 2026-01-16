import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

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
  matcher: ['/pdp/:path*', '/category/:path*'],
};
