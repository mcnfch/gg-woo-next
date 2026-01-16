import Image, { type ImageLoaderProps } from "next/image";
import Link from "next/link";

type WPFeaturedMedia = {
  source_url?: string;
  alt_text?: string;
};

type WPEmbedded = {
  "wp:featuredmedia"?: WPFeaturedMedia[];
};

type WPPost = {
  id: number;
  slug: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content?: { rendered: string };
  date: string;
  _embedded?: WPEmbedded;
  link: string;
};

const passthroughLoader = ({ src }: ImageLoaderProps) => src;

function getFeatured(post: WPPost): { src: string | null; alt: string } {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  const src = media?.source_url || null;
  const alt = media?.alt_text || post.title?.rendered?.replace(/<[^>]+>/g, "") || "";
  return { src, alt };
}

function getPreviewImage(post: WPPost): { src: string; alt: string } {
  const { src, alt } = getFeatured(post);
  if (src) return { src, alt };
  const html = post.content?.rendered || post.excerpt?.rendered || "";
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match && match[1]) {
    return { src: match[1], alt };
  }
  return { src: "/images/placeholder-product.jpg", alt: alt || "Blog image" };
}

function isNextImageAllowed(src: string): boolean {
  try {
    if (src.startsWith("/")) return true;
    const u = new URL(src);
    return [
      "ggbe.groovygallerydesigns.com",
      "woo.groovygallerydesigns.com",
      "cdn11.bigcommerce.com",
    ].includes(u.hostname);
  } catch {
    return false;
  }
}

async function getPosts(): Promise<WPPost[]> {
  try {
    const res = await fetch(
      "https://woo.groovygallerydesigns.com/wp-json/wp/v2/posts?per_page=100&_embed",
      { next: { revalidate: 600 } }
    );
    if (!res.ok) return [];
    return (await res.json()) as WPPost[];
  } catch {
    return [];
  }
}

export default async function BlogIndexPage() {
  const posts = await getPosts();

  return (
    <div>
      <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-6">
        Blog
      </h1>

      {posts.length === 0 && (
        <p className="text-gray-700 dark:text-gray-200">No posts yet. Please check back soon.</p>
      )}

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {posts.map((post) => {
          const { src, alt } = getPreviewImage(post);
          const cleanTitle = post.title.rendered.replace(/<[^>]+>/g, "");
          const cleanExcerpt = post.excerpt.rendered
            .replace(/<[^>]+>/g, " ")
            .replace(/&[^;]+;/g, " ")
            .trim()
            .slice(0, 160);
          const allowOptimization = isNextImageAllowed(src);

          return (
            <li
              key={post.id}
              className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden hover:shadow-md transition-shadow"
            >
              <Link href={`/blog/${post.slug}`} className="block group">
                <div className="relative w-full" style={{ aspectRatio: "16 / 9" }}>
                  {allowOptimization ? (
                    <Image
                      src={src}
                      alt={alt}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    />
                  ) : (
                    <Image
                      src={src}
                      alt={alt}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      loader={passthroughLoader}
                      unoptimized
                    />
                  )}
                </div>
                <div className="p-4">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {cleanTitle}
                  </h2>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-3">{cleanExcerpt}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
