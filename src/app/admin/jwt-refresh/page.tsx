'use client';

import { useState, useEffect } from 'react';

export default function JWTRefreshPage() {
  const [isLocalhost, setIsLocalhost] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message?: string; token?: string; expires?: string; token_preview?: string; updated_at?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Security check - only allow access from localhost
  useEffect(() => {
    const hostname = window.location.hostname;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.');
    setIsLocalhost(isLocal);
  }, []);

  const refreshToken = async () => {
    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch('/api/auth/refresh-jwt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data);
      } else {
        setError(data.error || 'Failed to refresh token');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  // Security: Block access from non-localhost
  if (!isLocalhost) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
            <h1 className="text-2xl font-bold text-red-800 mb-4">🚫 Access Denied</h1>
            <p className="text-red-700 mb-4">
              This admin interface is only accessible from localhost for security reasons.
            </p>
            <p className="text-sm text-red-600">
              Current hostname: <code>{typeof window !== 'undefined' ? window.location.hostname : 'unknown'}</code>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            JWT Token Refresh
          </h1>

          <div className="mb-6">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Use this tool to manually refresh your WordPress JWT authentication token.
              The token will be automatically updated in the environment configuration.
            </p>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
                Current Domain: {typeof window !== 'undefined' ? window.location.origin : 'Loading...'}
              </h3>
              <p className="text-xs text-blue-600 dark:text-blue-300">
                This works automatically on any domain (dev, staging, production)
              </p>
            </div>
          </div>

          <button
            onClick={refreshToken}
            disabled={loading}
            className={`w-full px-4 py-3 rounded-lg font-medium transition-colors ${
              loading
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {loading ? 'Refreshing Token...' : 'Refresh JWT Token'}
          </button>

          {result && (
            <div className="mt-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <h3 className="text-sm font-medium text-green-800 dark:text-green-200 mb-2">
                ✅ Success
              </h3>
              <div className="text-sm text-green-700 dark:text-green-300">
                <p><strong>Message:</strong> {result.message}</p>
                {result.token_preview && (
                  <p><strong>Token Preview:</strong> <code>{result.token_preview}</code></p>
                )}
                <p><strong>Updated At:</strong> {result.updated_at}</p>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <h3 className="text-sm font-medium text-red-800 dark:text-red-200 mb-2">
                ❌ Error
              </h3>
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
              API Information
            </h3>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
                <p><strong>Manual Refresh:</strong></p>
                <code className="block bg-white dark:bg-gray-800 p-2 rounded border text-xs">
                  curl -X POST {typeof window !== 'undefined' ? window.location.origin : ''}/api/auth/refresh-jwt
                </code>

                <p className="pt-2"><strong>Cron Job URL:</strong></p>
                <code className="block bg-white dark:bg-gray-800 p-2 rounded border text-xs break-all">
                  {typeof window !== 'undefined' ? window.location.origin : ''}/api/cron/refresh-jwt?secret=your-cron-secret
                </code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}