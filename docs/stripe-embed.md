# Stripe Embedded Checkout Implementation

This document describes how the Stripe Embedded Checkout is implemented in the WooCommerce Next.js application.

## Overview

The application uses Stripe's Embedded Checkout component to provide a seamless, secure payment experience directly integrated into the checkout page. This implementation supports multiple payment methods including Apple Pay, Google Pay, and traditional card payments.

## Architecture

### 1. Frontend Components

#### EmbeddedCheckout Component (`src/components/EmbeddedCheckout.tsx`)
- **Purpose**: Main React component that renders the Stripe Embedded Checkout
- **Key Features**:
  - Uses `@stripe/react-stripe-js` library
  - Initializes Stripe with publishable key from environment variables
  - Creates checkout session via API call
  - Handles loading, error, and success states
  - Custom CSS to enhance Apple Pay/Google Pay button prominence

**Key Implementation Details:**
- Line 12: Stripe initialization with `loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)`
- Line 27-33: Creates checkout session by calling `/api/checkout-sessions` endpoint
- Line 94-99: Renders the embedded checkout with `EmbeddedCheckoutProvider` and `EmbeddedCheckout` components
- Line 84-93: Custom CSS styling to make wallet buttons more prominent

#### Checkout Page (`src/pages/checkout.tsx`)
- **Purpose**: Main checkout page that integrates the embedded checkout component
- **Features**:
  - Shopping cart validation
  - Loading states with skeleton UI
  - Simple checkout header with logo and navigation
  - Responsive design with max-width container

### 2. Backend API Endpoints

#### Checkout Session Creation (`src/pages/api/checkout-sessions.ts`)
- **Purpose**: Creates Stripe checkout sessions for embedded checkout
- **Configuration**:
  - `ui_mode: 'embedded'` - Enables embedded checkout mode
  - Line 32: Return URL for post-payment redirect
  - Line 33-35: Shipping address collection (US only)
  - Line 36: Billing address collection required
  - Line 37-39: Automatic tax calculation enabled
  - Line 40: Promotion codes allowed
  - Line 41-44: Custom payment intent descriptors

**Line Items Configuration:**
- Line 19-30: Dynamic line items creation from cart data
- Converts prices to cents (line 26)
- Includes product images when available
- Tax behavior set to 'exclusive'

### 3. Stripe Configuration (`src/lib/stripe.ts`)
- **Purpose**: Initializes Stripe instance with secret key
- **Configuration**: Uses Stripe API version `2025-03-31.basil`
- **Security**: Secret key loaded from environment variables

### 4. Return/Success Page (`src/pages/checkout/return.tsx`)

#### Features:
- **Payment Status Handling**: Checks session status (complete/open/error)
- **Confetti Animation**: Celebrates successful payments with react-confetti
- **Order Creation**: Automatically creates WooCommerce order after successful payment
- **User Authentication**: Checks if user is logged in and associates order
- **Comprehensive Data Display**: Shows order details, discounts, line items

#### Server-Side Props:
- Line 335-344: Retrieves checkout session with expanded data
- Handles discount information, customer details, and payment intent
- Provides proper error handling for invalid sessions

## Environment Variables

Required environment variables (see `.env.local.example`):

```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_or_live_key
STRIPE_SECRET_KEY=sk_test_or_live_key
```

## Payment Flow

1. **Cart Items � Checkout Session**
   - User navigates to `/checkout`
   - `EmbeddedCheckout` component loads with cart items
   - API call to `/api/checkout-sessions` creates Stripe session

2. **Payment Processing**
   - Stripe Embedded Checkout renders with payment methods
   - User completes payment within embedded form
   - Stripe processes payment and redirects to return URL

3. **Post-Payment Processing**
   - User redirected to `/checkout/return?session_id={CHECKOUT_SESSION_ID}`
   - Server-side props fetch session details from Stripe
   - Order automatically created in WooCommerce
   - Success page displays with order confirmation

## Payment Methods Supported

- **Card Payments**: Traditional credit/debit cards
- **Digital Wallets**: Apple Pay, Google Pay (automatically displayed when available)
- **Promotion Codes**: Discount codes and coupons
- **Automatic Tax**: Real-time tax calculation
- **International**: Configurable country restrictions (currently US-only for shipping)

## Security Features

- **Automatic Tax Calculation**: Stripe handles tax computation
- **Secure Payment Processing**: PCI-compliant payment handling
- **Environment-based Keys**: Separate test/live environment support
- **Address Validation**: Required billing address collection
- **Statement Descriptors**: Custom payment descriptions ("Groovy Gallery LLC")

## Customization

### CSS Styling
- Custom CSS in `EmbeddedCheckout.tsx` (lines 84-93) enhances wallet button visibility
- Responsive design with Tailwind CSS classes
- Loading skeletons for better UX

### Business Configuration
- Statement descriptor: "Groovy Gallery LLC" with suffix "GGD"
- US-only shipping restrictions
- Automatic tax enabled for accurate pricing
- Promotion codes enabled for marketing campaigns

## Error Handling

- **Frontend**: Loading states, error messages, retry functionality
- **Backend**: Comprehensive error logging and user-friendly error responses
- **Order Creation**: Fallback mechanisms if WooCommerce order creation fails
- **Session Validation**: Proper handling of invalid or expired sessions

## Integration Points

- **WooCommerce**: Order creation after successful payment
- **Shopping Cart Context**: Integration with React context for cart management
- **User Authentication**: Optional user account association
- **Redis**: Session management for cart persistence