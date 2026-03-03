import { storeToken, getActiveToken } from './token-store';

interface JWTResponse {
  token?: string;
  data?: {
    token?: string;
  };
}

export class JWTTokenManager {
  private static instance: JWTTokenManager;
  private refreshInProgress = false;
  private lastRefresh = 0;
  private readonly MIN_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

  static getInstance(): JWTTokenManager {
    if (!JWTTokenManager.instance) {
      JWTTokenManager.instance = new JWTTokenManager();
    }
    return JWTTokenManager.instance;
  }

  async refreshToken(force = false): Promise<{ success: boolean; token?: string; error?: string }> {
    const now = Date.now();

    // Prevent concurrent refreshes
    if (this.refreshInProgress && !force) {
      console.log('JWT refresh already in progress, waiting...');
      await this.waitForRefresh();
      return { success: true };
    }

    // Rate limiting
    if (!force && (now - this.lastRefresh) < this.MIN_REFRESH_INTERVAL) {
      console.log('JWT refresh rate limited, skipping');
      return { success: true };
    }

    this.refreshInProgress = true;

    try {
      const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
      const username = process.env.WP_ADMIN_USERNAME;
      const password = process.env.WP_ADMIN_PASSWORD;

      if (!base || !username || !password) {
        throw new Error('Missing WordPress configuration');
      }

      console.log(`[${new Date().toISOString()}] Refreshing JWT token...`);

      const response = await fetch(`${base}/wp-json/jwt-auth/v1/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'NextJS-JWT-Manager/1.0',
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data: JWTResponse = await response.json();
      const token = data.token || data.data?.token;

      if (!token) {
        throw new Error('No token received in response');
      }

      // Store in PostgreSQL (replaces .env.local file writes)
      try {
        await storeToken('wp_jwt', token);
      } catch {
        console.warn('[JWT] PostgreSQL store failed, updating process.env only');
      }
      // Also update in-memory so same-process reads see the new token
      process.env.WP_JWT_TOKEN = token;

      this.lastRefresh = now;
      console.log(`[${new Date().toISOString()}] JWT token refreshed successfully`);

      return { success: true, token };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[${new Date().toISOString()}] JWT refresh failed:`, errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      this.refreshInProgress = false;
    }
  }

  private async waitForRefresh(): Promise<void> {
    let attempts = 0;
    const maxAttempts = 30; // 30 seconds max wait

    while (this.refreshInProgress && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
    }
  }

  // Helper method to check if current token is expired by making a test request
  async isTokenValid(): Promise<boolean> {
    const token = await getActiveToken('wp_jwt') || process.env.WP_JWT_TOKEN;
    const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;

    if (!token || !base) return false;

    try {
      const response = await fetch(`${base}/wp-json/wp/v2/users/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'User-Agent': 'NextJS-JWT-Validator/1.0'
        },
        cache: 'no-store',
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  // Auto-refresh with retry logic
  async ensureValidToken(): Promise<boolean> {
    const isValid = await this.isTokenValid();

    if (isValid) {
      console.log('JWT token is valid');
      return true;
    }

    console.log('JWT token invalid, refreshing...');
    const result = await this.refreshToken(true);

    if (!result.success) {
      // Retry once after 5 seconds
      console.log('Retrying JWT refresh in 5 seconds...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      const retryResult = await this.refreshToken(true);
      return retryResult.success;
    }

    return true;
  }
}

// Convenience exports
export const jwtManager = JWTTokenManager.getInstance();
export const refreshJWTToken = () => jwtManager.refreshToken(true);
export const ensureValidJWTToken = () => jwtManager.ensureValidToken();