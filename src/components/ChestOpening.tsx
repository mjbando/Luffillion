"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import BerryMark from "./BerryMark";
import CharacterPortrait from "./CharacterPortrait";
import { SCENES } from "./chest-show/scenes";
import { Stage } from "./chest-show/stage";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { CHEST_PRICES, TREASURE_CHESTS, TREASURE_RARITY_COLORS, rarityRank, type ChestRarity, type TreasureRarity } from "@/lib/treasure";
import { loadScore, playScore } from "@/lib/score";
import { playClick } from "@/lib/sound";

type OpenedChest = ChestRarity | "celestial" | "creator";
const EXTRA_COLORS = { celestial: "#8ce8ff", creator: "#ffc832" };
const rankOf = (r: OpenedChest) => (r === "celestial" || r === "creator" ? 5 : rarityRank(r));
const colorOf = (r: OpenedChest) => (r === "celestial" || r === "creator" ? EXTRA_COLORS[r] : TREASURE_RARITY_COLORS[r]);

export interface ChestReward {
  chestRarity: ChestRarity;
  rewardRarity: TreasureRarity;
  characterId: CharacterId;
  characterName: string;
  duplicateCoins: number;
  cost: number;
  /** A Celestial Chest was hidden inside as well. */
  celestialChest?: boolean;
}

export type OpenedReward = Omit<ChestReward, "chestRarity" | "rewardRarity"> & { chestRarity: OpenedChest; rewardRarity: OpenedChest };

/** Something else in the chest: what the button to it says, its card, and what can be done with it. */
export interface Encore { ask: string; card: ReactNode; act?: string; onAct?: () => void }

type Phase = "show" | "reveal";
const BANNERS: Partial<Record<OpenedChest, string>> = { rare: "RARE!", epic: "EPIC!", legendary: "LEGENDARY!", mythic: "MYTHIC!!", celestial: "CELESTIAL!!", creator: "CREATOR!!" };

interface Confetti { id: number; left: number; delay: number; dur: number; color: string; drift: number; spin: number }
interface Ember { id: number; left: number; delay: number; dur: number; size: number; drift: number; color: string }
interface Meteor { id: number; top: number; left: number; delay: number; dur: number; color: string }
interface Twinkle { id: number; x: number; y: number; size: number; delay: number }

const RAINBOW = ["#fb7185", "#fbbf24", "#4ade80", "#60a5fa", "#c084fc", "#ffffff"];
const GOLDS = ["#fbbf24", "#fde68a", "#f59e0b", "#ffffff"];

function label(rarity: string) {
  return rarity[0].toUpperCase() + rarity.slice(1);
}

/** Small deterministic PRNG so the effect layout is stable across re-renders. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Every chest opens in a scene of its own (chest-show/scenes.ts), made from what that chest looks like. The light
 * then turns the colour of what is inside, the recruit rises out of it and the card turns over. Tap to skip.
 */
export default function ChestOpening({ chest, reward, coins, onAgain, onClose, free = false, price, encores = [], face, act, onAct }: {
  chest: OpenedChest;
  /** Null while the server is still rolling the chest. */
  reward: OpenedReward | null;
  coins: number;
  /** Omit to hide the second button (e.g. the last unopened reward chest). */
  onAgain?: () => void;
  onClose: () => void;
  /** Reward chest: no price; the second button reads OPEN NEXT. */
  free?: boolean;
  price?: number;
  /** Whatever else is in the chest, one card after the other. */
  encores?: readonly Encore[];
  /** When what is inside is not a captain: its shape in the light, and its card. */
  face?: { shape: ReactNode; card: ReactNode };
  /** A second button under the first card. */
  act?: string;
  onAct?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("show");
  const [rising, setRising] = useState<{ y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null), closeRef = useRef<HTMLButtonElement>(null), rewardRef = useRef(reward), skipRef = useRef(false);
  const [turned, setTurned] = useState(0), extra = encores[turned - 1], next = encores[turned];
  const celestial = reward?.rewardRarity === "celestial", creator = reward?.rewardRarity === "creator";
  const rank = reward ? rankOf(reward.rewardRarity) : 0;
  const character = reward ? characterById(reward.characterId) : null;
  const cost = price ?? (chest === "celestial" || chest === "creator" ? 0 : CHEST_PRICES[chest]);
  useEffect(() => { rewardRef.current = reward; }, [reward]);

  // The picture. Its clock stops at the scene's waiting point until the server has answered.
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const scene = SCENES[chest], reduced = prefersReducedMotion(); let raf = 0, stage: Stage | null = null, t = 0, last = 0, part = 0, cost = 8, risen = false, shown = false, gone = false;
    const stops: (() => void)[] = [], reveal = (r: OpenedReward) => { shown = true; if (t < scene.end || skipRef.current || reduced) stops.forEach((f) => f()); playScore(`reveal-${r.rewardRarity}`); setPhase("reveal"); };
    const fit = () => stage?.size(window.innerWidth, window.innerHeight);
    const paint = (s: Stage, at: number) => { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.globalAlpha = 1; s.g.globalCompositeOperation = "source-over"; s.g.fillStyle = "#03040c"; s.g.fillRect(0, 0, s.W, s.H); scene.draw(s, at); };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); const got = rewardRef.current, s = stage;
      if (last && now - last < Math.min(40, cost * 1.5)) return; // a slow phone gets fewer, even frames
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      if (got && !shown && (reduced || (skipRef.current && t > 0.3))) { t = Math.max(t, scene.end); if (s) s.now = Math.max(s.now, t); reveal(got); }
      if (!s) { if (failed) { t += dt; if (got && !shown && t > 0.6) reveal(got); } return; }
      if (reduced && shown && s.now > scene.end + 0.5) return;
      if (!reduced) { const next = t + dt; t = !got && next > scene.hold ? Math.max(t, scene.hold) : next; } s.now += dt;
      if (got) { s.col = colorOf(got.rewardRarity); s.rank = rankOf(got.rewardRarity); }
      // The sound comes in two halves, because the picture may have to wait between them.
      if (!shown && !reduced && part === 0) { part = 1; stops.push(playScore(`chest-${chest}-a`, t)); }
      if (!shown && !reduced && part === 1 && got && t >= scene.hold) { part = 2; stops.push(playScore(`chest-${chest}-b`, t - scene.hold)); }
      if (!shown && !risen && t >= scene.rise) { risen = true; setRising({ y: ((s.gy - (chest === "creator" ? 66 : 92)) * window.innerHeight) / s.H }); }
      if (got && !shown && t >= scene.end) reveal(got);
      const from = performance.now(); paint(s, t); cost = cost * 0.85 + (performance.now() - from) * 0.15;
    };
    let failed = false; const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const sound = Promise.race([Promise.all([`chest-${chest}-a`, `chest-${chest}-b`].map((n) => loadScore(n))).catch(() => null), new Promise((r) => window.setTimeout(r, 1500))]);
    Promise.all([load(`/chests/${chest}.png`), load("/chests/props.png"), sound, chest === "creator" ? load("/chests/creator-props.png") : null]).then(async ([strip, props, , extra]) => {
      if (gone) return; const s = new Stage(canvas, strip, props); s.extra = extra; s.size(window.innerWidth, window.innerHeight);
      // Paint the big moments once beforehand, so none of them stutters when it comes.
      if (!reduced) for (const at of [0.1, scene.hold, (scene.hold + scene.open) / 2, scene.open - 0.1, scene.open + 0.1, scene.open + 0.6, scene.rise + 0.4]) { s.now = at; paint(s, at); s.g.clearRect(0, 0, s.W, s.H); await new Promise((r) => window.setTimeout(r, 0)); if (gone) return; }
      s.now = 0; last = 0; stage = s;
    }).catch(() => { failed = true; });
    window.addEventListener("resize", fit); raf = requestAnimationFrame(frame);
    return () => { gone = true; stops.forEach((f) => f()); cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
  }, [chest]);

  useEffect(() => { if (phase === "reveal") closeRef.current?.focus(); }, [phase, turned]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase === "reveal") { if (e.key === "Escape") onClose(); }
      else if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); skipRef.current = true; }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, onClose]);

  const fx = useMemo(() => {
    const random = seeded(reward ? `${reward.chestRarity}:${reward.characterId}:${reward.rewardRarity}` : chest);
    const golden = reward?.rewardRarity === "creator", CREATOR = ["#ffc832", "#ffffff", "#fff2b0", "#5a78e8", "#ffc832", "#2d4094"];
    const confetti: Confetti[] = Array.from({ length: rank >= 3 ? 30 + rank * 12 : 0 }, (_, i) => ({
      id: i, left: random() * 100, delay: random() * 1.6, dur: 2.2 + random() * 1.8,
      color: golden ? CREATOR[i % 6] : rank >= 5 ? ["#fb7185", "#fbbf24", "#4ade80", "#60a5fa", "#c084fc", "#ffffff"][i % 6] : [TREASURE_RARITY_COLORS[TREASURE_CHESTS[rank]], "#ffffff", "#fde68a"][i % 3],
      drift: (random() - 0.5) * 120, spin: 360 + random() * 720,
    }));
    // Legendary+: embers drifting up through the whole scene (gold, or rainbow for Mythic).
    const palette = rank >= 5 && !golden ? RAINBOW : GOLDS;
    const embers: Ember[] = Array.from({ length: rank >= 5 ? 36 : rank === 4 ? 18 : 0 }, (_, i) => ({
      id: i, left: random() * 100, delay: random() * 3, dur: 2.4 + random() * 2.6, size: 2 + Math.round(random() * (rank >= 5 ? 4 : 3)),
      drift: (random() - 0.5) * 140, color: palette[i % palette.length],
    }));
    const meteors: Meteor[] = Array.from({ length: rank >= 5 ? 7 : 0 }, (_, i) => ({
      id: i, top: -10 + random() * 55, left: -20 + random() * 70, delay: i * 0.55 + random() * 0.4, dur: 1.1 + random() * 0.7, color: (golden ? CREATOR : RAINBOW)[i % 5],
    }));
    // Legendary: still sparkles that twinkle in place around the reveal card.
    const twinkles: Twinkle[] = rank === 4 ? [[-150, -70], [148, -40], [-132, 92], [140, 110], [-60, -150], [72, 158]].map(([x, y], i) => ({
      id: i, x, y, size: 14 + Math.round(random() * 8), delay: i * 0.37 + random() * 0.2,
    })) : [];
    return { confetti, embers, meteors, twinkles };
  }, [reward, rank, chest]);

  const canAfford = coins >= cost, opened = phase === "reveal";
  const glow = colorOf(reward && (opened || rising) ? reward.rewardRarity : chest);
  const style = { "--tc-glow": glow, "--tc-rank": rank, "--tc-rise-ms": `${Math.round((SCENES[chest].end - SCENES[chest].rise) * 1000)}ms` } as CSSProperties;

  // Portal to <body> so the menu panel's clip-path can't crop the full-screen overlay.
  return createPortal(
    <div
      className={`tc-overlay tc-phase-${phase} tc-rank-${opened ? rank : 0}${(opened || rising) && reward ? ` tc-reward-${celestial ? "mythic" : reward.rewardRarity}` : ""}`}
      style={style}
      role="dialog"
      aria-modal="true"
      data-void-window="chest"
      aria-label={`Opening ${label(chest)} chest`}
      onClick={() => { if (!opened) skipRef.current = true; }}
    >
      <canvas ref={canvasRef} className="tc-show" aria-hidden="true" />
      {opened && <div className="tc-backdrop" />}
      {rank >= 4 && opened && fx.embers.length > 0 && (
        <div className="tc-embers" aria-hidden="true">
          {fx.embers.map((e) => <span key={e.id} style={{ left: `${e.left}%`, width: e.size, height: e.size, background: e.color, color: e.color, animationDelay: `${e.delay}s`, animationDuration: `${e.dur}s`, "--drift": `${e.drift}px` } as CSSProperties} />)}
        </div>
      )}
      {rank >= 5 && phase === "reveal" && (
        <div className="tc-meteors" aria-hidden="true">
          {fx.meteors.map((m) => <span key={m.id} style={{ top: `${m.top}%`, left: `${m.left}%`, animationDelay: `${m.delay}s`, animationDuration: `${m.dur}s`, "--c": m.color } as CSSProperties} />)}
        </div>
      )}
      {opened && rank >= 2 && <div className="tc-rays" aria-hidden="true" />}
      {opened && rank >= 5 && <div className="tc-rays tc-rays-reverse" aria-hidden="true" />}
      {phase === "reveal" && fx.confetti.length > 0 && (
        <div className="tc-confetti" aria-hidden="true">
          {fx.confetti.map((c) => (
            <span key={c.id} style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s`, "--drift": `${c.drift}px`, "--spin": `${c.spin}deg` } as CSSProperties} />
          ))}
        </div>
      )}

      {!opened && <p className="tc-title">{label(chest)} Chest</p>}
      {!opened && reward && <p className="tc-hint">Tap to skip</p>}
      {!opened && rising && reward && (
        <div className="tc-silhouette" aria-hidden="true" style={{ top: rising.y }}>
          {face ? <span className="tc-shape">{face.shape}</span> : <CharacterPortrait characterId={reward.characterId} size={140} className="brightness-0" />}
          <span className="tc-question">?</span>
        </div>
      )}
      {!opened && rising && reward && BANNERS[reward.rewardRarity] && (
        <p className="tc-banner">
          {rank >= 5
            ? [...BANNERS[reward.rewardRarity]!].map((ch, i) => <span key={i} className="tc-letter" style={{ animationDelay: `${i * 0.08}s, ${i * 0.08}s`, "--i": i } as CSSProperties}>{ch}</span>)
            : BANNERS[reward.rewardRarity]}
        </p>
      )}

      {opened && <div className="tc-stage">
        <div className="tc-chest-zone">
          {extra && <div key={turned} className="tc-card tc-encore" role="status" aria-live="polite">{extra.card}</div>}
          {phase === "reveal" && !turned && face && <div className="tc-card tc-encore" role="status" aria-live="polite">{face.card}</div>}
          {phase === "reveal" && !turned && !face && reward && character && (
            <div className="tc-card" role="status" aria-live="polite">
              {fx.twinkles.length > 0 && (
                <div className="tc-twinkles" aria-hidden="true">
                  {fx.twinkles.map((tw) => <span key={tw.id} style={{ left: tw.x, top: tw.y, width: tw.size, height: tw.size, animationDelay: `${tw.delay}s` } as CSSProperties} />)}
                </div>
              )}
              <div className="tc-portrait"><CharacterPortrait characterId={reward.characterId} size={140} /></div>
              <p className="tc-rarity">{celestial ? "✦ Celestial ✦" : creator ? <>✦ Creator ✦ <b className="tc-one">1 / 1</b></> : rank >= 5 ? "✦ Mythic ✦" : label(reward.rewardRarity)}</p>
              <p className="tc-name">{reward.characterName}</p>
              {!celestial && <p className="tc-epithet">{character.epithet}</p>}
              <p className={reward.duplicateCoins ? "tc-dupe" : "tc-new"}>
                {reward.duplicateCoins
                  ? <>Already in your crew · <BerryMark size={14} /> +{reward.duplicateCoins} {free ? "berries" : "berries refunded"}</>
                  : creator ? "Made for you. The only one there is." : "NEW RECRUIT · now playable"}
              </p>
              {reward.celestialChest && <p className="tc-new">A CELESTIAL CHEST WAS INSIDE! It is waiting with your unopened chests.</p>}
            </div>
          )}
        </div>

        {phase === "reveal" && (
          <div className="tc-actions" onClick={(e) => e.stopPropagation()}>
            {next ? (
              <button type="button" className="ts-btn ts-btn-gold" ref={closeRef} onClick={() => { playScore(`reveal-${reward?.rewardRarity}`); setTurned((n) => n + 1); }}>{next.ask}</button>
            ) : (
              <button type="button" className="ts-btn ts-btn-muted" ref={closeRef} onClick={() => { playClick(); onClose(); }}>
                COLLECT
              </button>
            )}
            {!turned && !next && act && <button type="button" className="ts-btn ts-btn-gold" onClick={onAct}>{act}</button>}
            {extra?.act && <button type="button" className="ts-btn ts-btn-gold" onClick={extra.onAct}>{extra.act}</button>}
            {onAgain && (free ? (
              <button type="button" className="ts-btn ts-btn-gold" onClick={onAgain}>OPEN NEXT CHEST ▸</button>
            ) : (
              <button type="button" className="ts-btn ts-btn-gold" disabled={!canAfford} onClick={onAgain}>
                {canAfford ? <>OPEN ANOTHER · <BerryMark size={14} /> {cost}</> : `NEED ${cost - coins} MORE BERRIES`}
              </button>
            ))}
          </div>
        )}
      </div>}
    </div>,
    document.querySelector(".rk-ab") ?? document.body,
  );
}
