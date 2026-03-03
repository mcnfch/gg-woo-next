import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Checkout | Groovy Gallery Designs',
  description: 'Complete your purchase securely. Fast shipping on festival and rave fashion.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
