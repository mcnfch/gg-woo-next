import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Groovy Gallery Designs",
  description: "Read our terms of service and conditions for using Groovy Gallery Designs.",
};

export default function TermsOfServicePage() {
  return (
    <>
      <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-6">
        Terms of Service
      </h1>

      <div className="wp-content text-gray-800 dark:text-gray-100 space-y-6">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Last updated: {new Date().toLocaleDateString()}
        </p>

        <section>
          <h2 className="text-xl font-semibold mb-4">Agreement to Terms</h2>
          <p>
            By accessing or using our website at wpwcbe.com, you agree to be bound by these 
            Terms of Service and all applicable laws and regulations. If you do not agree with any of 
            these terms, you are prohibited from using or accessing this site.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Use License</h2>
          <p>
            Permission is granted to temporarily view and purchase products on Groovy Gallery Designs 
            for personal, non-commercial use only. This is the grant of a license, not a transfer of title, 
            and under this license you may not:
          </p>
          <ul className="list-disc ml-6 mt-2 space-y-1">
            <li>Modify or copy our materials except for personal use</li>
            <li>Use materials for any commercial purpose or public display</li>
            <li>Attempt to decompile or reverse engineer any software on our website</li>
            <li>Remove any copyright or proprietary notations from our materials</li>
            <li>Transfer materials to another person or mirror materials on any other server</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Product Information</h2>
          <p>
            We strive to display our products and their colors as accurately as possible. However, 
            we cannot guarantee that your device&apos;s display will accurately reflect the actual colors 
            of our products. Product descriptions and images are for illustrative purposes only.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Pricing and Availability</h2>
          <p>
            All prices are listed in USD and are subject to change without notice. We reserve the right 
            to modify or discontinue any product without notice. We shall not be liable to you or any 
            third party for any modification, price change, or discontinuance of products.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Orders and Payment</h2>
          <p>
            By placing an order, you represent that the products ordered will be used only in a lawful manner. 
            We reserve the right to refuse any order you place with us. We may limit or cancel quantities 
            purchased per person, household, or order.
          </p>
          <p className="mt-2">
            Payment must be received prior to the acceptance of an order. We accept major credit cards 
            and various payment methods as displayed at checkout.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Shipping and Delivery</h2>
          <p>
            Shipping times and costs vary depending on the destination and shipping method selected. 
            We are not responsible for delays caused by customs, weather, or other factors outside 
            our control. Risk of loss and title for items pass to you upon delivery to the carrier.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Returns and Refunds</h2>
          <p>
            Please refer to our Refunds and Returns policy for detailed information about our return 
            process, eligibility requirements, and refund procedures.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Intellectual Property</h2>
          <p>
            All content on this website, including text, graphics, logos, images, and software, 
            is the property of Groovy Gallery Designs or its content suppliers and is protected 
            by international copyright laws.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Limitation of Liability</h2>
          <p>
            In no event shall Groovy Gallery Designs or its suppliers be liable for any damages 
            (including, without limitation, damages for loss of data or profit) arising out of the 
            use or inability to use the materials on our website, even if we have been notified 
            of the possibility of such damage.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Governing Law</h2>
          <p>
            These terms and conditions are governed by and construed in accordance with applicable 
            laws, and you irrevocably submit to the exclusive jurisdiction of the courts in that 
            location.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">Contact Information</h2>
          <p>
            If you have any questions about these Terms of Service, please contact us at:
          </p>
          <div className="mt-2">
            <p>Email: me@matt.forbush.biz</p>
          </div>
        </section>
      </div>
    </>
  );
}
