# Migration Plan: Database to Pure WooCommerce API + Session Cart

## Overview

Remove all PostgreSQL/Prisma dependencies and replace the database-backed cart with an encrypted session-based cart using Next.js cookies. Optimize caching for maximum performance (SEO/UX).

## Architecture Changes

**Before:**
- Cart stored in PostgreSQL via Prisma
- Products fetched from WooCommerce API ✅ (already correct)
- Cache TTL: 5 minutes

**After:**
- Cart stored in encrypted cookies (iron-session)
- Products fetched from WooCommerce API (unchanged)
- Cache TTL: 30min-1hr with stale-while-revalidate

## Implementation Phases

### Phase 1: Session Cart Infrastructure

#### 1.1 Install Dependencies

```bash
npm uninstall @prisma/client prisma
npm install iron-session@^8.0.3
```

#### 1.2 Create Session Configuration

**New file:** `src/lib/session/config.ts`

```typescript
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
```

**Note:** Uses existing `SESSION_PASSWORD` from .env.local line 12

#### 1.3 Create Session Cart Utilities

**New file:** `src/lib/session/cart.ts`

Core functions:
- `getSessionCart()` - Get cart from session or create empty
- `saveSessionCart(cart)` - Save cart to session
- `addItemToCart(productId, variantId, quantity, unitPrice)` - Add/merge items
- `updateItemQuantity(itemId, quantity)` - Update or remove (if qty=0)
- `removeItemFromCart(itemId)` - Remove specific item
- `clearCart()` - Empty the cart
- `getEnrichedCart()` - Get cart with WooCommerce product data

**Key design:**
- Client-side UUID for item IDs
- Merges quantities for duplicate items
- Uses `getProductDataForCart()` from validation.ts for enrichment
- Handles cookie size limits (max 50 items)

### Phase 2: Migrate Cart API Routes

#### 2.1 Update Cart GET Endpoint

**File:** `src/app/api/cart/route.ts`

**Changes:**
- Remove Prisma imports and queries (lines 2, 45-56, 88-92)
- Import `getEnrichedCart` from `@/lib/session/cart`
- Replace database logic with `await getEnrichedCart()`
- Keep response shape identical (frontend unchanged)

#### 2.2 Update Cart POST Endpoint

**Same file:** `src/app/api/cart/route.ts`

**Changes:**
- Remove cart creation/lookup (lines 128-149)
- Remove cart item queries (lines 152-181)
- Remove cart events (lines 184-201)
- Replace with `addItemToCart()` call
- Remove cart_id cookie logic (lines 214-220)
- Keep response shape identical

#### 2.3 Update Cart DELETE Endpoint

**Same file:** `src/app/api/cart/route.ts`

**Changes:**
- Remove Prisma operations (lines 239-259)
- Replace with `clearCart()` call
- Remove cookie deletion (line 269) - session handles it
- Keep response shape identical

#### 2.4 Update Cart Item Routes

**File:** `src/app/api/cart/[itemId]/route.ts`

**PATCH endpoint:**
- Replace Prisma logic with `updateItemQuantity()`
- Keep response shape identical

**DELETE endpoint:**
- Replace Prisma logic with `removeItemFromCart()`
- Keep response shape identical

### Phase 3: Fix Broken Product Queries

#### 3.1 Buy-Now Sessions

**File:** `src/app/api/buy-now-sessions/route.ts`

**Changes:**
- Replace `prisma.product.findUnique()` with `getProductById()`
- Replace `prisma.productVariation.findUnique()` with `getVariationById()`
- Remove Prisma imports

#### 3.2 Stripe Webhook Handler

**File:** `src/app/api/webhooks/stripe/route.ts`

**Changes:**
- Remove Prisma client (line 23)
- Replace `prisma.product.findUnique()` (line 305) with `getProductById()`
- Remove cart database operations (lines 287-296)
- Get cart items from Stripe metadata instead (see Phase 4)

#### 3.3 WooCommerce Order Creation

**File:** `src/app/api/create-woocommerce-order/route.ts`

**Changes:**
- Replace `prisma.product.findUnique()` calls with `getProductById()`
- Remove Prisma imports
- Get cart items from session or Stripe metadata

#### 3.4 Reconcile Cron (Optional)

**File:** `src/app/api/cron/reconcile/route.ts`

**Action:** Review file contents. If cart-related, delete entirely. If product-sync related, update to use WooCommerce API only.

### Phase 4: Update Stripe Checkout

#### 4.1 Refactor Session Service

**File:** `src/lib/stripe/session-service.ts`

**Changes:**
- Remove `cartId` parameter from `createCheckoutSession()`
- Import `getSessionCart` from session utilities
- Get cart from session instead of Prisma (replace lines 22-29)
- Remove cart status updates (lines 123-132)
- Store cart items in Stripe metadata for webhooks:

```typescript
metadata: {
  cart_items: JSON.stringify(sessionCart.items.map(item => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  }))),
  idempotency_key: idempotencyKey
}
```

**Note:** Cart validation remains unchanged - already uses WooCommerce API

### Phase 5: Optimize Caching

#### 5.1 Increase Cache TTLs

**File:** `src/lib/woocommerce/cache.ts`

```typescript
export const CACHE_TTL = {
  PRODUCT: 1800,          // 30 min (was 5 min)
  PRODUCTS_LIST: 900,     // 15 min (was 5 min)
  CATEGORY: 3600,         // 1 hour (was 5 min)
  CATEGORIES_LIST: 3600,  // 1 hour (was 5 min)
  VARIATIONS: 1800,       // 30 min (was 5 min)
  RELATED: 7200,          // 2 hours (was 1 hour)
} as const;
```

#### 5.2 Add Stale-While-Revalidate

**New file:** `src/middleware.ts`

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  if (
    request.nextUrl.pathname.startsWith('/pdp/') ||
    request.nextUrl.pathname.startsWith('/category/')
  ) {
    response.headers.set(
      'Cache-Control',
      'public, s-maxage=1800, stale-while-revalidate=3600'
    );
  }

  return response;
}

export const config = {
  matcher: ['/pdp/:path*', '/category/:path*'],
};
```

#### 5.3 Optimize Page Revalidation

**Files:** Product and category page components

Add to page configs:
```typescript
export const revalidate = 1800; // 30 min for products
export const revalidate = 3600; // 1 hour for categories
```

### Phase 6: Remove Database Dependencies

#### 6.1 Delete Database Files

```bash
rm -rf prisma/
rm src/lib/prisma.ts
```

#### 6.2 Update Environment Variables

**File:** `.env.local`

**Remove:**
- Line 52: `DATABASE_URL`
- Lines 28-31: Redis cart URLs (optional, not used)
- Lines 36-41: WordPress database config (if not used elsewhere)

**Keep:**
- Line 12: `SESSION_PASSWORD` (required for iron-session)

### Phase 7: Testing Checklist

**Session cart:**
- [ ] Add item to empty cart
- [ ] Add duplicate item (merges quantity)
- [ ] Update item quantity
- [ ] Remove item
- [ ] Clear cart
- [ ] Cart persists across page reloads
- [ ] Cookie size limit handling (50 items max)

**Checkout flow:**
- [ ] Create Stripe session from cart
- [ ] Cart validation at checkout
- [ ] Handle price changes
- [ ] Handle out-of-stock items
- [ ] WooCommerce order created after payment
- [ ] Cart cleared after checkout

**Performance:**
- [ ] Product pages load < 1s
- [ ] Category pages load < 1.5s
- [ ] Cache hit rate > 80%
- [ ] WooCommerce API calls reduced by 60%+

## Critical Files

**New files (create):**
1. `src/lib/session/config.ts` - Session types and configuration
2. `src/lib/session/cart.ts` - Session cart utilities
3. `src/middleware.ts` - Edge caching headers

**Modify (replace database logic):**
4. `src/app/api/cart/route.ts` - Main cart API
5. `src/app/api/cart/[itemId]/route.ts` - Cart item operations
6. `src/lib/stripe/session-service.ts` - Checkout session creation
7. `src/app/api/webhooks/stripe/route.ts` - Payment webhooks
8. `src/app/api/buy-now-sessions/route.ts` - Buy-now checkout
9. `src/app/api/create-woocommerce-order/route.ts` - Order creation

**Optimize:**
10. `src/lib/woocommerce/cache.ts` - Increase TTLs

**Delete:**
11. `prisma/` - Entire directory
12. `src/lib/prisma.ts` - Prisma client

## Deployment Strategy

1. **Test locally:**
   - Run development server
   - Complete full checkout flow
   - Verify cart operations
   - Check performance metrics

2. **Deploy:**
   ```bash
   npm install
   npm run build
   npm run start
   ```

3. **Verify environment:**
   - Confirm `SESSION_PASSWORD` exists
   - Remove `DATABASE_URL`
   - Verify WooCommerce API credentials (updated)

4. **Monitor:**
   - Watch error logs for 1 hour
   - Check cart operations
   - Verify orders created in WooCommerce
   - Monitor cache hit rates

## Rollback Plan

If critical issues occur:
1. Revert code deployment
2. Restore `DATABASE_URL`
3. Reinstall Prisma: `npm install @prisma/client prisma`
4. Deploy previous version

**Trigger conditions:**
- Cart failures > 5%
- Checkout completion drops > 10%
- Order creation failing

## Expected Outcomes

**Performance:**
- 60-70% reduction in WooCommerce API calls
- Product pages: < 1s load time
- Category pages: < 1.5s load time
- Cache hit rate: > 80%

**Architecture:**
- Zero database dependencies
- Simplified infrastructure
- Lower hosting costs
- Better edge caching

**User Experience:**
- Faster page loads (better SEO)
- Same cart functionality
- Improved Core Web Vitals
- Better mobile performance
