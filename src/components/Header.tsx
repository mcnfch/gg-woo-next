"use client";
import Link from "next/link";
import Image from "next/image";
import AnnouncementBar from "./AnnouncementBar";
import CategoryNav from "./CategoryNav";
import CustomerServiceNav from "./CustomerServiceNav";
import ThemeToggle from "./ThemeToggle";
import CartSlideOut from "./cart/CartSlideOut";
import { useCart } from "@/contexts/CartContext";
import UserMenu from "@/components/UserMenu";
import GlobalSearch from "./GlobalSearch";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

export default function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { isCartOpen, openCart, closeCart, items } = useCart();

  // Close search and mobile menu when navigating to a new page
  useEffect(() => {
    setSearchOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm sticky top-0 z-50">
      <AnnouncementBar />
      {/* Search Bar - appears below announcement bar when open */}
      {searchOpen && (
        <div className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <div className="container mx-auto px-4 py-3">
            <GlobalSearch />
          </div>
        </div>
      )}
      <div className="container mx-auto px-4 py-4">
        {/* Mobile row */}
        <div className="flex items-center justify-between md:hidden">
          {/* Mobile: left logo */}
          <Link href="/" className="hover:opacity-80 transition-opacity">
            <Image
              src="/images/ggd-logo.webp"
              alt="Groovy Gallery Designs"
              width={180}
              height={39}
              sizes="180px"
              quality={60}
              className="h-10 w-auto"
              priority
            />
          </Link>

          {/* Mobile: right icons + menu */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSearchOpen(v => !v)}
              aria-label="Toggle search"
              className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </button>
            <button onClick={openCart} aria-label="Open shopping cart" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium relative">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M4 7V19C4 19.5304 4.21071 20.0391 4.58579 20.4142C4.96086 20.7893 5.46957 21 6 21H18C18.5304 21 19.0391 20.7893 19.4142 20.4142C19.7893 20.0391 20 19.5304 20 19V7H4Z"></path>
                <path d="M16 10C16 11.0609 15.5786 12.0783 14.8284 12.8284C14.0783 13.5786 13.0609 14 12 14C10.9391 14 9.92172 13.5786 9.17157 12.8284C8.42143 12.0783 8 11.0609 8 10"></path>
                <path d="M8 7V5C8 3.93913 8.42143 2.92172 9.17157 2.17157C9.92172 1.42143 10.9391 1 12 1C13.0609 1 14.0783 1.42143 14.8284 2.17157C15.5786 2.92172 16 3.93913 16 5V7"></path>
              </svg>
              {items.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center min-w-[16px]">
                  {items.length}
                </span>
              )}
            </button>
            <ThemeToggle sizeClass="w-4 h-4" />
            <button
              onClick={() => setMobileOpen(v => !v)}
              aria-label="Open menu"
              className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <svg className="w-4 h-4 text-gray-900 dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Desktop row: logo | menu | icons */}
        <div className="hidden md:flex items-center justify-between">
          {/* Left: logo */}
          <Link href="/" className="hover:opacity-80 transition-opacity">
            <Image
              src="/images/ggd-logo.webp"
              alt="Groovy Gallery Designs"
              width={180}
              height={39}
              sizes="180px"
              quality={60}
              className="h-14 w-auto"
              priority
            />
          </Link>
          {/* Middle: menu */}
          <nav className="flex items-center space-x-[27px] flex-1 justify-center pl-8 pr-8">
            <CategoryNav />
            <CustomerServiceNav />
            <Link
              href="/blog"
              className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium whitespace-nowrap text-sm relative flex items-center"
            >
              Blog
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-blue-600 dark:bg-blue-400 transition-all duration-300 group-hover:w-full"></span>
            </Link>
          </nav>
          {/* Right: icons */}
          <div className="flex items-center justify-end space-x-4">
            <button
              onClick={() => setSearchOpen(v => !v)}
              aria-label="Toggle search"
              className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </button>
            <UserMenu size={5} />
            <button onClick={openCart} aria-label="Open shopping cart" className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium relative">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M4 7V19C4 19.5304 4.21071 20.0391 4.58579 20.4142C4.96086 20.7893 5.46957 21 6 21H18C18.5304 21 19.0391 20.7893 19.4142 20.4142C19.7893 20.0391 20 19.5304 20 19V7H4Z"></path>
                <path d="M16 10C16 11.0609 15.5786 12.0783 14.8284 12.8284C14.0783 13.5786 13.0609 14 12 14C10.9391 14 9.92172 13.5786 9.17157 12.8284C8.42143 12.0783 8 11.0609 8 10"></path>
                <path d="M8 7V5C8 3.93913 8.42143 2.92172 9.17157 2.17157C9.92172 1.42143 10.9391 1 12 1C13.0609 1 14.0783 1.42143 14.8284 2.17157C15.5786 2.92172 16 3.93913 16 5V7"></path>
              </svg>
              {items.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center min-w-[16px]">
                  {items.length}
                </span>
              )}
            </button>
            <ThemeToggle sizeClass="w-5 h-5" />
          </div>
        </div>

        {/* Mobile dropdown panel */}
        {mobileOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white dark:bg-gray-900 shadow-lg border-t border-gray-200 dark:border-gray-700 z-50 max-h-[80vh] overflow-y-auto">
            <div className="container mx-auto px-3 py-2">
              <CategoryNav variant="mobile" onNavigate={() => setMobileOpen(false)} />
              <CustomerServiceNav variant="mobile" onNavigate={() => setMobileOpen(false)} />
              <nav aria-label="Blog" className="w-full">
                <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
                  <li>
                    <Link
                      href="/blog"
                      className="block py-2 text-gray-800 dark:text-gray-100 font-medium text-sm"
                      onClick={() => setMobileOpen(false)}
                    >
                      Blog
                    </Link>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        )}

        {/* Cart Slide Out */}
        <CartSlideOut isOpen={isCartOpen} onClose={closeCart} />
      </div>
    </header>
  );
}
