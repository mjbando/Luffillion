import type { Metadata } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import "@fontsource/vt323/400.css";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import "./globals.css";
import { linkPicture } from "@/lib/colosseum";
import SitePresence from "@/components/SitePresence";
import ChampionPopup from "@/components/ranked/ChampionPopup";
import LoadingGate from "@/components/loading/LoadingGate";
import NoticePopup from "@/components/ranked/NoticePopup";
import FinalsPopup from "@/components/ranked/corrida/FinalsPopup";
import CreatorChest from "@/components/ranked/CreatorChest";

const description = "Seven random One Piece questions per run. The nichest answers score the most, and Luffy runs the whole series.";
/** Pages are rebuilt now and then, so what a link says follows the tournament without an update. */
export const revalidate = 600;
/** The address changes with the picture, so chat apps that keep one for weeks ask for it again. */
export function generateMetadata(): Metadata {
  const now = Date.now(), which = linkPicture(now), image = { url: `/link-picture?v=${which}`, width: 1200, height: 630, alt: which === "home" ? "Luffillion, One Piece trivia" : "The Grand Corrida, Luffillion's 48-hour tournament" };
  const title = which === "soon" ? "The Grand Corrida opens January 3 | Luffillion" : which === "live" ? "The Grand Corrida is live | Luffillion" : "Luffillion";
  const say = which === "home" ? description : which === "soon" ? "A 48-hour tournament. Draw your block, reach the final 100 and fight for the crown." : "Draw your block, reach the final 100 and fight for the crown.";
  return {
    metadataBase: new URL("https://luffillion.com"), title: "Luffillion", description, manifest: "/manifest.webmanifest", icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
    openGraph: { type: "website", siteName: "Luffillion", url: "/", title, description: say, images: [image] },
    twitter: { card: "summary_large_image", title, description: say, images: [image.url] },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <Script src="/arena/audio-session.js?v=1" strategy="beforeInteractive" />
        {/* Google Tag Manager: the same container is installed once on every page. */}
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PXVD8MGG"></script>
        <script dangerouslySetInnerHTML={{ __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());` }} />
        <meta name="google-adsense-account" content="ca-pub-3460671766515899" />
      </head>
      <body className="bg-[#05070f] font-pixel text-slate-100 antialiased">{children}<SitePresence /><ChampionPopup /><NoticePopup /><CreatorChest /><FinalsPopup /><LoadingGate /></body>
    </html>
  );
}
