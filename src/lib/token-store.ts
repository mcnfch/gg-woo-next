/**
 * PostgreSQL-backed token persistence
 * Replaces .env.local file writes for JWT and other rotating tokens
 */

import pg from 'pg';
import crypto from 'crypto';
import { cacheInvalidate } from './secrets-client';

const { Pool } = pg;

let pool: pg.Pool | null = null;

function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.TOKEN_DB_URL || 'postgresql://infisical:password@localhost:5434/infisical',
      max: 5,
      idleTimeoutMillis: 30000,
    });
    pool.on('error', (err: Error) => {
      console.error('[TokenStore] Pool error:', err.message);
    });
  }
  return pool;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Get the most recent active, non-expired token of a given type
 */
export async function getActiveToken(tokenType: string): Promise<string | null> {
  try {
    const result = await getPool().query(
      `SELECT token_value FROM app_tokens.tokens
       WHERE token_type = $1 AND is_active = TRUE
       AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY created_at DESC LIMIT 1`,
      [tokenType]
    );
    return result.rows[0]?.token_value ?? null;
  } catch (error) {
    console.error(`[TokenStore] Failed to get token (${tokenType}):`, error instanceof Error ? error.message : error);
    // Fallback to process.env for the known token types
    const envKey = tokenType === 'wp_jwt' ? 'WP_JWT_TOKEN' : tokenType.toUpperCase();
    return process.env[envKey] || null;
  }
}

/**
 * Store a new token, deactivating any previous tokens of the same type
 */
export async function storeToken(
  tokenType: string,
  tokenValue: string,
  expiresAt?: Date,
  metadata?: Record<string, unknown>
): Promise<void> {
  const client = await getPool().connect();

  try {
    await client.query('BEGIN');

    // Get the old token hash for audit logging
    const oldResult = await client.query(
      `SELECT token_value FROM app_tokens.tokens
       WHERE token_type = $1 AND is_active = TRUE
       ORDER BY created_at DESC LIMIT 1`,
      [tokenType]
    );
    const oldTokenHash = oldResult.rows[0]
      ? hashToken(oldResult.rows[0].token_value)
      : null;

    // Deactivate all existing tokens of this type
    await client.query(
      `UPDATE app_tokens.tokens SET is_active = FALSE
       WHERE token_type = $1 AND is_active = TRUE`,
      [tokenType]
    );

    // Insert the new token
    await client.query(
      `INSERT INTO app_tokens.tokens (token_type, token_value, expires_at, metadata)
       VALUES ($1, $2, $3, $4)`,
      [tokenType, tokenValue, expiresAt || null, JSON.stringify(metadata || {})]
    );

    // Audit log
    await client.query(
      `INSERT INTO app_tokens.token_audit_log (token_type, action, old_token_hash, new_token_hash, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [tokenType, 'rotated', oldTokenHash, hashToken(tokenValue), JSON.stringify({ source: 'token-store' })]
    );

    await client.query('COMMIT');

    // Invalidate Redis cache
    await cacheInvalidate(`token:${tokenType}`);

    console.log(`[TokenStore] Stored new ${tokenType} token`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`[TokenStore] Failed to store token (${tokenType}):`, error instanceof Error ? error.message : error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Delete tokens that expired more than 7 days ago
 */
export async function cleanupExpiredTokens(): Promise<number> {
  try {
    const result = await getPool().query(
      `DELETE FROM app_tokens.tokens
       WHERE expires_at IS NOT NULL AND expires_at < NOW() - INTERVAL '7 days'`
    );
    const count = result.rowCount ?? 0;
    if (count > 0) {
      console.log(`[TokenStore] Cleaned up ${count} expired tokens`);
    }
    return count;
  } catch (error) {
    console.error('[TokenStore] Cleanup failed:', error instanceof Error ? error.message : error);
    return 0;
  }
}

/**
 * Close the connection pool
 */
export async function closeTokenStore(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
