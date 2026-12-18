"use client";

import { useEffect, useState } from "react";
import CharacterPortrait from "@/components/CharacterPortrait";
import { PLAYABLE_CHARACTERS, type CharacterId } from "@/data/playable-characters";
import { CHEST_CHARACTERS } from "@/data/chest-characters";
import { portraitSprite } from "@/components/pixel/runners";

type Grade = "all" | "starter" | "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
const grades: Grade[] = ["all", "starter", "common", "uncommon", "rare", "epic", "legendary", "mythic"];
const roster = [
  ...PLAYABLE_CHARACTERS.filter(c => c.grade !== "Creator").map(c => ({ id: c.id as CharacterId, name: c.shortName, grade: c.grade === "Mythic" ? "mythic" : c.grade === "Legendary" ? "legendary" : c.grade === "Epic" ? "epic" : "starter" })),
  ...CHEST_CHARACTERS.map(c => ({ id: c.id as CharacterId, name: c.shortName, grade: c.rarity })),
];

export default function RosterReference() {
  const [grade, setGrade] = useState<Grade>("all");
  const [size, setSize] = useState<64 | 88 | 150>(88);
  useEffect(() => {
    // The root layout includes a presence heartbeat. Keep this inspection isolated
    // from account and database APIs as well as unlock state.
    const original = window.fetch;
    const isolated: typeof window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
        return Promise.resolve(Response.json({ ok: true, ban: null }));
      }
      return original(input, init);
    };
    window.fetch = isolated;
    return () => { if (window.fetch === isolated) window.fetch = original; };
  }, []);
  const selected = roster.filter(c => grade === "all" || c.grade === grade);
  return <main className="reference-roster">
    <header><h1>Existing roster · visual reference</h1><p>Development-only inspection using the real game portrait renderer. No account or unlock changes.</p>
      <label>Rarity <select value={grade} onChange={e => setGrade(e.target.value as Grade)}>{grades.map(g => <option value={g} key={g}>{g}</option>)}</select></label>
      <label>Display size <select value={size} onChange={e => setSize(Number(e.target.value) as 64 | 88 | 150)}><option value={64}>64px · chest collection</option><option value={88}>88px · crew collection</option><option value={150}>150px · ranked</option></select></label>
      <p>{selected.length} portraits</p>
    </header>
    <div className="portraits" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${Math.max(140, size + 32)}px, 1fr))` }}>{selected.map(c => {
      const sprite = portraitSprite(c.id);
      return <article key={c.id} data-reference-character={c.id}>
        <div className="art"><CharacterPortrait characterId={c.id} size={size} /></div>
        <strong>{c.name}</strong><small>{c.grade} · {sprite.width}×{sprite.height} grid · {sprite.scale ?? 1}×</small>
      </article>;
    })}</div>
    <style jsx>{`
      .reference-roster { min-height:100vh; background:#091420; color:#e9e2d1; padding:20px; font-family:system-ui,sans-serif; }
      header { max-width:1200px; margin:auto; } h1 { font-size:24px; margin:0 0 6px; } p { font-size:13px; color:#b6c4c6; }
      label { display:inline-flex; align-items:center; gap:8px; margin:10px 16px 0 0; font-size:13px; }
      select { background:#192b38; color:white; border:1px solid #826e48; padding:6px; }
      .portraits { max-width:1200px; margin:18px auto; display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:8px; }
      article { min-width:0; text-align:center; background:#122632; border:1px solid #38534e; padding:8px 4px; }
      .art { min-height:155px; display:grid; place-items:center; background:#0a1821; }
      strong,small { display:block; overflow-wrap:anywhere; } strong { margin:5px 0 2px; font-size:12px; } small { color:#9fb7ad; font-size:10px; }
    `}</style>
  </main>;
}
