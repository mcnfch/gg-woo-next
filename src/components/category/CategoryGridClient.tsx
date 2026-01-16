"use client";
import { useState } from 'react';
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
}

interface CategoryGridClientProps {
  slug: string;
  initialProducts: Product[];
}

export default function CategoryGridClient({ slug, initialProducts }: CategoryGridClientProps) {
  const [sort, setSort] = useState<SortValue>('featured');

  return (
    <div>
      <div className="flex items-center justify-end mb-6">
        <Sort value={sort} onChange={setSort} />
      </div>
      <LazyProductGrid categorySlug={slug} initialProducts={initialProducts} sort={sort} />
    </div>
  );
}
