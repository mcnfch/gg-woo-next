import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import stripe from '@/lib/stripe';
import Stripe from 'stripe';
import { getActiveToken } from '@/lib/token-store';


// Cart item metadata structure
interface CartItemMetadata {
  productId: number;
  variantId: number | null;
  quantity: number;
  unitPrice: number;
}

// Store processed webhook events to prevent duplicate processing
const processedEvents = new Set<string>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const sig = headersList.get('stripe-signature');

    if (!sig) {
      console.error('Missing stripe-signature header');
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
      // Verify webhook signature
      event = stripe.webhooks.constructEvent(
        body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // Check if we've already processed this event to prevent duplicates
    if (processedEvents.has(event.id)) {
      console.log(`Event ${event.id} already processed, skipping`);
      return NextResponse.json({ received: true });
    }

    console.log(`Processing webhook event: ${event.type} - ${event.id}`);

    // Handle the specific events we care about
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event as Stripe.PaymentIntentSucceededEvent);
        break;
      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event as Stripe.PaymentIntentPaymentFailedEvent);
        break;
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event as Stripe.CheckoutSessionCompletedEvent);
        break;
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    // Mark event as processed
    processedEvents.add(event.id);

    // Clean up old processed events (keep only last 1000 to prevent memory leak)
    if (processedEvents.size > 1000) {
      const eventsArray = Array.from(processedEvents);
      processedEvents.clear();
      eventsArray.slice(-500).forEach(eventId => processedEvents.add(eventId));
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

async function handlePaymentIntentSucceeded(event: Stripe.PaymentIntentSucceededEvent) {
  const paymentIntent = event.data.object;
  console.log(`Payment succeeded: ${paymentIntent.id}`);

  try {
    // Get the checkout session associated with this payment intent
    const sessions = await stripe.checkout.sessions.list({
      payment_intent: paymentIntent.id,
      limit: 1
    });

    if (sessions.data.length === 0) {
      console.log(`No checkout session found for payment intent: ${paymentIntent.id}`);
      return;
    }

    // Retrieve the full session with shipping details expanded
    const session = await stripe.checkout.sessions.retrieve(sessions.data[0].id, {
      expand: ['customer', 'line_items']
    });

    // Log what we got from the session retrieve
    console.log('=== PAYMENT INTENT SESSION DATA ===');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    console.log('shipping_details:', JSON.stringify((session as any).shipping_details, null, 2));
    console.log('customer_details:', JSON.stringify(session.customer_details, null, 2));
    console.log('=== END PAYMENT INTENT SESSION DATA ===');

    // Create WooCommerce order
    await createWooCommerceOrder(session, paymentIntent);

    console.log(`WooCommerce order created for payment intent: ${paymentIntent.id}`);
  } catch (error) {
    console.error(`Error processing payment_intent.succeeded for ${paymentIntent.id}:`, error);
    throw error; // Re-throw to trigger webhook retry
  }
}

async function handlePaymentIntentFailed(event: Stripe.PaymentIntentPaymentFailedEvent) {
  const paymentIntent = event.data.object;
  console.log(`Payment failed: ${paymentIntent.id}`);

  try {
    // Log the payment failure
    console.log(`Payment failure details:`, {
      payment_intent_id: paymentIntent.id,
      failure_code: paymentIntent.last_payment_error?.code,
      failure_message: paymentIntent.last_payment_error?.message,
      webhook_event_id: event.id
    });
  } catch (error) {
    console.error(`Error processing payment_intent.payment_failed for ${paymentIntent.id}:`, error);
    throw error; // Re-throw to trigger webhook retry
  }
}

async function handleCheckoutSessionCompleted(event: Stripe.CheckoutSessionCompletedEvent) {
  const sessionFromEvent = event.data.object;
  console.log(`Checkout session completed: ${sessionFromEvent.id}`);
  
  // Log the RAW webhook event data to see what Stripe actually sends
  console.log('=== RAW WEBHOOK SESSION DATA ===');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  console.log('shipping_details from webhook:', JSON.stringify((sessionFromEvent as any).shipping_details, null, 2));
  console.log('customer_details from webhook:', JSON.stringify(sessionFromEvent.customer_details, null, 2));
  console.log('=== END RAW WEBHOOK DATA ===');

  try {
    // Create WooCommerce order if payment was successful
    if (sessionFromEvent.payment_status === 'paid') {
      // Use the session from the webhook event directly - it contains shipping_details
      // Only retrieve if we need expanded data like line_items
      const session = await stripe.checkout.sessions.retrieve(sessionFromEvent.id, {
        expand: ['customer', 'line_items']
      });
      
      // Merge shipping_details from webhook event since retrieve may not include it
      const sessionWithShipping = {
        ...session,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        shipping_details: (sessionFromEvent as any).shipping_details || (session as any).shipping_details
      };
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await createWooCommerceOrder(sessionWithShipping as any, null);
      console.log(`WooCommerce order created for session: ${session.id}`);
    }
  } catch (error) {
    console.error(`Error processing checkout.session.completed for ${sessionFromEvent.id}:`, error);
    throw error; // Re-throw to trigger webhook retry
  }
}

async function createWooCommerceOrder(session: Stripe.Checkout.Session, paymentIntent: Stripe.PaymentIntent | null) {
  try {
    const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
    const key = process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
    const secret = process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

    if (!base || !key || !secret) {
      console.error('WooCommerce URL or API credentials not configured');
      return;
    }

    // Get shipping from payment_intent.shipping (where Stripe actually stores it)
    const paymentIntentObj = typeof session.payment_intent === 'object' ? session.payment_intent : null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const shippingFromPI = (paymentIntentObj as any)?.shipping;

    // Get cart items from session metadata
    let cartItems: CartItemMetadata[];

    // Check if this is a buy-now session (has product_id directly in metadata)
    if (session.metadata?.buy_now === 'true' && session.metadata?.product_id) {
      // Build cart item from buy-now metadata
      cartItems = [{
        productId: Number(session.metadata.product_id),
        variantId: session.metadata.variant_id ? Number(session.metadata.variant_id) : null,
        quantity: Number(session.metadata.quantity),
        unitPrice: parseFloat(session.metadata.unit_price)
      }];
      console.log('Processing buy-now order with product_id:', session.metadata.product_id);
    } else {
      // Cart checkout - get cart_items JSON
      const cartItemsJson = session.metadata?.cart_items;
      if (!cartItemsJson) {
        console.error('No cart items found in session metadata');
        return;
      }

      try {
        cartItems = JSON.parse(cartItemsJson);
      } catch (error) {
        console.error('Failed to parse cart items from session metadata:', error);
        return;
      }

      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        console.error('Cart items is empty or invalid');
        return;
      }
      console.log('Processing cart checkout with', cartItems.length, 'items');
    }

    // Get customer ID from session metadata if available
    const customerId = session.metadata?.woocommerce_customer_id || null;

    // Prepare line items for WooCommerce
    const lineItems = (cartItems as CartItemMetadata[]).map((item) => ({
      product_id: Number(item.productId),
      variation_id: item.variantId ? Number(item.variantId) : 0,
      quantity: item.quantity,
      price: parseFloat(item.unitPrice.toString())
    }));

    // Prepare order data for WooCommerce
    const orderData = {
      payment_method: 'stripe',
      payment_method_title: 'Credit Card (Stripe)',
      set_paid: true,
      status: 'processing',
      currency: session.currency?.toUpperCase() || 'USD',
      customer_id: customerId ? parseInt(customerId) : 0,
      billing: session.customer_details ? {
        first_name: session.customer_details.name?.split(' ')[0] || '',
        last_name: session.customer_details.name?.split(' ').slice(1).join(' ') || '',
        email: session.customer_details.email || '',
        phone: session.customer_details.phone || '',
        address_1: session.customer_details.address?.line1 || '',
        address_2: session.customer_details.address?.line2 || '',
        city: session.customer_details.address?.city || '',
        state: session.customer_details.address?.state || '',
        postcode: session.customer_details.address?.postal_code || '',
        country: session.customer_details.address?.country || 'US'
      } : {},
      shipping: shippingFromPI?.address ? {
        first_name: shippingFromPI.name?.split(' ')[0] || '',
        last_name: shippingFromPI.name?.split(' ').slice(1).join(' ') || '',
        address_1: shippingFromPI.address.line1 || '',
        address_2: shippingFromPI.address.line2 || '',
        city: shippingFromPI.address.city || '',
        state: shippingFromPI.address.state || '',
        postcode: shippingFromPI.address.postal_code || '',
        country: shippingFromPI.address.country || 'US'
      } : (session.customer_details?.address ? {
        first_name: session.customer_details.name?.split(' ')[0] || '',
        last_name: session.customer_details.name?.split(' ').slice(1).join(' ') || '',
        address_1: session.customer_details.address.line1 || '',
        address_2: session.customer_details.address.line2 || '',
        city: session.customer_details.address.city || '',
        state: session.customer_details.address.state || '',
        postcode: session.customer_details.address.postal_code || '',
        country: session.customer_details.address.country || 'US'
      } : {}),
      line_items: lineItems,
      meta_data: [
        {
          key: '_stripe_session_id',
          value: session.id
        },
        {
          key: '_stripe_payment_intent_id',
          value: paymentIntent?.id || session.payment_intent || 'unknown'
        }
      ]
    };

    // Log the order data being sent to WooCommerce
    console.log('=== ORDER DATA BEING SENT TO WOOCOMMERCE ===');
    console.log(JSON.stringify(orderData, null, 2));
    console.log('=== END ORDER DATA ===');

    // Create order in WooCommerce using JWT
    const jwtToken = await getActiveToken('wp_jwt') || process.env.WP_JWT_TOKEN;

    const response = await fetch(`${base}/wp-json/wc/v3/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwtToken}`,
      },
      body: JSON.stringify(orderData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to create WooCommerce order:', errorText);
      throw new Error(`WooCommerce order creation failed: ${response.status}`);
    }

    const wooOrder = await response.json();
    console.log(`WooCommerce order created: ${wooOrder.id}`, {
      woocommerce_order_id: wooOrder.id,
      stripe_session_id: session.id,
      stripe_payment_intent_id: typeof session.payment_intent === 'string' ? session.payment_intent : (paymentIntent?.id || 'unknown')
    });

    return wooOrder;
  } catch (error) {
    console.error('Error creating WooCommerce order:', error);
    throw error;
  }
}