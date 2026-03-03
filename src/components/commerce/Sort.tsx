"use client";

export type SortValue = 'featured' | 'price-asc' | 'price-desc' | 'newest';

interface SortProps {
  value: SortValue;
  onChange: (value: SortValue) => void;
}

export default function Sort({ value, onChange }: SortProps) {
  return (
    <div className="text-sm">
      <label htmlFor="sort-select" className="mr-2">Sort:</label>
      <select
        id="sort-select"
        className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
        value={value}
        onChange={(e) => onChange(e.target.value as SortValue)}
      >
        <option value="featured">Featured</option>
        <option value="newest">Newest</option>
        <option value="price-asc">Price: Low to High</option>
        <option value="price-desc">Price: High to Low</option>
      </select>
    </div>
  );
}
