"use client";
import { useState, useEffect, useCallback } from 'react';
import Fuse from 'fuse.js';

export interface SearchProduct {
  id: number;
  slug: string;
  name: string;
  description: string;
  price: string;
  regularPrice: string;
  salePrice: string;
  onSale: boolean;
  stockStatus: string;
  stockQuantity: number | null;
  imageUrl: string | null;
  categories: Array<{ id: number; name: string; slug: string }>;
  featured: boolean;
  sku: string;
}

interface SearchCache {
  products: SearchProduct[];
  timestamp: string;
}

const CACHE_KEY = 'product_search_cache';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Fuse.js configuration for fuzzy search
const fuseOptions: Fuse.IFuseOptions<SearchProduct> = {
  keys: [
    { name: 'name', weight: 3 },
    { name: 'sku', weight: 2 },
    { name: 'categories.name', weight: 1 },
  ],
  threshold: 0.2, // Much stricter - only close matches
  ignoreLocation: true,
  includeScore: true,
  minMatchCharLength: 3,
  distance: 50,
};

export function useProductSearch() {
  const [products, setProducts] = useState<SearchProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fuse, setFuse] = useState<Fuse<SearchProduct> | null>(null);

  // Load products from cache or fetch from API
  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Check sessionStorage first
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const cacheData: SearchCache = JSON.parse(cached);
        const cacheAge = Date.now() - new Date(cacheData.timestamp).getTime();

        if (cacheAge < CACHE_DURATION) {
          console.log('Using cached product data');
          setProducts(cacheData.products);
          setFuse(new Fuse(cacheData.products, fuseOptions));
          setIsLoading(false);
          return;
        }
      }

      // Fetch from API
      console.log('Fetching products from API...');
      const response = await fetch('/api/products/all');
      if (!response.ok) throw new Error('Failed to fetch products');

      const data = await response.json();

      // Cache in sessionStorage
      const cacheData: SearchCache = {
        products: data.products,
        timestamp: data.timestamp,
      };
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));

      setProducts(data.products);
      setFuse(new Fuse(data.products, fuseOptions));
    } catch (err) {
      console.error('Error loading products:', err);
      setError('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Search function
  const search = useCallback((query: string, filters?: {
    category?: string;
    inStock?: boolean;
    onSale?: boolean;
    minPrice?: number;
    maxPrice?: number;
  }) => {
    if (!fuse || !query.trim()) {
      return [];
    }

    // Perform fuzzy search
    let results = fuse.search(query).map(result => result.item);

    // Apply filters
    if (filters) {
      results = results.filter(product => {
        if (filters.category && !product.categories.some(c => c.slug === filters.category)) {
          return false;
        }
        if (filters.inStock && product.stockStatus !== 'instock') {
          return false;
        }
        if (filters.onSale !== undefined && product.onSale !== filters.onSale) {
          return false;
        }
        if (filters.minPrice !== undefined) {
          const price = parseFloat(product.price);
          if (price < filters.minPrice) return false;
        }
        if (filters.maxPrice !== undefined) {
          const price = parseFloat(product.price);
          if (price > filters.maxPrice) return false;
        }
        return true;
      });
    }

    return results;
  }, [fuse]);

  // Get all categories from products
  const getCategories = useCallback(() => {
    const categoriesMap = new Map<number, { id: number; name: string; slug: string }>();

    products.forEach(product => {
      product.categories.forEach(category => {
        if (!categoriesMap.has(category.id)) {
          categoriesMap.set(category.id, category);
        }
      });
    });

    return Array.from(categoriesMap.values());
  }, [products]);

  return {
    products,
    isLoading,
    error,
    loadProducts,
    search,
    getCategories,
    isReady: fuse !== null,
  };
}
