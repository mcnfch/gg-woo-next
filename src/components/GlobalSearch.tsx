"use client";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useProductSearch, type SearchProduct } from "@/hooks/useProductSearch";
import Image from "next/image";

export default function GlobalSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<SearchProduct[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { loadProducts, search, isLoading, isReady } = useProductSearch();

  // Load products when component mounts (user clicked magnifying glass)
  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Close dropdown when navigating to a new page
  useEffect(() => {
    setShowSuggestions(false);
    setQ("");
  }, [pathname]);

  // Search as user types
  useEffect(() => {
    if (q.trim().length < 2 || !isReady) {
      setSuggestions([]);
      return;
    }

    const results = search(q, { inStock: true });
    setSuggestions(results); // Show ALL results
  }, [q, search, isReady]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (slug: string) => {
    setShowSuggestions(false);
    setQ(""); // Clear search input
    router.push(`/pdp/${slug}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <div className="relative flex-1">
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          disabled={isLoading}
          className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
          placeholder={isLoading ? "Loading products..." : "Search products..."}
          autoFocus
        />

        {/* Loading indicator */}
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        )}

        {/* Autocomplete suggestions */}
        {showSuggestions && suggestions.length > 0 && !isLoading && (
          <div className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-96 overflow-y-auto">
            {suggestions.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => handleSuggestionClick(product.slug)}
                className="w-full text-left px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 first:rounded-t-lg last:rounded-b-lg flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
              >
                {product.imageUrl && (
                  <div className="flex-shrink-0 w-12 h-12 relative rounded overflow-hidden bg-gray-100">
                    <Image
                      src={product.imageUrl}
                      alt={product.name}
                      fill
                      className="object-cover"
                      sizes="48px"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                    {product.name}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    ${product.price}
                    {product.onSale && product.salePrice && (
                      <span className="ml-2 text-red-600 dark:text-red-400">
                        On Sale!
                      </span>
                    )}
                  </div>
                </div>
                {product.stockStatus !== 'instock' && (
                  <span className="text-xs text-red-500 dark:text-red-400">
                    Out of Stock
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-6 py-2 text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
        type="submit"
        disabled={isLoading || !q.trim()}
      >
        Search
      </button>
    </form>
  );
}
