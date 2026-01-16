import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    template: "%s | Blog | Groovy Gallery Designs",
    default: "Blog | Groovy Gallery Designs",
  },
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="px-4 py-8">
      <div className="mx-auto w-full max-w-6xl">
        {children}
      </div>
    </main>
  );
}

