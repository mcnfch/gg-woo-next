import { SessionOptions } from 'iron-session';

export interface CartItem {
  id: string;
  productId: number;
  variantId: number | null;
  quantity: number;
  unitPrice: number;
  addedAt: string;
}

export interface SessionCart {
  id: string; // Stable cart session ID for idempotency
  items: CartItem[];
  currency: string;
  region: string | null;
  email: string | null;
  createdAt: string;
  lastActivityAt: string;
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_PASSWORD!,
  cookieName: 'cart_session',
  ttl: 60 * 60 * 24 * 90, // 90 days
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  },
};
