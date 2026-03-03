import Link from "next/link";
import Image from "next/image";
import StarRating from "@/components/StarRating";

export default function ProductCard({
  slug = "example-product",
  title = "Product Title",
  price = "0.00",
  regularPrice,
  salePrice,
  stockStatus = "instock",
  variationsCount = 0,
  image,
  alt,
  averageRating,
  ratingCount,
}: {
  slug?: string;
  title?: string;
  price?: string;
  regularPrice?: string;
  salePrice?: string;
  stockStatus?: string;
  variationsCount?: number;
  image?: string;
  alt?: string;
  averageRating?: string;
  ratingCount?: number;
}) {
  const formatPrice = (value?: string | number | null) => {
    if (value === undefined || value === null || value === '') return '0.00';
    const n = typeof value === 'string' ? parseFloat(value) : value;
    if (Number.isNaN(n as number)) return '0.00';
    return (n as number).toFixed(2);
  };
  return (
    <Link href={`/pdp/${slug}`} className="group cursor-pointer">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:scale-[1.03] h-[540px] flex flex-col">
        <div className="h-[300px] flex-shrink-0 bg-gray-100 dark:bg-gray-700 relative overflow-hidden">
          {image ? (
            <Image
              src={image}
              alt={alt || title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover group-hover:scale-110 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
              No Image
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col flex-1 min-h-0">
          <p className="font-medium text-black dark:text-white line-clamp-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{title}</p>

          {/* Star rating between title and price */}
          {averageRating && parseFloat(averageRating) > 0 && (
            <div className="mb-3">
              <StarRating
                rating={averageRating}
                ratingCount={ratingCount}
                showCount={true}
                size={12}
              />
            </div>
          )}

          <div className="flex items-center justify-between mb-3">
            <div className="text-lg font-semibold text-black dark:text-white">
              {salePrice ? (
                <div className="flex items-center space-x-2">
                  <span className="text-red-600">${formatPrice(salePrice)}</span>
                  <span className="text-sm text-gray-500 dark:text-gray-400 line-through">${formatPrice(regularPrice)}</span>
                </div>
              ) : (
                <span>${formatPrice(price || regularPrice || '0')}</span>
              )}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {stockStatus === 'instock' ? 'In Stock' : 'Out of Stock'}
            </div>
          </div>
          {variationsCount > 0 && (
            <div className="mb-3 text-xs text-gray-600 dark:text-gray-400">
              {variationsCount} variations available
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
  );
}
