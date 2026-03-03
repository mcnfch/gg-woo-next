import { NextResponse } from 'next/server';
import { getAllProducts } from '@/lib/woocommerce/client';

/**
 * Fetch all products for client-side search
 * Returns minimal product data to keep payload small
 */
export async function GET() {
  try {
    const products = await getAllProducts();

    // Return only fields needed for search (reduce payload size)
    const searchData = products.map(product => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.short_description || product.description,
      price: product.price,
      regularPrice: product.regular_price,
      salePrice: product.sale_price,
      onSale: product.on_sale,
      stockStatus: product.stock_status,
      stockQuantity: product.stock_quantity,
      imageUrl: product.images?.[0]?.src || null,
      categories: product.categories.map(c => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
      })),
      featured: product.featured,
      sku: product.sku,
    }));

    return NextResponse.json({
      products: searchData,
      total: searchData.length,
      timestamp: new Date().toISOString(),
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600', // 5 min cache
      },
    });
  } catch (error) {
    console.error('Error fetching products for search:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}
