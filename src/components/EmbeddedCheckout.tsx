'use client';

import { useEffect, useState } from 'react';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout
} from '@stripe/react-stripe-js';
import { getConfigValue } from '@/lib/client-config';

interface EmbeddedCheckoutComponentProps {
  onError?: (error: string) => void;
  turnstileToken?: string | null;
}

export default function EmbeddedCheckoutComponent({ onError, turnstileToken }: EmbeddedCheckoutComponentProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load Stripe publishable key from server
  useEffect(() => {
    getConfigValue('stripePublishableKey')
      .then((key) => {
        if (!key) {
          throw new Error('Stripe publishable key not configured');
        }
        setStripePromise(loadStripe(key));
      })
      .catch((err) => {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load Stripe';
        setError(errorMessage);
        onError?.(errorMessage);
        setLoading(false);
      });
  }, [onError]);

  useEffect(() => {
    if (!stripePromise) return;

    // Create checkout session
    const createCheckoutSession = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/checkout-sessions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ turnstileToken }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to create checkout session');
        }

        const { clientSecret } = await response.json();
        setClientSecret(clientSecret);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create checkout session';
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    createCheckoutSession();
  }, [onError, stripePromise]);

  if (loading) {
    return (
      <div className="w-full">
        {/* Loading skeleton for embedded checkout */}
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
          <div className="space-y-4">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <div className="flex items-center mb-4">
          <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-semibold text-red-800 dark:text-red-200">Payment Error</h3>
        </div>
        <p className="text-red-700 dark:text-red-300 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!clientSecret || !stripePromise) {
    return (
      <div className="w-full p-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <p className="text-yellow-800 dark:text-yellow-200">Setting up secure checkout...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Custom CSS for enhanced wallet button styling and Apple Pay priority */}
      <style jsx global>{`
        .sr-root {
          font-family: inherit;
        }

        /* Enhance Apple Pay and Google Pay button prominence */
        [data-testid="express-checkout-element"] {
          margin-bottom: 24px !important;
        }

        [data-testid="express-checkout-element"] button {
          border-radius: 8px !important;
          height: 48px !important;
          margin-right: 8px !important;
        }

        /* Prioritize Apple Pay button - make it more prominent */
        button[data-testid*="apple-pay"],
        button[aria-label*="Apple Pay"],
        .ApplePayButton {
          order: -1 !important;
          margin-right: 12px !important;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
        }

        /* Style other payment buttons to be less prominent */
        button[data-testid*="google-pay"],
        button[aria-label*="Google Pay"] {
          opacity: 0.9 !important;
        }
      `}</style>

      <EmbeddedCheckoutProvider
        stripe={stripePromise}
        options={{ clientSecret }}
      >
        <EmbeddedCheckout className="w-full" />
      </EmbeddedCheckoutProvider>
    </div>
  );
}