"use client";
import "./clock.css";

/** The Corrida's clock: a gold-framed tile for the days, hours, minutes and seconds. Every number that changes drops into place. */
export default function Clock({ ms, slim = false }: { ms: number; /** For the lobby card: small, with the letter beside the number. */ slim?: boolean }) {
  const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, "0");
  const parts: [string, string][] = [...(d ? [[String(d), d === 1 ? "DAY" : "DAYS"] as [string, string]] : []), [p(Math.floor(s / 3600) % 24), "HRS"], [p(Math.floor(s / 60) % 60), "MIN"], [p(s % 60), "SEC"]];
  return <span className={`cc ${slim ? "is-slim" : ""} ${s < 3600 ? "is-near" : ""}`} aria-hidden="true">{parts.map(([n, l]) => <span key={l}><b><i key={n}>{n}</i></b><small>{slim ? l[0].toLowerCase() : l}</small></span>)}</span>;
}
