/**
 * Infisical secrets client with Redis caching
 * Replaces vault.ts as the central secrets abstraction
 *
 * Three-tier lookup: Redis cache -> Infisical SDK -> process.env fallback
 */

import { InfisicalSDK } from '@infisical/sdk';
import { createClient } from 'redis';

type RedisClient = ReturnType<typeof createClient>;

// --- Singleton instances ---
let infisicalClient: InfisicalSDK | null = null;
let redisClient: RedisClient | null = null;
let initialized = false;

// --- In-memory fallback cache (when Redis is unavailable) ---
const memoryCache = new Map<string, { value: string; expiresAt: number }>();

// --- Configuration ---
const CONFIG = {
  siteUrl: process.env.INFISICAL_SITE_URL || 'http://localhost:8788',
  clientId: process.env.INFISICAL_CLIENT_ID || '',
  clientSecret: process.env.INFISICAL_CLIENT_SECRET || '',
  projectId: process.env.INFISICAL_PROJECT_ID || '',
  environment: process.env.INFISICAL_ENVIRONMENT || 'prod',
  redisUrl: process.env.SECRETS_REDIS_URL || 'redis://localhost:6380',
};

const CACHE_TTL = {
  STATIC: 300,   // 5 minutes for API keys, credentials
  TOKEN: 60,     // 1 minute for rotating tokens
};

const REDIS_PREFIX = 'secrets:';

// --- Initialization ---

export async function initSecretsClient(): Promise<void> {
  if (initialized) return;

  // Connect to Infisical
  try {
    infisicalClient = new InfisicalSDK({ siteUrl: CONFIG.siteUrl });

    if (CONFIG.clientId && CONFIG.clientSecret) {
      await infisicalClient.auth().universalAuth.login({
        clientId: CONFIG.clientId,
        clientSecret: CONFIG.clientSecret,
      });
      console.log('[Secrets] Authenticated with Infisical');
    } else {
      console.warn('[Secrets] No Infisical credentials configured, using process.env fallback');
      infisicalClient = null;
    }
  } catch (error) {
    console.error('[Secrets] Failed to connect to Infisical:', error instanceof Error ? error.message : error);
    infisicalClient = null;
  }

  // Connect to Redis
  try {
    redisClient = createClient({ url: CONFIG.redisUrl });
    redisClient.on('error', (err: Error) => {
      console.error('[Secrets] Redis error:', err.message);
    });
    await redisClient.connect();
    console.log('[Secrets] Connected to Redis cache');
  } catch (error) {
    console.error('[Secrets] Failed to connect to Redis:', error instanceof Error ? error.message : error);
    redisClient = null;
  }

  initialized = true;
}

// --- Bulk preload (called at startup via instrumentation.ts) ---

export async function preloadSecrets(): Promise<Record<string, string>> {
  if (!infisicalClient || !CONFIG.projectId) {
    console.warn('[Secrets] Infisical not available, skipping preload');
    return {};
  }

  const result: Record<string, string> = {};

  for (const secretPath of ['/', '/app', '/tokens', '/public']) {
    try {
      const response = await infisicalClient.secrets().listSecrets({
        projectId: CONFIG.projectId,
        environment: CONFIG.environment,
        secretPath,
        expandSecretReferences: true,
      });

      for (const secret of response.secrets) {
        result[secret.secretKey] = secret.secretValue;

        // Cache in Redis
        const ttl = secretPath === '/tokens' ? CACHE_TTL.TOKEN : CACHE_TTL.STATIC;
        await cacheSet(secret.secretKey, secret.secretValue, ttl);
      }
    } catch (error) {
      // Path may not exist yet — that's fine, skip it
      if (!String(error).includes('not found') && !String(error).includes('404')) {
        console.error(`[Secrets] Failed to preload path ${secretPath}:`, error instanceof Error ? error.message : error);
      }
    }
  }

  console.log(`[Secrets] Preloaded ${Object.keys(result).length} secrets`);
  return result;
}

// --- Single secret retrieval ---

export async function getSecret(key: string): Promise<string | undefined> {
  // 1. Redis cache
  const cached = await cacheGet(key);
  if (cached !== null) return cached;

  // 2. In-memory fallback cache
  const memCached = memoryCache.get(key);
  if (memCached && memCached.expiresAt > Date.now()) {
    return memCached.value;
  }

  // 3. Infisical SDK
  if (infisicalClient && CONFIG.projectId) {
    for (const secretPath of ['/', '/app', '/tokens', '/public']) {
      try {
        const secret = await infisicalClient.secrets().getSecret({
          projectId: CONFIG.projectId,
          environment: CONFIG.environment,
          secretName: key,
          secretPath,
        });

        if (secret.secretValue) {
          const ttl = secretPath === '/tokens' ? CACHE_TTL.TOKEN : CACHE_TTL.STATIC;
          await cacheSet(key, secret.secretValue, ttl);
          return secret.secretValue;
        }
      } catch {
        // Secret not found in this path, try next
      }
    }
  }

  // 4. Fallback to process.env
  return process.env[key];
}

// --- Cache helpers ---

async function cacheGet(key: string): Promise<string | null> {
  if (!redisClient) return null;

  try {
    const val = await redisClient.get(`${REDIS_PREFIX}${key}`);
    return typeof val === 'string' ? val : null;
  } catch {
    return null;
  }
}

async function cacheSet(key: string, value: string, ttlSeconds: number): Promise<void> {
  // Always update in-memory fallback
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  if (!redisClient) return;

  try {
    await redisClient.set(`${REDIS_PREFIX}${key}`, value, { EX: ttlSeconds });
  } catch {
    // Redis write failed, in-memory cache is the fallback
  }
}

export async function cacheInvalidate(key: string): Promise<void> {
  memoryCache.delete(key);

  if (!redisClient) return;

  try {
    await redisClient.del(`${REDIS_PREFIX}${key}`);
  } catch {
    // Best-effort invalidation
  }
}

// --- Cleanup ---

export async function closeSecretsClient(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
  infisicalClient = null;
  initialized = false;
  memoryCache.clear();
}
