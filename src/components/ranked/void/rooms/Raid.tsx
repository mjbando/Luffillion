"use client";
import type { ReactNode } from "react";
import VoidPortrait from "../VoidPortrait";
import VoidWindow, { RoomHead, useNow } from "../VoidWindow";
import { currentRaid, IMU_RAID_ENDS_AT, LOKI_RAID, RAID_FREE_ATTEMPTS, raidPhase } from "@/lib/raid-boss";
import { playClick } from "@/lib/sound";
import FruitIcon from "../../roulette/FruitIcon";

interface Bill { name: string; id: string; ends: number; until: string; win: string; prizes: { art: ReactNode; name: string; what: string }[]; rules: string[] }
const BILLS: Record<"imu" | "loki", Bill> = {
  imu: {
    name: "Imu", id: "celestial-imu", ends: IMU_RAID_ENDS_AT, until: "December 31, 6:00 PM ET", win: "Defeat her and win all three",
    prizes: [{ art: <VoidPortrait characterId="celestial-imu" size={96} />, name: "Celestial Imu", what: "Her character skin" }, { art: <i className="vd-seal" aria-hidden="true" />, name: "Domi Reversi", what: "Her victory animation" }, { art: <FruitIcon id="akuma" size={84} />, name: "Akuma no Mi", what: "Her devil fruit, for Devil Fruit Roulette" }],
    rules: ["You face her alone. Almost nobody wins.", "You have 4 hearts. Lose them all and she takes you.", "Every rare answer hits harder."],
  },
  loki: {
    name: "Loki", id: "celestial-loki", ends: LOKI_RAID.ends, until: LOKI_RAID.endsText, win: "Defeat him and win all three",
    prizes: [{ art: <VoidPortrait characterId="celestial-loki" size={96} />, name: "Celestial Loki", what: "His character skin" }, { art: <i className="vd-ragna" aria-hidden="true" />, name: "Ragnarök", what: "His victory animation" }, { art: <i className="vd-world" aria-hidden="true" />, name: "Ragnir: Worldbreaker", what: "His Mythic victory animation" }],
    rules: ["Very hard. You face him alone, with 4 hearts.", "Rare answers hit harder. Common ones feed his storm.", "He changes three times. The last one has wings."],
  },
};

/** The weekly raid's front door: who the boss is, what winning pays, and how long is left. */
export default function Raid({ onClose, onEnter }: { onClose: () => void; onEnter: () => void }) {
  const now = useNow(), who = currentRaid(now), b = BILLS[who], soon = who === "loki" && raidPhase(LOKI_RAID, now) === "soon", left = Math.max(0, (soon ? LOKI_RAID.opens : b.ends) - now), p = (n: number) => String(n).padStart(2, "0"), open = !soon && left > 0;
  const cells = [[Math.floor(left / 864e5), "DAYS"], [Math.floor(left / 36e5) % 24, "HRS"], [Math.floor(left / 6e4) % 60, "MIN"], [Math.floor(left / 1e3) % 60, "SEC"]] as const;
  // Between raids: only the shape of the next boss, and the time until it can be fought once there is a date.
  if (soon) return <VoidWindow label="Weekly raid" room="raid" onClose={onClose}>
    <RoomHead room="raid" title="???" sub="Weekly raid" tall><div className="vd-boss" aria-hidden="true"><VoidPortrait characterId={b.id} size={236} className="brightness-0" /></div></RoomHead>
    <div className="vr-pad">{Number.isFinite(LOKI_RAID.opens) ? <div className="vd-clock" role="timer" aria-label="Time until the next raid"><small>THE NEXT BOSS ARRIVES IN</small><div>{cells.map(([v, l]) => <span key={l}><b>{p(v)}</b>{l}</span>)}</div><small>{LOKI_RAID.opensText}</small></div> : <div className="vd-clock"><small>THE NEXT BOSS</small><div><span><b>COMING SOON</b></span></div><small>The date is still a secret</small></div>}
      <div className="vd-foot"><ul><li>Very hard. You face this one alone.</li><li>Something this strong was chained up for a reason.</li></ul><div className="vd-enter"><button type="button" className="vr-btn is-gold is-big" disabled>NOT OPEN YET</button></div></div></div>
  </VoidWindow>;
  return <VoidWindow label="Weekly raid" room="raid" onClose={onClose}>
    <RoomHead room="raid" title={b.name} sub="Weekly raid" tall><div className="vd-boss" aria-hidden="true"><VoidPortrait characterId={b.id} size={236} /></div></RoomHead>
    <div className="vr-pad">
      <div className="vd-clock" role="timer" aria-label={`Time left to fight ${b.name}`}><small>{open ? `${b.name.toUpperCase()} LEAVES IN` : "THE RAID HAS ENDED"}</small><div>{cells.map(([v, l]) => <span key={l}><b>{p(v)}</b>{l}</span>)}</div><small>{b.until}</small></div>
      <div className="vd-prizes"><h3>{b.win}</h3><ul>{b.prizes.map((x) => <li key={x.name}>{x.art}<p><b>{x.name}</b><span>{x.what}</span></p></li>)}</ul><p className="vr-fine">This raid is the only way to get them. They are never in a chest.</p></div>
      <div className="vd-foot"><ul>{b.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        <div className="vd-enter"><button type="button" className="vr-btn is-gold is-big" disabled={!open} onClick={() => { playClick(); onEnter(); }}>{open ? "ENTER THE RAID" : "RAID OVER"}</button><p>{RAID_FREE_ATTEMPTS === 1 ? "One attempt" : `${RAID_FREE_ATTEMPTS} attempts`} a day, or unlimited with the pass.</p></div></div>
    </div>
  </VoidWindow>;
}
