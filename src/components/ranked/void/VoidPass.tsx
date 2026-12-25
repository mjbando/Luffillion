"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PixelChest from "../../PixelChest";
import CharacterPortrait from "./VoidPortrait";
import FruitIcon from "../roulette/FruitIcon";
import type { CelestialFruit } from "@/lib/celestial-fruits";
import ArchiveScene from "./ArchiveScene";
import ChapterScene from "./ChapterScene";
import { playClick } from "@/lib/sound";
import { useCheckout } from "./BerryStore";
import { checkoutUrl, PASS_PRODUCT, price, type Product } from "@/lib/store";
import { voyageRequest } from "@/lib/voyage-client";
import type { SeasonPassState } from "@/lib/void-pass";
import { VOID_HEAD_START, VOID_LEVELS as LEVELS, VOID_THRESHOLDS, type VoidReward } from "./void-pass-data";

type Track = "free" | "paid";
type Status = "claimed" | "locked" | "premium" | "ready";
const CHAPTERS = ["First Light", "The Walking Isle", "The Iron Giant", "The Tempest", "The Lost Record"], ROMAN = ["I", "II", "III", "IV", "V"];
const FEATURED = [20, 34, 35, 48, 49, 50] as const;
const TONE: Record<string, string> = { common: "#bbd0de", uncommon: "#88f1bb", rare: "#77cdff", epic: "#d393ff", legendary: "#ffd279", mythic: "#ff9393", celestial: "#89faff" };
const FINISHERS: Record<string, { label: string; art: string; who: string }> = {
  "haki-knot": { label: "Joy Boy’s Final Gift", art: "s-gift", who: "Emet" },
  "thunder-hunt": { label: "Heaven’s Judgment", art: "s-judgment", who: "Beast Luffy" },
};
const show = (r: VoidReward): VoidReward => (FINISHERS[r.itemId] ? { ...r, label: FINISHERS[r.itemId].label, sublabel: `Ranked finisher · ${FINISHERS[r.itemId].who}` } : r);
const num = (n: number) => n.toLocaleString("en-US");
const tierXp = (t: number) => VOID_THRESHOLDS[Math.min(49, t - 1)];

function Art({ reward: r, big = false, name = "Captain" }: { reward: VoidReward; big?: boolean; name?: string }) {
  const pic = FINISHERS[r.itemId]?.art;
  if (pic) return <span className={`vc-pic is-${pic} ${big ? "is-big" : ""}`} style={{ backgroundImage: `var(--a-${pic})` }}>{r.type === "victory" && <i>▸</i>}</span>;
  if (r.type === "character") return <CharacterPortrait characterId={r.itemId as never} size={big ? 200 : 86} />;
  if (r.type === "chest") return <PixelChest chest={r.itemId as never} size={big ? 170 : 64} />;
  if (r.type === "name_color") return <b className={`vc-ink bp-name-${r.itemId} ${big ? "is-big" : ""}`} style={{ "--ink": r.accent } as CSSProperties}>{big ? name : "Aa"}</b>;
  if (r.type === "devil_fruit") return <FruitIcon id={r.itemId as CelestialFruit} size={big ? 190 : 78} />;
  const n = r.type === "berries" ? ((r.amount ?? 0) >= 450 ? "berries3" : (r.amount ?? 0) >= 200 ? "berries2" : "berries1") : r.type === "hint_token" ? "hint" : r.type === "double_xp" ? "dxp" : r.type === "double_rp" ? "drp" : "protector";
  return <span className={`ab-ic ${big ? "is-big" : ""}`} style={{ backgroundImage: `var(--a-${n})` }} />;
}

/** The Lost History: Season II's 50-tier pass. */
export default function VoidPass({ onTreasury, accountId = null, name, onSignIn, onChanged }: { onTreasury: () => void; accountId?: string | null; name?: string; onSignIn?: () => void; /** Something was collected or bought. */ onChanged?: () => void }) {
  const [pass, setPass] = useState<SeasonPassState | null>(null), [trouble, setTrouble] = useState(""), [busy, setBusy] = useState(false);
  const premium = !!pass?.premium, TIER = pass?.tier ?? 1, free = Math.max(1, TIER - (premium ? VOID_HEAD_START : 0));
  // The nine tiers that come with the pass are added on top, so the bar shows the XP between the tiers that play has reached.
  const XP = pass?.xp ?? 0, XP_NEED = free < 50 ? tierXp(free + 1) - tierXp(free) : 1, XP_NOW = Math.max(0, Math.min(XP_NEED, XP - tierXp(free)));
  const claimed = useMemo<ReadonlySet<string>>(() => new Set(pass?.claimed), [pass]);
  const [pick, setPick] = useState<{ level: number; track: Track }>({ level: 50, track: "paid" });
  const [flash, setFlash] = useState<ReadonlySet<string>>(new Set());
  const [zone, setZone] = useState(0), [news, setNews] = useState("");
  const view = useRef<HTMLDivElement>(null), timer = useRef(0);

  const status = useCallback((level: number, track: Track): Status => {
    const r = LEVELS[level - 1][track];
    if (claimed.has(`${track}:${level}`)) return "claimed";
    if (level > TIER) return "locked";
    return track === "paid" && !premium ? "premium" : "ready";
  }, [claimed, premium, TIER]);
  const ready = useMemo(() => LEVELS.flatMap((l) => (["free", "paid"] as const).filter((t) => l[t] && status(l.level, t) === "ready").map((t) => ({ level: l.level, track: t }))), [status]);

  const center = useCallback((level: number, smooth = true) => {
    const v = view.current, el = v?.querySelector<HTMLElement>(`[data-tier="${level}"]`);
    if (v && el) v.scrollTo({ left: el.offsetLeft - (v.clientWidth - el.offsetWidth) / 2 - 20, behavior: smooth ? "smooth" : "auto" });
  }, []);
  useEffect(() => { center(TIER, false); }, [center, TIER]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const load = useCallback(async () => {
    try { const d = await voyageRequest<SeasonPassState>("/api/season-pass"); setPass(d); setTrouble(""); if (d.fromSeason1) setNews(`${d.fromSeason1} ${d.fromSeason1 === 1 ? "reward" : "rewards"} you hadn’t collected from the Season 1 pass ${d.fromSeason1 === 1 ? "was" : "were"} added to your account.`); return d; }
    catch (e) { setTrouble(e instanceof Error ? e.message : "The pass couldn’t load."); return null; }
  }, []);
  useEffect(() => { const id = window.setTimeout(() => void load(), 0), again = () => void load(); window.addEventListener("luffillion:pass-updated", again); return () => { window.clearTimeout(id); window.removeEventListener("luffillion:pass-updated", again); }; }, [accountId, load]);
  const bought = useCallback((p: Product) => { if (p.kind !== "pass") return; void load().then((d) => { setNews(`The pass is yours! You jumped to tier ${d?.tier ?? 10}.`); onChanged?.(); }); }, [load, onChanged]);
  const { waiting, begin } = useCheckout(accountId, bought);

  async function collect(list: { level: number; track: Track }[], all = false) {
    if (!list.length || busy) return;
    if (!accountId) { playClick(); onSignIn?.(); return; }
    playClick(); setBusy(true); setTrouble("");
    try {
      const { got, state } = await voyageRequest<{ got: { level: number; track: Track }[]; state: SeasonPassState }>("/api/season-pass", "POST", all ? { all: true } : list[0]);
      setPass(state); setFlash(new Set(got.map((x) => `${x.track}:${x.level}`))); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setFlash(new Set()), 1300);
      setNews(got.length === 1 ? `Claimed ${show(LEVELS[got[0].level - 1][got[0].track]!).label}!` : got.length ? `${got.length} rewards claimed!` : "Already claimed.");
      window.dispatchEvent(new CustomEvent("luffillion:pass-updated")); onChanged?.();
    } catch (e) { setTrouble(e instanceof Error ? e.message : "That reward couldn’t be claimed. Try again."); } finally { setBusy(false); }
  }
  function choose(level: number, track: Track, scroll = false) { playClick(); setPick({ level, track }); if (scroll) center(level); }

  const cur = show(LEVELS[pick.level - 1][pick.track]!), st = status(pick.level, pick.track), tone = TONE[cur.rarity];
  const action = st === "locked" ? `${num(Math.max(1, tierXp(Math.max(1, pick.level - (premium ? VOID_HEAD_START : 0))) - XP))} XP TO UNLOCK` : st === "claimed" ? "CLAIMED" : st === "ready" ? "CLAIM REWARD" : "PASS REQUIRED";

  const slot = (level: number, track: Track) => {
    const raw = LEVELS[level - 1][track];
    if (!raw) return <div className="bp-hslot bp-hslot-empty" aria-label={`Tier ${level}, free: no reward`} />;
    const r = show(raw), s = status(level, track), key = `${track}:${level}`, on = pick.level === level && pick.track === track;
    const tag = { claimed: "✓ CLAIMED", locked: "LOCKED", premium: "PASS ONLY", ready: "CLAIM ▸" }[s];
    return (
      <button type="button" data-slot={key} aria-pressed={on} aria-label={`Tier ${level} ${track === "paid" ? "pass" : "free"}: ${r.label}, ${r.sublabel}, ${tag}`}
        className={`bp-hslot bp-hslot-${r.rarity} ${track === "paid" ? "is-paid-track" : "is-free-track"} ${s === "claimed" ? "is-claimed" : s === "ready" ? "is-ready" : "is-locked"} ${level > TIER ? "is-fogged" : ""} ${s === "premium" ? "is-pass-locked" : ""} ${on ? "is-picked" : ""} ${flash.has(key) ? "is-flash" : ""}`}
        style={{ backgroundImage: `var(--a-${track === "paid" ? "card" : "free"}_${r.rarity})` }} onClick={() => { choose(level, track); if (s === "ready") void collect([{ level, track }]); }}>
        <span className="bp-hslot-art"><Art reward={r} /></span>
        <strong className={`bp-hslot-title ${r.label.length > 13 ? "is-long" : ""}`}>{r.label}</strong>
        <small className="bp-hslot-sub">{r.sublabel}</small>
        <em className={`bp-hslot-tag ${s === "ready" ? "is-claim" : ""}`}>{tag}</em>
        {flash.has(key) && <span className="bp-burst" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span>}
      </button>
    );
  };

  return (
    <section className="bp-logbook bp-ranked-strip vc-pass w-full" aria-label="Season II Battle Pass">
      <div className="bp-locker">
        <ArchiveScene color={tone} />
        <div className="bp-strip-brand">
          <p className="bp-log-kicker">SEASON II · BATTLE PASS</p>
          <h2 className="bp-strip-title"><small>THE LOST</small> <span className="bp-cursed-text" data-text="HISTORY">HISTORY</span></h2>
          <div className="bp-strip-progress">
            <div className="bp-strip-lvl"><small>TIER</small><strong>{TIER}<span>/50</span></strong></div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="font-bold text-amber-200">Tier {TIER} / 50</span><span className="text-slate-400">{TIER < 50 ? `${num(XP_NOW)} / ${num(XP_NEED)} XP to tier ${TIER + 1}` : "Complete"}</span></div>
              <div className="bp-progress-bar" role="progressbar" aria-label="XP toward the next tier" aria-valuemin={0} aria-valuemax={XP_NEED} aria-valuenow={XP_NOW}><span style={{ width: `${TIER < 50 ? (XP_NOW / XP_NEED) * 100 : 100}%` }} /></div>
            </div>
          </div>
          <div className="bp-strip-actions">
            {premium ? <span className="bp-pass-owned vc-owned">PASS ACTIVE</span> : accountId ? <a className="bp-action-primary vc-buy" href={checkoutUrl(PASS_PRODUCT, accountId)} target="_blank" rel="noopener" data-product={PASS_PRODUCT.id} onClick={() => begin(PASS_PRODUCT)}>PASS {price(PASS_PRODUCT.cents)}</a> : <button type="button" className="bp-action-primary" onClick={() => { playClick(); onSignIn?.(); }}>PASS {price(PASS_PRODUCT.cents)}</button>}
            <button type="button" className="bp-action-primary" disabled={!ready.length || busy} onClick={() => void collect(ready, true)}>CLAIM ALL ({ready.length})</button>
            <button type="button" className="vc-treasury" aria-haspopup="dialog" onClick={() => { playClick(); onTreasury(); }}>TREASURY</button>
          </div>
          <p className="vc-perk">{waiting && !premium ? "Waiting for your payment. The pass unlocks here by itself." : premium ? "Unlimited weekly raid attempts with the pass" : "Buy the pass and start at tier 10. Unlimited raid attempts too."}</p>
        </div>
        <div className="bp-stage" style={{ "--tone": tone } as CSSProperties}>
          <div className={`bp-stage-figure is-${cur.type}`} key={`${pick.track}${pick.level}`} aria-hidden="true"><Art reward={cur} big name={name} /></div>
          <div className="bp-stage-copy" aria-live="polite">
            <small>TIER {pick.level} · {pick.track === "paid" ? "PASS" : "FREE"} · {cur.rarity.toUpperCase()}</small>
            <strong>{cur.label}</strong>
            <p>{cur.sublabel}</p>
            <button type="button" className={st === "ready" ? "rk-btn-gold" : "rk-btn-muted"} disabled={st !== "ready" || busy} onClick={() => void collect([pick])}>{action}</button>
          </div>
        </div>
      </div>

      <div className="bp-relics vc-featured" role="group" aria-label="Featured rewards">
        {FEATURED.map((n) => { const r = show(LEVELS[n - 1].paid); return (
          <button key={n} type="button" className={`bp-relic is-${r.rarity}`} aria-pressed={pick.level === n && pick.track === "paid"} onClick={() => choose(n, "paid", true)}>
            <span className="bp-relic-art" style={{ backgroundImage: `var(--a-free_${r.rarity})` }}><Art reward={r} /></span>
            <span className="vc-rel-copy"><small>TIER {n}</small><strong>{r.label}</strong><em>{r.rarity.toUpperCase()}</em></span>
          </button>
        ); })}
      </div>

      {trouble ? <p role="alert" className="bp-feedback">{trouble} <button type="button" className="underline" onClick={() => void load()}>Try again</button></p> : news && <p role="status" className="bp-feedback">{news}</p>}
      <div className="bp-hscroll-bar">
        <div className="vc-chapnav">
          <button type="button" className="bp-scroll-btn" aria-label="Previous chapter" disabled={zone === 0} onClick={() => { playClick(); center((zone - 1) * 10 + 5); }}><ChevronLeft size={18} /></button>
          <strong>{ROMAN[zone]} · {CHAPTERS[zone]}</strong>
          <button type="button" className="bp-scroll-btn" aria-label="Next chapter" disabled={zone === 4} onClick={() => { playClick(); center((zone + 1) * 10 + 5); }}><ChevronRight size={18} /></button>
        </div>
        <button type="button" className="bp-scroll-btn" onClick={() => { playClick(); center(TIER); }}><span>MY TIER</span></button>
      </div>

      <div ref={view} className="bp-hscroll-viewport" role="region" aria-label="Season II reward track, 50 tiers" tabIndex={0}
        onScroll={(e) => { const v = e.currentTarget; setZone(Math.max(0, Math.min(4, Math.floor((v.scrollLeft + v.clientWidth / 2 - 84) / 1680)))); }}>
        <div className="bp-htrack-grid">
          <div className="vc-chapters" aria-hidden="true">{CHAPTERS.map((c, i) => <ChapterScene key={c} zone={i} />)}</div>
          <div className="bp-htrack-rail"><div className="bp-hrail-free">FREE</div><div className="bp-hrail-lv">TIER</div><div className="bp-hrail-paid">PASS</div></div>
          {LEVELS.map((l) => { const n = l.level, key = (FEATURED as readonly number[]).includes(n); return (
            <div key={n} data-tier={n} className={`bp-hcol ${n <= TIER ? "is-reached" : ""} ${n === TIER ? "is-current" : ""} ${key ? "is-key" : ""}`}>
              {slot(n, "free")}
              <div className="bp-hcol-lv">
                <i className="bp-rope" aria-hidden="true"><b style={{ width: n < TIER ? "100%" : n === TIER ? "80%" : "0%" }} /></i>
                {n === TIER && <span className="bp-ship-mark vc-boat" aria-hidden="true" />}
                <span className="bp-node" style={{ backgroundImage: `var(--a-node_${key ? (n <= TIER ? "key" : "keyoff") : n <= TIER ? "on" : "off"})` }}>{n}</span>
              </div>
              {slot(n, "paid")}
            </div>
          ); })}
        </div>
      </div>
    </section>
  );
}
