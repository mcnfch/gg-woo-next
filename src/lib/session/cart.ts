import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, SessionCart, CartItem } from './config';
import { getProductDataForCart } from '@/lib/cart/validation';

const MAX_CART_ITEMS = 50;

function createEmptyCart(): SessionCart {
  return {
    id: crypto.randomUUID(), // Stable ID for this cart session
    items: [],
    currency: 'USD',
    region: null,
    email: null,
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
  };
}

export async function getSessionCart(): Promise<SessionCart> {
  const cookieStore = await cookies();
  const session = await getIronSession<{ cart: SessionCart }>(
    cookieStore,
    sessionOptions
  );

  if (!session.cart) {
    session.cart = createEmptyCart();
    await session.save();
  }

  return session.cart;
}

export async function saveSessionCart(cart: SessionCart): Promise<void> {
  const cookieStore = await cookies();
  const session = await getIronSession<{ cart: SessionCart }>(
    cookieStore,
    sessionOptions
  );

  cart.lastActivityAt = new Date().toISOString();
  session.cart = cart;
  await session.save();
}

export async function addItemToCart(
  productId: number,
  variantId: number | null,
  quantity: number,
  unitPrice: number
): Promise<CartItem> {
  const cart = await getSessionCart();

  // Check cart size limit
  if (cart.items.length >= MAX_CART_ITEMS) {
    throw new Error(`Cart limit reached (${MAX_CART_ITEMS} items max)`);
  }

  // Find existing item
  const existingItem = cart.items.find(
    item => item.productId === productId && item.variantId === variantId
  );

  if (existingItem) {
    existingItem.quantity += quantity;
    existingItem.unitPrice = unitPrice; // Update to latest price
    await saveSessionCart(cart);
    return existingItem;
  }

  // Create new item
  const newItem: CartItem = {
    id: crypto.randomUUID(),
    productId,
    variantId,
    quantity,
    unitPrice,
    addedAt: new Date().toISOString(),
  };

  cart.items.push(newItem);
  await saveSessionCart(cart);
  return newItem;
}

export async function updateItemQuantity(
  itemId: string,
  quantity: number
): Promise<void> {
  const cart = await getSessionCart();

  if (quantity === 0) {
    // Remove item
    cart.items = cart.items.filter(item => item.id !== itemId);
  } else {
    const item = cart.items.find(item => item.id === itemId);
    if (item) {
      item.quantity = quantity;
    }
  }

  await saveSessionCart(cart);
}

export async function removeItemFromCart(itemId: string): Promise<void> {
  const cart = await getSessionCart();
  cart.items = cart.items.filter(item => item.id !== itemId);
  await saveSessionCart(cart);
}

export async function clearCart(): Promise<void> {
  await saveSessionCart(createEmptyCart());
}

export async function getEnrichedCart() {
  const cart = await getSessionCart();

  const enrichedItems = await Promise.all(
    cart.items.map(async (item) => {
      const productData = await getProductDataForCart(
        item.productId,
        item.variantId
      );

      return {
        id: item.id,
        productId: item.productId.toString(),
        variantId: item.variantId?.toString() || null,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        addedAt: new Date(item.addedAt),
        product: productData ? {
          id: item.productId.toString(),
          name: productData.name,
          slug: productData.slug,
          images: productData.image ? [{
            src: productData.image.src,
            alt: productData.image.alt
          }] : [],
        } : null,
        variation: productData?.attributes ? {
          id: item.variantId?.toString() || '',
          attributes: productData.attributes,
          images: productData.image ? [{
            src: productData.image.src,
            alt: productData.image.alt
          }] : [],
        } : null,
      };
    })
  );

  return {
    cart: {
      currency: cart.currency,
      itemCount: cart.items.length,
      totalQuantity: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt: new Date(cart.createdAt),
      updatedAt: new Date(cart.lastActivityAt),
    },
    items: enrichedItems,
  };
}
