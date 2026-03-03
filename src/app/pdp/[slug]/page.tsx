import type { Metadata } from 'next';
import PDPClient from '@/components/PDPClient';
import { getPDPData, getProductBySlug } from '@/lib/woocommerce';
import StructuredData, { generateProductStructuredData } from '@/components/StructuredData';
import type { WooProduct, WooVariation } from '@/lib/woocommerce';
import seoOverrides from '@/data/seo-overrides.json';

// Enable ISR with 30-minute revalidation for better performance
export const revalidate = 1800;

// Type for SEO overrides
interface SeoOverride {
  meta_title: string;
  meta_description: string;
  focus_keywords: string[];
}

// Strip HTML tags and decode common entities
function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface PDPPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PDPPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: 'Product Not Found | Groovy Gallery Designs',
      description: 'The requested product could not be found.',
    };
  }

  // Check for SEO override
  const override = (seoOverrides as Record<string, SeoOverride>)[slug];
  
  if (override) {
    // Use override values
    return {
      title: override.meta_title,
      description: override.meta_description,
      keywords: override.focus_keywords,
      openGraph: {
        title: override.meta_title,
        description: override.meta_description,
        type: 'website',
        images: product.images?.[0]?.src ? [{ url: product.images[0].src }] : undefined,
      },
    };
  }

  // Fallback to original logic
  const productName = stripHtml(product.name);
  const shortDesc = stripHtml(product.short_description || product.description);
  const description = shortDesc.length > 155 
    ? shortDesc.slice(0, 155) + '...' 
    : shortDesc || `Shop ${productName} at Groovy Gallery Designs. Unique festival and rave fashion.`;

  // Get primary category if available
  const primaryCategory = product.categories?.[0]?.name || 'Festival Fashion';

  return {
    title: `${productName} | ${primaryCategory} | Groovy Gallery Designs`,
    description,
    openGraph: {
      title: `${productName} | Groovy Gallery Designs`,
      description,
      type: 'website',
      images: product.images?.[0]?.src ? [{ url: product.images[0].src }] : undefined,
    },
  };
}

export default async function PDP({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const data = await getPDPData(slug);

  if (!data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold">Product not found</h1>
      </div>
    );
  }

  const { product, variations, related } = data;

  // Generate structured data for the product
  const productStructuredData = generateProductStructuredData({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    regular_price: product.regular_price,
    sale_price: product.sale_price,
    images: product.images,
    slug: product.slug,
    stock_status: product.stock_status
  });

  // Generate individual Product structured data for each related product (up to 4 for total of 5 products)
  const relatedProductSchemas = related.slice(0, 4).map(p =>
    generateProductStructuredData({
      id: p.id,
      name: p.name,
      description: p.short_description || p.description,
      price: p.price,
      regular_price: p.regular_price,
      sale_price: p.sale_price,
      images: p.images,
      slug: p.slug,
      stock_status: p.stock_status
    })
  );

  // Transform to match PDPClient expected props
  const productForClient = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    type: product.type,
    sku: product.sku,
    price: product.price,
    regular_price: product.regular_price,
    sale_price: product.sale_price,
    images: product.images,
    attributes: product.attributes,
    description: product.description,
    average_rating: product.average_rating,
    rating_count: product.rating_count,
  };

  const variationsForClient = variations.map((v: WooVariation) => ({
    id: v.id,
    sku: v.sku,
    image: v.image ?? undefined,
    attributes: v.attributes,
    price: v.price,
    regular_price: v.regular_price,
    sale_price: v.sale_price,
    stock_status: v.stock_status,
  }));

  const relatedForClient = related.map((p: WooProduct) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    regular_price: p.regular_price,
    sale_price: p.sale_price,
    stock_status: p.stock_status,
    images: p.images,
    type: p.type,
    average_rating: p.average_rating,
    rating_count: p.rating_count,
  }));

  return (
    <>
      {/* Main product schema */}
      {productStructuredData && <StructuredData data={productStructuredData} />}
      {/* Related products - individual Product schemas (up to 4, for total of 5 products on page) */}
      {relatedProductSchemas.map((schema, index) => (
        <StructuredData key={`related-${index}`} data={schema} />
      ))}
      <PDPClient product={productForClient} variations={variationsForClient} related={relatedForClient} />
    </>
  );
}
