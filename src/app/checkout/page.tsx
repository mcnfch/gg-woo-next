'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useCart } from '@/contexts/CartContext';
import EmbeddedCheckout from '@/components/EmbeddedCheckout';
import { getConfigValue } from '@/lib/client-config';

export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  const { loading, isEmpty } = useCart();
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>('dev-bypass'); // Bypass for development
  const [turnstileReady, setTurnstileReady] = useState(true); // Always ready in dev

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <CheckoutHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-8"></div>
              <div className="lg:grid lg:grid-cols-2 lg:gap-8">
                <div className="space-y-6">
                  <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                  <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                </div>
                <div className="h-96 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <CheckoutHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l-1 9H6L5 9z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">Your cart is empty</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-8">You need items in your cart to checkout.</p>
            <Link
              href="/"
              className="inline-flex items-center px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="lazyOnload"
      />
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <CheckoutHeader />

        <div className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold mb-8 text-gray-900 dark:text-white">Checkout</h1>

            {/* Stripe Embedded Checkout - Full Width */}
            <div className="max-w-3xl mx-auto">
              {checkoutError && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-red-600 dark:text-red-400">{checkoutError}</p>
                </div>
              )}

              {/* Direct checkout - Turnstile bypassed for development */}
              <EmbeddedCheckout onError={setCheckoutError} turnstileToken={turnstileToken} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Simple checkout header component
function CheckoutHeader() {
  return (
    <header className="border-b border-gray-200 dark:border-gray-700">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-gray-900 dark:text-white">
            Groovy Gallery Designs
          </Link>
          <div className="flex items-center space-x-6 text-sm">
            <Link href="/cart" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
              Cart
            </Link>
            <Link href="/" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}


