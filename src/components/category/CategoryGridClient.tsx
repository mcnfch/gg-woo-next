"use client";
import { useState, useEffect } from 'react';
import Sort, { SortValue } from '@/components/commerce/Sort';
import LazyProductGrid from '@/components/LazyProductGrid';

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

interface CategoryGridClientProps {
  slug: string;
  initialProducts: Product[];
  serverBatchCount?: number;
  children?: React.ReactNode;
}

export default function CategoryGridClient({ slug, initialProducts, serverBatchCount = 0, children }: CategoryGridClientProps) {
  const [sort, setSort] = useState<SortValue>('featured');
  const [sortChanged, setSortChanged] = useState(false);

  // Hide server-rendered cards when user changes sort order
  useEffect(() => {
    if (sort !== 'featured') {
      setSortChanged(true);
      const el = document.getElementById('server-products');
      if (el) el.style.display = 'none';
    } else if (sortChanged) {
      // If returning to featured, still hide server batch since client renders all
      const el = document.getElementById('server-products');
      if (el) el.style.display = 'none';
    }
  }, [sort, sortChanged]);

  return (
    <div>
      <div className="flex items-center justify-end mb-6">
        <Sort value={sort} onChange={setSort} />
      </div>
      {children}
      <LazyProductGrid
        categorySlug={slug}
        initialProducts={initialProducts}
        sort={sort}
        skipInitialCount={sortChanged ? 0 : serverBatchCount}
      />
    </div>
  );
}
