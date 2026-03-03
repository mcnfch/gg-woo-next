import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import CategoryGridClient from '@/components/category/CategoryGridClient';
import StarRating from '@/components/StarRating';
import StructuredData, { generateCollectionStructuredData } from '@/components/StructuredData';
import { getCategoryBySlug, getCategoryProducts } from '@/lib/woocommerce';

const SERVER_BATCH = 8;

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

// Decode common HTML entities
function decodeHtmlEntities(input: string): string {
  if (!input) return input;
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#038;/g, '&')
    .replace(/<[^>]+>/g, '')
    .trim();
}

interface CategoryPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: 'Category Not Found | Groovy Gallery Designs',
      description: 'The requested category could not be found.',
    };
  }

  const categoryName = decodeHtmlEntities(category.name);
  const rawDescription = decodeHtmlEntities(category.description);
  const description = rawDescription.length > 155
    ? rawDescription.slice(0, 155) + '...'
    : rawDescription || `Shop ${categoryName} at Groovy Gallery Designs. ${category.count} unique festival and rave fashion items.`;

  return {
    title: `${categoryName} | Festival & Rave Fashion | Groovy Gallery Designs`,
    description,
    openGraph: {
      title: `${categoryName} | Groovy Gallery Designs`,
      description,
      type: 'website',
      images: category.image?.src ? [{ url: category.image.src }] : undefined,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;

  // Fetch directly from WooCommerce (not via internal API routes)
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold">Category Not Found</h1>
        <p className="mt-2">The requested category could not be found.</p>
      </div>
    );
  }

  // Get products for this category ordered by menu_order
  const productsResponse = await getCategoryProducts(category.id, {
    per_page: 100,
    orderby: 'menu_order',
    order: 'asc'
  });

  // Map WooProduct to Product type expected by CategoryGridClient
  const products = (productsResponse || []).map(p => ({
    id: p.id.toString(),
    name: p.name,
    slug: p.slug,
    price: p.price,
    regularPrice: p.regular_price,
    salePrice: p.sale_price,
    stockStatus: p.stock_status,
    images: p.images,
    variations: [],
    averageRating: p.average_rating,
    ratingCount: p.rating_count,
    dateCreated: p.date_created
  }));

  // Decode common HTML entities in category name
  function decodeHtml(input: string): string {
    if (!input) return input;
    const map: Record<string, string> = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#39;': "'",
      '&#8217;': '’',
      '&#8220;': '“',
      '&#8221;': '”',
      '&#038;': '&',
    };
    let out = input.replace(/(&amp;|&lt;|&gt;|&quot;|&#39;|&#8217;|&#8220;|&#8221;|&#038;)/g, (m) => map[m] || m);
    out = out.replace(/&#(\d+);/g, (_, code) => {
      try { return String.fromCharCode(parseInt(code, 10)); } catch { return _; }
    });
    out = out.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => {
      try { return String.fromCharCode(parseInt(code, 16)); } catch { return _; }
    });
    return out;
  }

  // Generate structured data for the collection (use raw WooProduct data)
  const structuredData = generateCollectionStructuredData(
    {
      name: decodeHtml(category.name),
      description: category.description,
      slug: category.slug,
      count: category.count
    },
    productsResponse || []
  );

  return (
    <>
      <StructuredData data={structuredData} />
      <div className="container mx-auto px-4 py-8">
        {/* Category Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4">{decodeHtml(category.name)}</h1>
          {category.description && (
            <div
              className="max-w-none"
              dangerouslySetInnerHTML={{ __html: category.description }}
            />
          )}
          <div className="text-sm mt-2">
            {category.count} {category.count === 1 ? 'product' : 'products'}
          </div>
        </div>

        {/* Client-side sort + all products */}
        <CategoryGridClient slug={slug} initialProducts={products} serverBatchCount={SERVER_BATCH}>
          {/* Server-rendered first batch for fast LCP */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-6" id="server-products">
          {products.slice(0, SERVER_BATCH).map((product, index) => (
            <Link key={product.id} href={`/pdp/${product.slug}`} className="group cursor-pointer">
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-200 dark:border-gray-700 hover:scale-[1.03] h-[540px] flex flex-col">
                <div className="h-[300px] flex-shrink-0 bg-gray-100 dark:bg-gray-700 relative overflow-hidden">
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0].src}
                      alt={product.images[0].alt || product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover group-hover:scale-110 transition-transform duration-300"
                      priority={index === 0}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                      No Image
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1 min-h-0">
                  <p className="font-medium text-black dark:text-white line-clamp-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">{product.name}</p>
                  {product.averageRating && parseFloat(product.averageRating) > 0 && (
                    <div className="mb-3">
                      <StarRating rating={product.averageRating} ratingCount={product.ratingCount} showCount={true} size={12} />
                    </div>
                  )}
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-lg font-semibold text-black dark:text-white">
                      {product.salePrice ? (
                        <div className="flex items-center space-x-2">
                          <span className="text-red-600">${product.salePrice}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400 line-through">${product.regularPrice}</span>
                        </div>
                      ) : (
                        <span>${product.price || product.regularPrice || '0.00'}</span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {product.stockStatus === 'instock' ? 'In Stock' : 'Out of Stock'}
                    </div>
                  </div>
                  <div className="flex justify-end mt-auto">
                    <span className="text-purple-600 dark:text-purple-400 text-sm font-medium group-hover:underline">
                      Learn More →
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
          </div>
        </CategoryGridClient>
      </div>
    </>
  );
}

// Since we're using force-dynamic, we don't need generateStaticParams
// All pages will be rendered on-demand
