/** The Loki raid with no account behind it: nothing is saved, and every part can be skipped to. Built only when asked for: `node arena/build.mjs --preview <folder>`. */
import { useState } from "react"; import { createRoot } from "react-dom/client"; import LokiRaid from "@/components/ranked/loki/LokiRaid"; import music from "./snd/loki-music.json"; import sfx from "./snd/loki-sfx.json"; import more from "./snd/loki-more.json";
const get = async (n: string) => { const r = await fetch(`snd/${n}.mp3`); if (!r.ok) throw new Error("sound"); return r.arrayBuffer(); };
function App() { const [left, set] = useState(5); return <LokiRaid username="You" captain="luffy" preview sound={get} soundInfo={{ music, sfx, more } as never} hint={{ left, spend: async () => { set(left - 1); return left - 1; } }} onFight={(f) => { (window as unknown as { fight: unknown }).fight = f; }} />; }
createRoot(document.getElementById("root")!).render(<App />);
