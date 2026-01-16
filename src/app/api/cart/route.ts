import { NextRequest, NextResponse } from 'next/server';
import { getEnrichedCart, addItemToCart, clearCart } from '@/lib/session/cart';

export async function GET() {
  try {
    const result = await getEnrichedCart();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Cart GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch cart' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, variantId, quantity = 1, unitPrice } = body;

    if (!productId || !unitPrice) {
      return NextResponse.json(
        { error: 'productId and unitPrice are required' },
        { status: 400 }
      );
    }

    const item = await addItemToCart(
      Number(productId),
      variantId ? Number(variantId) : null,
      quantity,
      parseFloat(unitPrice)
    );

    return NextResponse.json({
      success: true,
      item: {
        ...item,
        productId: item.productId.toString(),
        variantId: item.variantId?.toString() || null,
      },
    });
  } catch (error) {
    console.error('Cart POST error:', error);
    if (error instanceof Error && error.message.includes('Cart limit reached')) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to add to cart' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await clearCart();
    return NextResponse.json({
      success: true,
      message: 'Cart cleared successfully',
    });
  } catch (error) {
    console.error('Cart DELETE error:', error);
    return NextResponse.json({ error: 'Failed to clear cart' }, { status: 500 });
  }
}
