import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/vt323/400.css";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import "./globals.css";
import SitePresence from "@/components/SitePresence";
import ChampionPopup from "@/components/ranked/ChampionPopup";
import LoadingGate from "@/components/loading/LoadingGate";
import NoticePopup from "@/components/ranked/NoticePopup";

export const metadata: Metadata = {
  title: "Luffillion",
  description: "Seven random One Piece questions per run. The nichest answers score the most, and Luffy runs the whole series.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Google Tag Manager: the same container is installed once on every page. */}
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PXVD8MGG"></script>
        <script dangerouslySetInnerHTML={{ __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());` }} />
        {/* Google AdSense. Ad formats and placement are set in the AdSense dashboard (Ads → By site). */}
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3460671766515899" crossOrigin="anonymous"></script>
      </head>
      <body className="bg-[#05070f] font-pixel text-slate-100 antialiased">{children}<SitePresence /><ChampionPopup /><NoticePopup /><LoadingGate /></body>
    </html>
  );
}
