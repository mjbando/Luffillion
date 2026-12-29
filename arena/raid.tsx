import { createRoot } from "react-dom/client"; import ImuRaid, { type RaidServer } from "@/components/ranked/raid/ImuRaid"; import { CrewLink } from "@/components/ranked/raid/crew"; import { RANKED_QUESTIONS } from "@/lib/ranked-questions"; import type { RaidState } from "@/lib/raid-server"; import { IMU_FIGHT_VERSION } from "@/lib/raid-boss";
import music from "./snd/raid-music.json"; import sfx from "./snd/raid-sfx.json"; import { ask, sound, tell } from "./tell";
const root = createRoot(document.getElementById("root")!), get = sound("raid"), info = { music, sfx } as never, quit = () => tell({ arena: "quit" }), busy = (b: boolean) => tell({ arena: b ? "busy" : "ready" });
ask<{ state: RaidState; username: string; character: string }>("/api/raid").then(({ state: s, username, character }) => {
  let run = "", now = s;
  // Only captains with the very same questions and rules can fight side by side.
  let h = 2166136261; for (const q of RANKED_QUESTIONS) for (const c of q.id + q.prompt + JSON.stringify(q.tiers)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const build = `${RANKED_QUESTIONS.length}-${(h >>> 0).toString(36)}`;
  const server: RaidServer = {
    crew: async () => { const c = new CrewLink(IMU_FIGHT_VERSION, build); await c.join(); return c; },
    start: async () => { const r = await ask<{ run: string; state: RaidState }>("/api/raid", { action: "start", fight: IMU_FIGHT_VERSION }); run = r.run; now = r.state; },
    finish: async (won, told) => { const r = await ask<{ state: RaidState }>("/api/raid", { action: "finish", run, won, ...told }); now = r.state; if (won) tell({ arena: "raid-won" }); },
    note: () => (now.unlimited ? "Unlimited attempts with your pass." : `${now.left} free ${now.left === 1 ? "attempt" : "attempts"} left today.`),
  };
  root.render(<ImuRaid username={username} captain={character} hint={{ left: s.hints, spend: async () => (await ask<{ hintTokens: number }>("/api/raid", { action: "hint", run })).hintTokens }} direct={false} sound={get} soundInfo={info} server={server} onBusy={busy} onLeave={quit} />);
}, (e: Error) => { busy(false); root.render(<div className="ir-sorry"><p>{e.message}</p><button type="button" onClick={quit}>BACK</button></div>); });
