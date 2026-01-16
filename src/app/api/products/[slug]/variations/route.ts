import { NextRequest, NextResponse } from 'next/server';
import { getProductBySlug, getProductVariations } from '@/lib/woocommerce';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Get the product first to find its ID
    const product = await getProductBySlug(slug);

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Only fetch variations for variable products
    if (product.type !== 'variable') {
      return NextResponse.json([]);
    }

    const variations = await getProductVariations(product.id);

    return NextResponse.json(variations);
  } catch (error) {
    console.error('Error fetching variations:', error);
    // Return empty array instead of error to not break PDP
    return NextResponse.json([]);
  }
}
