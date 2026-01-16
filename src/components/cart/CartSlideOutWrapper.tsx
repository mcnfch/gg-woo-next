'use client';

import { useCart } from '@/contexts/CartContext';
import CartSlideOut from './CartSlideOut';

export default function CartSlideOutWrapper() {
  const { isCartOpen, closeCart } = useCart();

  return (
    <CartSlideOut
      isOpen={isCartOpen}
      onClose={closeCart}
    />
  );
}