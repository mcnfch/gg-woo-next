import CategoryGridClient from '@/components/category/CategoryGridClient';
import StructuredData, { generateCollectionStructuredData } from '@/components/StructuredData';
import { getCategoryBySlug, getCategoryProducts } from '@/lib/woocommerce';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

interface CategoryPageProps {
  params: Promise<{
    slug: string;
  }>;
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
    ratingCount: p.rating_count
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
          <h2 className="text-3xl font-bold mb-4">{decodeHtml(category.name)}</h2>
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

        {/* Products Grid with Sort */}
        <CategoryGridClient slug={slug} initialProducts={products} />
      </div>
    </>
  );
}

// Since we're using force-dynamic, we don't need generateStaticParams
// All pages will be rendered on-demand
