"use client";

import { useState } from 'react';
import Filters from "@/components/commerce/Filters";
import Sort, { SortValue } from "@/components/commerce/Sort";
import ProductCard from "@/components/commerce/ProductCard";
import Pagination from "@/components/ui/Pagination";

export default function PLP() {
  const [sort, setSort] = useState<SortValue>('featured');

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-4">Category / PLP (Placeholder)</h1>
      <div className="flex items-start gap-6">
        <div className="hidden md:block w-64 shrink-0">
          <Filters />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <div className="md:hidden"><Filters /></div>
            <Sort value={sort} onChange={setSort} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCard key={i} />
            ))}
          </div>
          <div className="mt-6"><Pagination /></div>
        </div>
      </div>
    </div>
  );
}

