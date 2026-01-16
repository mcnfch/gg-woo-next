import stripe from '@/lib/stripe';
import Stripe from 'stripe';
import { validateCart, type CartItemToValidate } from '@/lib/cart/validation';
import { getProductById, getVariationById } from '@/lib/woocommerce';
import { getSessionCart } from '@/lib/session/cart';

interface CreateSessionParams {
    baseUrl: string;
    customerInfo?: {
        email?: string | null;
        first_name?: string;
        last_name?: string;
        billing?: unknown;
        shipping?: unknown;
        id?: number;
    } | null;
}

export async function createCheckoutSession({ baseUrl, customerInfo }: CreateSessionParams) {
    // 1. Get cart from session
    const sessionCart = await getSessionCart();

    if (sessionCart.items.length === 0) {
        throw new Error('Cart is empty');
    }

    // 2. Validate cart items against live WooCommerce data
    const itemsToValidate: CartItemToValidate[] = sessionCart.items.map(item => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        storedPrice: item.unitPrice,
    }));

    const validation = await validateCart(itemsToValidate);

    // Check for critical issues
    if (validation.itemsWithErrors.length > 0) {
        const errorItems = validation.itemsWithErrors.map(i => i.productName).join(', ');
        throw new Error(`Some items are no longer available: ${errorItems}`);
    }

    if (validation.itemsOutOfStock.length > 0) {
        const outOfStockItems = validation.itemsOutOfStock.map(i => i.productName).join(', ');
        throw new Error(`Some items are out of stock: ${outOfStockItems}`);
    }

    if (validation.itemsNotPurchasable.length > 0) {
        const notPurchasableItems = validation.itemsNotPurchasable.map(i => i.productName).join(', ');
        throw new Error(`Some items cannot be purchased: ${notPurchasableItems}`);
    }

    // Log price changes for monitoring (but allow checkout to proceed)
    if (validation.itemsWithPriceChanges.length > 0) {
        console.warn('Price changes detected during checkout:', {
            priceDifference: validation.priceDifference,
            items: validation.itemsWithPriceChanges.map(i => ({
                product: i.productName,
                storedPrice: i.storedPrice,
                currentPrice: i.currentPrice,
                difference: i.priceDifference,
            })),
        });
    }

    // 3. Enrich Items with WooCommerce data
    const enrichedItems = await Promise.all(
        sessionCart.items.map(async (item) => {
            const product = await getProductById(item.productId);

            let variation = null;
            if (item.variantId) {
                variation = await getVariationById(item.productId, item.variantId);
            }

            return { ...item, product, variation };
        })
    );

    // 4. Build Line Items using current WooCommerce prices
    const lineItems = enrichedItems.map((item) => {
        // Use validated current price from WooCommerce
        const validationResult = validation.allResults.find(
            r => r.productId === item.productId &&
                 r.variantId === item.variantId
        );

        const unitPrice = validationResult?.currentPrice ?? item.unitPrice;
        const productName = item.product?.name || `Product ${item.productId}`;
        const variationText = item.variation?.attributes
            ?.map(attr => `${attr.name}: ${attr.option}`)
            .join(', ');

        const displayName = variationText ? `${productName} - ${variationText}` : productName;
        const displayImage = item.variation?.image || item.product?.images?.[0];

        return {
            price_data: {
                currency: 'usd',
                product_data: {
                    name: displayName,
                    ...(displayImage && { images: [displayImage.src] })
                },
                unit_amount: Math.round(unitPrice * 100),
                tax_behavior: 'exclusive' as Stripe.Checkout.SessionCreateParams.LineItem.PriceData.TaxBehavior
            },
            quantity: item.quantity
        };
    });

    // 5. Store cart items in metadata for order creation
    const cartMetadata = sessionCart.items.map(item => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
    }));

    // 6. Prepare Stripe Config with stable idempotency key
    // Use cart session ID to prevent duplicate checkout sessions if user navigates back
    const idempotencyKey = `checkout-cart-${sessionCart.id}`;

    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
        ui_mode: 'embedded',
        line_items: lineItems,
        mode: 'payment',
        return_url: `${baseUrl}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
        shipping_address_collection: { allowed_countries: ['US'] },
        billing_address_collection: 'required',
        allow_promotion_codes: true,
        payment_intent_data: {
            statement_descriptor: 'Groovy Gallery LLC',
            statement_descriptor_suffix: 'GGD',
            metadata: {
                cart_items: JSON.stringify(cartMetadata),
                idempotency_key: idempotencyKey
            }
        },
        metadata: {
            cart_items: JSON.stringify(cartMetadata),
            idempotency_key: idempotencyKey
        }
    };

    // 7. Add WooCommerce customer ID if available
    if (customerInfo?.id) {
        sessionConfig.metadata = {
            ...sessionConfig.metadata,
            woocommerce_customer_id: customerInfo.id.toString()
        };
    }

    // 8. Create Session
    return await stripe.checkout.sessions.create(sessionConfig, { idempotencyKey });
}
