/**
 * Public configuration endpoint
 * Returns client-safe public keys from Vault
 * These are "public" keys like Stripe publishable key, not secret keys
 *
 * Note: Reads from process.env which is populated by instrumentation.ts
 */

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Cache for 5 minutes to reduce repeated requests
const CACHE_DURATION = 5 * 60; // 5 minutes in seconds

export async function GET() {
  try {
    // These are public-facing keys that are safe to expose to the client
    // They're already loaded into process.env by instrumentation.ts
    const config = {
      stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
      turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      googleAnalyticsId: process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID,
      googleTagManagerId: process.env.NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID,
      wooCommerceUrl: process.env.NEXT_PUBLIC_WOOCOMMERCE_URL,
      baseUrl: process.env.NEXT_PUBLIC_BASE_URL,
    };

    // Remove undefined values
    const cleanedConfig = Object.fromEntries(
      Object.entries(config).filter(([_, value]) => value !== undefined)
    );

    return NextResponse.json(cleanedConfig, {
      headers: {
        'Cache-Control': `public, s-maxage=${CACHE_DURATION}, stale-while-revalidate`,
      },
    });
  } catch (error) {
    console.error('[Config API] Failed to fetch config:', error);
    return NextResponse.json(
      { error: 'Failed to load configuration' },
      { status: 500 }
    );
  }
}
