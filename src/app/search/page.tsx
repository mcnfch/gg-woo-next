import ProductCard from "@/components/commerce/ProductCard";
import EmptyState from "@/components/state/EmptyState";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q ?? "";
  const results = query ? Array.from({ length: 6 }) : [];
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-4">Search Results (Placeholder)</h1>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Query: {q || "(none)"}</p>
      {results.length === 0 ? (
        <EmptyState label="No results" />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {results.map((_, i) => (
            <ProductCard key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

