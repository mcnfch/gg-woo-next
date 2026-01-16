import { NextRequest, NextResponse } from 'next/server';
import { updateItemQuantity, removeItemFromCart, getSessionCart } from '@/lib/session/cart';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await params;
    const body = await request.json();
    const { quantity } = body;

    if (quantity === undefined || quantity < 0) {
      return NextResponse.json(
        { error: 'Valid quantity is required' },
        { status: 400 }
      );
    }

    await updateItemQuantity(itemId, quantity);

    if (quantity === 0) {
      return NextResponse.json({ success: true, removed: true });
    }

    const cart = await getSessionCart();
    const updatedItem = cart.items.find(item => item.id === itemId);

    if (!updatedItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      item: {
        ...updatedItem,
        productId: updatedItem.productId.toString(),
        variantId: updatedItem.variantId?.toString() || null,
      },
    });
  } catch (error) {
    console.error('Cart item PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update cart item' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await params;
    await removeItemFromCart(itemId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Cart item DELETE error:', error);
    return NextResponse.json({ error: 'Failed to remove cart item' }, { status: 500 });
  }
}
