"use client";
import { useMemo, useState } from 'react';
import Sort, { SortValue } from '@/components/commerce/Sort';
import ProductCard from '@/components/commerce/ProductCard';

type Product = {
  id: string;
  name: string;
  slug: string;
  price: string;
  regularPrice: string;
  salePrice: string;
  stockStatus: string;
  images: Array<{ src: string; alt?: string }>;
  dateCreated?: string;
};

interface ShopClientProps {
  initialProducts: Product[];
}

export default function ShopClient({ initialProducts }: ShopClientProps) {
  const [sort, setSort] = useState<SortValue>('featured');

  const products = useMemo(() => {
    const arr = [...initialProducts];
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
  }, [initialProducts, sort]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-6">
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Showing {products.length} products
        </span>
        <Sort value={sort} onChange={setSort} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            slug={product.slug}
            title={product.name}
            price={product.price}
            regularPrice={product.regularPrice}
            salePrice={product.salePrice}
            stockStatus={product.stockStatus}
            variationsCount={0}
            image={product.images[0]?.src}
            alt={product.images[0]?.alt || product.name}
          />
        ))}
      </div>
    </div>
  );
}

