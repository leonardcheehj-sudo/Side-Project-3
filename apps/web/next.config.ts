import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,

  /**
   * `@homeos/ui` ships TypeScript source, not a bundle — Next has to compile it
   * so `'use client'` boundaries survive and Tailwind can see the class names.
   */
  transpilePackages: ['@homeos/ui'],

  typescript: {
    // A type error must fail the production build, never be skipped.
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },

  images: {
    formats: ['image/avif', 'image/webp'],
  },

  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
};

export default config;
