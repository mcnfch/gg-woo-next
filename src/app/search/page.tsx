"use client";
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useProductSearch, type SearchProduct } from '@/hooks/useProductSearch';
import ProductCard from '@/components/commerce/ProductCard';

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchPageContent />
    </Suspense>
  );
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || undefined;

  const { loadProducts, search, isLoading, isReady } = useProductSearch();
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [searchTime, setSearchTime] = useState(0);

  // Load products on mount
  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Search when query or filters change
  useEffect(() => {
    if (!isReady || !query.trim()) {
      setResults([]);
      return;
    }

    const startTime = performance.now();
    const searchResults = search(query, {
      category,
      inStock: true,
    });
    const endTime = performance.now();

    setResults(searchResults);
    setSearchTime(endTime - startTime);
  }, [query, category, search, isReady]);


  if (!query.trim()) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">Search Products</h1>
        <p className="text-gray-600 dark:text-gray-400">Enter a search query to get started</p>
      </div>
    );
  }

  if (isLoading) {
    return <SearchPageSkeleton />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-2 text-gray-900 dark:text-white">
          Search Results for "{query}"
        </h1>
        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <p>
            Found {results.length} {results.length === 1 ? 'product' : 'products'}
          </p>
          {searchTime > 0 && (
            <p className="text-gray-500 dark:text-gray-500">
              ({searchTime.toFixed(0)}ms)
            </p>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">No products found</h3>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Try adjusting your search terms or browse our categories
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {results.map((product) => (
            <ProductCard
              key={product.id}
              slug={product.slug}
              title={product.name}
              price={product.price}
              regularPrice={product.regularPrice}
              salePrice={product.salePrice}
              stockStatus={product.stockStatus}
              image={product.imageUrl || undefined}
              alt={product.name}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchPageSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mb-2 animate-pulse"></div>
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32 animate-pulse"></div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="bg-gray-200 dark:bg-gray-700 rounded-lg h-80 animate-pulse"></div>
        ))}
      </div>
    </div>
  );
}
