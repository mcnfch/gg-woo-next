import { NextRequest, NextResponse } from 'next/server';
import { getProductBySlug, getRelatedProducts } from '@/lib/woocommerce';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Get the product first to find its ID
    const product = await getProductBySlug(slug);

    if (!product) {
      return NextResponse.json([]);
    }

    const related = await getRelatedProducts(product.id, 4);

    return NextResponse.json(related);
  } catch (error) {
    console.error('Error fetching related products:', error);
    // Non-fatal for PDP; return empty list
    return NextResponse.json([]);
  }
}
