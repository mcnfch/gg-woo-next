import ShopClient from "@/components/shop/ShopClient";
import { getAllShopProducts } from '@/lib/woocommerce';

// Enable ISR with 5-minute revalidation
export const revalidate = 300;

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
    })) || []
  }));

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Shop All Products</h1>
      <ShopClient initialProducts={products} />
    </div>
  );
}
