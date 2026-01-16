import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us | Groovy Gallery Designs",
  description: "Get in touch about orders, returns, or general inquiries.",
};

export default function ContactUsPage() {
  return (
    <>
      <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-6">
        Contact Us
      </h1>

      <p className="text-gray-700 dark:text-gray-200 mb-6">
        Have a question about your order, shipping, or returns? Send us a message and we’ll get back to you.
      </p>

      <ContactForm />

      <div className="mt-8 text-sm text-gray-600 dark:text-gray-300">
        <p>
          Prefer email? Reach us at
          {" "}
          <a href="mailto:support@groovygallerydesigns.com" className="underline text-blue-600 dark:text-blue-400">support@groovygallerydesigns.com</a>.
        </p>
        <p className="mt-2">Typical response time: 1–2 business days.</p>
      </div>
    </>
  );
}
