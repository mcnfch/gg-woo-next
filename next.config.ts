import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ggbe.groovygallerydesigns.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'woo.groovygallerydesigns.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn11.bigcommerce.com',
        pathname: '/**',
      },
    ],
  },

  // Performance optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },

  // Experimental features for faster builds
  experimental: {
    // Use worker threads for faster builds
    webpackBuildWorker: true,
    // Enable parallel route processing
    parallelServerCompiles: true,
    parallelServerBuildTraces: true,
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

  // Optimize chunking
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            default: false,
            vendors: false,
            // Vendor chunk
            vendor: {
              name: 'vendor',
              chunks: 'all',
              test: /node_modules/,
              priority: 20,
            },
            // Common chunk
            common: {
              name: 'common',
              minChunks: 2,
              chunks: 'all',
              priority: 10,
              reuseExistingChunk: true,
              enforce: true,
            },
          },
        },
      };
    }
    return config;
  },
};

export default nextConfig;
