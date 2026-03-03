/**
 * Cached WooCommerce REST API client
 * Uses Next.js unstable_cache for server-side caching with tag-based invalidation
 */

import { CACHE_TTL, CACHE_TAGS } from './cache';
import type {
  WooProduct,
  WooVariation,
  WooCategory,
  WooCustomer,
  WooOrder
} from './types';

// Configuration
interface WooConfig {
  url: string;
  key: string;
  secret: string;
}

function getConfig(): WooConfig {
  const url = process.env.WOOCOMMERCE_URL || process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
  const key = process.env.WOOCOMMERCE_KEY || process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
  const secret = process.env.WOOCOMMERCE_SECRET || process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

  if (!url || !key || !secret) {
    throw new Error('WooCommerce configuration missing. Check your environment variables.');
  }

  return { url, key, secret };
}

function createAuthHeader(key: string, secret: string): string {
  return `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;
}

// Base fetch function (uncached)
// Basic Auth over HTTPS
async function wooFetch<T>(
  endpoint: string,
  options: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {}
): Promise<T> {
  const config = getConfig();
  
  // Base URL
  const baseUrl = config.url.replace(/\/$/, '');
  const endpointPath = endpoint.split('?')[0];
  
  // Build URL with query parameters
  const searchParams = new URLSearchParams();
  if (endpoint.includes('?')) {
    const existingParams = new URLSearchParams(endpoint.split('?')[1]);
    existingParams.forEach((value, key) => {
      searchParams.set(key, value);
    });
  }
  
  const queryString = searchParams.toString();
  const url = `${baseUrl}/wp-json/wc/v3/${endpointPath}${queryString ? '?' + queryString : ''}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Authorization': createAuthHeader(config.key, config.secret),
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`WooCommerce API Error (${response.status}):`, {
      endpoint,
      status: response.status,
      body: errorText.slice(0, 500),
    });

    if (response.status === 401) {
      throw new Error(`WooCommerce API Unauthorized (401): Check permissions for key ${config.key}. URL: ${url.replace(config.secret, '***')}`);
    }

    throw new Error(`WooCommerce API request failed: ${response.status}`);
  }

  return response.json();
}

// ============================================================================
// PRODUCTS - Cached
// ============================================================================

/**
 * Get a single product by slug (cached)
 */
export async function getProductBySlug(slug: string): Promise<WooProduct | null> {
  const products = await wooFetch<WooProduct[]>(`products?slug=${encodeURIComponent(slug)}&status=publish`, {
    next: {
      revalidate: CACHE_TTL.PRODUCT,
      tags: [CACHE_TAGS.product(slug), CACHE_TAGS.products()],
    },
  });
  return products[0] || null;
}

/**
 * Get a single product by ID (cached)
 */
export async function getProductById(id: number): Promise<WooProduct | null> {
  try {
    const product = await wooFetch<WooProduct>(`products/${id}`, {
      next: {
        revalidate: CACHE_TTL.PRODUCT,
        tags: [CACHE_TAGS.productById(id), CACHE_TAGS.products()],
      },
    });
    return product.status === 'publish' ? product : null;
  } catch {
    return null;
  }
}

/**
 * Get all products with pagination (cached)
 */
export async function getProducts(params: {
  page?: number;
  per_page?: number;
  category?: number;
  orderby?: 'date' | 'price' | 'popularity' | 'rating' | 'title' | 'menu_order';
  order?: 'asc' | 'desc';
  featured?: boolean;
  on_sale?: boolean;
  stock_status?: 'instock' | 'outofstock' | 'onbackorder';
} = {}): Promise<WooProduct[]> {
  const searchParams = new URLSearchParams({
    status: 'publish',
    per_page: (params.per_page || 100).toString(),
    page: (params.page || 1).toString(),
  });

  if (params.category) searchParams.set('category', params.category.toString());
  if (params.orderby) searchParams.set('orderby', params.orderby);
  if (params.order) searchParams.set('order', params.order);
  if (params.featured) searchParams.set('featured', 'true');
  if (params.on_sale) searchParams.set('on_sale', 'true');
  if (params.stock_status) searchParams.set('stock_status', params.stock_status);

  return wooFetch<WooProduct[]>(`products?${searchParams.toString()}`, {
    next: {
      revalidate: CACHE_TTL.PRODUCTS_LIST,
      tags: [CACHE_TAGS.products()],
    },
  });
}

/**
 * Get all products (no pagination limit) - use with caution
 */
export async function getAllProducts(): Promise<WooProduct[]> {
  const allProducts: WooProduct[] = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const products = await wooFetch<WooProduct[]>(
      `products?status=publish&per_page=${perPage}&page=${page}`,
      {
        next: {
          revalidate: CACHE_TTL.PRODUCTS_LIST,
          tags: [CACHE_TAGS.products()],
        },
      }
    );

    allProducts.push(...products);

    if (products.length < perPage) break;
    page++;

    // Safety limit
    if (page > 50) {
      console.warn('getAllProducts: Hit 50 page limit');
      break;
    }
  }

  return allProducts;
}

// ============================================================================
// VARIATIONS - Cached
// ============================================================================

/**
 * Get all variations for a product (cached)
 */
export async function getProductVariations(productId: number): Promise<WooVariation[]> {
  const variations: WooVariation[] = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const batch = await wooFetch<WooVariation[]>(
      `products/${productId}/variations?per_page=${perPage}&page=${page}`,
      {
        next: {
          revalidate: CACHE_TTL.VARIATIONS,
          tags: [CACHE_TAGS.productVariations(productId), 'variations'],
        },
      }
    );

    variations.push(...batch);

    if (batch.length < perPage) break;
    page++;

    if (page > 10) break; // Safety limit
  }

  return variations;
}

/**
 * Get a single variation by ID (cached)
 */
export async function getVariationById(productId: number, variationId: number): Promise<WooVariation | null> {
  try {
    return await wooFetch<WooVariation>(`products/${productId}/variations/${variationId}`, {
      next: {
        revalidate: CACHE_TTL.VARIATIONS,
        tags: [CACHE_TAGS.productVariations(productId), 'variations'],
      },
    });
  } catch {
    return null;
  }
}

// ============================================================================
// CATEGORIES - Cached
// ============================================================================

/**
 * Get a single category by slug (cached)
 */
export async function getCategoryBySlug(slug: string): Promise<WooCategory | null> {
  const categories = await wooFetch<WooCategory[]>(`products/categories?slug=${encodeURIComponent(slug)}`, {
    next: {
      revalidate: CACHE_TTL.CATEGORY,
      tags: [CACHE_TAGS.category(slug), CACHE_TAGS.categories()],
    },
  });
  return categories[0] || null;
}

/**
 * Get a single category by ID (cached)
 */
export async function getCategoryById(id: number): Promise<WooCategory | null> {
  try {
    return await wooFetch<WooCategory>(`products/categories/${id}`, {
      next: {
        revalidate: CACHE_TTL.CATEGORY,
        tags: [CACHE_TAGS.categoryById(id), CACHE_TAGS.categories()],
      },
    });
  } catch {
    return null;
  }
}

/**
 * Get all categories (cached)
 */
export async function getCategories(params: {
  parent?: number;
  hide_empty?: boolean;
  orderby?: 'id' | 'include' | 'name' | 'slug' | 'term_group' | 'description' | 'count';
  order?: 'asc' | 'desc';
} = {}): Promise<WooCategory[]> {
  const searchParams = new URLSearchParams({
    per_page: '100',
  });

  if (params.parent !== undefined) searchParams.set('parent', params.parent.toString());
  if (params.hide_empty !== undefined) searchParams.set('hide_empty', params.hide_empty.toString());
  if (params.orderby) searchParams.set('orderby', params.orderby);
  if (params.order) searchParams.set('order', params.order);

  return wooFetch<WooCategory[]>(`products/categories?${searchParams.toString()}`, {
    next: {
      revalidate: 0, // TEMP: disabled cache for debugging
      tags: [CACHE_TAGS.categories()],
    },
  });
}

/**
 * Get products in a category (cached)
 */
export async function getCategoryProducts(categoryId: number, params: {
  page?: number;
  per_page?: number;
  orderby?: 'date' | 'price' | 'popularity' | 'rating' | 'title' | 'menu_order';
  order?: 'asc' | 'desc';
} = {}): Promise<WooProduct[]> {
  const searchParams = new URLSearchParams({
    status: 'publish',
    category: categoryId.toString(),
    per_page: (params.per_page || 100).toString(),
    page: (params.page || 1).toString(),
  });

  if (params.orderby) searchParams.set('orderby', params.orderby);
  if (params.order) searchParams.set('order', params.order);

  return wooFetch<WooProduct[]>(`products?${searchParams.toString()}`, {
    next: {
      revalidate: CACHE_TTL.PRODUCTS_LIST,
      tags: [CACHE_TAGS.categoryProducts(categoryId), CACHE_TAGS.products()],
    },
  });
}

// ============================================================================
// RELATED PRODUCTS - Cached (longer TTL)
// ============================================================================

/**
 * Get related products for a product (cached with longer TTL)
 */
export async function getRelatedProducts(productId: number, limit: number = 4): Promise<WooProduct[]> {
  // First get the product to find related IDs
  const product = await getProductById(productId);
  if (!product || !product.related_ids?.length) {
    return [];
  }

  const relatedIds = product.related_ids.slice(0, limit);
  const products = await Promise.all(
    relatedIds.map(id => getProductById(id))
  );

  return products.filter((p): p is WooProduct => p !== null);
}

// ============================================================================
// UNCACHED - For real-time data (orders, customers, cart validation)
// ============================================================================

/**
 * Get customer by ID (uncached - always fresh)
 */
export async function getCustomer(customerId: number): Promise<WooCustomer> {
  return wooFetch<WooCustomer>(`customers/${customerId}`);
}

/**
 * Get orders for a customer (uncached - always fresh)
 */
export async function getCustomerOrders(customerId: number, params: {
  per_page?: number;
  page?: number;
  orderby?: 'date' | 'id';
  order?: 'asc' | 'desc';
} = {}): Promise<WooOrder[]> {
  const searchParams = new URLSearchParams({
    customer: customerId.toString(),
    per_page: (params.per_page || 20).toString(),
    page: (params.page || 1).toString(),
    orderby: params.orderby || 'date',
    order: params.order || 'desc',
  });

  return wooFetch<WooOrder[]>(`orders?${searchParams.toString()}`);
}

/**
 * Update customer data (uncached write operation)
 */
export async function updateCustomer(customerId: number, data: Record<string, unknown>): Promise<WooCustomer> {
  return wooFetch<WooCustomer>(`customers/${customerId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * Create an order (uncached write operation)
 */
export async function createOrder(data: Record<string, unknown>): Promise<WooOrder> {
  return wooFetch<WooOrder>('orders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * Get fresh product data for validation (bypasses cache)
 * Used at checkout to verify prices are current
 */
export async function getProductForValidation(productId: number): Promise<WooProduct | null> {
  try {
    const product = await wooFetch<WooProduct>(`products/${productId}`);
    return product.status === 'publish' ? product : null;
  } catch {
    return null;
  }
}

/**
 * Get fresh variation data for validation (bypasses cache)
 * Used at checkout to verify prices are current
 */
export async function getVariationForValidation(
  productId: number,
  variationId: number
): Promise<WooVariation | null> {
  try {
    return await wooFetch<WooVariation>(`products/${productId}/variations/${variationId}`);
  } catch {
    return null;
  }
}
