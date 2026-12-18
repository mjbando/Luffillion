"use client";

import { useEffect, useMemo, useState } from "react";
import Ranked from "@/components/ranked/Ranked";
import { installDemoApi } from "@/app/preview-colosseum/preview";
import { Season2ArtReviewContext } from "@/components/season2/Season2ArtReviewContext";
import { BEAST_VARIANTS, buildBeastStudy } from "@/app/preview-season2-beast/native-concepts";
import refinedWarrior from "@/app/preview-season2-beast/art/warrior-refined.png";

type Selection = "original" | "warrior-refined" | (typeof BEAST_VARIANTS)[number]["id"];

/** Real Ranked with a local in-memory account; the substitute is not unlockable. */
export default function BeastRankedStudy() {
  const [ready, setReady] = useState(false);
  const [selection, setSelection] = useState<Selection>("vanguard");
  const review = useMemo(() => selection === "original" ? null : selection === "warrior-refined"
    ? ({ kind: "beast-image-study" as const, src: refinedWarrior.src })
    : ({ kind: "beast-study" as const, sprite: buildBeastStudy(selection) }), [selection]);
  useEffect(() => {
    const restore = installDemoApi({ season2Art: true });
    const demoFetch = window.fetch;
    window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (url.origin === window.location.origin && (url.pathname === "/api/ranked/colosseum" || ["/api/daily", "/api/guess", "/api/reveal"].includes(url.pathname))) {
        return Promise.resolve(Response.json({ error: "Not available in the isolated study." }, { status: 404 }));
      }
      return demoFetch(input, init);
    };
    const frame = requestAnimationFrame(() => setReady(true));
    return () => { cancelAnimationFrame(frame); restore(); };
  }, []);
  return <Season2ArtReviewContext.Provider value={review}>
    <div className="beast-review-shell">
    <aside className="beast-study-notice">
      <strong>BEAST LUFFY · UNFINISHED STUDY</strong>
      <span>Real Ranked layout with a disposable demo account. Draft art replaces Afro Luffy visually only; no unlock or animation is implemented.</span>
      <label>Compare <select value={selection} onChange={e => setSelection(e.target.value as Selection)}>
        <option value="original">Original Afro Luffy</option><option value="warrior-refined">Revised Warrior concept</option>{BEAST_VARIANTS.map(c => <option key={c.id} value={c.id}>{c.name} study</option>)}
      </select></label>
    </aside>
    {ready && <Ranked />}
    <style jsx>{`
      .beast-study-notice { position:relative;z-index:100;display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;align-items:center;padding:10px;background:#24312e;border-bottom:2px solid #bca372;color:#f7e5be;font:13px/1.35 system-ui,sans-serif;text-align:center; }
      select {padding:5px;background:#182521;border:1px solid #cdb77e;color:#fbe8b3;}
      /* Review-only size experiment: use layout width, not a transform which
         competes with portrait or fighter pose animation. */
      :global(.beast-review-shell .rk-battle .rk-body svg[data-portrait="season2-beast-study"]) { width:clamp(124.8px,20.8vw,202.8px); }
    `}</style>
    </div>
  </Season2ArtReviewContext.Provider>;
}
