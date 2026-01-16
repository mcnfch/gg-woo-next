import { NextRequest } from 'next/server';

/**
 * Get the current domain from request headers
 * Works for dev, staging, and production environments
 */
export function getCurrentDomain(request?: NextRequest): string {
  if (request) {
    // Get from request headers (most reliable)
    const host = request.headers.get('host');
    const protocol = request.headers.get('x-forwarded-proto') ||
                    (request.headers.get('host')?.includes('localhost') ? 'http' : 'https');

    if (host) {
      return `${protocol}://${host}`;
    }
  }

  // Fallback to environment variables
  if (typeof window !== 'undefined') {
    // Client-side
    return window.location.origin;
  }

  // Server-side fallbacks
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    return process.env.NEXT_PUBLIC_BASE_URL;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  // Last resort - use localhost for development
  // Note: Port should match package.json "dev" script (currently 3331)
  return 'http://localhost:3331';
}

/**
 * Get just the hostname (without protocol)
 */
export function getCurrentHostname(request?: NextRequest): string {
  const domain = getCurrentDomain(request);
  try {
    return new URL(domain).hostname;
  } catch {
    return 'localhost';
  }
}

/**
 * Check if current environment is development
 */
export function isDevelopment(request?: NextRequest): boolean {
  const hostname = getCurrentHostname(request);
  return hostname.includes('localhost') || hostname.includes('127.0.0.1');
}

/**
 * Get the appropriate API base URL for the current environment
 */
export function getApiBaseUrl(request?: NextRequest): string {
  return getCurrentDomain(request);
}