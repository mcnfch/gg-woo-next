'use client';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { SortValue } from '@/components/commerce/Sort';
import Link from 'next/link';
import Image from 'next/image';
import StarRating from '@/components/StarRating';

type VariationSummary = Record<string, unknown>;

interface Product {
  id: string;
  name: string;
  slug: string;
  price: string;
  regularPrice: string;
  salePrice: string;
  stockStatus: string;
  images: Array<{ src: string; alt?: string }>;
  variations: Array<VariationSummary>;
  averageRating?: string;
  ratingCount?: number;
  dateCreated?: string;
}

interface LazyProductGridProps {
  categorySlug: string;
  initialProducts?: Product[];
  sort?: SortValue;
  skipInitialCount?: number;
}

export default function LazyProductGrid({ categorySlug, initialProducts = [], sort = 'featured', skipInitialCount = 0 }: LazyProductGridProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [visibleProducts, setVisibleProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement>(null);
  const PRODUCTS_PER_BATCH = 12; // Show 12 products at a time

  const sortedProducts = useMemo(() => {
    const arr = [...products];
    switch (sort) {
      case 'price-asc':
        return arr.sort((a, b) => (parseFloat(a.price || '0') || 0) - (parseFloat(b.price || '0') || 0));
      case 'price-desc':
        return arr.sort((a, b) => (parseFloat(b.price || '0') || 0) - (parseFloat(a.price || '0') || 0));
      case 'newest':
        return arr.sort((a, b) => new Date(b.dateCreated || 0).getTime() - new Date(a.dateCreated || 0).getTime());
      case 'featured':
      default:
        return arr;
    }
  }, [products, sort]);

  useEffect(() => {
    // Load all products initially
    async function fetchAllProducts() {
      if (initialProducts.length > 0) {
        setProducts(initialProducts);
        // visibleProducts will be set by subsequent effect below
        setHasMore(initialProducts.length > PRODUCTS_PER_BATCH);
        return;
      }

      setLoading(true);
      try {
        // Use relative URL for client-side fetching to work with any domain
        const response = await fetch(`/api/categories/${categorySlug}/products`);
        
        if (response.ok) {
          const allProducts = await response.json();
          setProducts(allProducts);
          setHasMore(allProducts.length > PRODUCTS_PER_BATCH);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchAllProducts();
  }, [categorySlug, initialProducts]);

  const loadMoreProducts = useCallback(() => {
    const currentCount = visibleProducts.length;
    const nextBatch = sortedProducts.slice(currentCount, currentCount + PRODUCTS_PER_BATCH);
    
    if (nextBatch.length > 0) {
      setVisibleProducts(prev => [...prev, ...nextBatch]);
    }
    
    if (currentCount + nextBatch.length >= sortedProducts.length) {
      setHasMore(false);
    }
  }, [visibleProducts.length, sortedProducts]);

  // Reset visible products when products or sort changes
  // Skip server-rendered products on initial featured load
  useEffect(() => {
    const skip = sort === 'featured' ? skipInitialCount : 0;
    const sliced = sortedProducts.slice(skip, skip + PRODUCTS_PER_BATCH);
    setVisibleProducts(sliced);
    setHasMore(skip + sliced.length < sortedProducts.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, products]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          loadMoreProducts();
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loading, products, visibleProducts, loadMoreProducts]);

  if (loading && visibleProducts.length === 0) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden animate-pulse">
            <div className="aspect-square bg-gray-200 dark:bg-gray-700"></div>
            <div className="p-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (visibleProducts.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-xl font-medium text-black dark:text-white mb-2">No Products Found</p>
        <p className="text-gray-600 dark:text-gray-400">This category doesn&apos;t have any products yet.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {visibleProducts.map((product, index) => (
          <Link key={`${product.id}-${index}`} href={`/pdp/${product.slug}`} className="group cursor-pointer">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:scale-[1.03] h-[540px] flex flex-col">
              <div className="h-[300px] flex-shrink-0 bg-gray-100 dark:bg-gray-700 relative overflow-hidden">
                {product.images?.[0] ? (
                  <Image
                    src={product.images[0].src}
                    alt={product.images[0].alt || product.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover group-hover:scale-110 transition-transform duration-300"
                    priority={index < 4}
                    loading={index < 4 ? "eager" : "lazy"}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                    No Image
                  </div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-1 min-h-0">
                <p className="font-medium text-black dark:text-white line-clamp-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{product.name}</p>

                {/* Star rating between title and price */}
                {product.averageRating && parseFloat(product.averageRating) > 0 && (
                  <div className="mb-3">
                    <StarRating
                      rating={product.averageRating}
                      ratingCount={product.ratingCount}
                      showCount={true}
                      size={12}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between mb-3">
                  <div className="text-lg font-semibold text-black dark:text-white">
                    {product.salePrice ? (
                      <div className="flex items-center space-x-2">
                        <span className="text-red-600">${product.salePrice}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400 line-through">${product.regularPrice}</span>
                      </div>
                    ) : (
                      <span>${product.price || product.regularPrice || '0.00'}</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {product.stockStatus === 'instock' ? 'In Stock' : 'Out of Stock'}
                  </div>
                </div>
                {product.variations && product.variations.length > 0 && (
                  <div className="mb-3 text-xs text-gray-600 dark:text-gray-400">
                    {product.variations.length} variations available
                  </div>
                )}
                <div className="flex justify-end mt-auto">
                  <span className="text-purple-600 dark:text-purple-400 text-sm font-medium group-hover:underline">
                    Learn More →
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Loading indicator and intersection observer target */}
      {hasMore && (
        <div ref={observerTarget} className="mt-8 flex justify-center">
          <div className="text-gray-500 dark:text-gray-400">Loading more products...</div>
        </div>
      )}

      {/* Show total count */}
      <div className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
        Showing {visibleProducts.length} of {products.length} products
      </div>
    </div>
  );
}
