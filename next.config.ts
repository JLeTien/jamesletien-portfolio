import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["exifr"],
  images: {
    // 75 is Next's default; project covers ask for 90 so large photos stay crisp.
    qualities: [75, 90],
    // Film posters on the Films page come from Letterboxd; their cast photos and stills from TMDB.
    remotePatterns: [
      { protocol: "https", hostname: "a.ltrbxd.com", pathname: "/resized/**" },
      { protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" },
    ],
  },
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
