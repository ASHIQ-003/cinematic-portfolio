import type { NextConfig } from "next";

const IMMUTABLE_CACHE = [
  {
    key: "Cache-Control",
    value: "public, max-age=31536000, immutable",
  },
];

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: false,
  },
  async headers() {
    return [
      { source: "/about-seq/:path*", headers: IMMUTABLE_CACHE },
      { source: "/about-seq-mobile/:path*", headers: IMMUTABLE_CACHE },
      { source: "/bridges/:path*", headers: IMMUTABLE_CACHE },
      { source: "/bridges-mobile/:path*", headers: IMMUTABLE_CACHE },
      { source: "/models/:path*", headers: IMMUTABLE_CACHE },
      { source: "/previews/:path*", headers: IMMUTABLE_CACHE },
      { source: "/images/:path*", headers: IMMUTABLE_CACHE },
    ];
  },
};

export default nextConfig;
