"use client";

import { useEffect } from "react";
import CharacterPortrait from "@/components/CharacterPortrait";
import { BEAST_CONCEPTS } from "./concept-data";

const comparisons = [
  { id: "davy-jones", label: "Davy Jones · existing" },
  { id: "afro-luffy", label: "Afro Luffy · existing" },
  { id: "luffy-gear-5-bajrang", label: "Gear 5 · existing" },
  { id: "joy-boy", label: "Joy Boy · existing" },
] as const;

export default function BeastStudy() {
  useEffect(() => {
    // Isolate the shared presence heartbeat and any other account APIs.
    const original = window.fetch;
    const isolated: typeof window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) return Promise.resolve(Response.json({ ok: true, ban: null }));
      return original(input, init);
    };
    window.fetch = isolated;
    return () => { if (window.fetch === isolated) window.fetch = original; };
  }, []);
  return <main className="study">
    <h1>Beast Luffy · pose studies</h1>
    <p>Exploratory drafts only. Not unlockable, animated, approved, or part of the playable roster.</p>
    <p>Existing Mythic portraits use the real game renderer. New studies use the same nominal display box; color is an interpretation of monochrome manga.</p>
    {[64, 88, 150].map(size => <section key={size} data-size={size}>
      <h2>{size}px · {size === 64 ? "chest collection" : size === 88 ? "crew collection" : "Ranked portrait"}</h2>
      <div className="cards">
        {comparisons.map(c => <article key={c.id} data-comparison={c.id}>
          <div className="art"><CharacterPortrait characterId={c.id} size={size} /></div><strong>{c.label}</strong>
        </article>)}
        {BEAST_CONCEPTS.map(c => <article key={c.name} data-concept={c.name}>
          <div className="art"><svg width={size} height={size} viewBox="0 0 96 96" shapeRendering="crispEdges" aria-label={`Beast ${c.name} study`}><image href={c.src} width="96" height="96" style={{ imageRendering: "pixelated" }} /></svg></div><strong>Beast · {c.name} · draft</strong>
        </article>)}
      </div>
    </section>)}
    <style jsx>{`
      .study { min-height:100vh; background:#091420; color:#e9e2d1; padding:20px; font-family:system-ui,sans-serif; }
      h1 { font-size:24px; margin:0 0 6px; } h2 {font-size:16px;margin:18px 0 8px} p { font-size:13px;color:#b6c4c6;max-width:1000px; }
      .cards {display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;}
      article { text-align:center; background:#122632; border:1px solid #38534e; padding:8px 4px; min-width:0; }
      .art {min-height:160px;display:grid;place-items:center;background:#0a1821;} strong {display:block;margin-top:5px;font-size:11px;}
    `}</style>
  </main>;
}
