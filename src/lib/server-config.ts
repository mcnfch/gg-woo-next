/**
 * Server-side configuration loader
 *
 * Secrets flow: Infisical -> instrumentation.ts -> process.env -> this module
 * At startup, instrumentation.ts preloads all secrets from Infisical into
 * process.env, so this module reads them transparently. Falls back to .env
 * if Infisical is unavailable.
 */

function env(key: string): string | undefined {
  return process.env[key];
}

export async function initServerConfig(): Promise<void> {
  // Secrets are loaded by instrumentation.ts at startup
}

export function getServerSecret(key: string): string | undefined {
  return env(key);
}

// Export commonly used secrets as getters for convenience
export const serverConfig = {
  // Stripe
  get stripeSecretKey() { return env('STRIPE_SECRET_KEY'); },
  get stripePublishableKey() { return env('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY'); },
  get stripeWebhookSecret() { return env('STRIPE_WEBHOOK_SECRET'); },

  // WooCommerce
  get wooCommerceKey() { return env('NEXT_PUBLIC_WOOCOMMERCE_KEY') || env('WOOCOMMERCE_KEY'); },
  get wooCommerceSecret() { return env('NEXT_PUBLIC_WOOCOMMERCE_SECRET') || env('WOOCOMMERCE_SECRET'); },
  get wooCommerceUrl() { return env('NEXT_PUBLIC_WOOCOMMERCE_URL') || env('WOOCOMMERCE_URL'); },

  // Public configuration
  get baseUrl() { return env('NEXT_PUBLIC_BASE_URL') || env('PUBLIC_HTTP_ENDPOINT'); },
  get publicDomain() { return env('PUBLIC_DOMAIN'); },
  get mailchimpApiKey() { return env('MAILCHIMP_API_KEY'); },
  get mailchimpServerId() { return env('MAILCHIMP_SERVER_PREFIX'); },
  get mailchimpAudienceId() { return env('MAILCHIMP_AUDIENCE_ID'); },
  get popCustomsStoreId() { return env('POPCUSTOMS_STORE_ID'); },
  get popCustomsSecret() { return env('POPCUSTOMS_SECRET'); },
  get printifyStoreId() { return env('PRINTIFY_STORE_ID'); },
  get printifySecret() { return env('PRINTIFY_SECRET'); },
  get wpAdminUsername() { return env('WP_ADMIN_USERNAME'); },
  get wpAdminPassword() { return env('WP_ADMIN_PASSWORD'); },
  get cronSecret() { return env('CRON_SECRET'); },
  get jwtAuthSecretKey() { return env('JWT_AUTH_SECRET_KEY'); },
  get wpJwtToken() { return env('WP_JWT_TOKEN'); },
  get googleClientId() { return env('GOOGLE_CLIENT_ID'); },
  get googleClientSecret() { return env('GOOGLE_CLIENT_SECRET'); },
  get merchantId() { return env('MERCHANT_ID'); },
  get googleRefreshToken() { return env('GOOGLE_REFRESH_TOKEN'); },
  get turnstileSecretKey() { return env('TURNSTILE_SECRET_KEY'); },
  get sessionPassword() { return env('SESSION_PASSWORD'); },
};
