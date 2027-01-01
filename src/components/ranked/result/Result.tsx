"use client";
import ShareButton from "../../share/ShareButton";
import { FIND_WORD, matchFind, resultCard } from "../../share/make";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import CharacterPortrait from "../../CharacterPortrait";
import { Volume2, VolumeX } from "lucide-react";
import { BOUNTY_FLAWLESS_BONUS, BOUNTY_PER_WIN, BOUNTY_UPSET_ONE, BOUNTY_UPSET_TWO, RANK_TIERS, rankIndexFor, rankTierFor } from "@/lib/ranked";
import type { RankedMatchView } from "@/lib/ranked-types";
import { playScore } from "@/lib/score";
import { DeckFx } from "../deck/fx";
import RankedUsername from "../RankedUsername";
import StreakFlame from "../StreakFlame";
import { Crest } from "./RankUp";
import "./result.css";

const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`), num = (n: number) => n.toLocaleString("en-US");
/** A number that runs up to where it is going. */
function useCount(to: number, from: number, wait: number, ms: number) {
  const [n, set] = useState(from);
  useEffect(() => { let raf = 0; const at = performance.now() + wait, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, step = (t: number) => { const k = calm ? 1 : Math.max(0, Math.min(1, (t - at) / ms)); set(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf); }, [to, from, wait, ms]);
  return n;
}
const FROM = { win: "won", loss: "lost", draw: "level" } as const;

/** How a match ended, on a stage of its own: your deck at sunrise, what is left of your ship, or two crews at dusk. */
export default function Result({ match, promoted, quiet, muted, onMute, onReplay, onPlayAgain, onDone, after, rewards, history, foot }: { match: RankedMatchView; promoted: boolean; /** A rank up is on screen, so the music steps back. */ quiet: boolean; muted: boolean; onMute: () => void; onReplay: () => void; onPlayAgain: () => void; onDone: () => void; after?: ReactNode; rewards: ReactNode; history: ReactNode; foot: ReactNode }) {
  const r = match.result!, y = r.you, friendly = match.mode === "friendly", won = r.outcome === "win", canvas = useRef<HTMLCanvasElement>(null), hush = useRef<(() => void) | null>(null), title = won ? "VICTORY" : r.outcome === "loss" ? "DEFEAT" : "DRAW", kind = FROM[r.outcome], find = matchFind(match);
  const at = rankIndexFor(y.newPoints), tier = RANK_TIERS[at], next = RANK_TIERS[at + 1] ?? null, was = rankTierFor(y.oldPoints), part = (p: number, t: typeof tier) => (t.nextMin ? Math.max(0, Math.min(1, (p - t.min) / (t.nextMin - t.min))) : 1), points = useCount(y.newPoints, y.oldPoints, 1000, 1100), delta = useCount(y.delta, 0, 700, 900), [full, setFull] = useState(false), shown = full && promoted ? tier : was;
  useEffect(() => { hush.current = playScore(`match-${kind}`); const t = window.setTimeout(() => setFull(true), 2250); return () => { hush.current?.(); window.clearTimeout(t); }; }, [kind]);
  useEffect(() => { if (quiet) hush.current?.(); }, [quiet]);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = was; }; }, []);
  useEffect(() => {
    if (!won) return; const f = new DeckFx(canvas.current!), fit = () => f.size(), T: number[] = [], t = (ms: number, g: () => void) => T.push(window.setTimeout(g, ms)), TONES = [["#ffd84a", "#ffffff", "#ff9850"], ["#ff5c7a", "#ffffff", "#ffd84a"], ["#7deaff", "#ffffff", "#8a9cff"], ["#9af0a0", "#ffffff", "#ffd84a"]]; window.addEventListener("resize", fit);
    const o = () => canvas.current!.getBoundingClientRect(); t(560, () => { const b = o(); f.pop(0.5); f.burst(b.width / 2, b.height * 0.4, TONES[0], 110, 620); f.burst(b.width / 2, b.height * 0.3, ["#ffd84a", "#ff5c7a", "#7deaff", "#ffffff"], 120, 560, true); f.ring(b.width / 2, b.height * 0.4, 620, "#ffffff", 0.8); });
    for (let i = 0; i < 9; i++) t(1100 + i * 640, () => { const b = o(), x = b.width * (i % 2 ? 0.68 + Math.random() * 0.26 : 0.06 + Math.random() * 0.26), y = b.height * (0.1 + Math.random() * 0.26), c = TONES[i % 4]; f.burst(x, y, c, 58, 340, false, 0.12); f.ring(x, y, 110, c[0], 0.45); f.burst(b.width * Math.random(), -8, ["#ffd84a", "#ff5c7a", "#7deaff", "#ffffff"], 10, 120, true, -0.6); });
    return () => { f.stop(); T.forEach(window.clearTimeout); window.removeEventListener("resize", fit); };
  }, [won]);
  const why = r.reason === "forfeit" ? (won ? "They abandoned ship" : "The match was forfeited") : r.reason === "knockout" ? "Knockout" : "Final decision", foe = <RankedUsername username={match.opponent.username} plain />;
  const extra = ([["Match", y.baseDelta, ""], [`${y.newStreak}-win streak`, y.streakBonus, "fire"], ["Beat the #1 captain", y.topRankBonus ?? 0, "gold"], ["Longer mode", y.modeBonus ?? 0, "green"], ["2× RP boost", y.rpBoostBonus ?? 0, "blue"]] as const).filter(([, n], i) => !i || n > 0);
  return createPortal(<main className="rz" data-kind={kind} aria-label="Match result" style={{ "--tier": shown.color } as CSSProperties}>
    <button type="button" className="rz-x is-sound" onClick={onMute} aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}>{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
    <section className="rz-scene" aria-hidden="true"><i className="rz-sky" style={{ backgroundImage: `url(/art/ranks/${kind}.png)` }} />{won && <i className="rz-rays" />}{kind === "lost" && <><i className="rz-rain" /><i className="rz-bolt" /></>}
      <div className="rz-stand">{r.outcome === "draw" ? <><span className="rz-who"><CharacterPortrait characterId={match.you.characterId} size={112} /></span><span className="rz-who is-foe"><CharacterPortrait characterId={match.opponent.characterId} size={112} /></span></> : <span className="rz-who"><CharacterPortrait characterId={match.you.characterId} size={148} /></span>}</div></section>
    <canvas ref={canvas} className="rz-fx" aria-hidden="true" />
    <div className="rz-side">
      <header className="rz-head"><h1 aria-label={title}>{[...title].map((c, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>{c}</span>)}</h1><p>{r.outcome === "draw" ? <>You and {foe} finished level</> : <>{why} · {won ? <>You beat {foe}</> : <>{foe} won</>}</>}</p></header>
      <div className="rz-log">
        {friendly ? <p className="rz-free">Friendly battle. No RP won or lost.</p> : <section className="rz-rank" aria-label={`${signed(y.delta)} RP. ${num(y.newPoints)} RP, ${tier.name}`}>
          <span className="rz-badge" key={shown.id} data-up={(full && promoted) || undefined}><Crest id={shown.id} /></span>
          <div><p className="rz-tier">{shown.name}{match.mode === "bot" && <small>Bot battle, half RP</small>}</p><strong data-sign={Math.sign(y.delta)}>{signed(delta)} RP</strong>
            <span className="rz-bar" data-up={promoted || undefined}><i key={shown.id} data-again={(full && promoted) || undefined} style={{ "--a": shown === was ? part(y.oldPoints, was) : 0, "--b": promoted && shown === was ? 1 : part(y.newPoints, tier) } as CSSProperties} /></span><p className="rz-next"><b>{num(points)} RP</b>{next ? <span>{num(Math.max(0, (next.min ?? 0) - y.newPoints))} to {next.name}</span> : <span>The highest rank there is</span>}</p></div>
        </section>}
        {promoted && <button type="button" className="rz-promo" onClick={onReplay}><Crest id={was.id} /><i aria-hidden="true">▸</i><Crest id={tier.id} /><span><b>Rank up!</b>Watch it again</span></button>}
        {!friendly && <ul className="rz-chips">{extra.map(([n, v, c], i) => <li key={n} data-c={c || undefined} style={{ "--i": i } as CSSProperties}>{c === "fire" && <StreakFlame streak={y.newStreak} size={20} />}{n}<b>{signed(v)}</b></li>)}
          {(y.bountyGain ?? 0) > 0 && <li data-c="gold" style={{ "--i": 5 } as CSSProperties} title={y.bountyGain! % BOUNTY_PER_WIN === BOUNTY_FLAWLESS_BONUS ? "Includes a bonus for keeping every life" : undefined}>{y.bountyGain! >= BOUNTY_UPSET_TWO ? "Giant upset bounty" : y.bountyGain! >= BOUNTY_UPSET_ONE ? "Upset bounty" : "Bounty"}<b>฿{num(y.bountyGain!)}</b></li>}
          {(r.xpEarned ?? 0) > 0 && <li data-c="blue" style={{ "--i": 6 } as CSSProperties}>Captain XP<b>+{num(r.xpEarned!)}</b></li>}
          {r.outcome === "loss" && y.streakProtected && <li data-c="gold" style={{ "--i": 6 } as CSSProperties}>{y.newStreak}-win streak saved</li>}
          {r.outcome === "loss" && (y.rankProtected || (y.newPoints === 0 && y.oldPoints === 0)) && <li data-c="blue" style={{ "--i": 7 } as CSSProperties}>{tier.name} rank protected</li>}</ul>}
        {(promoted && !friendly || find) && <div className="rz-share">{promoted && !friendly && <ShareButton card={() => resultCard(match)}>SHARE YOUR NEW RANK</ShareButton>}{find && <ShareButton card={find.card}>SHARE YOUR {FIND_WORD[find.tier]}</ShareButton>}</div>}
        {after}{rewards}
        <div className="rz-go"><button type="button" className="rz-btn is-gold" onClick={onPlayAgain}>FIND NEW MATCH</button><button type="button" className="rz-btn" onClick={onDone}>BACK TO LOBBY</button></div>
        {history}{foot}
      </div></div>
  </main>, document.querySelector(".rk-ab") ?? document.body);
}
