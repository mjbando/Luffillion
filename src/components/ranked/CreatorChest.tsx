"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import PixelChest from "../PixelChest";
import CharacterPortrait from "../CharacterPortrait";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { CREATOR_FILMS, CREATOR_FRUITS } from "@/lib/celestial-fruits";
import { CREATOR_PARTS, QUEST_MODES, questStep, type CreatorPart, type CreatorQuest } from "@/lib/creator-quest";
import { modeInfo } from "@/lib/ranked-vote";
import { loadScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import { calm } from "./ChampionPopup";
import { reloadCreator, sawCreator, useCreator, type CreatorDrop } from "./creator-store";
import "./creator-chest.css";

/** Tells the page to show the creator's challenges, or to open their chest once more. */
export const CREATOR_CHEST = "luffillion:creator-chest", CREATOR_QUEST = "luffillion:creator-quest";
/** Told to the Ranked lobby when somebody was equipped from outside it. */
export const EQUIPPED = "luffillion:equipped";
type Open = CreatorDrop & { again?: boolean };
const ChestOpening = dynamic(() => import("../ChestOpening"), { ssr: false });
const CreatorFilm = dynamic(() => import("./CreatorFilm"), { ssr: false });
const FruitIcon = dynamic(() => import("./roulette/FruitIcon"), { ssr: false });

const fruitOf = (skin: string) => CREATOR_FRUITS.find((f) => f.skin === skin), filmOf = (skin: string) => CREATOR_FILMS.find((f) => f.skin === skin);
/** One of the three rewards, small. A black shape until it is earned. */
function Prize({ part, skin, own, size = 72 }: { part: CreatorPart; skin: string; own: boolean; size?: number }) {
  const film = filmOf(skin), fruit = fruitOf(skin);
  return <span className="cq-prize" data-part={part} data-own={own || undefined} aria-hidden="true">{part === "fruit" && fruit ? <FruitIcon id={fruit.id} size={size} /> : part === "skin" ? <CharacterPortrait characterId={skin as CharacterId} size={size} /> : <i style={own && film ? { backgroundImage: `url(/ranked/finishers/${film.film}.webp)` } : undefined} />}{!own && <b>?</b>}</span>;
}
/** The three challenges, in order. */
function Challenges({ quest, close }: { quest: CreatorQuest; close: () => void }) {
  const go = useRef<HTMLButtonElement>(null), step = questStep(quest.earned), who = characterById(quest.skin as CharacterId), n = quest.earned.length; useEffect(() => { go.current?.focus(); }, []);
  return createPortal(<div className="cp cp-creator cp-quest"><div className="cp-rays" aria-hidden="true" /><div role="dialog" aria-modal="true" aria-labelledby="cq-title" className="cp-card" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
    <p className="cp-kick">CREATOR CHALLENGES</p><h2 id="cq-title">{n === 0 ? <>Welcome back, <b>{who.shortName}</b></> : n === 3 ? <>All three are <b>yours</b></> : <><b>{n}</b> of 3 earned</>}</h2>
    <p className="cp-text">{n === 3 ? "Every one of them is the only one in the world." : n ? "Keep going. The next one is waiting." : "Three things were made just for you. Earn them one at a time, and nobody else will ever have them."}</p>
    <ol className="cq-list">{CREATOR_PARTS.map((p, i) => { const own = quest.earned.includes(p.id), on = i === step; return <li key={p.id} data-state={own ? "done" : on ? "now" : "later"}>
      <Prize part={p.id} skin={quest.skin} own={own} /><div><small>{own ? "✓ EARNED" : on ? `STEP ${i + 1} · NOW` : `STEP ${i + 1} · LOCKED`}</small><h3>{p.ask}</h3><p>{own || on ? p.how : `Finish step ${i} first.`}</p>
        {p.id === "skin" && on && <ul className="cq-modes">{QUEST_MODES.map((m) => <li key={m} data-won={quest.won.includes(m) || undefined}><span aria-hidden="true">{quest.won.includes(m) ? "✓" : ""}</span>{modeInfo(m).name}<span className="sr-only">{quest.won.includes(m) ? " won" : " not won yet"}</span></li>)}</ul>}
        <em>{p.kick}</em></div></li>; })}</ol>
    <button ref={go} type="button" className="cp-go" onClick={close}>{n === 3 ? "DONE" : n ? "KEEP GOING" : "LET’S GO"}</button>
  </div></div>, document.body);
}
/** In the Ranked lobby until all three are earned. Nobody but the creator ever has one. */
export function CreatorQuestBanner() {
  const { quest } = useCreator(), step = quest ? questStep(quest.earned) : -1; if (!quest || step < 0) return null; const p = CREATOR_PARTS[step];
  return <button type="button" className="cq-bar" onClick={() => { playClick(); window.dispatchEvent(new Event(CREATOR_QUEST)); }}><Prize part={p.id} skin={quest.skin} own={false} size={56} /><span><small>CREATOR CHALLENGE {step + 1} OF 3</small><b>{p.ask}</b><em>{p.id === "skin" ? `${quest.won.length} of ${QUEST_MODES.length} gamemodes won` : p.how}</em></span><i aria-hidden="true">▸</i></button>;
}

/** What was made for one creator: the challenges, and a chest for each one they finish. */
export default function CreatorChest() {
  const path = usePathname(), { quest, chest: due } = useCreator(), [chest, setChest] = useState<Open | null>(null), [step, setStep] = useState<"" | "hail" | "open">(""), [told, setTold] = useState(false), [watch, setWatch] = useState(false), later = useRef(""), button = useRef<HTMLButtonElement>(null), busy = !!chest || told;
  // A finished battle can finish a challenge, so it looks again whenever the lobby comes back.
  const unfinished = !!quest && questStep(quest.earned) >= 0; useEffect(() => { if (!unfinished || path !== "/ranked") return; let was = false, last = 0; const id = window.setInterval(() => { const on = !!document.querySelector(".rk-lobby"); if (on && !was && Date.now() - last > 3000) { last = Date.now(); void reloadCreator(); } was = on; }, 800); return () => window.clearInterval(id); }, [unfinished, path]);
  useEffect(() => { const again = () => { if (quest) { setChest({ skin: quest.skin, accountId: quest.accountId, part: "skin", earned: quest.earned, again: true }); setStep("open"); } }, tell = () => setTold(true); window.addEventListener(CREATOR_CHEST, again); window.addEventListener(CREATOR_QUEST, tell); return () => { window.removeEventListener(CREATOR_CHEST, again); window.removeEventListener(CREATOR_QUEST, tell); }; }, [quest]);
  const hello = !!quest && !quest.seen; useEffect(() => { if (busy || (!due && !hello)) return; const id = window.setInterval(() => { if (path !== "/ranked" || !calm(path) || document.querySelector(".cp")) return; if (hello) { setTold(true); void sawCreator("creator-quest"); } else if (due && later.current !== due.part) { setChest(due); setStep("hail"); } }, 700); return () => window.clearInterval(id); }, [busy, due, hello, path]);
  useEffect(() => { if (step !== "hail") return; button.current?.focus(); for (const n of ["chest-creator-a", "chest-creator-b", "reveal-creator"]) void loadScore(n)?.catch(() => undefined); }, [step]);
  const wait = useCallback(() => { playClick(); later.current = chest?.part ?? ""; setChest(null); setStep(""); }, [chest]);
  const done = useCallback(() => { const c = chest; setStep(""); setWatch(false); setChest(null); if (!c || c.again) return; void sawCreator(`creator-${c.part}`).then(reloadCreator).then(() => setTold(true)); }, [chest]);
  if (told && quest) return <Challenges quest={quest} close={() => { playClick(); setTold(false); void reloadCreator(); }} />;
  if (!chest || !step) return null;
  const who = characterById(chest.skin as CharacterId), fruit = fruitOf(chest.skin), film = filmOf(chest.skin), n = CREATOR_PARTS.findIndex((p) => p.id === chest.part) + 1, part = CREATOR_PARTS[n - 1];
  if (step === "hail") return createPortal(<div className="cp cp-creator"><div className="cp-rays" aria-hidden="true" /><div role="dialog" aria-modal="true" aria-labelledby="cc-title" className="cp-card" onKeyDown={(e) => { if (e.key === "Escape") wait(); }}>
    <button type="button" className="cc-chest" aria-label="Open the chest" onClick={() => { playClick(); setStep("open"); }}><PixelChest chest="creator" size={210} /></button>
    <p className="cp-kick">CHALLENGE {n} OF 3 COMPLETE</p><h2 id="cc-title">{who.shortName}, you <b>earned</b> this</h2><p className="cp-text">{part.id === "fruit" ? "A devil fruit made for you is inside." : part.id === "skin" ? "A skin made for you is inside." : "A victory animation made for you is inside."} There is only one in the world.</p>
    <button ref={button} type="button" className="cp-go" onClick={() => { playClick(); setStep("open"); }}>OPEN IT</button><button type="button" className="cp-later" onClick={wait}>Later</button>
  </div></div>, document.body);
  const sail = async () => { playClick(); try { const d = await voyageRequest<{ equippedCharacter: string }>("/api/account/character", "PUT", { accountId: chest.accountId, characterId: chest.skin }); window.dispatchEvent(new CustomEvent(EQUIPPED, { detail: d.equippedCharacter })); } catch { /* still theirs, under Characters */ } done(); };
  const fruitCard: ReactNode = fruit && <><div className="tc-portrait"><FruitIcon id={fruit.id} size={128} /></div><p className="tc-rarity">✦ Devil Fruit ✦ <b className="tc-one">1 / 1</b></p><p className="tc-name">{fruit.name}</p><p className="tc-does">{fruit.does}</p><p className="tc-new">Only you can ever spin it. Find it on your wheel in Devil Fruit Roulette.</p></>;
  const filmCard: ReactNode = film && <><button type="button" className="cc-still" style={{ backgroundImage: `url(/ranked/finishers/${film.film}.webp)` }} aria-label={`Watch ${film.name}`} onClick={() => { playClick(); setWatch(true); }}><i aria-hidden="true" /></button><p className="tc-rarity">✦ Victory Animation ✦ <b className="tc-one">1 / 1</b></p><p className="tc-name">{film.name}</p><p className="tc-does">{film.does}</p><p className="tc-new">Win a Classic or Execution Grounds match as {who.shortName} to play it.</p></>;
  const face = chest.part === "fruit" && fruit ? { shape: <FruitIcon id={fruit.id} size={140} />, card: fruitCard } : chest.part === "film" ? { shape: <Prize part="film" skin={chest.skin} own={false} />, card: filmCard } : undefined, wear = { act: `SET SAIL AS ${who.shortName.toUpperCase()}`, onAct: () => void sail() };
  return <>{/* nothing else may pop up while the chest is still being fetched */}<i role="dialog" aria-hidden="true" hidden /><ChestOpening chest="creator" coins={0} free onClose={done} face={face} {...(chest.part === "fruit" ? {} : wear)} reward={{ chestRarity: "creator", rewardRarity: "creator", characterId: who.id as CharacterId, characterName: who.name, duplicateCoins: 0, cost: 0 }}
    encores={chest.again ? [...(chest.earned.includes("fruit") && fruit ? [{ ask: "THERE’S SOMETHING ELSE IN HERE ▸", card: fruitCard }] : []), ...(chest.earned.includes("film") && film ? [{ ask: "AND ONE MORE THING ▸", ...wear, card: filmCard }] : [])] : []} />{watch && film && <CreatorFilm film={film} onClose={() => setWatch(false)} />}</>;
}
