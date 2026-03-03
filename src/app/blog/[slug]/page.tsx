import Image, { type ImageLoaderProps } from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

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
  content: { rendered: string; protected: boolean };
  excerpt: { rendered: string };
  date: string;
  _embedded?: WPEmbedded;
  link: string;
};

const passthroughLoader = ({ src }: ImageLoaderProps) => src;

async function fetchPostBySlug(slug: string): Promise<WPPost | null> {
  try {
    const wooBase = (process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || "https://wpwcbe.com").replace(/\/$/, '');
    const res = await fetch(
      `${wooBase}/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_embed`,
      { next: { revalidate: 600 } }
    );
    if (!res.ok) return null;
    const arr = (await res.json()) as WPPost[];
    return arr[0] || null;
  } catch {
    return null;
  }
}

interface BlogPostPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchPostBySlug(slug);
  const title = post?.title?.rendered?.replace(/<[^>]+>/g, "") || "Blog Post";
  const description = post?.excerpt?.rendered?.replace(/<[^>]+>/g, " ")?.slice(0, 160) || undefined;
  return { title, description };
}

function getFeatured(post: WPPost): { src: string | null; alt: string } {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  const src = media?.source_url || null;
  const alt = media?.alt_text || post.title?.rendered?.replace(/<[^>]+>/g, "") || "";
  return { src, alt };
}

function isNextImageAllowed(src: string): boolean {
  try {
    if (src.startsWith("/")) return true;
    const u = new URL(src);
    const allowed = new Set<string>(["cdn11.bigcommerce.com"]);
    const wooHost = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL
      ? new URL(process.env.NEXT_PUBLIC_WOOCOMMERCE_URL).hostname
      : null;
    const baseHost = process.env.NEXT_PUBLIC_BASE_URL
      ? new URL(process.env.NEXT_PUBLIC_BASE_URL).hostname
      : null;
    if (wooHost) allowed.add(wooHost);
    if (baseHost) allowed.add(baseHost);
    return allowed.has(u.hostname);
  } catch {
    return false;
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await fetchPostBySlug(slug);
  if (!post) return notFound();
  const { src, alt } = getFeatured(post);
  const cleanTitle = post.title.rendered.replace(/<[^>]+>/g, "");

  const renderImage = (imageSrc: string) => {
    const allowOptimization = isNextImageAllowed(imageSrc);
    return allowOptimization ? (
      <Image src={imageSrc} alt={alt} fill className="object-cover" sizes="100vw" />
    ) : (
      <Image
        src={imageSrc}
        alt={alt}
        fill
        className="object-cover"
        sizes="100vw"
        loader={passthroughLoader}
        unoptimized
      />
    );
  };

  return (
    <article>
      <header className="mb-6">
        <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
          {cleanTitle}
        </h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {new Date(post.date).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </header>

      {src && (
        <div className="relative w-full mb-6 rounded-lg overflow-hidden" style={{ aspectRatio: "16 / 9" }}>
          {renderImage(src)}
        </div>
      )}

      {!post.content.protected && (
        <div
          className="wp-content text-gray-800 dark:text-gray-100"
          dangerouslySetInnerHTML={{ __html: post.content.rendered }}
        />
      )}
    </article>
  );
}
