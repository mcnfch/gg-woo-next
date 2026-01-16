/**
 * Cart validation service
 * Validates cart items against live WooCommerce data at checkout
 * Ensures prices are current and items are in stock
 */

import {
  getProductForValidation,
  getVariationForValidation,
} from '@/lib/woocommerce';
import type { WooProduct, WooVariation } from '@/lib/woocommerce';

export interface CartItemToValidate {
  productId: number;
  variantId: number | null;
  quantity: number;
  storedPrice: number;
}

export interface ValidationResult {
  productId: number;
  variantId: number | null;
  valid: boolean;
  currentPrice: number | null;
  storedPrice: number;
  priceChanged: boolean;
  priceDifference: number;
  inStock: boolean;
  stockQuantity: number | null;
  stockStatus: string;
  purchasable: boolean;
  productName: string;
  productSlug: string;
  variationAttributes?: { name: string; option: string }[];
  image?: { src: string; alt: string };
  error?: string;
}

export interface CartValidationSummary {
  valid: boolean;
  totalStoredPrice: number;
  totalCurrentPrice: number;
  priceDifference: number;
  itemsWithPriceChanges: ValidationResult[];
  itemsOutOfStock: ValidationResult[];
  itemsNotPurchasable: ValidationResult[];
  itemsWithErrors: ValidationResult[];
  validItems: ValidationResult[];
  allResults: ValidationResult[];
}

/**
 * Validate a single cart item against live WooCommerce data
 */
export async function validateCartItem(item: CartItemToValidate): Promise<ValidationResult> {
  const { productId, variantId, storedPrice } = item;

  try {
    // Fetch fresh product data (bypasses cache)
    const product = await getProductForValidation(productId);

    if (!product) {
      return {
        productId,
        variantId,
        valid: false,
        currentPrice: null,
        storedPrice,
        priceChanged: false,
        priceDifference: 0,
        inStock: false,
        stockQuantity: null,
        stockStatus: 'unknown',
        purchasable: false,
        productName: 'Unknown Product',
        productSlug: '',
        error: 'Product not found or no longer available',
      };
    }

    // For variable products with a variant, fetch variation data
    if (variantId && product.type === 'variable') {
      const variation = await getVariationForValidation(productId, variantId);

      if (!variation) {
        return {
          productId,
          variantId,
          valid: false,
          currentPrice: null,
          storedPrice,
          priceChanged: false,
          priceDifference: 0,
          inStock: false,
          stockQuantity: null,
          stockStatus: 'unknown',
          purchasable: false,
          productName: product.name,
          productSlug: product.slug,
          error: 'Variation not found or no longer available',
        };
      }

      return validateVariation(product, variation, storedPrice);
    }

    // Simple product validation
    return validateSimpleProduct(product, storedPrice);
  } catch (error) {
    console.error(`Error validating cart item (product: ${productId}, variant: ${variantId}):`, error);
    return {
      productId,
      variantId,
      valid: false,
      currentPrice: null,
      storedPrice,
      priceChanged: false,
      priceDifference: 0,
      inStock: false,
      stockQuantity: null,
      stockStatus: 'error',
      purchasable: false,
      productName: 'Unknown',
      productSlug: '',
      error: 'Failed to validate item',
    };
  }
}

function validateSimpleProduct(product: WooProduct, storedPrice: number): ValidationResult {
  const currentPrice = parseFloat(product.price) || 0;
  const priceChanged = Math.abs(currentPrice - storedPrice) > 0.01;
  const inStock = product.stock_status === 'instock';

  return {
    productId: product.id,
    variantId: null,
    valid: inStock && product.purchasable && !priceChanged,
    currentPrice,
    storedPrice,
    priceChanged,
    priceDifference: currentPrice - storedPrice,
    inStock,
    stockQuantity: product.stock_quantity,
    stockStatus: product.stock_status,
    purchasable: product.purchasable,
    productName: product.name,
    productSlug: product.slug,
    image: product.images?.[0] ? {
      src: product.images[0].src,
      alt: product.images[0].alt || product.name,
    } : undefined,
  };
}

function validateVariation(product: WooProduct, variation: WooVariation, storedPrice: number): ValidationResult {
  const currentPrice = parseFloat(variation.price) || 0;
  const priceChanged = Math.abs(currentPrice - storedPrice) > 0.01;
  const inStock = variation.stock_status === 'instock';

  return {
    productId: product.id,
    variantId: variation.id,
    valid: inStock && variation.purchasable && !priceChanged,
    currentPrice,
    storedPrice,
    priceChanged,
    priceDifference: currentPrice - storedPrice,
    inStock,
    stockQuantity: variation.stock_quantity,
    stockStatus: variation.stock_status,
    purchasable: variation.purchasable,
    productName: product.name,
    productSlug: product.slug,
    variationAttributes: variation.attributes,
    image: variation.image ? {
      src: variation.image.src,
      alt: variation.image.alt || product.name,
    } : product.images?.[0] ? {
      src: product.images[0].src,
      alt: product.images[0].alt || product.name,
    } : undefined,
  };
}

/**
 * Validate all cart items
 * Returns a summary with detailed results for each item
 */
export async function validateCart(items: CartItemToValidate[]): Promise<CartValidationSummary> {
  const results = await Promise.all(items.map(validateCartItem));

  const validItems = results.filter(r => r.valid);
  const itemsWithPriceChanges = results.filter(r => r.priceChanged && !r.error);
  const itemsOutOfStock = results.filter(r => !r.inStock && !r.error);
  const itemsNotPurchasable = results.filter(r => !r.purchasable && r.inStock && !r.error);
  const itemsWithErrors = results.filter(r => r.error);

  const totalStoredPrice = results.reduce((sum, r) => sum + r.storedPrice, 0);
  const totalCurrentPrice = results
    .filter(r => r.currentPrice !== null)
    .reduce((sum, r) => sum + (r.currentPrice || 0), 0);

  return {
    valid: validItems.length === results.length,
    totalStoredPrice,
    totalCurrentPrice,
    priceDifference: totalCurrentPrice - totalStoredPrice,
    itemsWithPriceChanges,
    itemsOutOfStock,
    itemsNotPurchasable,
    itemsWithErrors,
    validItems,
    allResults: results,
  };
}

/**
 * Get enriched product data for cart display
 * Uses cached WooCommerce data (not validation endpoint)
 */
export async function getProductDataForCart(productId: number, variantId: number | null): Promise<{
  name: string;
  slug: string;
  price: string;
  image?: { src: string; alt: string };
  attributes?: { name: string; option: string }[];
} | null> {
  // Import cached functions
  const { getProductById, getVariationById } = await import('@/lib/woocommerce');

  const product = await getProductById(productId);
  if (!product) return null;

  if (variantId) {
    const variation = await getVariationById(productId, variantId);
    if (variation) {
      return {
        name: product.name,
        slug: product.slug,
        price: variation.price,
        image: variation.image ? {
          src: variation.image.src,
          alt: variation.image.alt || product.name,
        } : product.images?.[0] ? {
          src: product.images[0].src,
          alt: product.images[0].alt || product.name,
        } : undefined,
        attributes: variation.attributes,
      };
    }
  }

  return {
    name: product.name,
    slug: product.slug,
    price: product.price,
    image: product.images?.[0] ? {
      src: product.images[0].src,
      alt: product.images[0].alt || product.name,
    } : undefined,
  };
}
