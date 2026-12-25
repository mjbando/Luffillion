"use client";
import VoidPortrait, { RAID_CELESTIAL } from "../VoidPortrait";
import VoidWindow, { RoomHead, useNow } from "../VoidWindow";
import { IMU_RAID_ENDS_AT, RAID_FREE_ATTEMPTS } from "@/lib/raid-boss";
import { playClick } from "@/lib/sound";
import FruitIcon from "../../roulette/FruitIcon";

/** The weekly raid's front door: who she is, what beating her pays, and how long is left. */
export default function Raid({ onClose, onEnter }: { onClose: () => void; onEnter: () => void }) {
  const now = useNow(), left = Math.max(0, IMU_RAID_ENDS_AT - now), p = (n: number) => String(n).padStart(2, "0"), open = left > 0;
  const cells = [[Math.floor(left / 864e5), "DAYS"], [Math.floor(left / 36e5) % 24, "HRS"], [Math.floor(left / 6e4) % 60, "MIN"], [Math.floor(left / 1e3) % 60, "SEC"]] as const;
  return <VoidWindow label="Weekly raid" room="raid" onClose={onClose}>
    <RoomHead room="raid" title="Imu" sub="Weekly raid" tall><div className="vd-boss" aria-hidden="true"><VoidPortrait characterId={RAID_CELESTIAL} size={236} /></div></RoomHead>
    <div className="vr-pad">
      <div className="vd-clock" role="timer" aria-label="Time left to fight Imu"><small>{open ? "IMU LEAVES IN" : "THE RAID HAS ENDED"}</small><div>{cells.map(([v, l]) => <span key={l}><b>{p(v)}</b>{l}</span>)}</div><small>December 31, 6:00 PM ET</small></div>
      <div className="vd-prizes"><h3>Defeat her and win all three</h3><ul><li><VoidPortrait characterId={RAID_CELESTIAL} size={96} /><p><b>Celestial Imu</b><span>Her character skin</span></p></li><li><i className="vd-seal" aria-hidden="true" /><p><b>Domi Reversi</b><span>Her victory animation</span></p></li><li><FruitIcon id="akuma" size={84} /><p><b>Akuma no Mi</b><span>Her devil fruit, for Devil Fruit Roulette</span></p></li></ul><p className="vr-fine">This raid is the only way to get them. They are never in a chest.</p></div>
      <div className="vd-foot"><ul><li>Extremely hard alone. Up to three crewmates, played by the computer, may join you.</li><li>Lose all your hearts and she takes you. Answer to fill your bar, and your crew may get the chance to bring you back, up to twice.</li><li>Every rare answer hits harder.</li></ul>
        <div className="vd-enter"><button type="button" className="vr-btn is-gold is-big" disabled={!open} onClick={() => { playClick(); onEnter(); }}>{open ? "ENTER THE RAID" : "RAID OVER"}</button><p>A 60 second lobby opens. Wait for a crew or go in by yourself. {RAID_FREE_ATTEMPTS === 1 ? "One attempt" : `${RAID_FREE_ATTEMPTS} attempts`} a day, or unlimited with the pass.</p></div></div>
    </div>
  </VoidWindow>;
}
