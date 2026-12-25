/** The bigger battles sit in a frame on the game's own site, so they can ask its server directly. */
export const sound = (id: string) => async (name: string) => { const r = await fetch(`/arena/snd/${id}/${name}.mp3`); if (!r.ok) throw new Error("sound"); return r.arrayBuffer(); };
export const tell = (d: Record<string, unknown>) => window.parent.postMessage({ pv: 1, ...d }, window.location.origin);
export async function ask<T>(url: string, body?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(url, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch { throw new Error("No connection. Check your internet and try again."); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(typeof d.error === "string" ? d.error : "That didn't work. Try again."); return d as T;
}
