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
      // Album covers, artist photos and playlist covers on the Listening page come from Spotify.
      { protocol: "https", hostname: "i.scdn.co", pathname: "/image/**" },
      { protocol: "https", hostname: "mosaic.scdn.co" },
      { protocol: "https", hostname: "**.spotifycdn.com" },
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
