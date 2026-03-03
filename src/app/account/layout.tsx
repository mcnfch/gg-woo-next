import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Account | Groovy Gallery Designs',
  description: 'Manage your account, view orders, and update your information.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
