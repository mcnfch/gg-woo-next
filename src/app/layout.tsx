import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider } from "@/contexts/AuthContext";

// Dynamically import non-critical components to reduce initial bundle
const AuthModal = dynamic(() => import("@/components/AuthModal"));
const CookieConsent = dynamic(() => import("@/components/CookieConsent"));
const CartSlideOutWrapper = dynamic(() => import("@/components/cart/CartSlideOutWrapper"));

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: 'Groovy Gallery Designs | Festival & Rave Fashion',
    template: '%s',
  },
  description: 'Your source for unique festival and rave fashion. Shop holographic jackets, rave wear, festival accessories, and camping gear at Groovy Gallery Designs.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://wpwcbe.com'),
  openGraph: {
    type: 'website',
    siteName: 'Groovy Gallery Designs',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {process.env.NEXT_PUBLIC_WOOCOMMERCE_URL && (
          <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_WOOCOMMERCE_URL} />
        )}
        <link rel="dns-prefetch" href="https://js.stripe.com" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white dark:bg-gray-900`}
      >
        <ThemeProvider>
          <CartProvider>
            <AuthProvider>
              <Header />
              <main className="min-h-[60vh]">
                {children}
              </main>
              <Footer />
              <AuthModal />
              <CookieConsent />
              <CartSlideOutWrapper />
            </AuthProvider>
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
