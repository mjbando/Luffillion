"use client";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Volume2 } from "lucide-react";
import Badges from "./Badges";
import FruitIcon from "../../roulette/FruitIcon";
import dynamic from "next/dynamic";
import { CELESTIAL_FRUITS, CREATOR_FILMS, CREATOR_FRUITS, PRIZE_FRUITS } from "@/lib/celestial-fruits";
import { VOID_LEVELS } from "../void-pass-data";
import { clock, Notice, Pill, RARITY, RoomHead, Section, SubTabs, useNow } from "../VoidWindow";
import { SignIn } from "../VoidMenu";
import { DEATH_ANIMATIONS, NAME_COLORS, VICTORY_ANIMATIONS, type BattlePassStateResponse, type CosmeticKind } from "@/data/battle-pass";
import { canEquipColosseumBoxing } from "@/lib/colosseum";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import { playBoxingFinish, playCannonFinish, playClick, playDrownFinish, playKrakenFinish, playPlankFinish, playSuggest } from "@/lib/sound";

const CreatorFilm = dynamic(() => import("../../CreatorFilm"), { ssr: false });
const SOUND: Record<string, () => void> = { drown: playDrownFinish, plank: playPlankFinish, cannon: playCannonFinish, "colosseum-boxing": playBoxingFinish, "summon-kraken": playKrakenFinish };
const DEATH_LEVEL: Record<string, number> = { drown: 4, plank: 18, cannon: 24 };
const FX_ART: Record<string, string> = { drown: "fx_drown", plank: "fx_plank", cannon: "fx_cannon", "colosseum-boxing": "fx_ko", "summon-kraken": "fx_kraken", "haki-knot": "s-gift", "thunder-hunt": "s-judgment" };
const tierOf = (id: string) => VOID_LEVELS.find((l) => l.paid.itemId === id || l.free?.itemId === id)?.level;
const S2_WINS = [{ id: "haki-knot", name: "Joy Boy’s Final Gift", subtitle: "Emet’s ranked finisher", rarity: "mythic", wearer: "emet", who: "Emet" }, { id: "thunder-hunt", name: "Heaven’s Judgment", subtitle: "Beast Luffy’s ranked finisher", rarity: "celestial", wearer: "beast-luffy", who: "Beast Luffy" }];
const S2_INKS = VOID_LEVELS.flatMap((l) => [l.free, l.paid].filter((r) => r?.type === "name_color").map((r) => ({ id: r!.itemId, name: r!.label, subtitle: r!.sublabel, rarity: r!.rarity, cssClass: `bp-name-${r!.itemId}`, accent: r!.accent })));

export default function Boosts({ captain, onSignIn, onChanged }: { captain: Captain | null; onSignIn: () => void; onChanged?: () => void }) {
  const [part, setPart] = useState<"boosts" | "round" | "win" | "names" | "badges">("boosts");
  const [state, setState] = useState<BattlePassStateResponse | null>(null), [busy, setBusy] = useState(""), [error, setError] = useState(""), [ok, setOk] = useState(""), [watch, setWatch] = useState<(typeof CREATOR_FILMS)[number] | null>(null), now = useNow();
  const load = useCallback(async () => { try { setState(await voyageRequest<BattlePassStateResponse>("/api/battle-pass")); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Could not load Boosts & FX."); } }, []);
  useEffect(() => { if (!captain) return; const id = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(id); }, [captain, load]);
  async function send(key: string, body: Record<string, unknown>, done: () => void, say: string) {
    if (busy) return; setBusy(key); setError(""); setOk("");
    try { const r = await voyageRequest<{ state?: BattlePassStateResponse }>("/api/battle-pass", "POST", body); if (r.state) setState(r.state); else await load(); done(); setOk(say); window.dispatchEvent(new CustomEvent("luffillion:pass-updated")); onChanged?.(); }
    catch (e) { setError(e instanceof Error ? e.message : "That didn't work. Try again."); } finally { setBusy(""); }
  }
  const equip = (kind: CosmeticKind, id: string, name: string) => void send(`${kind}:${id}`, { action: "equip", kind, itemId: id }, SOUND[id] ?? playSuggest, `${name} equipped.`);
  const left = (iso: string | null) => (iso ? clock(Date.parse(iso) - now).slice(3) : "");
  const s = state;
  const boost = (kind: "xp" | "rp", n: number, active: boolean, until: string | null) => <article className="vb-jug" data-on={active} style={{ "--tone": kind === "xp" ? "#ffc94a" : "#66c4ff" } as CSSProperties}>
    <i style={{ backgroundImage: `var(--a-big_d${kind})` }} aria-hidden="true" /><b className="vb-n">×{n}</b><h4>{kind === "xp" ? "Double XP" : "Double RP"}</h4><p>{kind === "xp" ? "30 minutes of 2× pass XP" : "30 minutes of 2× RP on ranked wins"}</p>
    {active ? <span className="vb-live">ACTIVE · {left(until)}</span> : <button type="button" className="vr-btn is-gold" disabled={!n || !!busy} onClick={() => { playClick(); void send(kind, { action: `activate_double_${kind}` }, playSuggest, kind === "xp" ? "30m 2× XP Boost activated!" : "30m 2× RP Win Boost activated!"); }}>{n ? "USE" : "NONE LEFT"}</button>}</article>;
  const card = (kind: "death_anim" | "victory", it: { id: string; name: string; subtitle: string; rarity: string }, owned: boolean, on: boolean, lock: string) => <article key={it.id} className={`vb-fx ${on ? "is-on" : ""}`} data-fx={it.id} style={{ "--tone": RARITY[it.rarity] } as CSSProperties}>
    <div className="vb-pic" style={{ backgroundImage: `var(--a-${FX_ART[it.id] ?? (kind === "victory" ? "fx_vdefault" : "fx_default")})` }}>{SOUND[it.id] && <button type="button" aria-label={`Play the ${it.name} sound`} title="Play sound" onClick={() => SOUND[it.id]()}><Volume2 size={18} /></button>}{!owned && <span aria-hidden="true" className="vc-lock" />}</div>
    <div className="vb-copy"><Pill rarity={it.rarity} /><h4>{it.name}</h4><p>{it.subtitle}</p><button type="button" className={`vr-btn ${owned && !on && !lock ? "is-gold" : ""}`} disabled={!owned || on || !!lock || !!busy} onClick={() => { playClick(); equip(kind, it.id, it.name); }}>{on ? "✓ EQUIPPED" : lock || "EQUIP"}</button></div></article>;
  return <>
    <RoomHead room="locker" title="Boosts & FX" sub="Brew a boost, pick your finishers, colour your name." />
    <SubTabs label="Boosts and effects" value={part} onChange={setPart} items={[["boosts", "BOOSTS"], ["round", "ROUND FX"], ["win", "VICTORY FX"], ["names", "NAME COLORS"], ["badges", "BADGES"]]} />
    <div className="vr-pad">
      {!captain && <SignIn text="Sign in to equip Round Death Animations, Victory FX, Name Colors and active Boosts." onSignIn={onSignIn} />}
      <Notice error={error} ok={ok} onRetry={() => void load()} />
      {captain && !s && !error && <p className="vr-load" role="status">Stoking the still…</p>}
      {captain && part === "badges" && <Badges captain={captain} color={s?.equipped.nameColor} onChanged={onChanged} />}
      {captain && s && <>
        {part === "boosts" && <Section title="Boosts & supplies"><div className="vb-shelf">
          {boost("xp", s.doubleXpTokens, s.doubleXpActive, s.doubleXpUntil)}{boost("rp", s.doubleRpTokens, s.doubleRpActive, s.doubleRpUntil)}
          <article className="vb-jug" style={{ "--tone": "#e4c68a" } as CSSProperties}><i style={{ backgroundImage: "var(--a-big_hint)" }} aria-hidden="true" /><b className="vb-n">×{s.hintTokens}</b><h4>Hint tokens</h4><p>Suggested answers. One per match.</p><span className="vb-auto">USED IN BATTLE</span></article>
          <article className="vb-jug" style={{ "--tone": "#6cb4ff" } as CSSProperties}><i style={{ backgroundImage: "var(--a-big_protector)" }} aria-hidden="true" /><b className="vb-n">×{s.streakProtectors}</b><h4>Streak shields</h4><p>Saves your win streak on a loss</p><span className="vb-auto">AUTOMATIC</span></article>
        </div></Section>}
        {part === "boosts" && CREATOR_FRUITS.filter((f) => s.fruits?.includes(f.id)).map((f) => <Section key={f.id} title="Your creator devil fruit" note="Made for you, and the only one there is. It equips itself and can turn up on your wheel in Devil Fruit Roulette."><div className="vb-fruits"><article data-on data-creator><FruitIcon id={f.id} size={92} /><div><Pill rarity="creator" /><b className="vc-one">1 / 1</b><h4>{f.name}</h4><p>{f.does}</p><b>✓ EQUIPPED</b></div></article></div></Section>)}
        {part === "boosts" && <Section title="Celestial devil fruits" note="Only for Devil Fruit Roulette. Once you win one, it equips itself and can turn up on your wheel."><div className="vb-fruits">{CELESTIAL_FRUITS.map((f) => { const own = !!s.fruits?.includes(f.id); return <article key={f.id} data-on={own || undefined}><FruitIcon id={f.id} size={92} dim={!own} /><div><Pill rarity="celestial" /><h4>{f.name}</h4><p>{f.does}</p><b>{own ? "✓ EQUIPPED" : f.tag}</b></div></article>; })}</div></Section>}
        {part === "boosts" && <Section title="Tournament devil fruits" note="Only for Devil Fruit Roulette. Nobody finds one on their tree. Once you win it, it equips itself and can turn up on your wheel."><div className="vb-fruits">{PRIZE_FRUITS.map((f) => { const own = !!s.fruits?.includes(f.id); return <article key={f.id} data-on={own || undefined}><FruitIcon id={f.id} size={92} dim={!own} /><div><Pill rarity="mythic" /><h4>{f.name}</h4><p>{f.does}</p><b>{own ? "✓ EQUIPPED" : f.tag}</b></div></article>; })}</div></Section>}
        {part === "round" && <Section title="Round death animations" note="Plays when you take a life."><div className="vb-grid">{DEATH_ANIMATIONS.map((it) => { const own = it.id === "default" || s.ownedCosmetics.death_anim.includes(it.id); return card("death_anim", it, own, s.equipped.death === it.id, own ? "" : `PASS LV. ${DEATH_LEVEL[it.id]}`); })}</div></Section>}
        {part === "win" && CREATOR_FILMS.filter((f) => s.creatorFilm && CREATOR_FRUITS.some((c) => c.skin === f.skin && s.fruits?.includes(c.id))).map((f) => <Section key={f.film} title="Your creator victory animation" note="Made for you, and the only one there is. It comes with your skin, and plays when you win a Classic or Execution Grounds match."><div className="vb-fruits"><article data-on data-creator className="vb-film"><button type="button" className="cc-still" style={{ backgroundImage: `url(/ranked/finishers/${f.film}.webp)` }} aria-label={`Watch ${f.name}`} onClick={() => { playClick(); setWatch(f); }}><i aria-hidden="true" /></button><div><Pill rarity="creator" /><b className="vc-one">1 / 1</b><h4>{f.name}</h4><p>{f.does}</p><b>{(s.equipped.character as string) === f.skin ? "✓ EQUIPPED" : "EQUIP YOUR SKIN TO USE IT"}</b></div></article></div></Section>)}
        {watch && <CreatorFilm film={watch} onClose={() => setWatch(null)} />}
        {part === "win" && <Section title="Match victory animations" note="Plays when you win the match."><div className="vb-grid is-five">
          {VICTORY_ANIMATIONS.map((it) => { const own = it.id === "default" || s.ownedCosmetics.victory.includes(it.id), wear = canEquipColosseumBoxing(it.id, s.equipped.character); return card("victory", it, own, s.equipped.victory === it.id, !own ? (it.id === "colosseum-boxing" ? "COLOSSEUM TOP 3" : "PASS LV. 30") : wear ? "" : "NEEDS AFRO LUFFY"); })}
          {S2_WINS.map((it) => { const own = (s.ownedCosmetics.victory as string[]).includes(it.id); return card("victory", it, own, s.equipped.victory === it.id, !own ? `PASS TIER ${tierOf(it.id)}` : (s.equipped.character as string) === it.wearer ? "" : `NEEDS ${it.who.toUpperCase()}`); })}
        </div></Section>}
        {part === "names" && <Section title="Name colors" note="How your name looks on the ladder, in battle and on your player card."><div className="vb-inks">{[...S2_INKS, ...NAME_COLORS.map((c) => ({ ...c, accent: c.previewAccent }))].map((it) => { const own = it.id === "default" || (s.ownedCosmetics.name_color as string[]).includes(it.id), on = s.equipped.nameColor === it.id, t = tierOf(it.id); return <button key={it.id} type="button" data-ink={it.id} aria-pressed={on} disabled={!own || on || !!busy} className="vb-ink" onClick={() => { playClick(); equip("name_color", it.id, it.name); }} style={{ "--tone": RARITY[it.rarity] } as CSSProperties}><b className={it.cssClass} style={{ "--ink": it.accent } as CSSProperties}>{captain.username}</b><span><strong>{it.name}</strong><small>{on ? "✓ Equipped" : own ? "Equip" : t ? `Pass tier ${t}` : "Season 1 pass"}</small></span></button>; })}</div></Section>}
      </>}
    </div>
  </>;
}
