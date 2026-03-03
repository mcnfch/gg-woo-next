import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getBaseUrl } from '@/lib/utils';
import { COOKIE_NAME, getSessionUserIdFromCookie } from '@/lib/session';
import { createCheckoutSession } from '@/lib/stripe/session-service';
import { getActiveToken } from '@/lib/token-store';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { turnstileToken } = body;

    // Bypass Turnstile verification for development
    console.log('[DEV] Bypassing Turnstile verification for development');

    const baseUrl = getBaseUrl(request);
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(COOKIE_NAME)?.value;

    // Fetch customer info if logged in
    const customerInfo = await fetchCustomerInfo(sessionToken);

    // Create Session via Service (gets cart from iron-session)
    const session = await createCheckoutSession({
      baseUrl,
      customerInfo
    });

    return NextResponse.json({ clientSecret: session.client_secret });
  } catch (error) {
    console.error('Checkout session creation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}

// Helper to fetch customer info
async function fetchCustomerInfo(sessionToken?: string) {
  if (!sessionToken) return null;

  const uid = getSessionUserIdFromCookie(sessionToken);
  if (!uid) return null;

  try {
    const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
    const jwtToken = await getActiveToken('wp_jwt') || process.env.WP_JWT_TOKEN;

    if (!base || !jwtToken) return null;

    // Try WooCommerce Customer first
    const customerResponse = await fetch(`${base}/wp-json/wc/v3/customers/${uid}`, {
      headers: { Authorization: `Bearer ${jwtToken}` },
      cache: "no-store",
    });

    if (customerResponse.ok) {
      return await customerResponse.json();
    }

    // Fallback to WP User
    const userResponse = await fetch(`${base}/wp-json/wp/v2/users/${uid}`, {
      headers: { Authorization: `Bearer ${jwtToken}` },
      cache: "no-store",
    });

    if (userResponse.ok) {
      const userData = await userResponse.json();
      return {
        id: userData.id,
        email: userData.email,
        first_name: userData.name?.split(' ')[0] || '',
        last_name: userData.name?.split(' ').slice(1).join(' ') || ''
      };
    }
  } catch (error) {
    console.warn('Failed to fetch customer info:', error);
  }
  return null;
}