"use client";
import { useEffect, useRef, useState } from "react";
import AdSlot from "./AdSlot";
import { useLoading } from "./loading/LoadingGate";

export interface ArenaNews { arena: string; text?: string }
/** One of the big battles, over the whole screen. It lives on a page of its own under /arena and says when it is done. */
export default function ArenaPage({ page, title, onNews, onQuit }: { page: "raid" | "voyage"; title: string; onNews?: (d: ArenaNews) => void; onQuit: () => void }) {
  // The loading screen stays up until the page inside says it is ready, and comes back if it has more to fetch.
  const [busy, setBusy] = useState(true); useLoading(busy, page);
  useEffect(() => { if (!busy) return; const id = window.setTimeout(() => setBusy(false), 20_000); return () => window.clearTimeout(id); }, [busy]);
  const frame = useRef<HTMLIFrameElement>(null), cb = useRef({ onNews, onQuit });
  useEffect(() => { cb.current = { onNews, onQuit }; }, [onNews, onQuit]);
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.source !== frame.current?.contentWindow || e.origin !== window.location.origin) return; const d = e.data as ArenaNews; if (d?.arena === "ready" || d?.arena === "busy") setBusy(d.arena === "busy"); else if (d?.arena === "quit") cb.current.onQuit(); else if (d?.arena) cb.current.onNews?.(d); }, was = document.body.style.overflow;
    window.addEventListener("message", hear); document.body.style.overflow = "hidden"; return () => { window.removeEventListener("message", hear); document.body.style.overflow = was; };
  }, []);
  // Observe the same-origin arena's terminal state only. Never modify its DOM,
  // input handlers, scoring, save requests or battle timers.
  const [finish, setFinish] = useState("");
  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let observer: MutationObserver | undefined;
    let previous: Element | null = null;
    function attach() {
      observer?.disconnect();
      previous = null;
      setFinish("");
      const doc = iframe?.contentDocument;
      if (!doc) return;
      const selector = page === "raid"
        ? ".ir:not(.is-cine):is([data-stage=won],[data-stage=lost]) .ir-end"
        : ".qs:is([data-scene=won],[data-scene=lost]) .qs-end";
      function sync() {
        const end = doc?.querySelector(selector) ?? null;
        if (end === previous) return;
        previous = end;
        setFinish(end ? String(performance.timeOrigin + performance.now()) : "");
      }
      const mount = doc.getElementById("root");
      if (!mount) return;
      function watchArena() {
        observer?.disconnect();
        observer = new MutationObserver(watchArena);
        observer.observe(mount!, { childList: true });
        const screen = mount!.querySelector(page === "raid" ? ".ir" : ".qs");
        if (screen) observer.observe(screen, { attributes: true,
          attributeFilter: page === "raid" ? ["data-stage", "class"] : ["data-scene"] });
        sync();
      }
      watchArena();
    }
    iframe.addEventListener("load", attach);
    attach();
    return () => { observer?.disconnect(); iframe.removeEventListener("load", attach); };
  }, [page]);
  return <main className="arena-shell" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#080a26" }}>
    <iframe ref={frame} src={`/arena/${page}.html`} title={title} allow="autoplay; fullscreen"
      onLoad={() => frame.current?.contentWindow?.focus()} style={{ width: "100%", height: "100%", border: 0, display: "block" }} />
    {finish && !busy && <AdSlot mode={page === "raid" ? "raid" : "adventure"} eventId={finish} delay={2200} />}
  </main>;
}
