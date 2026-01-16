import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Groovy Gallery Designs",
  description: "Learn about our privacy practices and how we handle your personal information.",
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-6">
        Privacy Policy
      </h1>

      <div className="wp-content text-gray-800 dark:text-gray-100 space-y-6">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Last updated: {new Date().toLocaleDateString()}
        </p>

        <section>
          <h2 className="text-xl font-semibold mb-4">Information We Collect</h2>
          <p>
            We collect information you provide directly to us, such as when you create an account,
            make a purchase, or contact us for support. This may include your name, email address,
            postal address, phone number, and payment information.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">How We Use Your Information</h2>
          <p>We use the information we collect to:</p>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Process and fulfill your orders</li>
            <li>Communicate with you about your account and orders</li>
            <li>Provide customer service and support</li>
            <li>Send you marketing communications (with your consent)</li>
            <li>Improve our website and services</li>
            <li>Comply with legal obligations</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Cookies and Tracking</h2>
          <p>
            We use cookies and similar tracking technologies to enhance your browsing experience,
            analyze site traffic, and understand where our visitors are coming from. You can
            control cookie preferences through your browser settings or our cookie consent banner.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Information Sharing</h2>
          <p>
            We do not sell, trade, or otherwise transfer your personal information to third parties
            without your consent, except as described in this policy. We may share information with:
          </p>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Service providers who assist us in operating our website and business</li>
            <li>Payment processors to handle transactions</li>
            <li>Shipping companies to fulfill orders</li>
            <li>Legal authorities when required by law</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Data Security</h2>
          <p>
            We implement appropriate security measures to protect your personal information against
            unauthorized access, alteration, disclosure, or destruction. However, no method of
            transmission over the internet is 100% secure.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Your Rights</h2>
          <p>
            Depending on your location, you may have rights regarding your personal information, including:
          </p>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Access to your personal information</li>
            <li>Correction of inaccurate information</li>
            <li>Deletion of your information</li>
            <li>Opt-out of marketing communications</li>
            <li>Data portability</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Contact Us</h2>
          <p>
            If you have questions about this Privacy Policy or our privacy practices, please contact us at:
          </p>
          <div className="mt-2">
            <p>Email: privacy@groovygallerydesigns.com</p>
            <p>
              Mailing Address: Groovy Gallery Designs<br />
              Privacy Department<br />
              [Your Business Address]
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of any changes
            by posting the new policy on this page and updating the &quot;Last updated&quot; date.
          </p>
        </section>
      </div>
    </>
  );
}
