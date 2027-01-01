"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Lock } from "lucide-react";
import CharacterPortrait from "../../CharacterPortrait";
import { SeasonTag } from "../SeasonBadge";
import RankedUsername from "../RankedUsername";
import { voteLockReason, GATHER_MS, modeInfo, RANKED_MODES, REVEAL_MS, SPIN_MS, type VoteMode } from "@/lib/ranked-vote";
import type { RankedMatchView, RankedPlayerCard } from "@/lib/ranked-types";
import { modePoints } from "@/lib/colosseum";
import { loadScore, playScore } from "@/lib/score";
import { playClick, playTick } from "@/lib/sound";
import { VoteFx } from "./fx";
import { COIN, Table, type TableState } from "./table";
import { FruitAsk } from "../fruits/FruitAsk";
import { DeckAsk } from "../deck/DeckAsk";
import "./vote.css";

/** The covers from the first Season II preview. */
const COVER = "/mode-covers/", PROPS = "/chests/props.png", GOLD = ["#fff3b0", "#ffd24a", "#ff9a3a", "#ffffff"];
type Phase = TableState["phase"];

function phaseAt(v: NonNullable<RankedMatchView["vote"]>, now: number): { phase: Phase; since: number } {
  if (!v.result || !v.settledAt) return now < v.startsAt ? { phase: "meet", since: v.startsAt - 2600 } : { phase: "vote", since: v.startsAt };
  const a = v.settledAt + REVEAL_MS, b = a + GATHER_MS, c = b + (v.drawn.length > 1 ? SPIN_MS : 0);
  return now < a ? { phase: "reveal", since: v.settledAt } : now < b ? { phase: "gather", since: a } : now < c ? { phase: "spin", since: b } : { phase: "won", since: c };
}

function Side({ p, foe, state }: { p: RankedPlayerCard; foe?: boolean; state: string }) {
  return <div className={`mv-side ${foe ? "is-foe" : ""}`}><div className="mv-who"><CharacterPortrait characterId={p.characterId} size={190} frame={p.cosmetics?.frame} /></div><p><b><RankedUsername username={p.username} cosmetics={p.cosmetics} plain />{p.cosmetics?.seasonBadge && <SeasonTag badge={p.cosmetics.seasonBadge} />}</b><span>{p.rankName} · {p.rankPoints} RP</span><em data-on={state === "READY" || undefined}>{state}</em></p></div>;
}
function Flag({ p, foe }: { p: RankedPlayerCard; foe?: boolean }) { return <span className={`mv-flag ${foe ? "is-foe" : ""}`}><i><CharacterPortrait characterId={p.characterId} size={48} /></i><b>{foe ? "RIVAL" : "YOU"}</b></span>; }

/** Shown as soon as a match is found: who you are facing, ten seconds to choose the battle, and a coin to settle it if you two disagree. */
export default function ModeVote({ match, serverOffset, onVote, onForfeit, accountId, tournament = false }: { /** This win goes on the Colosseum's board. */ tournament?: boolean; accountId: string | null; match: RankedMatchView; serverOffset: number; onVote: (m: VoteMode) => void; onForfeit: () => void }) {
  const v = match.vote!, off = useRef(serverOffset), live = useRef(v), root = useRef<HTMLElement>(null), scene = useRef<HTMLCanvasElement>(null), canvas = useRef<HTMLCanvasElement>(null), fx = useRef<VoteFx | null>(null), cards = useRef(new Map<VoteMode, HTMLButtonElement>()), from = useRef<TableState["from"]>([]), box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now() + serverOffset), [mine, setMine] = useState<VoteMode | null>(null), [struck, setStruck] = useState(false);
  const { phase } = phaseAt(v, now), left = Math.max(0, v.endsAt - Math.max(now, v.startsAt)), sec = Math.ceil(left / 1000), yours = v.yours ?? mine, split = v.drawn.length > 1, picking = phase === "vote", table = phase === "meet" || phase === "vote" || phase === "reveal";
  const quake = useCallback(() => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) box.current?.animate([[0, 0], [-9, 5], [8, -6], [-6, -4], [4, 3], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), 340); }, []);
  const at = useCallback((id: VoteMode) => { const r = cards.current.get(id)?.getBoundingClientRect(), o = root.current?.getBoundingClientRect(); return r && o ? { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width } : null; }, []);

  useEffect(() => { off.current = serverOffset; live.current = v; }, [serverOffset, v]);
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now() + off.current), 60); return () => window.clearInterval(id); }, []);
  // The strait, the ships and the coin run on the server's clock, so both captains see the same throw.
  useEffect(() => {
    let raf = 0, gone = false, picture: Table | null = null, last = 0, clock = 0; const c = scene.current!, img = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const fit = () => picture?.s.size(window.innerWidth, window.innerHeight), still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = (n: number) => {
      raf = requestAnimationFrame(frame); if (!picture || n - last < 15) return; const s = picture.s; clock += still ? 0 : Math.min(0.1, (n - (last || n)) / 1000); last = n; s.now = clock;
      const q = live.current, t = Date.now() + off.current, p = phaseAt(q, t), pool = q.drawn.length ? q.drawn : q.result ? [q.result] : [];
      let sec = Math.max(0, (t - p.since) / 1000); if (still && p.phase === "spin") sec = SPIN_MS / 1000; if (still && p.phase === "gather") sec = 0.9;
      picture.draw({ phase: p.phase, t: sec, pool, win: Math.max(0, pool.indexOf(q.result!)), tone: q.result ? modeInfo(q.result).tone : "#ffd75e", tones: pool.map((m) => modeInfo(m).tone), from: from.current });
    };
    Promise.all([img(PROPS), ...RANKED_MODES.map((m) => img(`${COVER}${m.id}.png`))]).then(([props, ...art]) => { if (gone) return; picture = new Table(c, props); RANKED_MODES.forEach((m, i) => picture!.covers.set(m.id, art[i])); fit(); const box = { x: window.innerWidth / 2, y: window.innerHeight / 2, w: 300 }, base = { pool: ["classic", "davyback"], win: 0, tone: "#ffffff", tones: ["#ffffff", "#ffffff"], from: [box, box] }; for (const [p, t] of [["gather", 0.7], ["spin", 1.8], ["spin", 4], ["won", 1]] as const) picture.draw({ ...base, phase: p, t }); }).catch(() => undefined);
    for (const n of ["vote-you", "vote-them", "vote-coin", "vote-win"]) void loadScore(n)?.catch(() => undefined);
    window.addEventListener("resize", fit); raf = requestAnimationFrame(frame); return () => { gone = true; cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
  }, []);
  useEffect(() => {
    const f = new VoteFx(canvas.current!), fit = () => f.size(); fx.current = f; f.rate = 5; window.addEventListener("resize", fit); const hush = playScore("vote-meet");
    const hit = window.setTimeout(() => { const b = root.current!; f.ring(b.clientWidth / 2, b.clientHeight * 0.4, "#ffd75e", 520, 0.7); f.burst(b.clientWidth / 2, b.clientHeight * 0.4, GOLD, 90, 210); quake(); }, 540);
    return () => { window.clearTimeout(hit); hush(); window.removeEventListener("resize", fit); f.stop(); };
  }, [quake]);
  useEffect(() => { if (picking && sec <= 3 && sec > 0) playTick(true); }, [sec, picking]);

  const land = useCallback((id: VoteMode) => { const c = at(id), tone = modeInfo(id).tone; if (!c) return; fx.current?.ring(c.x, c.y, tone, 230); fx.current?.burst(c.x, c.y, [tone, "#ffffff", "#ffe9a8"], 60, 170); quake(); }, [at, quake]);
  const shut = (id: VoteMode) => voteLockReason(id, !!v.locked?.you.includes(id), !!v.locked?.foe.includes(id));
  function choose(id: VoteMode) { if (!picking || id === yours || shut(id)) return; playClick(); setMine(id); onVote(id); playScore("vote-you"); window.setTimeout(() => land(id), 90); }

  // The rival's vote was kept secret until now.
  useEffect(() => { if (phase !== "reveal" || !v.theirs) return; const id = window.setTimeout(() => { playScore("vote-them"); setStruck(true); window.setTimeout(() => land(v.theirs!), 80); }, 380); return () => window.clearTimeout(id); }, [phase, v.theirs, land]);
  // Remember where the picks lay, then hand them over to the picture.
  useEffect(() => { if (phase !== "reveal" && phase !== "gather") return; const q = live.current, pool = q.drawn.length ? q.drawn : q.result ? [q.result] : []; if (!from.current.length) from.current = pool.map((m) => at(m)).filter((p) => p !== null); }, [phase, at]);
  const sung = useRef("");
  useEffect(() => {
    if (sung.current === phase) return; const late = Math.max(0, (Date.now() + off.current - phaseAt(live.current, Date.now() + off.current).since) / 1000);
    if (phase === "gather" && split) { sung.current = phase; playScore("vote-coin", late); }
    if (phase === "won") { sung.current = phase; playScore("vote-win", late); const f = fx.current, tone = modeInfo(v.result!).tone, id = window.setTimeout(() => { if (!f) return; f.embers = [tone, "#ffffff", "#ffd75e"]; f.rate = 46; f.confetti([tone, ...GOLD]); quake(); }, 260); return () => window.clearTimeout(id); }
  }, [phase, split, v.result, quake]);
  useEffect(() => { if (phase !== "spin") return; const start = (v.settledAt ?? 0) + REVEAL_MS + GATHER_MS, ids = [COIN.slam, COIN.clack].map((s) => window.setTimeout(quake, Math.max(0, start + s * 1000 - Date.now() - off.current))); return () => ids.forEach(window.clearTimeout); }, [phase, v.settledAt, quake]);

  const info = v.result ? modeInfo(v.result) : null, theirs = struck ? v.theirs : null;
  const head = { meet: "Rival found!", vote: yours ? "Vote in!" : "Choose your battle", reveal: split ? "Split decision!" : v.theirs && v.yours ? "You both agree!" : "The votes are in!", gather: split ? "Let the coin decide" : "", spin: "Let the coin decide", won: "" }[phase];
  return <main ref={root} className="mv" data-phase={phase} data-split={split || undefined} style={{ "--win": info?.tone ?? "#ffd75e" } as CSSProperties}>
    <div ref={box} className="mv-scene" aria-hidden="true"><canvas ref={scene} /></div>
    <section className="mv-versus" aria-label="Your match"><Side p={match.you} state={yours ? "READY" : "Choosing…"} /><Side p={match.opponent} foe state={v.theyVoted ? "READY" : "Choosing…"} /></section>
    <div className="mv-head"><strong className="mv-vs">VS</strong><span className="mv-clock" role="timer" aria-label={`${sec} seconds left`} data-low={(picking && sec <= 3) || undefined}><b key={sec}>{picking ? sec : ""}</b><i style={{ scale: `${left / (v.endsAt - v.startsAt)} 1` }} /></span><h1 key={head} aria-live="polite">{head}</h1></div>
    <div className="mv-cards" aria-hidden={!table || undefined}>{RANKED_MODES.map((m, i) => <button key={m.id} ref={(e) => { if (e) cards.current.set(m.id, e); }} type="button" className="mv-card" disabled={!picking || !!shut(m.id)} data-shut={shut(m.id) ? "" : undefined} aria-pressed={yours === m.id} data-theirs={theirs === m.id || undefined} data-out={(phase === "reveal" && struck && yours !== m.id && theirs !== m.id && v.result !== m.id) || undefined} style={{ "--t": m.tone, "--j": i } as CSSProperties} onClick={() => choose(m.id)}>
      <span className="mv-art"><img src={`${COVER}${m.id}.png`} alt="" width={150} height={88} draggable={false} />{shut(m.id) && <i className="mv-lock" aria-hidden="true"><Lock size={30} strokeWidth={3} /></i>}</span><span className="mv-copy"><b>{m.name}</b><small>{shut(m.id) || m.line}</small></span>{tournament && !shut(m.id) && <span className="mv-worth" data-double={modePoints(m.id) > 10 || undefined}>{modePoints(m.id)} PTS</span>}
      {yours === m.id && <Flag p={match.you} />}{theirs === m.id && <Flag p={match.opponent} foe />}
    </button>)}</div>
    {phase === "won" && info && <div className="mv-crown" role="status"><small>YOUR BATTLE</small><strong>{info.name}</strong><p>{info.line}</p></div>}
    {picking && yours === "davyback" && <DeckAsk accountId={accountId} />}{picking && yours === "roulette" && <FruitAsk accountId={accountId} />}
    {table && <p className="mv-line">{picking ? (yours ? "You can still change it." : "If you two pick differently, a coin decides.") : ""}</p>}
    {picking && <button type="button" className="mv-quit" onClick={onForfeit}>Forfeit</button>}
    <canvas ref={canvas} className="mv-fx" aria-hidden="true" />
  </main>;
}
