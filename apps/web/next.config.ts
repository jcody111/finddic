import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@lexora/core",
    "@lexora/database",
    "@lexora/design-tokens",
    "@lexora/i18n",
    "@lexora/types",
    "@lexora/utils",
    "@lexora/validation",
  ],
  allowedDevOrigins: ["*.e2b.app", "*.e2b.dev"],
  webpack: (config) => {
    // Required by pdfjs-dist in browser bundles
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
