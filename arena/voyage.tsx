import { createRoot } from "react-dom/client"; import QuestGame, { type VoyageCloud } from "@/components/adventure/quest/Quest";
import music from "./snd/voyage-music.json"; import sfx from "./snd/voyage-sfx.json"; import { ask, sound, tell } from "./tell";
const root = createRoot(document.getElementById("root")!), get = sound("voyage"), info = { music, sfx } as never, art = (n: string) => `/arena/art/voyage/${n}.webp`, quit = () => tell({ arena: "quit" });
type Loaded = { signedIn: false } | { signedIn: true; save: VoyageCloud["save"]; hints: number; boxes: string[] };
const show = () => ask<Loaded>("/api/voyage").then((d) => {
  let run = "";
  const post = <T,>(b: object) => ask<T>("/api/voyage", b), cloud: VoyageCloud | undefined = d.signedIn ? {
    save: d.save, start: async (level) => (run = (await post<{ run: string }>({ action: "start", level })).run),
    finish: async (id, r) => { const x = await post<Awaited<ReturnType<VoyageCloud["finish"]>>>({ action: "finish", run: id, ...r }); tell({ arena: "saved" }); return x; }, again: async () => (await post<{ save: VoyageCloud["save"] }>({ action: "again" })).save,
  } : undefined;
  if (d.signedIn && d.boxes.length) tell({ arena: "note", text: `Your unopened Adventure boxes were opened for you: ${d.boxes.join(", ")}.` });
  root.render(<QuestGame sound={get} soundInfo={info} art={art} cloud={cloud} hint={d.signedIn ? { left: d.hints, spend: async () => (await post<{ hintTokens: number }>({ action: "hint", run })).hintTokens } : undefined} onLeave={quit} />); requestAnimationFrame(() => tell({ arena: "ready" }));
}, (e: Error) => { tell({ arena: "ready" }); root.render(<div className="ir-sorry"><p>{e.message}</p><button type="button" onClick={() => void show()}>TRY AGAIN</button><button type="button" onClick={quit}>BACK</button></div>); });
void show();
