'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Category {
  id: number;
  name: string;
  slug: string;
  parent: number;
  children?: Category[];
}

async function getCategories(): Promise<Category[]> {
  try {
    // Use relative URL for client-side fetching to work with any domain
    const apiUrl = '/api/categories?includeEmpty=true';
    console.log('CategoryNav: Making fetch request to:', apiUrl);
    const response = await fetch(apiUrl, {
      cache: 'no-store' // Client-side fetch doesn't support next.revalidate
    });

    console.log('CategoryNav: Fetch response status:', response.status, response.statusText);

    if (!response.ok) {
      console.error('Failed to fetch categories:', response.statusText);
      return [];
    }

    const data = await response.json();
    console.log('CategoryNav: Received data:', data.length, 'categories');
    return data;

  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
}

function buildCategoryTree(categories: Category[]): Category[] {
  const categoryMap = new Map<number, Category>();
  const rootCategories: Category[] = [];

  // First pass: create map and initialize children arrays
  categories.forEach(cat => {
    categoryMap.set(cat.id, { ...cat, children: [] });
  });

  // Second pass: build tree structure
  categories.forEach(cat => {
    const category = categoryMap.get(cat.id)!;
    if (cat.parent !== 0 && categoryMap.has(cat.parent)) {
      const parent = categoryMap.get(cat.parent)!;
      parent.children!.push(category);
    } else if (cat.parent === 0) {
      rootCategories.push(category);
    }
  });

  const customOrder = [
    'new-arrivals',
    'accessories',
    'men',
    'women',
    'groovy-gear',
    'custom-designs'
  ];

  return rootCategories
    .filter(cat => cat.slug !== 'uncategorized')
    .sort((a, b) => {
      const indexA = customOrder.indexOf(a.slug);
      const indexB = customOrder.indexOf(b.slug);
      
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.name.localeCompare(b.name);
    });
}

interface CategoryNavProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

// Decode common HTML entities that may appear in category names
function decodeHtml(input: string): string {
  if (!input) return input;
  const map: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#8217;': '’',
    '&#8220;': '“',
    '&#8221;': '”',
    '&#038;': '&',
  };
  let out = input.replace(/(&amp;|&lt;|&gt;|&quot;|&#39;|&#8217;|&#8220;|&#8221;|&#038;)/g, (m) => map[m] || m);
  // numeric entities like &#1234;
  out = out.replace(/&#(\d+);/g, (_, code) => {
    try { return String.fromCharCode(parseInt(code, 10)); } catch { return _; }
  });
  // hex entities like &#x1F60A;
  out = out.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => {
    try { return String.fromCharCode(parseInt(code, 16)); } catch { return _; }
  });
  return out;
}

export default function CategoryNav({ variant = 'desktop', onNavigate }: CategoryNavProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    async function fetchCategories() {
      console.log('CategoryNav: Fetching categories...');
      const allCategories = await getCategories();
      console.log('CategoryNav: Received categories:', allCategories.length);
      const tree = buildCategoryTree(allCategories);
      console.log('CategoryNav: Built tree:', tree.length);
      setCategories(tree);
      setLoading(false);
    }
    fetchCategories();
  }, []);

  if (loading || !categories.length) {
    return null;
  }

  if (variant === 'mobile') {
    return (
      <nav aria-label="Categories" className="w-full">
        <ul className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
          {categories.map((category) => {
            const hasChildren = !!(category.children && category.children.length);
            const isOpen = openIds.has(category.id);
            return (
              <li key={category.id}>
                <div className="flex items-center justify-between py-2">
                  <Link
                    href={`/category/${category.slug}`}
                    className="text-gray-800 dark:text-gray-100 font-medium text-sm"
                    onClick={onNavigate}
                  >
                    {decodeHtml(category.name)}
                  </Link>
                  {hasChildren && (
                    <button
                      aria-expanded={isOpen}
                      aria-controls={`cat-${category.id}`}
                      className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
                      onClick={() => {
                        setOpenIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(category.id)) next.delete(category.id);
                          else next.add(category.id);
                          return next;
                        });
                      }}
                    >
                      <svg
                        className={`w-3 h-3 text-gray-900 dark:text-white transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  )}
                </div>
                {hasChildren && isOpen && (
                  <div id={`cat-${category.id}`} className="pb-1 pl-3">
                    <ul className="space-y-0.5">
                      {category.children!.map((child) => (
                        <li key={child.id} className="space-y-0.5">
                          <Link
                            href={`/category/${child.slug}`}
                            className="block py-1.5 text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 text-sm"
                            onClick={onNavigate}
                          >
                            {decodeHtml(child.name)}
                          </Link>
                          {child.children && child.children.length > 0 && (
                            <ul className="pl-2 space-y-0.5 border-l border-gray-200 dark:border-gray-700">
                              {child.children.map((grand) => (
                                <li key={grand.id}>
                                  <Link
                                    href={`/category/${grand.slug}`}
                                    className="block py-1 text-xs text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400"
                                    onClick={onNavigate}
                                  >
                                    {decodeHtml(grand.name)}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // Desktop navigation
  return (
    <>
      {categories.map((category) => (
        <div key={category.id} className="relative group">
          <Link
            href={`/category/${category.slug}`}
            className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium whitespace-nowrap text-sm relative flex items-center"
          >
            {decodeHtml(category.name)}
            {category.children && category.children.length > 0 && (
              <svg
                className="w-4 h-4 ml-1 text-gray-900 dark:text-white transition-transform group-hover:rotate-180"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-blue-600 dark:bg-blue-400 transition-all duration-300 group-hover:w-full"></span>
          </Link>

          {/* Dropdown Menu */}
          {category.children && category.children.length > 0 && (
            <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 border border-gray-200 dark:border-gray-600">
              <div className="py-2">
                {category.children.map((child) => (
                  <div
                    key={child.id}
                    className="px-4 py-3 border-b border-gray-100 dark:border-gray-600 last:border-b-0"
                  >
                    <Link
                      href={`/category/${child.slug}`}
                      className="block text-gray-700 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 transition-colors font-medium"
                    >
                      {decodeHtml(child.name)}
                    </Link>
                    {child.children && child.children.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {child.children.map((grand) => (
                          <Link
                            key={grand.id}
                            href={`/category/${grand.slug}`}
                            className="block text-sm text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
                          >
                            {decodeHtml(grand.name)}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </>
  );
}
