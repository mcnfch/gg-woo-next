"use client";
import Link from "next/link";

interface Props {
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}

const links = [
  { name: "Contact Us", href: "/customer-service/contact-us" },
  { name: "About Us", href: "/customer-service/about-us" },
  { name: "Shipping", href: "/customer-service/shipping" },
  { name: "Our Sustainability Practices", href: "/customer-service/our-sustainability-practices" },
  { name: "Refunds and Returns", href: "/customer-service/refunds-and-returns" },
  { name: "Privacy Policy", href: "/customer-service/privacy-policy" },
];

export default function CustomerServiceNav({ variant = "desktop", onNavigate }: Props) {
  if (variant === "mobile") {
    return (
      <nav aria-label="Customer Service" className="w-full mt-1">
        <div className="py-2">
          <div className="text-gray-800 dark:text-gray-100 font-medium mb-0.5 text-sm">Customer Service</div>
          <ul className="space-y-0.5">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="block py-1.5 text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 text-sm"
                  onClick={onNavigate}
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    );
  }

  // desktop variant
  return (
    <div className="relative group">
      <span className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium whitespace-nowrap text-sm relative flex items-center cursor-default">
        Customer Service
        <svg
          className="w-4 h-4 ml-1 text-gray-900 dark:text-white transition-transform group-hover:rotate-180"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
        <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-blue-600 dark:bg-blue-400 transition-all duration-300 group-hover:w-full"></span>
      </span>

      <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 border border-gray-200 dark:border-gray-600">
        <div className="py-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="block px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-purple-600 dark:hover:text-purple-400 transition-colors border-b border-gray-100 dark:border-gray-600 last:border-b-0"
            >
              <div className="font-medium">{l.name}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

