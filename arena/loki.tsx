import { createRoot } from "react-dom/client"; import LokiRaid, { type LokiServer } from "@/components/ranked/loki/LokiRaid"; import type { RaidState } from "@/lib/raid-server"; import { LOKI_FIGHT_VERSION } from "@/lib/raid-boss";
import music from "./snd/loki-music.json"; import sfx from "./snd/loki-sfx.json"; import more from "./snd/loki-more.json"; import { ask, sound, tell } from "./tell";
const URL_ = "/api/raid/loki", root = createRoot(document.getElementById("root")!), quit = () => tell({ arena: "quit" }), busy = (b: boolean) => tell({ arena: b ? "busy" : "ready" });
ask<{ state: RaidState; username: string; character: string }>(URL_).then(({ state: s, username, character }) => {
  let run = "", now = s;
  const server: LokiServer = {
    start: async () => { const r = await ask<{ run: string; state: RaidState }>(URL_, { action: "start", fight: LOKI_FIGHT_VERSION }); run = r.run; now = r.state; },
    finish: async (won, report) => { const r = await ask<{ state: RaidState }>(URL_, { action: "finish", run, won, ...(won ? { report } : {}) }); now = r.state; if (won) tell({ arena: "raid-won" }); },
    note: () => (now.unlimited ? "Unlimited attempts with your pass." : `${now.left} free ${now.left === 1 ? "attempt" : "attempts"} left today.`),
  };
  root.render(<LokiRaid username={username} captain={character} hint={{ left: s.hints, spend: async () => (await ask<{ hintTokens: number }>(URL_, { action: "hint", run })).hintTokens }} sound={sound("loki")} soundInfo={{ music, sfx, more } as never} server={server} onBusy={busy} onLeave={quit} />);
}, (e: Error) => { busy(false); root.render(<div className="ir-sorry"><p>{e.message}</p><button type="button" onClick={quit}>BACK</button></div>); });
