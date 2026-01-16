/**
 * WooCommerce API - Centralized exports
 */

// Types
export type {
  WooProduct,
  WooVariation,
  WooCategory,
  WooImage,
  WooAttribute,
  WooProductCategory,
  WooVariationAttribute,
  WooDimensions,
  WooOrder,
  WooCustomer,
  WooAddress,
  WooLineItem,
} from './types';

// Cache utilities
export {
  CACHE_TTL,
  CACHE_TAGS,
  revalidateProduct,
  revalidateProductCategories,
  revalidateCategory,
  revalidateAll,
} from './cache';

// Low-level cached client
export {
  // Products (cached)
  getProductBySlug,
  getProductById,
  getProducts,
  getAllProducts,
  // Variations (cached)
  getProductVariations,
  getVariationById,
  // Categories (cached)
  getCategoryBySlug,
  getCategoryById,
  getCategories,
  getCategoryProducts,
  // Related (cached with longer TTL)
  getRelatedProducts,
  // Uncached (real-time data)
  getCustomer,
  getCustomerOrders,
  updateCustomer,
  createOrder,
  // Validation (bypasses cache)
  getProductForValidation,
  getVariationForValidation,
} from './client';

// High-level service functions
export {
  // PDP
  getProductWithVariations,
  getPDPData,
  // Category
  getCategoryPageData,
  // Shop
  getShopPageData,
  getAllShopProducts,
  // Navigation
  getNavCategories,
  getCategoryTree,
  // Search
  searchProducts,
  // Featured
  getFeaturedProducts,
  getSaleProducts,
} from './product-service';

export type {
  ProductWithVariations,
  PDPData,
  CategoryPageData,
  ShopPageData,
  CategoryTree,
} from './product-service';
