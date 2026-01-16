'use client';
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

interface CartItem {
  id: string;
  cartId: string;
  productId: string;
  variantId?: string | null;
  quantity: number;
  unitPrice: number;
  addedAt: string;
  product?: {
    id: string;
    name: string;
    slug: string;
    images: Array<{
      id: string;
      src: string;
      alt?: string;
    }>;
  } | null;
  variation?: {
    id: string;
    attributes: Array<{
      name: string;
      option: string;
    }>;
    images: Array<{
      id: string;
      src: string;
      alt?: string;
    }>;
  } | null;
}

interface Cart {
  id: string;
  status: string;
  currency: string;
  itemCount: number;
  totalQuantity: number;
  createdAt: string;
  updatedAt: string;
}

interface CartData {
  cart: Cart | null;
  items: CartItem[];
}

interface CartContextType {
  // UI state
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;

  // Cart data
  cart: Cart | null;
  items: CartItem[];
  loading: boolean;
  error: string | null;

  // Actions
  addToCart: (productId: number | string, variantId: number | string | null, quantity: number, unitPrice: number) => Promise<void>;
  updateItemQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;

  // Computed
  totalItems: number;
  isEmpty: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartData, setCartData] = useState<CartData>({ cart: null, items: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // UI actions
  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => setIsCartOpen(!isCartOpen);

  // Fetch cart data
  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/cart');
      if (!response.ok) throw new Error('Failed to fetch cart');

      const data = await response.json();
      setCartData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch cart');
    } finally {
      setLoading(false);
    }
  }, []);

  // Add item to cart
  const addToCart = useCallback(async (
    productId: number | string,
    variantId: number | string | null = null,
    quantity: number = 1,
    unitPrice: number
  ) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: productId.toString(),
          variantId: variantId?.toString(),
          quantity,
          unitPrice
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add to cart');
      }

      const result = await response.json();

      // Refresh cart data and open cart
      await fetchCart();
      setIsCartOpen(true);

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add to cart';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Update item quantity
  const updateItemQuantity = useCallback(async (itemId: string, quantity: number) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/cart/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ quantity }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update cart item');
      }

      await fetchCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update cart item');
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Remove item from cart
  const removeFromCart = useCallback(async (itemId: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/cart/${itemId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to remove cart item');
      }

      await fetchCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove cart item');
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Clear cart
  const clearCart = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/cart', {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to clear cart');
      }

      // Refresh to show empty state
      await fetchCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear cart');
    } finally {
      setLoading(false);
    }
  }, [fetchCart]);

  // Initialize cart on mount
  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const totalItems = cartData.cart?.totalQuantity || 0;
  const isEmpty = !cartData.items.length;

  return (
    <CartContext.Provider value={{
      // UI state
      isCartOpen,
      openCart,
      closeCart,
      toggleCart,

      // Cart data
      cart: cartData.cart,
      items: cartData.items,
      loading,
      error,

      // Actions
      addToCart,
      updateItemQuantity,
      removeFromCart,
      clearCart,
      refreshCart: fetchCart,

      // Computed
      totalItems,
      isEmpty
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}