'use client';

import { useState, useEffect } from 'react';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout
} from '@stripe/react-stripe-js';
import { getConfigValue } from '@/lib/client-config';

interface ProductSelection {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: string;
}

interface BuyNowModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductSelection | null;
  onError?: (error: string) => void;
}

export default function BuyNowModal({ isOpen, onClose, product, onError }: BuyNowModalProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [loading, setLoading] = useState(false);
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
      });
  }, [onError]);

  useEffect(() => {
    if (!isOpen || !product || !stripePromise) {
      console.log('BuyNowModal: Not ready', { isOpen, product, stripePromise: !!stripePromise });
      setClientSecret(null);
      if (isOpen && product && !stripePromise) {
        // Don't clear error here - let it show if Stripe failed to load
      } else {
        setError(null);
      }
      return;
    }

    const createBuyNowSession = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log('BuyNowModal: Creating session for product:', product);

        const response = await fetch('/api/buy-now-sessions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(product)
        });

        console.log('BuyNowModal: API response status:', response.status);

        if (!response.ok) {
          const errorData = await response.json();
          console.error('BuyNowModal: API error:', errorData);
          throw new Error(errorData.error || 'Failed to create buy now session');
        }

        const { clientSecret } = await response.json();
        console.log('BuyNowModal: Received client secret:', clientSecret ? 'Yes' : 'No');
        setClientSecret(clientSecret);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create buy now session';
        console.error('BuyNowModal: Error creating session:', err);
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    createBuyNowSession();
  }, [isOpen, product, stripePromise, onError]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Background overlay */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal panel */}
      <div className="relative bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden z-[10000]">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <p className="text-lg font-semibold text-gray-900 dark:text-white">
              Buy Now
            </p>
            <button
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
            >
              <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="p-6 max-h-[calc(90vh-80px)] overflow-y-auto">
            {loading && (
              <div className="w-full">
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
                <p className="text-center text-gray-600 dark:text-gray-400 mt-4">
                  Setting up secure checkout...
                </p>
              </div>
            )}

            {error && (
              <div className="w-full p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center mb-4">
                  <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-lg font-semibold text-red-800 dark:text-red-200">Payment Error</p>
                </div>
                <p className="text-red-700 dark:text-red-300 mb-4">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}

            {clientSecret && stripePromise && !loading && !error && (
              <div className="w-full">
                {/* Custom CSS for Buy Now checkout styling */}
                <style jsx global>{`
                  .buy-now-checkout .sr-root {
                    font-family: inherit;
                  }

                  /* Enhanced wallet button styling for Buy Now */
                  .buy-now-checkout [data-testid="express-checkout-element"] {
                    margin-bottom: 24px !important;
                  }

                  .buy-now-checkout [data-testid="express-checkout-element"] button {
                    border-radius: 8px !important;
                    height: 48px !important;
                    margin-right: 8px !important;
                  }

                  /* Prioritize Apple Pay in Buy Now flow */
                  .buy-now-checkout button[data-testid*="apple-pay"],
                  .buy-now-checkout button[aria-label*="Apple Pay"],
                  .buy-now-checkout .ApplePayButton {
                    order: -1 !important;
                    margin-right: 12px !important;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
                  }

                  /* Style other payment buttons to be less prominent */
                  .buy-now-checkout button[data-testid*="google-pay"],
                  .buy-now-checkout button[aria-label*="Google Pay"] {
                    opacity: 0.9 !important;
                  }
                `}</style>

                <div className="buy-now-checkout">
                  <EmbeddedCheckoutProvider
                    stripe={stripePromise}
                    options={{ clientSecret }}
                  >
                    <EmbeddedCheckout className="w-full" />
                  </EmbeddedCheckoutProvider>
                </div>
              </div>
            )}
          </div>
        </div>
    </div>
  );
}