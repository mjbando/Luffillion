"use client";
import { useEffect, useRef, useState } from "react";
import RoomScene from "./RoomScene";
import { PILLARS } from "./scenes";
import VoidPortrait from "../VoidPortrait";
import { Bar, Notice, num, Purse } from "../VoidWindow";
import { SignIn, type RoomProps } from "../VoidMenu";
import { formatBerries } from "@/lib/achievements";
import { berriesLabel } from "@/lib/coins";
import { BOUNTY_MILESTONES, type MilestoneReport } from "@/lib/ranked-achievements";
import { voyageRequest } from "@/lib/voyage-client";
import { playAchievement, playClick } from "@/lib/sound";

const short = (n: number) => (n >= 1e6 ? `฿${n / 1e6}M` : `฿${n / 1e3}K`);

/** Nine pillars climb to the black sun; every bounty total you pass lights one and pays out once. */
export default function Milestones({ captain, onSignIn, report, onReport, loadError, reload }: RoomProps) {
  const [busy, setBusy] = useState<number | null>(null), [error, setError] = useState(""), [ok, setOk] = useState(""), [burst, setBurst] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const data = report?.milestones, bounty = data?.bounty ?? 0;
  const rows = data?.milestones ?? BOUNTY_MILESTONES.map((m) => ({ ...m, reached: false, claimed: false }));
  const lit = rows.filter((m) => m.reached).length, next = rows[lit], from = lit ? rows[lit - 1].bounty : 0, ready = rows.filter((m) => m.reached && !m.claimed).length;
  const loaded = !!data;
  useEffect(() => { const el = track.current; if (el && loaded) el.scrollLeft = (el.scrollWidth * Math.max(0, lit - 1.4)) / 9; }, [loaded, lit]);

  async function claim(id: number) {
    if (busy !== null || !report) return;
    playClick(); setBusy(id); setError(""); setOk("");
    try {
      const d = await voyageRequest<{ paid: number; berries: number; milestones: MilestoneReport }>("/api/account/achievements", "POST", { claim: "milestone", id });
      onReport({ ...report, milestones: d.milestones, berries: d.berries }); playAchievement(); setBurst(id);
      setOk(d.paid ? `+${berriesLabel(d.paid)} added. You have ${berriesLabel(d.berries)}.` : "Already claimed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't claim this milestone."); } finally { setBusy(null); }
  }
  return <div className="vm">
    <div className="vm-top"><div className="vr-title is-flat"><h2 data-text="Milestones">Milestones</h2><p>Raise your bounty to earn berries for Treasure Chests.</p></div>
      {captain && <div className="vm-purses"><Purse label="YOUR BOUNTY" value={data ? formatBerries(bounty) : "…"} art="poster" /><Purse label="YOUR BERRIES" value={report ? num(report.berries ?? 0) : "…"} /></div>}</div>
    <div ref={track} className="vm-scroll" tabIndex={0} aria-label="Bounty milestones, left to right">
      <div className="vm-track">
        <RoomScene room="milestones" step={lit} />
        <ol>{rows.map((m, i) => {
          const st = m.claimed ? "claimed" : m.reached ? "ready" : "locked";
          return <li key={m.bounty} data-milestone={m.bounty} className={`vm-stop is-${st}`} style={{ top: `${PILLARS[i] * 100}%` }}>
            {i === Math.max(0, lit - 1) && captain && <span className="vm-you" title="You are here"><VoidPortrait characterId={report?.equippedCharacter ?? "luffy"} size={76} /></span>}
            {burst === m.bounty && <span className="vm-burst" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ rotate: `${k * 25.7}deg` }} />)}</span>}
            <strong>{short(m.bounty)}</strong><small>bounty</small>
            <span className="vm-pay"><i style={{ backgroundImage: `var(--a-berries${m.berries >= 500 ? 3 : m.berries >= 100 ? 2 : 1})` }} aria-hidden="true" />+{num(m.berries)}</span>
            {captain && (st === "ready" ? <button type="button" className="vr-btn is-gold" disabled={busy !== null} onClick={() => void claim(m.bounty)} aria-label={`Claim ${berriesLabel(m.berries)}`}>{busy === m.bounty ? "…" : "CLAIM"}</button>
              : <em>{st === "claimed" ? "✓ CLAIMED" : "LOCKED"}</em>)}
          </li>;
        })}</ol>
      </div>
    </div>
    <div className="vr-pad">
      <Notice error={error || loadError} ok={ok} onRetry={() => void reload()} />
      {!captain ? <SignIn text="Sign in to track your bounty and claim berries." onSignIn={onSignIn} /> : <div className="vm-next">
        <p><b>{next ? `${formatBerries(next.bounty - bounty)} to go` : "Every milestone reached."}</b> {next ? `Next milestone: ${formatBerries(next.bounty)}` : "The Marines fear you."}{ready > 0 && <em> · {ready} reward{ready === 1 ? "" : "s"} ready to claim</em>}</p>
        <Bar value={next ? bounty - from : 1} max={next ? next.bounty - from : 1} label="Bounty toward the next milestone" />
      </div>}
      <ul className="vm-rules">
        <li><b>+฿10,000</b>every ranked win, bot battles included</li><li><b>+฿5,000</b>extra if you keep every life</li><li><b>+฿50,000 or ฿100,000</b>for beating a captain one or two ranks above you</li>
      </ul>
      <p className="vr-fine">All {BOUNTY_MILESTONES.length} milestones pay {berriesLabel(BOUNTY_MILESTONES.reduce((n, m) => n + m.berries, 0))} in total. Each one can be claimed once.</p>
    </div>
  </div>;
}
