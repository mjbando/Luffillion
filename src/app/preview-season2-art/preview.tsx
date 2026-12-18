"use client";

import { useEffect, useState } from "react";
import Ranked from "@/components/ranked/Ranked";
import { installDemoApi } from "@/app/preview-colosseum/preview";
import { Season2ArtReviewContext } from "@/components/season2/Season2ArtReviewContext";

/** Only the real Ranked components render here. All game APIs are intercepted in memory. */
export default function Season2ArtReview() {
  const [ready, setReady] = useState(false);
  const [emet, setEmet] = useState(true);
  useEffect(() => {
    const restore = installDemoApi({ season2Art: true });
    const demoFetch = window.fetch;
    window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      // Never let the shared Colosseum demo forward daily/guess traffic to the actual APIs.
      if (url.origin === window.location.origin && (url.pathname === "/api/ranked/colosseum" || ["/api/daily", "/api/guess", "/api/reveal"].includes(url.pathname))) {
        return Promise.resolve(Response.json({ error: "Not available in this isolated review." }, { status: 404 }));
      }
      return demoFetch(input, init);
    };
    const frame = requestAnimationFrame(() => setReady(true));
    return () => { cancelAnimationFrame(frame); restore(); };
  }, []);
  return <Season2ArtReviewContext.Provider value={emet ? "emet" : null}><div className="season2-review-shell">
    <aside className="season2-review-notice" role="note">
      <strong>SEASON 2 · EMET ART REVIEW</strong>
      <span>Static artwork in the existing Ranked game. Demo account only; no rewards or changes saved. Animation and the season are not finished.</span>
      <button type="button" onClick={() => setEmet(v => !v)}>{emet ? "Compare: existing Afro Luffy" : "Show Emet artwork"}</button>
    </aside>
    {ready && <Ranked />}
    <style jsx>{`
      .season2-review-notice { position:relative; z-index:100; display:flex; flex-wrap:wrap; gap:6px 14px; justify-content:center; align-items:center; padding:10px; background:#24312e; border-bottom:2px solid #bca372; color:#f7e5be; font:13px/1.35 system-ui,sans-serif; text-align:center; }
      .season2-review-notice strong { letter-spacing:.08em; }
      .season2-review-notice button { padding:5px 9px; border:1px solid #cdb77e; background:#182521; color:#fbe8b3; cursor:pointer; }
      .season2-review-notice button:focus-visible { outline:2px solid white; outline-offset:2px; }
      @media (max-width: 700px) {
        .season2-review-shell :global(.rk-port) { min-height: 520px; }
        .season2-review-shell :global(.rk-port .rk-fighter-slot.is-left) { bottom: 4%; left: 2%; }
        .season2-review-shell :global(.rk-port .rk-fighter-slot.is-right.has-wanted) { bottom: 10%; right: 3%; }
        .season2-review-shell :global(.rk-port .rk-body svg) { width: 112px; }
        .season2-review-shell :global(.rk-port-plate) { max-width: 160px; font-size: 11px; }
        .season2-review-shell :global(.rk-port-plate .rk-ladder-tag), .season2-review-shell :global(.rk-port-plate .streak-flame) { display:none; }
      }
    `}</style>
  </div></Season2ArtReviewContext.Provider>;
}
