"use client";

import { useEffect } from "react";
import CharacterPortrait from "@/components/CharacterPortrait";
import { BEAST_VARIANTS, buildBeastStudy } from "./native-concepts";
import { spriteDataUrl } from "@/components/pixel/sprite-image";
import uprightArt from "./art/a.png";
import crouchArt from "./art/b.png";
import lightningArt from "./art/c.png";
import warriorRefinedArt from "./art/warrior-refined.png";

const independentConcepts = [
  { id: "upright", name: "Warrior", src: uprightArt.src, description: "Broad upright silhouette, long arms and curled tail." },
  { id: "crouch", name: "Hunter", src: crouchArt.src, description: "Low foreshortened reach and high-arching tail." },
  { id: "lightning", name: "Thunder leap", src: lightningArt.src, description: "Airborne stance with a held lance and shield." },
  { id: "warrior-refined", name: "Warrior, revised", src: warriorRefinedArt.src, description: "Larger head, compact limbs and simpler pixel clusters." },
] as const;

const concepts = BEAST_VARIANTS.map(variant => ({ ...variant, sprite: buildBeastStudy(variant.id) }));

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
    <h1>Beast Luffy · concept studies</h1>
    <p>Exploratory drafts only. Not unlockable, animated, approved, or part of the playable roster. Color interprets monochrome manga.</p>
    <p>Three independently generated pixel-art concepts and a revised Warrior are followed by earlier native-grid sketches. Neither set is final character art. Existing Mythics are the game’s real portraits.</p>
    {[64, 88, 150].map(size => <section key={size} data-size={size}>
      <h2>{size}px · {size === 64 ? "chest collection" : size === 88 ? "crew collection" : "Ranked portrait"}</h2>
      <div className="cards">
        {comparisons.map(c => <article key={c.id} data-comparison={c.id}>
          <div className="art"><CharacterPortrait characterId={c.id} size={size} /></div><strong>{c.label}</strong>
        </article>)}
        {independentConcepts.map(c => <article key={c.id} data-independent-concept={c.id}>
          <div className="art"><svg width={size} height={size} viewBox="0 0 256 256" role="img" aria-label={`Beast ${c.name} independent concept`}><image href={c.src} x="0" y="0" width="256" height="256" preserveAspectRatio="xMidYMax meet" style={{ imageRendering: "pixelated" }} /></svg></div>
          <strong>Beast · {c.name} · concept</strong><small>{c.description}</small>
        </article>)}
        {concepts.map(c => {
          const k = c.sprite.scale ?? 1;
          const bleed = c.sprite.bleed ?? 0;
          const box = Math.max(32 * k, c.sprite.width - bleed * 2, c.sprite.height - bleed * 2 + k);
          const left = Math.floor((box - c.sprite.width) / 2);
          const top = box - k - c.sprite.height + bleed;
          return <article key={c.id} data-concept={c.id}>
            <div className="art"><svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} overflow={bleed ? "visible" : undefined} shapeRendering="crispEdges" aria-label={`Beast ${c.name} study`}><image href={spriteDataUrl(c.sprite)} x={left} y={top} width={c.sprite.width} height={c.sprite.height} style={{ imageRendering: "pixelated" }} /></svg></div><strong>Beast · {c.name} · draft</strong><small>{c.description}</small>
          </article>;
        })}
      </div>
    </section>)}
    <style jsx>{`
      .study { min-height:100vh; background:#091420; color:#e9e2d1; padding:20px; font-family:system-ui,sans-serif; }
      h1 { font-size:24px; margin:0 0 6px; } h2 {font-size:16px;margin:18px 0 8px} p { font-size:13px;color:#b6c4c6;max-width:1000px; }
      .cards {display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;}
      article { text-align:center; background:#122632; border:1px solid #38534e; padding:8px 4px; min-width:0; }
      .art {min-height:160px;display:grid;place-items:center;background:#0a1821;} strong {display:block;margin-top:5px;font-size:11px;} small {display:block;color:#aec0b8;font-size:10px;margin-top:4px;line-height:1.3;}
    `}</style>
  </main>;
}
