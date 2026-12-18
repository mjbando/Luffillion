import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Isolate the disposable Daily Voyage practice server from other dev servers.
  ...(process.env.SEASON2_ART_PREVIEW === "1" ? { distDir: ".next/season2-art-preview", env: { NEXT_PUBLIC_TREASURE_UPDATE: "on" } } : process.env.COLOSSEUM_PREVIEW === "1" ? { distDir: ".next/colosseum-preview", env: { NEXT_PUBLIC_TREASURE_UPDATE: "on" } } : process.env.DAILY_PREVIEW === "1" ? { distDir: ".next/dec06-preview" } : {}),
  // Let Arena's HTTPS preview host load development scripts.
  allowedDevOrigins: ["*.e2b.app", "127.0.0.1"],
  async redirects() {
    // Local previews may redirect their own root; production navigation is unchanged.
    if (process.env.NODE_ENV === "development" && process.env.GRAND_CLASH_PREVIEW === "1") {
      return [{ source: "/", destination: "/preview-grand-clash", permanent: false }];
    }
    if (process.env.NODE_ENV === "development" && process.env.SEASON2_ART_PREVIEW === "1") {
      return [
        {
          source: "/",
          destination: "/preview-season2-lobby?dock=1&premium=1&xp=12000&char=beast-luffy",
          permanent: false,
        },
      ];
    }
    if (process.env.NODE_ENV === "development" && process.env.COLOSSEUM_PREVIEW === "1") {
      return [{ source: "/", destination: "/preview-colosseum", permanent: false }];
    }
    return process.env.NODE_ENV === "development" && process.env.ADVENTURE_PREVIEW === "1"
      ? [{ source: "/", destination: "/adventure", permanent: false }]
      : [];
  },
  headers() {
    const base = [{
      source: "/.well-known/apple-developer-merchantid-domain-association",
      headers: [{ key: "Content-Type", value: "application/octet-stream" }],
    }];
    if (process.env.NODE_ENV === "development" && process.env.COLOSSEUM_PREVIEW === "1") {
      base.push({
        source: "/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, no-cache, must-revalidate" }],
      });
    }
    return base;
  },
};

export default nextConfig;
