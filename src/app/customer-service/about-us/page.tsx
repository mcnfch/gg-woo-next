import type { Metadata } from "next";

type WPPage = {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string; protected: boolean };
  link: string;
};

export const metadata: Metadata = {
  title: "About Us | Groovy Gallery Designs",
  description: "Learn about Groovy Gallery Designs and the story behind our brand.",
};

async function getAboutPage(): Promise<WPPage | null> {
  try {
    const wooBase = (process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || "https://wpwcbe.com").replace(/\/$/, '');
    const res = await fetch(
      `${wooBase}/wp-json/wp/v2/pages?slug=about-us`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return null;
    const arr = (await res.json()) as WPPage[];
    return arr[0] || null;
  } catch {
    return null;
  }
}

export default async function AboutUsPage() {
  const page = await getAboutPage();

  return (
    <>
      <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-6">
        {page?.title?.rendered || "About Us"}
      </h1>

      {!page && (
        <p className="text-gray-600 dark:text-gray-300">Unable to load content right now. Please try again later.</p>
      )}

      {page && !page.content.protected && (
        <div
          className="wp-content text-gray-800 dark:text-gray-100"
          dangerouslySetInnerHTML={{ __html: page.content.rendered }}
        />
      )}
    </>
  );
}
