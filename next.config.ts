import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the floating Next.js dev badge so local demos look like the real site.
  devIndicators: false,
  // Articles are read from content/ at build time; ship them with any server function too.
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
  // Covers uploaded through the admin panel live in the Supabase "media" bucket.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "gtkvavuvcxbupxugeiaj.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Thumbnails of videos placed inside articles, proxied so readers' browsers don't contact YouTube
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
  },
};

export default nextConfig;
