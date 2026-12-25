import { createRoot } from "react-dom/client"; import ImuRaid, { type RaidServer } from "@/components/ranked/raid/ImuRaid"; import type { RaidState } from "@/lib/raid-server"; import { IMU_FIGHT_VERSION } from "@/lib/raid-boss";
import music from "./snd/raid-music.json"; import sfx from "./snd/raid-sfx.json"; import { ask, sound, tell } from "./tell";
const root = createRoot(document.getElementById("root")!), get = sound("raid"), info = { music, sfx } as never, quit = () => tell({ arena: "quit" }), busy = (b: boolean) => tell({ arena: b ? "busy" : "ready" });
ask<{ state: RaidState; username: string; character: string }>("/api/raid").then(({ state: s, username, character }) => {
  let run = "", now = s;
  const server: RaidServer = {
    start: async () => { const r = await ask<{ run: string; state: RaidState }>("/api/raid", { action: "start", fight: IMU_FIGHT_VERSION }); run = r.run; now = r.state; },
    finish: async (won) => { const r = await ask<{ state: RaidState }>("/api/raid", { action: "finish", run, won }); now = r.state; if (won) tell({ arena: "raid-won" }); },
    note: () => (now.unlimited ? "Unlimited attempts with your pass." : `${now.left} free ${now.left === 1 ? "attempt" : "attempts"} left today.`),
  };
  root.render(<ImuRaid username={username} captain={character} hint={{ left: s.hints, spend: async () => (await ask<{ hintTokens: number }>("/api/raid", { action: "hint", run })).hintTokens }} direct={false} sound={get} soundInfo={info} server={server} onBusy={busy} onLeave={quit} />);
}, (e: Error) => { busy(false); root.render(<div className="ir-sorry"><p>{e.message}</p><button type="button" onClick={quit}>BACK</button></div>); });
