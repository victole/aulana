import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // ponytail: 4mb = límite de body de Vercel Functions; archivos más grandes → upload directo a Blob
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
