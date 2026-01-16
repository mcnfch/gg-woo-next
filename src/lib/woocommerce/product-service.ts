/**
 * High-level product data service
 * Combines multiple WooCommerce API calls for common use cases
 */

import {
  getProductBySlug,
  getProductById,
  getProductVariations,
  getRelatedProducts as fetchRelatedProducts,
  getAllProducts,
  getProducts,
  getCategories,
  getCategoryBySlug,
  getCategoryProducts,
} from './client';
import type { WooProduct, WooVariation, WooCategory } from './types';

// ============================================================================
// Product Detail Page (PDP) Data
// ============================================================================

export interface ProductWithVariations {
  product: WooProduct;
  variations: WooVariation[];
}

/**
 * Get a product with all its variations
 * Optimized for PDP rendering
 */
export async function getProductWithVariations(slug: string): Promise<ProductWithVariations | null> {
  const product = await getProductBySlug(slug);
  if (!product) return null;

  // Only fetch variations for variable products
  const variations = product.type === 'variable'
    ? await getProductVariations(product.id)
    : [];

  return { product, variations };
}

/**
 * Get all data needed for a PDP in parallel
 */
export interface PDPData {
  product: WooProduct;
  variations: WooVariation[];
  related: WooProduct[];
}

export async function getPDPData(slug: string): Promise<PDPData | null> {
  const product = await getProductBySlug(slug);
  if (!product) return null;

  // Fetch variations and related products in parallel
  const [variations, related] = await Promise.all([
    product.type === 'variable' ? getProductVariations(product.id) : Promise.resolve([]),
    fetchRelatedProducts(product.id, 4),
  ]);

  return { product, variations, related };
}

// ============================================================================
// Category Page Data
// ============================================================================

export interface CategoryPageData {
  category: WooCategory;
  products: WooProduct[];
  subcategories: WooCategory[];
}

/**
 * Get all data needed for a category page
 */
export async function getCategoryPageData(slug: string): Promise<CategoryPageData | null> {
  const category = await getCategoryBySlug(slug);
  if (!category) return null;

  // Fetch products and subcategories in parallel
  const [products, allCategories] = await Promise.all([
    getCategoryProducts(category.id),
    getCategories({ parent: category.id }),
  ]);

  const categories = allCategories.filter(cat => cat.slug !== 'uncategorized');

  return {
    category,
    products,
    subcategories: categories,
  };
}

// ============================================================================
// Shop Page Data
// ============================================================================

export interface ShopPageData {
  products: WooProduct[];
  categories: WooCategory[];
  totalProducts: number;
}

/**
 * Get all data needed for the shop page
 */
export async function getShopPageData(params: {
  page?: number;
  per_page?: number;
  orderby?: 'date' | 'price' | 'popularity' | 'rating' | 'title';
  order?: 'asc' | 'desc';
} = {}): Promise<ShopPageData> {
  const [products, allCategories] = await Promise.all([
    getProducts(params),
    getCategories({ hide_empty: true }),
  ]);

  const categories = allCategories.filter(cat => cat.slug !== 'uncategorized');

  return {
    products,
    categories,
    totalProducts: products.length, // For proper pagination, would need response headers
  };
}

/**
 * Get all products for the shop page (no pagination)
 */
export async function getAllShopProducts(): Promise<WooProduct[]> {
  return getAllProducts();
}

// ============================================================================
// Navigation Data
// ============================================================================

/**
 * Get categories for navigation menu
 * Returns top-level categories with their children
 */
export async function getNavCategories(): Promise<WooCategory[]> {
  const allCategories = await getCategories({
    hide_empty: true,
    orderby: 'name',
    order: 'asc',
  });

  // Return only parent categories (parent: 0) and exclude uncategorized
  return allCategories.filter(cat => cat.parent === 0 && cat.slug !== 'uncategorized');
}

/**
 * Get category tree (parent with children)
 */
export interface CategoryTree extends WooCategory {
  children: WooCategory[];
}

export async function getCategoryTree(): Promise<CategoryTree[]> {
  const allCategories = await getCategories({
    hide_empty: true,
    orderby: 'name',
    order: 'asc',
  });

  const parentCategories = allCategories.filter(cat => cat.parent === 0 && cat.slug !== 'uncategorized');

  return parentCategories.map(parent => ({
    ...parent,
    children: allCategories.filter(cat => cat.parent === parent.id),
  }));
}

// ============================================================================
// Search
// ============================================================================

/**
 * Search products by keyword
 */
export async function searchProducts(query: string, limit: number = 20): Promise<WooProduct[]> {
  // WooCommerce search endpoint
  const products = await getProducts({
    per_page: limit,
  });

  // Client-side filter since WooCommerce search param requires different endpoint
  const searchLower = query.toLowerCase();
  return products.filter(product =>
    product.name.toLowerCase().includes(searchLower) ||
    product.sku?.toLowerCase().includes(searchLower) ||
    product.short_description?.toLowerCase().includes(searchLower)
  );
}

// ============================================================================
// Featured / Sale Products
// ============================================================================

/**
 * Get featured products
 */
export async function getFeaturedProducts(limit: number = 8): Promise<WooProduct[]> {
  return getProducts({
    featured: true,
    per_page: limit,
  });
}

/**
 * Get products on sale
 */
export async function getSaleProducts(limit: number = 8): Promise<WooProduct[]> {
  return getProducts({
    on_sale: true,
    per_page: limit,
  });
}

// ============================================================================
// Related Products (uses cached client function)
// ============================================================================

export { fetchRelatedProducts as getRelatedProducts };

// ============================================================================
// Direct Product Access
// ============================================================================

export { getProductBySlug, getProductById, getProductVariations };
