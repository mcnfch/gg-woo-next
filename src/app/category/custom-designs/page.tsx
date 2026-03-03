import type { Metadata } from 'next';
import CustomDesignsClient from './CustomDesignsClient';

export const metadata: Metadata = {
  title: 'Custom Designs | Create Your Unique Festival Look | Groovy Gallery Designs',
  description: 'Design your own unique festival fashion. Remix existing looks, upload your own art, or let us create something special just for you.',
  openGraph: {
    title: 'Custom Designs | Groovy Gallery Designs',
    description: 'Create your own unique festival fashion with our custom design service.',
    type: 'website',
  },
};

export default function CustomDesignsPage() {
  return <CustomDesignsClient />;
}
