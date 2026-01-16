/**
 * Cache tag strategy and revalidation utilities for WooCommerce data
 */

import { revalidateTag } from 'next/cache';

// Cache TTLs in seconds (optimized for performance)
export const CACHE_TTL = {
  PRODUCT: 1800,          // 30 minutes (increased from 5 min)
  PRODUCTS_LIST: 900,     // 15 minutes (increased from 5 min)
  CATEGORY: 3600,         // 1 hour (increased from 5 min)
  CATEGORIES_LIST: 3600,  // 1 hour (increased from 5 min)
  VARIATIONS: 1800,       // 30 minutes (increased from 5 min)
  RELATED: 7200,          // 2 hours (increased from 1 hour)
} as const;

// Cache tag generators
export const CACHE_TAGS = {
  product: (slug: string) => `product-${slug}`,
  productById: (id: number) => `product-id-${id}`,
  productVariations: (productId: number) => `product-variations-${productId}`,
  category: (slug: string) => `category-${slug}`,
  categoryById: (id: number) => `category-id-${id}`,
  categoryProducts: (categoryId: number) => `category-products-${categoryId}`,
  categories: () => 'categories',
  products: () => 'products',
  relatedProducts: (productId: number) => `related-products-${productId}`,
} as const;

/**
 * Revalidate a single product by ID
 * Called when WooCommerce sends product.updated webhook
 */
export function revalidateProduct(productId: number, slug?: string) {
  revalidateTag(CACHE_TAGS.productById(productId));
  if (slug) {
    revalidateTag(CACHE_TAGS.product(slug));
  }
  revalidateTag(CACHE_TAGS.productVariations(productId));
  revalidateTag(CACHE_TAGS.relatedProducts(productId));
  revalidateTag(CACHE_TAGS.products());
}

/**
 * Revalidate category caches when a product changes
 * Called with the categories array from the product webhook
 */
export function revalidateProductCategories(categories: { id: number; slug?: string }[]) {
  for (const cat of categories) {
    revalidateTag(CACHE_TAGS.categoryProducts(cat.id));
    if (cat.slug) {
      revalidateTag(CACHE_TAGS.category(cat.slug));
    }
    revalidateTag(CACHE_TAGS.categoryById(cat.id));
  }
}

/**
 * Revalidate a single category
 * Called when WooCommerce sends category.updated webhook
 */
export function revalidateCategory(categoryId: number, slug?: string) {
  revalidateTag(CACHE_TAGS.categoryById(categoryId));
  if (slug) {
    revalidateTag(CACHE_TAGS.category(slug));
  }
  revalidateTag(CACHE_TAGS.categoryProducts(categoryId));
  revalidateTag(CACHE_TAGS.categories());
}

/**
 * Revalidate all product and category caches
 * Use sparingly - prefer targeted revalidation
 */
export function revalidateAll() {
  revalidateTag(CACHE_TAGS.products());
  revalidateTag(CACHE_TAGS.categories());
}

/**
 * Build cache tags for a product fetch
 */
export function getProductCacheTags(identifier: string | number): string[] {
  if (typeof identifier === 'number') {
    return [CACHE_TAGS.productById(identifier)];
  }
  return [CACHE_TAGS.product(identifier)];
}
