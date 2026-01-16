import { NextRequest, NextResponse } from 'next/server';

interface WooLineItem {
  product_id: number;
  variation_id?: number;
  quantity: number;
}

interface WooOrderData {
  payment_method: string;
  payment_method_title: string;
  set_paid: boolean;
  status: string;
  customer_id?: number;
  billing: {
    first_name: string;
    last_name: string;
    address_1: string;
    address_2?: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
    email: string;
    phone?: string;
  };
  shipping: {
    first_name: string;
    last_name: string;
    address_1: string;
    address_2?: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
  };
  line_items: WooLineItem[];
  shipping_lines?: Array<{
    method_id: string;
    method_title: string;
    total: string;
  }>;
  meta_data?: Array<{
    key: string;
    value: string;
  }>;
}

export async function POST(request: NextRequest) {
  try {
    const { session } = await request.json();

    if (!session) {
      return NextResponse.json({ error: 'Session required' }, { status: 400 });
    }

    // Log the session structure to debug
    console.log('Session structure:', JSON.stringify(session, null, 2));

    const base = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
    const key = process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
    const secret = process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

    if (!base || !key || !secret) {
      return NextResponse.json({ error: 'WooCommerce not configured' }, { status: 500 });
    }

    // Check if this is a buy now purchase or cart-based purchase
    const isBuyNow = session.metadata?.buy_now === 'true';
    const hasCartItems = !!session.metadata?.cart_items;

    if (!isBuyNow && !hasCartItems) {
      console.error('No buy_now flag or cart_items in session metadata:', session.metadata);
      return NextResponse.json({
        error: 'Invalid session type',
        details: 'Session must have either buy_now flag or cart_items'
      }, { status: 400 });
    }

    // Check if session is too old
    const sessionCreated = session.created ? session.created * 1000 : Date.now();
    const hoursSinceCreation = (Date.now() - sessionCreated) / (1000 * 60 * 60);

    if (hoursSinceCreation > 24) {
      console.error('Session too old:', { sessionId: session.id, hoursOld: hoursSinceCreation });
      return NextResponse.json({
        error: 'Session expired',
        details: 'Cannot create order for sessions older than 24 hours'
      }, { status: 400 });
    }

    console.log(`Processing session ${session.id} for order creation`);

    const wooLineItems: WooLineItem[] = [];

    try {
      if (isBuyNow) {
        // Handle buy now purchase - get product info from session metadata
        const productId = session.metadata?.product_id;
        const variantId = session.metadata?.variant_id;
        const quantity = parseInt(session.metadata?.quantity || '1');

        if (!productId) {
          return NextResponse.json({ error: 'No product ID found in buy now session' }, { status: 400 });
        }

        const lineItem: WooLineItem = {
          product_id: Number(productId),
          quantity: quantity
        };

        // Add variation if present
        if (variantId && variantId !== '') {
          lineItem.variation_id = Number(variantId);
        }

        wooLineItems.push(lineItem);
        console.log(`Buy now: Added product ${productId} x${quantity}`);

      } else {
        // Handle cart-based purchase - get cart items from session metadata
        const cartItemsJson = session.metadata?.cart_items;

        if (!cartItemsJson) {
          return NextResponse.json({ error: 'No cart items found in session metadata' }, { status: 400 });
        }

        let cartItems;
        try {
          cartItems = JSON.parse(cartItemsJson);
        } catch {
          return NextResponse.json({ error: 'Failed to parse cart items from session metadata' }, { status: 400 });
        }

        if (!Array.isArray(cartItems) || cartItems.length === 0) {
          return NextResponse.json({ error: 'Cart items is empty or invalid' }, { status: 400 });
        }

        console.log(`Found ${cartItems.length} items in cart metadata`);

        // Map cart items to WooCommerce line items
        for (const cartItem of cartItems) {
          const lineItem: WooLineItem = {
            product_id: Number(cartItem.productId),
            quantity: cartItem.quantity
          };

          // Add variation if present
          if (cartItem.variantId) {
            lineItem.variation_id = Number(cartItem.variantId);
          }

          wooLineItems.push(lineItem);
          console.log(`Added product ${cartItem.productId} x${cartItem.quantity}`);
        }
      }

      if (wooLineItems.length === 0) {
        return NextResponse.json({ error: 'No valid products found' }, { status: 400 });
      }

    } catch (error) {
      console.error('Error processing order items:', error);
      return NextResponse.json({
        error: 'Failed to process order items',
        details: error instanceof Error ? error.message : 'Unknown error'
      }, { status: 500 });
    }

    // Get customer information if available
    const customerId = session.metadata?.woocommerce_customer_id;

    // Get shipping from payment_intent.shipping (where Stripe stores it)
    const shippingFromPI = session.payment_intent?.shipping;

    // Prepare order data
    const orderData: WooOrderData = {
      payment_method: 'stripe',
      payment_method_title: 'Credit Card (Stripe)',
      set_paid: true,
      status: 'processing',
      ...(customerId && { customer_id: Number(customerId) }),
      billing: {
        first_name: session.customer_details?.name?.split(' ')[0] || 'Customer',
        last_name: session.customer_details?.name?.split(' ').slice(1).join(' ') || '',
        address_1: session.customer_details?.address?.line1 || '',
        address_2: session.customer_details?.address?.line2 || '',
        city: session.customer_details?.address?.city || '',
        state: session.customer_details?.address?.state || '',
        postcode: session.customer_details?.address?.postal_code || '',
        country: session.customer_details?.address?.country || 'US',
        email: session.customer_details?.email || '',
        phone: session.customer_details?.phone || ''
      },
      shipping: shippingFromPI?.address ? {
        first_name: shippingFromPI.name?.split(' ')[0] || 'Customer',
        last_name: shippingFromPI.name?.split(' ').slice(1).join(' ') || '',
        address_1: shippingFromPI.address.line1 || '',
        address_2: shippingFromPI.address.line2 || '',
        city: shippingFromPI.address.city || '',
        state: shippingFromPI.address.state || '',
        postcode: shippingFromPI.address.postal_code || '',
        country: shippingFromPI.address.country || 'US'
      } : {},
      line_items: wooLineItems,
      total: (session.amount_total / 100).toFixed(2), // Convert from cents to dollars
      meta_data: [
        {
          key: '_stripe_session_id',
          value: session.id
        },
        {
          key: '_stripe_payment_intent_id',
          value: session.payment_intent?.id || session.payment_intent || ''
        }
      ]
    };

    // Create order in WooCommerce
    const response = await fetch(`${base}/wp-json/wc/v3/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64'),
      },
      body: JSON.stringify(orderData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Failed to create WooCommerce order:', errorText);
      return NextResponse.json({
        error: 'Failed to create order',
        details: errorText
      }, { status: 500 });
    }

    const wooOrder = await response.json();

    // Note: Cart is cleared by the frontend after successful payment
    console.log(`WooCommerce order created successfully: ${wooOrder.id}`);

    return NextResponse.json({
      success: true,
      order_id: wooOrder.id,
      order_number: wooOrder.number,
      order: wooOrder
    });

  } catch (error) {
    console.error('Error creating WooCommerce order:', error);
    return NextResponse.json({
      error: 'Server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}