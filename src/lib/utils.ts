export function getBaseUrl(request?: Request): string {
  // Server-side with request object: use request headers
  if (typeof window === 'undefined' && request) {
    const host = request.headers.get('host');
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    if (host) {
      return `${protocol}://${host}`;
    }
  }

  // Server-side: use environment variable or construct from headers
  if (typeof window === 'undefined') {
    // Try environment variable first
    if (process.env.NEXT_PUBLIC_BASE_URL) {
      return process.env.NEXT_PUBLIC_BASE_URL;
    }

    // Fallback for server-side when no env var is set
    // Note: Port should match package.json "dev" script (currently 3331)
    return process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3331';
  }

  // Client-side: use current window location
  return `${window.location.protocol}//${window.location.host}`;
}

export function getApiUrl(path: string): string {
  // Always use relative URLs for client-side API calls
  if (typeof window !== 'undefined') {
    return path.startsWith('/') ? path : `/${path}`;
  }

  // Server-side: construct full URL
  const baseUrl = getBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
}