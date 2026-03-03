import { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { getProducts, getCategories } from '@/lib/woocommerce';

export const revalidate = 3600; // Revalidate every hour

async function getBaseUrl(): Promise<string> {
  const headersList = await headers();
  const host = headersList.get('host');
  const protocol = headersList.get('x-forwarded-proto') || 
                   (host?.includes('localhost') ? 'http' : 'https');
  
  if (host) {
    return `${protocol}://${host}`;
  }
  
  return process.env.NEXT_PUBLIC_BASE_URL || 'https://wpwcbe.com';
}

type WPPost = {
  id: number;
  slug: string;
  date: string;
  modified: string;
};

type WPPage = {
  id: number;
  slug: string;
  date: string;
  modified: string;
};

async function fetchWordPressPosts(): Promise<WPPost[]> {
  try {
    const wooBase = (process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || 'https://wpwcbe.com').replace(/\/$/, '');
    const res = await fetch(
      `${wooBase}/wp-json/wp/v2/posts?per_page=100`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

async function fetchWordPressPages(): Promise<WPPage[]> {
  try {
    const wooBase = (process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || 'https://wpwcbe.com').replace(/\/$/, '');
    const res = await fetch(
      `${wooBase}/wp-json/wp/v2/pages?per_page=100`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await getBaseUrl();

  try {
    // Fetch all data in parallel
    const [products, categories, posts, pages] = await Promise.all([
      getProducts({ per_page: 100 }),
      getCategories({ hide_empty: true }),
      fetchWordPressPosts(),
      fetchWordPressPages()
    ]);

    // Static pages
    const staticPages: MetadataRoute.Sitemap = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      {
        url: `${baseUrl}/shop`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
      },
      {
        url: `${baseUrl}/blog`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/customer-service/about-us`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${baseUrl}/customer-service/contact-us`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${baseUrl}/customer-service/privacy-policy`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${baseUrl}/customer-service/shipping`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${baseUrl}/customer-service/refunds-and-returns`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
      {
        url: `${baseUrl}/customer-service/our-sustainability-practices`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
    ];

    // Category pages
    const categoryPages: MetadataRoute.Sitemap = categories
      .filter(cat => cat.slug !== 'uncategorized')
      .map(category => ({
        url: `${baseUrl}/category/${category.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }));

    // Product pages
    const productPages: MetadataRoute.Sitemap = products.map(product => ({
      url: `${baseUrl}/pdp/${product.slug}`,
      lastModified: new Date(product.date_modified || product.date_created),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));

    // Blog posts
    const blogPages: MetadataRoute.Sitemap = posts.map(post => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.modified || post.date),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }));

    // WordPress pages (generic /page/[slug] routes)
    const wpPages: MetadataRoute.Sitemap = pages.map(page => ({
      url: `${baseUrl}/page/${page.slug}`,
      lastModified: new Date(page.modified || page.date),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    }));

    // If we hit the 100 product limit, fetch more pages
    let allProducts = [...products];
    if (products.length === 100) {
      let page = 2;
      let hasMore = true;

      while (hasMore) {
        const nextBatch = await getProducts({ per_page: 100, page });
        if (nextBatch.length > 0) {
          allProducts = [...allProducts, ...nextBatch];
          page++;
        } else {
          hasMore = false;
        }

        // Safety limit to prevent infinite loops
        if (page > 50) break;
      }

      // Generate product pages for all products
      const additionalProductPages: MetadataRoute.Sitemap = allProducts
        .slice(100)
        .map(product => ({
          url: `${baseUrl}/pdp/${product.slug}`,
          lastModified: new Date(product.date_modified || product.date_created),
          changeFrequency: 'weekly' as const,
          priority: 0.7,
        }));

      return [...staticPages, ...categoryPages, ...productPages, ...additionalProductPages, ...blogPages, ...wpPages];
    }

    return [...staticPages, ...categoryPages, ...productPages, ...blogPages, ...wpPages];
  } catch (error) {
    console.error('Error generating sitemap:', error);

    // Return at least the homepage if there's an error
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
    ];
  }
}
