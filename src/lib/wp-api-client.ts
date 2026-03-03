import { jwtManager } from './jwt-refresh';
import { getActiveToken } from './token-store';

interface WPAPIRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  retryOnAuth?: boolean;
}

export class WPAPIClient {
  private baseURL: string;

  constructor(baseURL?: string) {
    this.baseURL = baseURL || process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || '';
  }

  async request(endpoint: string, options: WPAPIRequestOptions = {}): Promise<Response> {
    const {
      method = 'GET',
      headers = {},
      body,
      retryOnAuth = true
    } = options;

    const url = `${this.baseURL}${endpoint}`;

    // Add JWT token if available (PostgreSQL -> process.env fallback)
    const token = await getActiveToken('wp_jwt') || process.env.WP_JWT_TOKEN;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const requestOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      cache: 'no-store',
      ...(body && { body })
    };

    let response = await fetch(url, requestOptions);

    // If we get 401/403 and haven't already retried, refresh token and try again
    if (retryOnAuth && (response.status === 401 || response.status === 403)) {
      console.log('JWT token appears invalid, attempting refresh...');

      const refreshResult = await jwtManager.ensureValidToken();

      if (refreshResult) {
        // Update the authorization header with new token
        const newToken = await getActiveToken('wp_jwt') || process.env.WP_JWT_TOKEN;
        if (newToken) {
          requestOptions.headers = {
            ...requestOptions.headers,
            Authorization: `Bearer ${newToken}`
          };

          // Retry the request once
          response = await fetch(url, requestOptions);
        }
      }
    }

    return response;
  }

  // Convenience methods
  async get(endpoint: string, headers?: Record<string, string>) {
    return this.request(endpoint, { method: 'GET', headers });
  }

  async post(endpoint: string, data: Record<string, unknown>, headers?: Record<string, string>) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
      headers
    });
  }

  async put(endpoint: string, data: Record<string, unknown>, headers?: Record<string, string>) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers
    });
  }

  async delete(endpoint: string, headers?: Record<string, string>) {
    return this.request(endpoint, { method: 'DELETE', headers });
  }
}

export const wpClient = new WPAPIClient();