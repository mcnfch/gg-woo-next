interface StructuredDataProps {
  data: Record<string, unknown>;
}

export default function StructuredData({ data }: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data, null, 2),
      }}
    />
  );
}

// Product structured data generator
export function generateProductStructuredData(product: {
  id: number;
  name: string;
  description?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  images?: Array<{ src: string; alt?: string }>;
  stock_status?: string;
  slug: string;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${process.env.PUBLIC_DOMAIN}` || 'https://groovygallerydesigns.com';

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "url": `${baseUrl}/pdp/${product.slug}`,
    "productID": product.id.toString(),
    "brand": {
      "@type": "Brand",
      "name": "Groovy Gallery Designs"
    },
    "offers": {
      "@type": "Offer",
      "url": `${baseUrl}/pdp/${product.slug}`,
      "priceCurrency": "USD",
      "price": product.sale_price || product.price || product.regular_price || "0",
      "priceValidUntil": new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 year from now
      "availability": product.stock_status === 'instock' ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "seller": {
        "@type": "Organization",
        "name": "Groovy Gallery Designs"
      }
    }
  };

  // Add description if available
  if (product.description) {
    (structuredData as Record<string, unknown>).description = product.description.replace(/<[^>]*>/g, '').substring(0, 160);
  }

  // Add main image if available
  if (product.images && product.images.length > 0) {
    (structuredData as Record<string, unknown>).image = product.images.map(img => img.src);
  }

  return structuredData;
}

// Collection structured data generator for category pages
export function generateCollectionStructuredData(category: {
  name: string;
  description?: string;
  slug: string;
  count?: number;
}, products: Array<{
  id: number;
  name: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  images?: Array<{ src: string }>;
  slug: string;
}>) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${process.env.PUBLIC_DOMAIN}` || 'https://groovygallerydesigns.com';

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": category.name,
    "url": `${baseUrl}/category/${category.slug}`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": category.count || products.length,
      "itemListElement": products.slice(0, 20).map((product, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": {
          "@type": "Product",
          "@id": `${baseUrl}/pdp/${product.slug}`,
          "name": product.name,
          "url": `${baseUrl}/pdp/${product.slug}`,
          "offers": {
            "@type": "Offer",
            "priceCurrency": "USD",
            "price": product.sale_price || product.price || product.regular_price || "0"
          },
          ...(product.images && product.images.length > 0 && {
            "image": product.images[0].src
          })
        }
      }))
    }
  };

  // Add description if available
  if (category.description) {
    (structuredData as Record<string, unknown>).description = category.description.replace(/<[^>]*>/g, '').substring(0, 160);
  }

  return structuredData;
}

// Related products collection structured data (for PDP pages)
export function generateRelatedProductsStructuredData(relatedProducts: Array<{
  id: number;
  name: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  images?: Array<{ src: string }>;
  slug: string;
}>) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `https://${process.env.PUBLIC_DOMAIN}` || 'https://groovygallerydesigns.com';

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Related Products",
    "numberOfItems": relatedProducts.length,
    "itemListElement": relatedProducts.slice(0, 10).map((product, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "Product",
        "@id": `${baseUrl}/pdp/${product.slug}`,
        "name": product.name,
        "url": `${baseUrl}/pdp/${product.slug}`,
        "offers": {
          "@type": "Offer",
          "priceCurrency": "USD",
          "price": product.sale_price || product.price || product.regular_price || "0"
        },
        ...(product.images && product.images.length > 0 && {
          "image": product.images[0].src
        })
      }
    }))
  };
}