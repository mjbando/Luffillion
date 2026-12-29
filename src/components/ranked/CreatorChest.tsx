"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import PixelChest from "../PixelChest";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { CREATOR_FILMS, CREATOR_FRUITS } from "@/lib/celestial-fruits";
import { loadScore } from "@/lib/score";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";
import { calm } from "./ChampionPopup";
import "./creator-chest.css";

/** Told to the page when a creator's chest is waiting (or null), or with `again` to watch it once more. */
export const CREATOR_CHEST = "luffillion:creator-chest";
/** Told to the Ranked lobby when somebody was equipped from outside it. */
export const EQUIPPED = "luffillion:equipped";
interface Waiting { skin: string; accountId: string; again?: boolean }
const ChestOpening = dynamic(() => import("../ChestOpening"), { ssr: false });
const CreatorFilm = dynamic(() => import("./CreatorFilm"), { ssr: false });
const FruitIcon = dynamic(() => import("./roulette/FruitIcon"), { ssr: false });

/** A chest made for one creator. It is waiting when they come into Ranked, and is theirs to open once. */
export default function CreatorChest() {
  const path = usePathname(), [chest, setChest] = useState<Waiting | null>(null), [step, setStep] = useState<"" | "hail" | "open">(""), [watch, setWatch] = useState(false), later = useRef(false), button = useRef<HTMLButtonElement>(null);
  useEffect(() => { const on = (e: Event) => { const d = (e as CustomEvent<Waiting | null>).detail; setChest(d); setStep(d?.again ? "open" : ""); if (!d) later.current = false; }; window.addEventListener(CREATOR_CHEST, on); return () => window.removeEventListener(CREATOR_CHEST, on); }, []);
  useEffect(() => { if (!chest || step || later.current) return; const id = window.setInterval(() => { if (!later.current && path === "/ranked" && calm(path) && !document.querySelector(".cp")) setStep("hail"); }, 700); return () => window.clearInterval(id); }, [chest, step, path]);
  useEffect(() => { if (step !== "hail") return; button.current?.focus(); for (const n of ["chest-creator-a", "chest-creator-b", "reveal-creator"]) void loadScore(n)?.catch(() => undefined); }, [step]);
  const wait = useCallback(() => { playClick(); later.current = true; setStep(""); }, []);
  const done = useCallback(() => { setStep(""); setWatch(false); setChest(null); if (chest && !chest.again) void voyageRequest("/api/notices", "POST", { seen: "creator-chest" }).catch(() => undefined); }, [chest]);
  if (!chest || !step) return null;
  const who = characterById(chest.skin as CharacterId), fruit = CREATOR_FRUITS.find((f) => f.skin === chest.skin), film = CREATOR_FILMS.find((f) => f.skin === chest.skin);
  if (step === "hail") return createPortal(<div className="cp cp-creator"><div className="cp-rays" aria-hidden="true" /><div role="dialog" aria-modal="true" aria-labelledby="cc-title" className="cp-card" onKeyDown={(e) => { if (e.key === "Escape") wait(); }}>
    <button type="button" className="cc-chest" aria-label="Open the chest" onClick={() => { playClick(); setStep("open"); }}><PixelChest chest="creator" size={210} /></button>
    <p className="cp-kick">SPECIAL DELIVERY</p><h2 id="cc-title">{who.shortName}, this one is <b>yours</b></h2><p className="cp-text">A Creator Chest, made for you. There is only one in the world.</p>
    <button ref={button} type="button" className="cp-go" onClick={() => { playClick(); setStep("open"); }}>OPEN IT</button><button type="button" className="cp-later" onClick={wait}>Later</button>
  </div></div>, document.body);
  const sail = async () => { playClick(); try { const d = await voyageRequest<{ equippedCharacter: string }>("/api/account/character", "PUT", { accountId: chest.accountId, characterId: chest.skin }); window.dispatchEvent(new CustomEvent(EQUIPPED, { detail: d.equippedCharacter })); } catch { /* still theirs, under Characters */ } done(); };
  return <><ChestOpening chest="creator" coins={0} free onClose={done} reward={{ chestRarity: "creator", rewardRarity: "creator", characterId: who.id as CharacterId, characterName: who.name, duplicateCoins: 0, cost: 0 }}
    encores={[
      ...(fruit ? [{ ask: "THERE’S SOMETHING ELSE IN HERE ▸", card: <><div className="tc-portrait"><FruitIcon id={fruit.id} size={128} /></div><p className="tc-rarity">✦ Devil Fruit ✦ <b className="tc-one">1 / 1</b></p><p className="tc-name">{fruit.name}</p><p className="tc-does">{fruit.does}</p><p className="tc-new">Only you can ever spin it. Find it on your wheel in Devil Fruit Roulette.</p></> }] : []),
      ...(film ? [{ ask: "AND ONE MORE THING ▸", act: `SET SAIL AS ${who.shortName.toUpperCase()}`, onAct: () => void sail(), card: <><button type="button" className="cc-still" style={{ backgroundImage: `url(/ranked/finishers/${film.film}.webp)` }} aria-label={`Watch ${film.name}`} onClick={() => { playClick(); setWatch(true); }}><i aria-hidden="true" /></button><p className="tc-rarity">✦ Victory Animation ✦ <b className="tc-one">1 / 1</b></p><p className="tc-name">{film.name}</p><p className="tc-does">{film.does}</p><p className="tc-new">It comes with your skin. Win a Classic or Execution Grounds match as {who.shortName} to play it.</p></> }] : []),
    ]} />{watch && film && <CreatorFilm film={film} onClose={() => setWatch(false)} />}</>;
}
