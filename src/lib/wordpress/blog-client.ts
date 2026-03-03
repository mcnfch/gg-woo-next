/**
 * WordPress Blog API Client
 * Fetches blog posts from WordPress REST API using WooCommerce credentials
 */

interface WPBlogPost {
  id: number;
  date: string;
  date_gmt: string;
  modified: string;
  modified_gmt: string;
  slug: string;
  status: string;
  type: string;
  link: string;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
    protected: boolean;
  };
  excerpt: {
    rendered: string;
    protected: boolean;
  };
  author: number;
  featured_media: number;
  comment_status: string;
  ping_status: string;
  sticky: boolean;
  categories: number[];
  tags: number[];
  _embedded?: {
    'wp:featuredmedia'?: Array<{
      id: number;
      source_url: string;
      alt_text: string;
      media_details?: {
        sizes?: {
          medium?: { source_url: string };
          large?: { source_url: string };
          full?: { source_url: string };
        };
      };
    }>;
    author?: Array<{
      id: number;
      name: string;
      avatar_urls?: Record<string, string>;
    }>;
  };
}

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  modified: string;
  author: {
    name: string;
    avatar?: string;
  };
  featuredImage?: {
    url: string;
    alt: string;
  };
  categories: number[];
  tags: number[];
}

function getConfig() {
  const url = process.env.WOOCOMMERCE_URL || process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
  const key = process.env.WOOCOMMERCE_KEY || process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
  const secret = process.env.WOOCOMMERCE_SECRET || process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

  if (!url || !key || !secret) {
    throw new Error('WordPress/WooCommerce configuration missing. Check your environment variables.');
  }

  return { url, key, secret };
}

function createAuthHeader(key: string, secret: string): string {
  return `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;
}

async function wpFetch<T>(endpoint: string): Promise<T> {
  const config = getConfig();
  const baseUrl = config.url.replace(/\/$/, '');
  const url = `${baseUrl}/wp-json/wp/v2/${endpoint}`;

  const response = await fetch(url, {
    headers: {
      'Authorization': createAuthHeader(config.key, config.secret),
      'Content-Type': 'application/json',
    },
    next: {
      revalidate: 300, // Cache for 5 minutes
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`WordPress API Error (${response.status}):`, {
      endpoint,
      status: response.status,
      body: errorText.slice(0, 500),
    });
    throw new Error(`WordPress API request failed: ${response.status}`);
  }

  return response.json();
}

function transformPost(post: WPBlogPost): BlogPost {
  const featuredMedia = post._embedded?.['wp:featuredmedia']?.[0];
  const author = post._embedded?.author?.[0];

  return {
    id: post.id,
    slug: post.slug,
    title: post.title.rendered,
    excerpt: post.excerpt.rendered,
    content: post.content.rendered,
    date: post.date,
    modified: post.modified,
    author: {
      name: author?.name || 'Unknown',
      avatar: author?.avatar_urls?.['96'] || author?.avatar_urls?.['48'],
    },
    featuredImage: featuredMedia ? {
      url: featuredMedia.media_details?.sizes?.large?.source_url || 
           featuredMedia.media_details?.sizes?.full?.source_url ||
           featuredMedia.source_url,
      alt: featuredMedia.alt_text || post.title.rendered,
    } : undefined,
    categories: post.categories,
    tags: post.tags,
  };
}

/**
 * Get all blog posts with pagination
 */
export async function getBlogPosts(params: {
  page?: number;
  per_page?: number;
  categories?: number[];
  tags?: number[];
  search?: string;
} = {}): Promise<BlogPost[]> {
  const searchParams = new URLSearchParams({
    _embed: 'true',
    per_page: (params.per_page || 10).toString(),
    page: (params.page || 1).toString(),
    status: 'publish',
  });

  if (params.categories?.length) {
    searchParams.set('categories', params.categories.join(','));
  }
  if (params.tags?.length) {
    searchParams.set('tags', params.tags.join(','));
  }
  if (params.search) {
    searchParams.set('search', params.search);
  }

  const posts = await wpFetch<WPBlogPost[]>(`posts?${searchParams.toString()}`);
  return posts.map(transformPost);
}

/**
 * Get a single blog post by slug
 */
export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const posts = await wpFetch<WPBlogPost[]>(`posts?slug=${encodeURIComponent(slug)}&_embed=true&status=publish`);
  if (!posts.length) return null;
  return transformPost(posts[0]);
}

/**
 * Get a single blog post by ID
 */
export async function getBlogPostById(id: number): Promise<BlogPost | null> {
  try {
    const post = await wpFetch<WPBlogPost>(`posts/${id}?_embed=true`);
    if (post.status !== 'publish') return null;
    return transformPost(post);
  } catch {
    return null;
  }
}

/**
 * Get all post slugs for static generation
 */
export async function getAllBlogSlugs(): Promise<string[]> {
  const allSlugs: string[] = [];
  let page = 1;
  const perPage = 100;

  while (true) {
    const posts = await wpFetch<WPBlogPost[]>(`posts?per_page=${perPage}&page=${page}&status=publish`);
    allSlugs.push(...posts.map(p => p.slug));

    if (posts.length < perPage) break;
    page++;

    if (page > 20) break; // Safety limit
  }

  return allSlugs;
}
