import { notFound } from "next/navigation";
import type { Metadata } from "next";

type WPPage = {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string; protected: boolean };
  excerpt: { rendered: string };
  date: string;
  link: string;
};

async function fetchPageBySlug(slug: string): Promise<WPPage | null> {
  try {
    const wooBase = (process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || "https://wpwcbe.com").replace(/\/$/, '');
    const res = await fetch(
      `${wooBase}/wp-json/wp/v2/pages?slug=${encodeURIComponent(slug)}`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return null;
    const arr = (await res.json()) as WPPage[];
    return arr[0] || null;
  } catch {
    return null;
  }
}

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPageBySlug(slug);
  const title = page?.title?.rendered?.replace(/<[^>]+>/g, "") || "Page";
  const description = page?.excerpt?.rendered?.replace(/<[^>]+>/g, " ")?.slice(0, 160) || undefined;
  return { title, description };
}

export default async function WordPressPage({ params }: PageProps) {
  const { slug } = await params;
  const page = await fetchPageBySlug(slug);
  if (!page) return notFound();
  
  const cleanTitle = page.title.rendered.replace(/<[^>]+>/g, "");

  return (
    <article className="max-w-4xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          {cleanTitle}
        </h1>
      </header>

      {!page.content.protected && (
        <div
          className="wp-content prose prose-lg dark:prose-invert max-w-none text-gray-800 dark:text-gray-100"
          dangerouslySetInnerHTML={{ __html: page.content.rendered }}
        />
      )}
    </article>
  );
}
