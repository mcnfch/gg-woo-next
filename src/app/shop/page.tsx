import type { Metadata } from 'next';
import ShopClient from "@/components/shop/ShopClient";
import { getAllShopProducts } from '@/lib/woocommerce';

// Enable ISR with 5-minute revalidation
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Shop All Products | Festival & Rave Fashion | Groovy Gallery Designs',
  description: 'Browse our complete collection of unique festival and rave fashion. Holographic jackets, rave wear, festival accessories, and camping gear for your next adventure.',
  openGraph: {
    title: 'Shop All Products | Groovy Gallery Designs',
    description: 'Browse our complete collection of unique festival and rave fashion.',
    type: 'website',
  },
};

export default async function ShopPage() {
  const wooProducts = await getAllShopProducts();

  // Transform WooCommerce products to match ShopClient expected format
  const products = wooProducts.map(product => ({
    id: product.id.toString(),
    name: product.name,
    slug: product.slug,
    price: product.price || '0',
    regularPrice: product.regular_price || '0',
    salePrice: product.sale_price || '',
    stockStatus: product.stock_status || 'instock',
    images: product.images?.map(img => ({
      src: img.src,
      alt: img.alt || product.name
    })) || [],
    dateCreated: product.date_created
  }));

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Shop All Products</h1>
      <ShopClient initialProducts={products} />
    </div>
  );
}
