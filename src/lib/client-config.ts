/**
 * Client-side configuration loader
 * Fetches public configuration from the server
 */

interface PublicConfig {
  stripePublishableKey?: string;
  turnstileSiteKey?: string;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  wooCommerceUrl?: string;
  baseUrl?: string;
}

let configCache: PublicConfig | null = null;
let configPromise: Promise<PublicConfig> | null = null;

/**
 * Fetch public configuration from the server
 * Caches the result in memory to avoid repeated fetches
 */
export async function getPublicConfig(): Promise<PublicConfig> {
  // Return cached config if available
  if (configCache) {
    return configCache;
  }

  // Return in-flight request if one exists
  if (configPromise) {
    return configPromise;
  }

  // Fetch fresh config
  configPromise = fetch('/api/config')
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Config API failed: ${res.status}`);
      }
      const config = await res.json();
      configCache = config;
      configPromise = null;
      return config;
    })
    .catch((error) => {
      console.error('[ClientConfig] Failed to fetch config:', error);
      configPromise = null;
      throw error;
    });

  return configPromise;
}

/**
 * Get a specific config value
 */
export async function getConfigValue<K extends keyof PublicConfig>(
  key: K
): Promise<PublicConfig[K]> {
  const config = await getPublicConfig();
  return config[key];
}

/**
 * Clear the config cache (useful for testing)
 */
export function clearConfigCache(): void {
  configCache = null;
  configPromise = null;
}
