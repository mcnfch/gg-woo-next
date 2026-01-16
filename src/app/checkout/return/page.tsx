'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';

// Dynamically import Confetti to reduce initial bundle size
const Confetti = dynamic(() => import('react-confetti'), { ssr: false });

interface Session {
  id: string;
  status: string;
  customer_details?: {
    name?: string;
    email?: string;
  };
  shipping_details?: {
    address?: {
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      postal_code?: string;
      country?: string;
    };
  };
  amount_total?: number;
  amount_subtotal?: number;
  currency?: string;
  total_details?: {
    amount_shipping?: number;
    amount_tax?: number;
  };
  line_items?: {
    data: Array<{
      id: string;
      amount_total: number;
      quantity: number;
      price?: {
        product?: {
          name?: string;
          images?: string[];
        };
      };
    }>;
  };
}

function ReturnPageContent() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wooOrderNumber, setWooOrderNumber] = useState<string | null>(null);
  const [orderProcessed, setOrderProcessed] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const session_id = searchParams.get('session_id');
  const { clearCart } = useCart();

  useEffect(() => {
    if (!session_id) {
      router.push('/');
      return;
    }


    async function fetchSession() {
      try {
        setLoading(true);

        // Fetch session data from our API instead of directly from Stripe
        const response = await fetch(`/api/checkout-session?session_id=${session_id}`);

        if (!response.ok) {
          throw new Error('Failed to fetch session');
        }

        const sessionData = await response.json();
        setSession(sessionData);

        // Create WooCommerce order if payment is complete and not already processed
        if (sessionData.status === 'complete' && sessionData.line_items?.data?.length > 0 && !orderProcessed) {
          // Check if session is recent (within last 24 hours) to avoid processing old sessions
          const sessionCreated = sessionData.created ? sessionData.created * 1000 : Date.now();
          const hoursSinceCreation = (Date.now() - sessionCreated) / (1000 * 60 * 60);

          if (hoursSinceCreation > 24) {
            console.warn('Session is too old, skipping order creation');
            setOrderProcessed(true);
            return;
          }

          // Try to create WooCommerce order
          try {
            const orderResponse = await fetch('/api/create-woocommerce-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                session: sessionData
              })
            });

            if (orderResponse.ok) {
              const orderData = await orderResponse.json();
              setWooOrderNumber(orderData.order_number);
              setOrderProcessed(true);

              console.log('WooCommerce order created:', orderData.order_number);

              // Always clear the shopping cart after successful checkout using cart context
              try {
                await clearCart();
                console.log('Shopping cart cleared after successful checkout via context');
              } catch (error) {
                console.warn('Failed to clear shopping cart via context:', error);
                // Don't fail the whole process if cart clearing fails
              }
            } else {
              const errorText = await orderResponse.text();
              let errorData;
              try {
                errorData = JSON.parse(errorText);
              } catch {
                errorData = { message: errorText };
              }

              // Handle common refresh scenarios
              if (orderResponse.status === 400) {
                if (errorData.error?.includes('Cart not found') || errorData.error?.includes('empty')) {
                  console.log('Cart already processed (likely from refresh), showing success page');
                  setOrderProcessed(true);
                  // Show generic success without specific order number
                  setWooOrderNumber('PROCESSED');
                  return;
                }
              }

              console.error('WooCommerce order creation failed:', errorData);
              console.error('Response status:', orderResponse.status);
              console.error('Session ID:', session_id);
            }
          } catch (error) {
            console.error('Failed to create WooCommerce order:', error);
          }
        } else if (sessionData.status === 'complete') {
          // Payment was successful, even if we can't create order (e.g., on refresh)
          setOrderProcessed(true);
          console.log('Payment completed, showing success page');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchSession();
  }, [session_id, router, clearCart, orderProcessed]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading your order details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">Error: {error}</p>
          <Link href="/" className="text-purple-600 hover:text-purple-700">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">Session not found</p>
          <Link href="/" className="text-purple-600 hover:text-purple-700">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  if (session.status !== 'complete') {
      return (
        <div className="min-h-screen bg-white dark:bg-gray-900">
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-2xl mx-auto text-center">
              <div className="w-16 h-16 mx-auto mb-6 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">Payment Processing</h1>
              <p className="text-gray-600 dark:text-gray-400 mb-8">
                Your payment is still being processed. Please wait a moment.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    const lineItems = session.line_items?.data || [];

    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 relative">
        {/* Confetti animation */}
        <Confetti
          width={typeof window !== 'undefined' ? window.innerWidth : 1200}
          height={typeof window !== 'undefined' ? window.innerHeight : 800}
          recycle={false}
          numberOfPieces={200}
          gravity={0.3}
        />

        <div className="container mx-auto px-4 py-8">
          <div className="max-w-3xl mx-auto">
            {/* Success Header */}
            <div className="text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-6 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">Order Complete! 🎉</h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-2">
                Thank you for your purchase!
              </p>
              <p className="text-gray-500 dark:text-gray-400">
                {session.customer_details?.email && `Order confirmation has been sent to ${session.customer_details.email}`}
              </p>
              {wooOrderNumber === 'PROCESSED' && (
                <p className="text-sm text-blue-600 dark:text-blue-400 mt-2">
                  ℹ️ This order was already processed
                </p>
              )}
            </div>

            {/* Order Details Card */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Order Details</h2>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {wooOrderNumber && wooOrderNumber !== 'PROCESSED' ? `Order #${wooOrderNumber}` : `Payment #${session.id.slice(-8).toUpperCase()}`}
                </span>
              </div>

              {/* Items */}
              <div className="space-y-4 mb-6">
                {lineItems.map((item, index: number) => (
                  <div key={index} className="flex items-center space-x-4 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div className="flex-shrink-0">
                      <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
                        {item.price?.product?.images?.[0] ? (
                          <Image
                            src={item.price.product.images[0]}
                            alt={item.price?.product?.name || 'Product'}
                            width={64}
                            height={64}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                            IMG
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {item.price?.product?.name || 'Product'}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Quantity: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        ${((item.amount_total || 0) / 100).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary */}
              <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>Subtotal</span>
                    <span>${((session.amount_subtotal || 0) / 100).toFixed(2)}</span>
                  </div>
                  {session.total_details?.amount_shipping && (
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Shipping</span>
                      <span>${(session.total_details.amount_shipping / 100).toFixed(2)}</span>
                    </div>
                  )}
                  {session.total_details?.amount_tax && (
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Tax</span>
                      <span>${(session.total_details.amount_tax / 100).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="border-t border-gray-200 dark:border-gray-600 pt-2 mt-4">
                    <div className="flex justify-between text-xl font-bold text-gray-900 dark:text-white">
                      <span>Total</span>
                      <span>${((session.amount_total || 0) / 100).toFixed(2)} {session.currency?.toUpperCase()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Info */}
            {session.customer_details && (
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Shipping Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Name</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {session.customer_details.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Email</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {session.customer_details.email}
                    </p>
                  </div>
                  {session.shipping_details?.address && (
                    <div className="md:col-span-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Shipping Address</p>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {session.shipping_details.address.line1}<br />
                        {session.shipping_details.address.line2 && (
                          <>{session.shipping_details.address.line2}<br /></>
                        )}
                        {session.shipping_details.address.city}, {session.shipping_details.address.state} {session.shipping_details.address.postal_code}<br />
                        {session.shipping_details.address.country}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="text-center space-y-4">
              <Link
                href="/"
                className="inline-flex items-center px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors mr-4"
              >
                Continue Shopping
              </Link>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Print Receipt
              </button>
            </div>

            <div className="text-center mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                Need help with your order?
              </p>
              <Link
                href="/customer-service/contact-us"
                className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-medium"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
}

export default function ReturnPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading your order details...</p>
        </div>
      </div>
    }>
      <ReturnPageContent />
    </Suspense>
  );
}