import { NextRequest, NextResponse } from 'next/server';
import { getCategoryBySlug, getCategoryProducts } from '@/lib/woocommerce';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // First get the category by slug to get its ID
    const category = await getCategoryBySlug(slug);

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      );
    }

    // Get all products for this category
    const productsResponse = await getCategoryProducts(category.id, {
      orderby: 'date',
      order: 'desc',
    });

    // Map to camelCase format expected by client
    const products = productsResponse.map(p => ({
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

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching category products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}
