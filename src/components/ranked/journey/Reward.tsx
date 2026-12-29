"use client";
import { useState, type ReactNode } from "react";
import ChestOpening, { type OpenedReward } from "../../ChestOpening";
import FruitIcon from "../roulette/FruitIcon";
import CreatorFilm from "../CreatorFilm";
import { EQUIPPED } from "../CreatorChest";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { CREATOR_FILMS, CREATOR_FRUITS } from "@/lib/celestial-fruits";
import { stopOfPart, type CreatorPart, type CreatorQuest } from "@/lib/creator-quest";
import { playClick } from "@/lib/sound";
import { voyageRequest } from "@/lib/voyage-client";

/** What a stop gives, being opened: a treasure chest, or the Creator Chest with one of the three things made for them. */
export default function Reward({ quest, part, result, coins = 0, replay = false, onDone }: { quest: CreatorQuest; part?: CreatorPart; result?: OpenedReward; coins?: number; replay?: boolean; onDone: () => void }) {
  const [watch, setWatch] = useState(false), who = characterById(quest.skin as CharacterId), fruit = CREATOR_FRUITS.find((f) => f.skin === quest.skin)!, film = CREATOR_FILMS.find((f) => f.skin === quest.skin)!;
  if (!part) return result ? <ChestOpening chest={result.chestRarity} reward={result} coins={coins} free onClose={onDone} /> : null;
  const has = (p: CreatorPart) => quest.claimed.includes(stopOfPart(p));
  const sail = async () => { playClick(); try { const d = await voyageRequest<{ equippedCharacter: string }>("/api/account/character", "PUT", { accountId: quest.accountId, characterId: quest.skin }); window.dispatchEvent(new CustomEvent(EQUIPPED, { detail: d.equippedCharacter })); } catch { /* still theirs, under Characters */ } onDone(); };
  const fruitCard: ReactNode = <><div className="tc-portrait"><FruitIcon id={fruit.id} size={128} /></div><p className="tc-rarity">✦ Devil Fruit ✦ <b className="tc-one">1 / 1</b></p><p className="tc-name">{fruit.name}</p><p className="tc-does">{fruit.does}</p><p className="tc-new">Only you can ever spin it. Find it on your wheel in Devil Fruit Roulette.</p></>;
  const filmCard: ReactNode = <><button type="button" className="cc-still" style={{ backgroundImage: `url(/ranked/finishers/${film.film}.webp)` }} aria-label={`Watch ${film.name}`} onClick={() => { playClick(); setWatch(true); }}><i aria-hidden="true" /></button><p className="tc-rarity">✦ Victory Animation ✦ <b className="tc-one">1 / 1</b></p><p className="tc-name">{film.name}</p><p className="tc-does">{film.does}</p><p className="tc-new">Win a Classic or Execution Grounds match as {who.shortName} to play it.</p></>;
  const face = part === "fruit" ? { shape: <FruitIcon id={fruit.id} size={140} />, card: fruitCard } : part === "film" ? { shape: <span className="jr-film" />, card: filmCard } : undefined, wear = { act: `SET SAIL AS ${who.shortName.toUpperCase()}`, onAct: () => void sail() };
  return <>{/* nothing else may pop up while the chest is still being fetched */}<i role="dialog" aria-hidden="true" hidden /><ChestOpening chest="creator" coins={0} free onClose={onDone} face={face} {...(part === "fruit" ? {} : wear)} reward={{ chestRarity: "creator", rewardRarity: "creator", characterId: who.id as CharacterId, characterName: who.name, duplicateCoins: 0, cost: 0 }}
    encores={replay ? [...(has("fruit") ? [{ ask: "THERE’S SOMETHING ELSE IN HERE ▸", card: fruitCard }] : []), ...(has("film") ? [{ ask: "AND ONE MORE THING ▸", ...wear, card: filmCard }] : [])] : []} />{watch && <CreatorFilm film={film} onClose={() => setWatch(false)} />}</>;
}
