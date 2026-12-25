import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Isolate the disposable Daily Voyage practice server from other dev servers.
  ...(process.env.COLOSSEUM_PREVIEW === "1" ? { distDir: ".next/colosseum-preview", env: { NEXT_PUBLIC_TREASURE_UPDATE: "on" } } : process.env.DAILY_PREVIEW === "1" ? { distDir: ".next/dec06-preview" } : {}),
  // Let Arena's HTTPS preview host load development scripts.
  allowedDevOrigins: ["*.e2b.app", "127.0.0.1"],
  async redirects() {
    // Local previews may redirect their own root; production navigation is unchanged.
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
    if (process.env.NODE_ENV === "production") {
      const keep = (source: string, seconds: number, more = "") => base.push({ source, headers: [{ key: "Cache-Control", value: `public, max-age=${seconds}${more}` }] });
      // Pictures in /art carry a fingerprint in their names, and the battles' code is asked for by version.
      keep("/art/:path*", 31_536_000, ", immutable"); keep("/arena/:name.js", 31_536_000, ", immutable");
      for (const dir of ["/arena/snd", "/arena/art", "/arena/fonts", "/sounds", "/chests", "/mode-covers", "/ranked/finishers"]) keep(`${dir}/:path*`, 86_400, ", stale-while-revalidate=604800");
    }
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
