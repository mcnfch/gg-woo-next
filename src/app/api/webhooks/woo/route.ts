import { NextResponse } from 'next/server';
import crypto from 'crypto';
import {
    revalidateProduct,
    revalidateProductCategories,
    revalidateCategory,
    revalidateAll,
    CACHE_TAGS,
} from '@/lib/woocommerce';
import { revalidateTag } from 'next/cache';

interface WebhookProduct {
    id: number;
    slug?: string;
    categories?: { id: number; slug?: string }[];
}

interface WebhookCategory {
    id: number;
    slug?: string;
}

export async function POST(request: Request) {
    try {
        const bodyText = await request.text();
        const signature = request.headers.get('x-wc-webhook-signature');
        const topic = request.headers.get('x-wc-webhook-topic');
        const secret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;

        if (!secret) {
            console.error('WOOCOMMERCE_WEBHOOK_SECRET is not defined');
            return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
        }

        if (!signature) {
            return NextResponse.json({ error: 'Missing signature' }, { status: 401 });
        }

        // Verify signature
        const expectedSignature = crypto
            .createHmac('sha256', secret)
            .update(bodyText)
            .digest('base64');

        if (signature !== expectedSignature) {
            console.error('Invalid webhook signature');
            return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
        }

        const body = JSON.parse(bodyText);

        // Handle ping/test webhooks
        if (!body.id || topic === 'action.woocommerce_rest_api_heartbeat') {
            console.log('Webhook ping received');
            return NextResponse.json({ received: true });
        }

        console.log(`Webhook received: ${topic} for ID ${body.id}`);

        // Invalidate caches based on webhook topic
        switch (topic) {
            case 'product.created':
            case 'product.updated':
            case 'product.restored': {
                const product = body as WebhookProduct;
                revalidateProduct(product.id, product.slug);
                if (product.categories?.length) {
                    revalidateProductCategories(product.categories);
                }
                console.log(`Cache invalidated for product ${product.id} (${product.slug})`);
                break;
            }

            case 'product.deleted': {
                const product = body as WebhookProduct;
                revalidateTag(CACHE_TAGS.productById(product.id));
                if (product.slug) {
                    revalidateTag(CACHE_TAGS.product(product.slug));
                }
                revalidateTag(CACHE_TAGS.products());
                console.log(`Cache invalidated for deleted product ${product.id}`);
                break;
            }

            case 'product_cat.created':
            case 'product_cat.updated':
            case 'product_cat.restored': {
                const category = body as WebhookCategory;
                revalidateCategory(category.id, category.slug);
                console.log(`Cache invalidated for category ${category.id} (${category.slug})`);
                break;
            }

            case 'product_cat.deleted': {
                const category = body as WebhookCategory;
                revalidateTag(CACHE_TAGS.categoryById(category.id));
                if (category.slug) {
                    revalidateTag(CACHE_TAGS.category(category.slug));
                }
                revalidateTag(CACHE_TAGS.categories());
                console.log(`Cache invalidated for deleted category ${category.id}`);
                break;
            }

            default:
                // Unknown topic - invalidate everything as a safety measure
                console.log(`Unknown webhook topic: ${topic}, invalidating all caches`);
                revalidateAll();
        }

        return NextResponse.json({ received: true });
    } catch (error) {
        console.error('Webhook processing failed:', error);
        // Return 200 to prevent WooCommerce from retrying
        // Log the error for debugging but don't fail the webhook
        return NextResponse.json({ received: true, error: 'Processing failed but acknowledged' });
    }
}
