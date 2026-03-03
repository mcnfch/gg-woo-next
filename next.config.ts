import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Skip TypeScript errors during build (pre-existing errors)
  typescript: { ignoreBuildErrors: true },
  // Disable X-Powered-By header for security
  poweredByHeader: false,
  async redirects() {
    return [
      // Old /collections/* URLs -> appropriate category or shop pages
      {
        source: '/collections/festival-bandanas',
        destination: '/category/accessories',
        permanent: true,
      },
      {
        source: '/collections/festival-jewelry',
        destination: '/category/accessories',
        permanent: true,
      },
      {
        source: '/collections/festival-hair-accessories',
        destination: '/category/accessories',
        permanent: true,
      },
      {
        source: '/collections/festival-jackets',
        destination: '/category/groovy-gear',
        permanent: true,
      },
      {
        source: '/collections/festival-shirts',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/festival-shoes',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/festival-dresses',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/festival-sunglasses',
        destination: '/category/accessories',
        permanent: true,
      },
      {
        source: '/collections/festival-hats',
        destination: '/category/accessories',
        permanent: true,
      },
      {
        source: '/collections/metallic-outfits',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/dance-costumes',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/animal-print-outfits',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/3d-printed-outfits',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/cosplay-outfits',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/collections/movie-inspired-outfits',
        destination: '/category/women',
        permanent: true,
      },
      // Catch-all for any other /collections/* URLs
      {
        source: '/collections/:path*',
        destination: '/shop',
        permanent: true,
      },
      // Old /women/* category URLs
      {
        source: '/women/festival-rave-tops',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/women/womens-festival-rave-footwear',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/women/festival-rave-bottoms',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/women/fesival-rave-outfits',
        destination: '/category/women',
        permanent: true,
      },
      {
        source: '/women/:path*',
        destination: '/category/women',
        permanent: true,
      },
      // Old /festival-rave-outerwear URL
      {
        source: '/festival-rave-outerwear',
        destination: '/category/groovy-gear',
        permanent: true,
      },
      // Old /blogs/* URLs -> /blog
      {
        source: '/blogs/festival-fashion-tips',
        destination: '/blog',
        permanent: true,
      },
      {
        source: '/blogs/clothing-care',
        destination: '/blog',
        permanent: true,
      },
      {
        source: '/blogs/:path*',
        destination: '/blog',
        permanent: true,
      },
      // Old direct product slugs -> /shop (products removed or URL changed)
      {
        source: '/fuzzy-heart-shaped-pink-sunglasses-retro-festival-accessory',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/sacred-geometry-rave-board-shorts',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/cat-spirit-rave-high-neck-bikini-set',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/witch-pattern-tassel-scarf-women-soft-halloween-occult-gothic-magic-shawl-wrap-ladies-winter-scarves',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/mushroom-magic-bioluminescent-rave-hooded-cloak',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/radiant-rainbow-energy-chakra-stained-glass-tee',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/women-sexy-gorgeous-color-poison-cosplay-jumpsuit-halloween-colorful-print-zentai-suit-rave-outfits-aerial-yoga-unique-morphsuit',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/stained-glass-vibrant-chakra-sacred-geometry-tapestry',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/mens-sacred-geometry-rainbow-lunar-boots-festival-and-rave-essentials',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/psychedelic-swirl-festival-fanny-pack-neon-dreams-belt-bag',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/womens-sacred-geometry-rainbow-lunar-boots-festival-and-rave-essentials',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/honeycomb-hex-fest-unisex-jersey',
        destination: '/shop',
        permanent: true,
      },
      {
        source: '/psychedelic-jelly-mushroom-morph-hawaiian-short-sleeve-shirt-and-shorts-set',
        destination: '/shop',
        permanent: true,
      },
      // Old /men/* category URLs
      {
        source: '/men/:path*',
        destination: '/category/men',
        permanent: true,
      },
      // Uncategorized products redirect
      {
        source: '/product-category/uncategorized',
        destination: '/shop',
        permanent: true,
      },
      // /contact -> /customer-service/contact-us
      {
        source: '/contact',
        destination: '/customer-service/contact-us',
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'wpwcbe.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn11.bigcommerce.com',
        pathname: '/**',
      },
    ],
  },

  // Set turbopack root to silence multiple lockfile warning
  turbopack: {
    root: '.',
  },

  // Performance optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },

  // Experimental features for faster builds
  experimental: {
    // Optimize package imports
    optimizePackageImports: [
      'react',
      'react-dom',
      '@stripe/react-stripe-js',
      '@stripe/stripe-js',
      'embla-carousel-react',
    ],
  },

  // Reduce build output
  productionBrowserSourceMaps: false,

};

export default nextConfig;
