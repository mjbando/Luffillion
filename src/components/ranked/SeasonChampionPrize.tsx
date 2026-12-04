"use client";
import { useEffect, useState } from "react";
import { voyageRequest } from "@/lib/voyage-client";

type Prize = { ended: boolean; winner?: string | null; isWinner?: boolean; request?: string | null };
export default function SeasonChampionPrize({ ended }: { ended: boolean }) {
  const [prize, setPrize] = useState<Prize | null>(null);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!ended) return;
    let active = true;
    void voyageRequest<Prize>("/api/ranked/season-prize").then(data => {
      if (active) { setPrize(data); setDescription(data.request ?? ""); }
    }).catch(() => { if (active) setMessage("Could not load the champion prize. Refresh to try again."); });
    return () => { active = false; };
  }, [ended]);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const data = await voyageRequest<Prize>("/api/ranked/season-prize", "POST", { description });
      setPrize(data); setMessage("Request saved for the creator to make your custom skin.");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Could not save your request."); }
    finally { setBusy(false); }
  }
  return <section className="mt-3 border border-amber-400/30 bg-amber-950/20 p-3 text-sm text-amber-100" aria-label="Season champion prize">
    <strong className="block text-amber-300">#1 SEASON PRIZE · CUSTOM SKIN</strong>
    <p>{ended ? prize?.winner ? `${prize.winner} finished #1 and earned a custom skin of their choosing.` : "The season champion earns a custom skin of their choosing." : "Finish #1 when the season ends to earn a custom skin of your choosing."}</p>
    {prize?.isWinner && <form onSubmit={submit} className="mt-2 grid gap-2">
      <label htmlFor="champion-skin">Tell the creator which skin you want. It will be made and added to the game.</label>
      <textarea id="champion-skin" value={description} onChange={e => setDescription(e.target.value)} minLength={3} maxLength={500} required rows={3} className="w-full border border-amber-400/40 bg-slate-950 p-2 text-white" />
      <button type="submit" disabled={busy} className="rk-btn-gold px-3 py-1">{busy ? "SAVING…" : prize.request ? "UPDATE REQUEST" : "SEND SKIN REQUEST"}</button>
    </form>}
    {!prize?.isWinner && prize?.request && <p className="mt-2">Champion request: {prize.request}</p>}
    {message && <p role="status" className="mt-2">{message}</p>}
  </section>;
}
