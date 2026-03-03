'use client';
import { notFound } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import ProductImageCarousel from '@/components/ProductImageCarousel';
import VariantSelector from '@/components/VariantSelector';
import ProductCard from '@/components/commerce/ProductCard';
import BuyNowModal from '@/components/BuyNowModal';
import StarRating from '@/components/StarRating';
import { useCart } from '@/contexts/CartContext';

interface ProductImage {
  id: number;
  src: string;
  alt?: string;
}

interface ProductAttribute {
  id: number;
  name: string;
  options: string[];
  variation?: boolean;
}

interface Variation {
  id: number;
  sku?: string;
  image?: ProductImage;
  attributes: Array<{
    name: string;
    option: string;
  }>;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  stock_status: string;
}

interface Product {
  id: number;
  name: string;
  slug: string;
  type: string;
  sku?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  images?: ProductImage[];
  attributes?: ProductAttribute[];
  description?: string;
  average_rating?: string; // Woo sends as string (e.g., "4.3")
  rating_count?: number;
}

// Minimal shape for related products from Woo API
interface RelatedProduct {
  id: number;
  name: string;
  slug: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  stock_status?: string;
  images?: Array<{ id: number; src: string; alt?: string }>;
  type: string;
  average_rating?: string;
  rating_count?: number;
}

interface PDPClientProps {
  product: Product | null;
  variations: Variation[];
  related?: RelatedProduct[];
}

export default function PDPClient({
  product,
  variations,
  related = [],
}: PDPClientProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [combinedImages, setCombinedImages] = useState<ProductImage[]>([]);
  const [selectedVariation, setSelectedVariation] = useState<Variation | null>(null);
  type SectionId = 'description' | 'returns' | 'shipping';
  const [showDetails, setShowDetails] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [showBuyNow, setShowBuyNow] = useState(false);
  const [buyNowError, setBuyNowError] = useState<string | null>(null);

  const { addToCart, loading: cartLoading, error: cartError } = useCart();

  // Set base images (product images only) when product loads
  useEffect(() => {
    if (product) {
      setCombinedImages(product.images || []);
      setSelectedVariation(null);
    }
  }, [product]);

  if (!product) {
    notFound();
    return null;
  }

  // Ensure prices are always displayed with two decimal places
  const formatPrice = (value?: string | number | null) => {
    if (value === undefined || value === null || value === '') return '0.00';
    const n = typeof value === 'string' ? parseFloat(value) : value;
    if (Number.isNaN(n as number)) return '0.00';
    return (n as number).toFixed(2);
  };

  const toggleSection = (section: SectionId) => {
    setActiveSection(prev => (prev === section ? null : section));
  };

  const sections: Array<{ id: SectionId; title: string; content: ReactNode }> = [
    {
      id: 'description',
      title: 'Description',
      content: product.description ? (
        <div
          className="prose prose-sm max-w-none text-gray-700 dark:text-gray-300"
          dangerouslySetInnerHTML={{ __html: product.description }}
        />
      ) : (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Detailed product information will be available soon.
        </p>
      ),
    },
    {
      id: 'returns',
      title: '30-Day Returns: Store Credit',
      content: (
        <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
          <p>We offer a 30-day return policy for most items. Returns are eligible for store credit only.</p>
          <p>
            To be eligible for a return, your item must be unused and in the same condition that you received it. It must also be in the original packaging. To initiate a return, please contact our customer service team with your order number and reason for return.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Sale items are final sale and cannot be returned unless defective.</li>
            <li>Custom and personalized items cannot be returned.</li>
            <li>Shipping costs are non-refundable.</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping',
      content: (
        <div className="text-sm text-gray-700 dark:text-gray-300">
          <p>Enjoy free domestic shipping. Please allow up to 14 business days for delivery.</p>
        </div>
      ),
    },
  ];

  // Handle variant selection
  const handleVariantChange = (variation: Variation | null) => {
    if (!product) return;

    if (variation && variation.image && variation.image.src) {
      // Replace the main image temporarily with variant image
      const baseImages = product.images || [];
      const variantImages = [variation.image, ...baseImages];
      setCombinedImages(variantImages);
      setActiveImageIndex(0); // Show variant image first
    } else {
      // No variant selected or no variant image, show original product images
      setCombinedImages(product.images || []);
      setActiveImageIndex(0);
    }

    // Removed auto scroll-to-top to allow sticky gallery UX
    setSelectedVariation(variation);
  };

  // Add to cart handler
  const handleAddToCart = async () => {
    if (!product || !canPurchase) return;

    try {
      setIsAddingToCart(true);

      // Determine price and variant
      let price: string;
      let variantId: number | null = null;

      if (selectedVariation) {
        price = selectedVariation.sale_price || selectedVariation.price || selectedVariation.regular_price || '0';
        variantId = selectedVariation.id;
      } else {
        price = product.sale_price || product.price || product.regular_price || '0';
      }

      await addToCart(
        product.id,
        variantId,
        1,
        parseFloat(price)
      );

      // Success is handled by the slide-out opening
    } catch (error) {
      console.error('Failed to add to cart:', error);
    } finally {
      setIsAddingToCart(false);
    }
  };

  // Buy Now handler
  const handleBuyNow = () => {
    if (!product || !canPurchase) return;

    setBuyNowError(null);
    setShowBuyNow(true);
  };

  // Get current product selection for Buy Now
  const getBuyNowProduct = () => {
    if (!product || !canPurchase) return null;

    let price: string;
    let variantId: string | undefined = undefined;

    if (selectedVariation) {
      price = selectedVariation.sale_price || selectedVariation.price || selectedVariation.regular_price || '0';
      variantId = selectedVariation.id.toString();
    } else {
      price = product.sale_price || product.price || product.regular_price || '0';
    }

    return {
      productId: product.id.toString(),
      variantId,
      quantity: 1,
      unitPrice: price
    };
  };

  // Determine if a selection is required before purchasing
  const requiresSelection = ((product.attributes?.some(a => a.variation)) || variations.length > 0);
  const canPurchase = !requiresSelection || !!selectedVariation;
  const isLoading = isAddingToCart || cartLoading;

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <div className="max-w-6xl mx-auto">
        {/* Desktop and Tablet Layout */}
        <div className="hidden md:grid md:grid-cols-1 lg:grid-cols-2 md:gap-6 lg:gap-8 md:p-6 lg:p-8">
          {/* Left: Product Images - Sticky Gallery */}
          <div className="md:sticky md:top-4 lg:top-8 md:self-start md:max-h-[calc(100vh-2rem)] lg:max-h-[calc(100vh-4rem)] md:overflow-y-auto">
            <ProductImageCarousel
              images={combinedImages}
              productName={product.name}
              showSalesBadge={!!product.sale_price}
              activeIndex={activeImageIndex}
              onImageChange={setActiveImageIndex}
            />
          </div>

          {/* Right: Product Info */}
          <div className="space-y-6">
            {/* Product Name */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white leading-tight mb-3">
                {product.name}
              </h1>
              
              {/* Reviews (dynamic from Woo) */}
              {(product.average_rating !== undefined && product.average_rating !== null && parseFloat(product.average_rating) > 0) && (
                <div className="mb-4">
                  <StarRating
                    rating={product.average_rating}
                    ratingCount={product.rating_count}
                    showCount={true}
                    size={20}
                  />
                </div>
              )}
            </div>

            {/* Price */}
            <div className="space-y-2">
              {product.sale_price ? (
                <div className="flex items-center space-x-4">
                  <span className="text-4xl font-bold text-gray-900 dark:text-white">${formatPrice(product.sale_price)}</span>
                  <span className="text-2xl text-gray-500 line-through">${formatPrice(product.regular_price)}</span>
                </div>
              ) : (
                <span className="text-4xl font-bold text-gray-900 dark:text-white">${formatPrice(product.price || product.regular_price)}</span>
              )}
              <div className="text-gray-600 dark:text-gray-400">
                Low monthly payments available!
              </div>
            </div>

            {/* Variants */}
            {(((product.attributes?.length) ?? 0) > 0 || variations.length > 0) && (
              <VariantSelector
                attributes={product.attributes || []}
                variations={variations}
                onVariantChange={handleVariantChange}
                primaryImage={product.images?.[0]}
                productSku={product.sku}
              />
            )}

            {/* CTAs */}
            <div className="space-y-3 pt-4">
              <button
                onClick={handleBuyNow}
                disabled={!canPurchase || isLoading}
                className={`w-full text-white font-semibold py-4 px-6 rounded-lg transition-colors shadow-lg
                  ${canPurchase && !isLoading ? 'bg-red-500 hover:bg-red-600' : 'bg-red-400 opacity-50 cursor-not-allowed'}`}
                aria-disabled={!canPurchase || isLoading}
                title={!canPurchase ? 'Select options to enable Buy Now' : 'Buy Now'}
              >
                {isLoading ? 'Processing...' : 'Buy Now'}
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!canPurchase || isLoading}
                className={`w-full font-semibold py-4 px-6 rounded-lg transition-colors border
                  ${canPurchase && !isLoading
                    ? 'bg-green-500 hover:bg-green-600 text-white border-green-600'
                    : 'bg-gray-100 dark:bg-gray-700 opacity-50 cursor-not-allowed text-gray-900 dark:text-white border-gray-300 dark:border-gray-600'}`}
                aria-disabled={!canPurchase || isLoading}
                title={!canPurchase ? 'Select options to enable Add to Cart' : 'Add to Cart'}
              >
                {isAddingToCart ? 'Adding...' : 'Add to Cart'}
              </button>
              {!canPurchase && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Please select available options to enable purchase.
                </div>
              )}
              {cartError && (
                <div className="text-sm text-red-600 dark:text-red-400">
                  {cartError}
                </div>
              )}
              {buyNowError && (
                <div className="text-sm text-red-600 dark:text-red-400">
                  {buyNowError}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Mobile Layout */}
        <div className="md:hidden">
          {/* Hero Image Section - Sticky on mobile */}
          <div className="sticky top-0 z-50 bg-white dark:bg-gray-900 shadow-sm">
            <ProductImageCarousel
              images={combinedImages}
              productName={product.name}
              showSalesBadge={!!product.sale_price}
              activeIndex={activeImageIndex}
              onImageChange={setActiveImageIndex}
            />
          </div>

          {/* Mobile Product Info Section */}
          <div className="p-4 space-y-4">
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white leading-tight mb-2">
                {product.name}
              </p>
              {(product.average_rating !== undefined && product.average_rating !== null && parseFloat(product.average_rating) > 0) && (
                <div className="mb-3">
                  <StarRating
                    rating={product.average_rating}
                    ratingCount={product.rating_count}
                    showCount={true}
                    size={16}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              {product.sale_price ? (
                <div className="flex items-center space-x-3">
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">${formatPrice(product.sale_price)}</span>
                  <span className="text-xl text-gray-500 line-through">${formatPrice(product.regular_price)}</span>
                </div>
              ) : (
                <span className="text-3xl font-bold text-gray-900 dark:text-white">${formatPrice(product.price || product.regular_price)}</span>
              )}
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Low monthly payments available!
              </div>
            </div>

            {(((product.attributes?.length) ?? 0) > 0 || variations.length > 0) && (
              <VariantSelector
                attributes={product.attributes || []}
                variations={variations}
                onVariantChange={handleVariantChange}
                primaryImage={product.images?.[0]}
                productSku={product.sku}
              />
            )}

            {/* Benefits */}
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4">
              <p className="font-semibold text-gray-900 dark:text-white mb-3">Why You&apos;ll Love It</p>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start space-x-2">
                  <span className="text-green-500 mt-0.5">✓</span>
                  <span className="text-gray-700 dark:text-gray-300">Premium quality materials built to last</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-500 mt-0.5">✓</span>
                  <span className="text-gray-700 dark:text-gray-300">Perfect for festivals and everyday wear</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-green-500 mt-0.5">✓</span>
                  <span className="text-gray-700 dark:text-gray-300">Unique psychedelic design you won&apos;t find elsewhere</span>
                </li>
              </ul>
            </div>

          </div>
        </div>

        {/* Product Tabs Accordion - Shared for both layouts */}
        <div className="p-4 lg:p-8 pb-20 md:pb-8">
          <div className="max-w-4xl mx-auto">
            <div className="product-tabs mb-12 relative z-10">
              {sections.map((section, index) => (
                <div
                  key={section.id}
                  className={`border-t border-gray-200 dark:border-gray-700 ${
                    index === sections.length - 1 ? 'border-b' : ''
                  }`}
                >
                  <button
                    type="button"
                    className="w-full flex justify-between items-center py-4 text-left touch-manipulation"
                    aria-expanded={activeSection === section.id}
                    onClick={() => toggleSection(section.id)}
                  >
                    <h3 className="text-lg font-medium dark:text-white uppercase">
                      {section.title}
                    </h3>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transition-transform duration-200 text-gray-500 dark:text-gray-400 ${
                        activeSection === section.id ? 'rotate-180' : ''
                      }`}
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  {activeSection === section.id && (
                    <div className="pb-4">
                      {section.content}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Shared Benefits */}
        <div className="p-4 lg:p-8 bg-gray-50 dark:bg-gray-800/50">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">Product Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white mb-2">Premium Quality</p>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Made with the finest materials for lasting durability</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white mb-2">Festival Ready</p>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Perfect for festivals, raves, and special events</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
                  </svg>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white mb-2">Unique Design</p>
                <p className="text-gray-600 dark:text-gray-400 text-sm">One-of-a-kind psychedelic patterns you won&apos;t find elsewhere</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related && related.length > 0 && (
        <div className="p-4 lg:p-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Related Products</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.slice(0, 4).map((rp) => {
                const firstImage = rp.images && rp.images.length > 0 ? rp.images[0] : undefined;
                return (
                  <ProductCard
                    key={rp.id}
                    slug={rp.slug}
                    title={rp.name}
                    price={rp.price}
                    regularPrice={rp.regular_price}
                    salePrice={rp.sale_price}
                    stockStatus={rp.stock_status || 'instock'}
                    variationsCount={rp.type === 'variable' ? 1 : 0}
                    image={firstImage?.src}
                    alt={firstImage?.alt || rp.name}
                    averageRating={rp.average_rating}
                    ratingCount={rp.rating_count}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          onClick={() => setShowDetails(false)}
        >
          <div
            className="relative w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Product details"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <p className="text-lg font-semibold text-gray-900 dark:text-white">Product Details</p>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                aria-label="Close details"
              >
                X
              </button>
            </div>
            <div className="px-6 py-4">
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {sections.map((section) => (
                  <div key={section.id}>
                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className="w-full flex items-center justify-between py-4 text-left"
                    >
                      <span className="font-semibold text-gray-900 dark:text-white">{section.title}</span>
                      <span className="text-xl text-gray-500 dark:text-gray-400" aria-hidden>
                        {activeSection === section.id ? '−' : '+'}
                      </span>
                    </button>
                    {activeSection === section.id && (
                      <div className="pb-4">{section.content}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile floating CTAs */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-lg z-40">
        <div className="flex gap-3">
          <button
            onClick={handleBuyNow}
            disabled={!canPurchase || isLoading}
            className={`flex-1 font-semibold py-3 px-4 rounded-lg transition-colors
              ${canPurchase && !isLoading
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-red-400 opacity-50 cursor-not-allowed text-white'}`}
            aria-disabled={!canPurchase || isLoading}
          >
            Buy Now
          </button>
          <button
            onClick={handleAddToCart}
            disabled={!canPurchase || isLoading}
            className={`flex-1 font-semibold py-3 px-4 rounded-lg transition-colors border
              ${canPurchase && !isLoading
                ? 'bg-green-500 hover:bg-green-600 text-white border-green-600'
                : 'bg-gray-100 dark:bg-gray-700 opacity-50 cursor-not-allowed text-gray-900 dark:text-white border-gray-300 dark:border-gray-600'}`}
            aria-disabled={!canPurchase || isLoading}
          >
            {isAddingToCart ? 'Adding...' : 'Add to Cart'}
          </button>
        </div>
        {!canPurchase && (
          <div className="text-xs text-gray-600 dark:text-gray-400 text-center mt-2">
            Please select available options
          </div>
        )}
      </div>

      {/* Buy Now Modal */}
      <BuyNowModal
        isOpen={showBuyNow}
        onClose={() => setShowBuyNow(false)}
        product={getBuyNowProduct()}
        onError={setBuyNowError}
      />

    </div>
  );
}
