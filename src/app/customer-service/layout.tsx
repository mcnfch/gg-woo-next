import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    template: "%s | Customer Service | Groovy Gallery Designs",
    default: "Customer Service | Groovy Gallery Designs",
  },
};

export default function CustomerServiceLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="px-4 py-8">
      <div className="mx-auto w-full max-w-3xl">
        {children}
      </div>
    </main>
  );
}

