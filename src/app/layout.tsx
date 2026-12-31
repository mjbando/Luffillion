import type { Metadata } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import "@fontsource/vt323/400.css";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import "./globals.css";
import SitePresence from "@/components/SitePresence";
import ChampionPopup from "@/components/ranked/ChampionPopup";
import LoadingGate from "@/components/loading/LoadingGate";
import NoticePopup from "@/components/ranked/NoticePopup";
import CreatorChest from "@/components/ranked/CreatorChest";

export const metadata: Metadata = {
  title: "Luffillion",
  description: "Seven random One Piece questions per run. The nichest answers score the most, and Luffy runs the whole series.",
};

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
      <body className="bg-[#05070f] font-pixel text-slate-100 antialiased">{children}<SitePresence /><ChampionPopup /><NoticePopup /><CreatorChest /><LoadingGate /></body>
    </html>
  );
}
