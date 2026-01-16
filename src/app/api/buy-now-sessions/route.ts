import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe';
import { getBaseUrl } from '@/lib/utils';
import { getProductById, getVariationById } from '@/lib/woocommerce';

interface BuyNowRequest {
  productId: string;
  variantId?: string;
  quantity: number;
  unitPrice: string;
}

export async function POST(request: NextRequest) {
  try {
    const baseUrl = getBaseUrl(request);
    const body: BuyNowRequest = await request.json();

    const { productId, variantId, quantity, unitPrice } = body;

    if (!productId || !quantity || !unitPrice) {
      return NextResponse.json(
        { error: 'Missing required fields: productId, quantity, unitPrice' },
        { status: 400 }
      );
    }

    // Fetch product data to enrich the checkout session
    const product = await getProductById(Number(productId));

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    let variation = null;
    if (variantId) {
      variation = await getVariationById(Number(productId), Number(variantId));
    }

    // Create line item for Stripe
    const unitPriceNumber = Number(unitPrice);
    const productName = product.name || `Product ${productId}`;
    const variationText = variation?.attributes
      ?.map(attr => `${attr.name}: ${attr.option}`)
      .join(', ');

    const displayName = variationText ? `${productName} - ${variationText}` : productName;
    const displayImage = variation?.image || product.images?.[0];

    const lineItem = {
      price_data: {
        currency: 'usd',
        product_data: {
          name: displayName,
          ...(displayImage && { images: [displayImage.src] })
        },
        unit_amount: Math.round(unitPriceNumber * 100), // Convert to cents
        tax_behavior: 'exclusive' as const
      },
      quantity: quantity
    };

    // Create idempotency key for this buy now session
    // Include timestamp to allow new sessions for same product
    const idempotencyKey = `buy-now-${productId}-${variantId || 'no-variant'}-${quantity}-${Date.now()}`;

    // Create Stripe checkout session for buy now
    const session = await stripe.checkout.sessions.create({
      ui_mode: 'embedded',
      line_items: [lineItem],
      mode: 'payment',
      return_url: `${baseUrl}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
      shipping_address_collection: {
        allowed_countries: ['US']
      },
      billing_address_collection: 'required',
      allow_promotion_codes: true,
      payment_intent_data: {
        statement_descriptor: 'Groovy Gallery LLC',
        statement_descriptor_suffix: 'GGD',
        metadata: {
          buy_now: 'true',
          product_id: productId,
          variant_id: variantId || '',
          quantity: quantity.toString(),
          unit_price: unitPrice,
          idempotency_key: idempotencyKey
        }
      },
      metadata: {
        buy_now: 'true',
        product_id: productId,
        variant_id: variantId || '',
        quantity: quantity.toString(),
        unit_price: unitPrice,
        idempotency_key: idempotencyKey
      }
    }, {
      idempotencyKey: idempotencyKey
    });

    return NextResponse.json({ clientSecret: session.client_secret });
  } catch (error) {
    console.error('Buy now session creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create buy now session' },
      { status: 500 }
    );
  }
}