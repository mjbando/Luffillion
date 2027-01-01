"use client";
import { memo, useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import RoomScene from "./RoomScene";
import VoidPortrait, { ARENA_CELESTIAL, CELESTIALS, RAID_CELESTIAL } from "../VoidPortrait";
import { VOID_LEVELS } from "../void-pass-data";
import { cap, Notice, Pill, RARITY, RARITY_ORDER, Section } from "../VoidWindow";
import { SignIn, type RoomProps } from "../VoidMenu";
import { RETIRED_RECRUITS, rosterEntry, TREASURE_ROSTER } from "@/data/roster";
import { CREATOR_CHEST } from "../../CreatorChest";
import { CREATOR_FRUITS } from "@/lib/celestial-fruits";
import { characterById, CREATOR_CHARACTERS, PLAYABLE_CHARACTERS } from "@/data/playable-characters";
import { STRAW_HAT_CREW } from "@/lib/ranked-achievements";
import { voyageRequest } from "@/lib/voyage-client";
import { playChestReveal, playClick } from "@/lib/sound";

interface Mate { id: string; name: string; short: string; epithet: string; detail: string; rarity: string; owned: boolean; how: string; group: string }
const GROUPS = [["mine", "Yours alone", "One of a kind. No other captain has these."], ["season", "Season II exclusives", "Earned on The Lost History, the Season II pass."], ["celestial", "Celestials", "Found in Celestial Chests, by beating the weekly raid, or in the Colosseum."], ["hats", "Straw Hat Pirates", "The base Straw Hat crew. Find them in Treasure Chests. Any you recruited through achievements are yours to keep."], ["treasure", "Treasure recruits", "Treasure recruits and limited event rewards."], ["pass1", "Season I pass exclusives", "Never sold in chests or the shop. They only ever come from the Season 1 Battle Pass."], ["legacy", "Legacy recruits", "Earned before the update and no longer found anywhere. Yours to keep."]] as const;
const HATS: ReadonlySet<string> = new Set(STRAW_HAT_CREW), PASS1: Record<string, number> = { koleniko: 2, maccus: 23, "davy-jones": 30 };

const Card = memo(function Card({ m, on, picked, pick }: { m: Mate; on: boolean; picked: boolean; pick: (id: string) => void }) {
  return <button type="button" className={`vc-card ${on ? "is-on" : ""}`} data-crew={m.id} data-unlocked={m.owned} data-rarity={m.rarity} aria-pressed={picked} onClick={() => { playClick(); pick(m.id); }} style={{ backgroundImage: `var(--a-free_${m.rarity})`, "--tone": RARITY[m.rarity] } as CSSProperties}>
    <span className="vc-who"><VoidPortrait characterId={m.id} size={82} className={m.owned ? "" : "brightness-0"} /></span><strong>{m.owned ? m.short : "???"}</strong><small>{on ? "✓ Equipped" : m.owned ? "View" : m.how}</small>{!m.owned && <i className="vc-lock" aria-hidden="true" />}
  </button>;
});

/** The whole crew on deck: pick anyone to bring them to the stage, then set sail as them. */
export default function Crew({ captain, onSignIn, report, onReport, loadError, reload, equipped, onEquip }: RoomProps & { equipped: string; onEquip: (id: string) => void }) {
  const [pick, setPick] = useState<string | null>(null), [filter, setFilter] = useState<string>("mine"), [busy, setBusy] = useState(false), [error, setError] = useState(""), [ok, setOk] = useState(""), top = useRef<HTMLDivElement>(null);
  const crew = useMemo(() => {
    const own = new Set<string>(["luffy", ...(report?.ownedCharacterIds ?? []), ...(report?.chestUnlockedCharacterIds ?? [])]), out: Mate[] = [];
    const put = (id: string, group: string, rarity: string, how: string, o: Partial<Mate> = {}) => { const c = characterById(id); out.push({ id, name: c.name, short: c.shortName, epithet: c.epithet, detail: c.detail ?? "", rarity, owned: own.has(id), how, group, ...o }); };
    for (const l of VOID_LEVELS) for (const r of [l.free, l.paid]) if (r?.type === "character") put(r.itemId, "season", r.rarity, `Pass tier ${l.level}`);
    for (const c of CELESTIALS) out.push({ id: c.id, name: c.name, short: c.name, epithet: "Celestial captain", detail: c.id === RAID_CELESTIAL ? "Won by defeating Imu in the weekly raid. Never found in a chest." : c.id === ARENA_CELESTIAL ? "Won by the top 3 of The Grand Corrida. Never found in a chest." : "One of three chest celestials. Every Celestial Chest holds exactly one, each with an equal chance.", rarity: "celestial", owned: own.has(c.id), how: c.id === RAID_CELESTIAL ? "Beat the raid" : c.id === ARENA_CELESTIAL ? "Colosseum top 3" : "Celestial chest", group: "celestial" });
    for (const id of STRAW_HAT_CREW) put(id, "hats", rosterEntry(id)?.rarity ?? "common", `${cap(rosterEntry(id)?.rarity ?? "treasure")} chest`);
    for (const r of [...TREASURE_ROSTER].reverse()) if (!HATS.has(r.id)) put(r.id, "treasure", r.rarity, r.id === "afro-luffy" ? "Colosseum top 3" : `${cap(r.rarity)} chest`);
    for (const [id, lv] of Object.entries(PASS1)) put(id, "pass1", characterById(id).grade.toLowerCase(), `Season 1 · Level ${lv}`);
    for (const c of PLAYABLE_CHARACTERS) if (RETIRED_RECRUITS.has(c.id) && own.has(c.id)) put(c.id, "legacy", ({ Elite: "epic", Crew: "rare" } as Record<string, string>)[c.grade] ?? c.grade.toLowerCase(), "");
    for (const id of CREATOR_CHARACTERS) if (own.has(id)) put(id, "mine", id === "gear-6" ? "mythic" : id === "golden-luffy" ? "legendary" : "creator", "", id === "gear-6" ? { short: "Gear 6" } : id === "golden-luffy" ? { short: "Luffy" } : {});
    return out;
  }, [report]);
  const rarities = crew.some((m) => m.rarity === "creator") ? ["creator", ...RARITY_ORDER] : RARITY_ORDER, cur = crew.find((m) => m.id === (pick ?? equipped)) ?? crew.find((m) => m.id === "luffy")!, on = cur.id === equipped, have = crew.filter((m) => m.owned).length;
  const choose = useCallback((id: string) => { setPick(id); setOk(""); setError(""); top.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, []);
  async function equip() {
    if (!captain || busy || on || !cur.owned) return; playClick(); setBusy(true); setError(""); setOk("");
    try { const d = await voyageRequest<{ equippedCharacter: string }>("/api/account/character", "PUT", { accountId: captain.id, characterId: cur.id }); onEquip(d.equippedCharacter); if (report) onReport({ ...report, equippedCharacter: d.equippedCharacter as never }); playChestReveal(2); setOk(`Now sailing as ${characterById(cur.id).shortName}. Saved to your account.`); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't equip this character. Try again."); } finally { setBusy(false); }
  }
  if (!captain) return <div className="vr-pad"><SignIn text="Sign in to see your characters." onSignIn={onSignIn} /></div>;
  return <>
    <div ref={top} className="vc-stage" style={{ "--tone": RARITY[cur.rarity] } as CSSProperties}>
      <RoomScene room="characters" />
      <div className="vr-title"><h2 data-text="Characters">Characters</h2><p>Equip any captain you’ve recruited.</p></div>
      <span className="vc-beam" aria-hidden="true" /><span className="vc-hero" key={cur.id}><VoidPortrait characterId={cur.id} size={210} className={cur.owned ? "" : "brightness-0"} /></span>
      <div className="vc-plate" aria-live="polite"><Pill rarity={cur.rarity} />{cur.rarity === "creator" && <b className="vc-one">1 / 1</b>}<h3>{cur.owned ? cur.name : "???"}</h3><em>{cur.owned ? cur.epithet : "Unknown recruit"}</em>{cur.owned && <p>{cur.detail}</p>}
        <button type="button" className={`vr-btn ${on || !cur.owned ? "" : "is-gold"}`} disabled={on || busy || !cur.owned} onClick={() => void equip()}>{on ? "✓ EQUIPPED" : !cur.owned ? cur.how.toUpperCase() : busy ? "EQUIPPING…" : "SET SAIL AS THIS CAPTAIN"}</button>
        {cur.owned && CREATOR_FRUITS.some((f) => f.skin === cur.id) && <button type="button" className="vr-btn vc-replay" onClick={() => { playClick(); window.dispatchEvent(new Event(CREATOR_CHEST)); }}>WATCH YOUR CHEST AGAIN</button>}</div>
      <p className="vc-count"><b>{have}</b>/{crew.length}<small>RECRUITED</small></p>
    </div>
    <div className="vr-pad">
      <Notice error={error || loadError} ok={ok} onRetry={() => void reload()} />
      <div className="vc-filter" role="group" aria-label="Filter by rarity">{["mine", ...rarities, "all"].map((r) => { const L = r === "all" ? crew : r === "mine" ? crew.filter((m) => m.owned) : crew.filter((m) => m.rarity === r); return <button key={r} type="button" aria-pressed={filter === r} style={{ "--tone": RARITY[r] ?? "#ffe98c" } as CSSProperties} onClick={() => { playClick(); setFilter(r); }}>{r === "mine" ? "Your crew" : cap(r)} <small>{r === "mine" ? L.length : `${L.filter((m) => m.owned).length}/${L.length}`}</small></button>; })}</div>
      {GROUPS.map(([g, title, note]) => { const L = crew.filter((m) => m.group === g && (filter === "all" || (filter === "mine" ? m.owned : m.rarity === filter))); return L.length > 0 && <Section key={g} title={title} note={note} right={<b className="vr-count">{filter === "mine" ? L.length : `${L.filter((m) => m.owned).length}/${L.length}`}</b>}><div className="vc-grid">{L.map((m) => <Card key={m.id} m={m} on={m.id === equipped} picked={m.id === cur.id} pick={choose} />)}</div></Section>; })}
      <p className="vr-fine">Characters are cosmetic: same timer, score and travel distance.</p>
    </div>
  </>;
}
