/**
 * Builds the bigger battles, the raid and The Lost Voyage, each as one page of its own in public/arena.
 * Their pictures and sounds are already there. Run `node arena/build.mjs` after changing any of them, and commit the result.
 */
import fs from "fs"; import path from "path"; import esbuild from "esbuild"; import postcss from "postcss";
const root = process.cwd(), OUT = "public/arena/", R = "src/components/ranked/", read = (f) => fs.readFileSync(f, "utf8");
const ART = ["void-art", "void-sprites", "void-celestials"].map((f) => read(`src/app/ranked/${f}.css`)).join("\n");
const vars = (names) => ":root{" + names.map((n) => { const m = new RegExp(`--a-${n}:\\s*(url\\([^)]*\\))`).exec(ART); if (!m) throw new Error("no art " + n); return `--a-${n}:${m[1]}`; }).join(";") + "}";
const face = (file, fam, w) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(/arena/fonts/${file}) format("woff2")}`;
const pick = (file, keep) => { const r = postcss.parse(read(file)), out = []; r.each((n) => { if (n.type === "atrule" && n.name === "keyframes") out.push(n.toString()); else if (n.type === "rule" ? keep.test(n.selector) : n.type === "atrule" && /media|container|supports/.test(n.name)) { if (n.type === "atrule") { n.walkRules((q) => { if (!(q.parent.type === "atrule" && q.parent.name === "keyframes") && !keep.test(q.selector)) q.remove(); }); if (!n.nodes?.length) return; } out.push(n.toString()); } }); return out.join("\n"); };
const ALL = ["s-beast-luffy", "s-emet", "s-zunesha", "c-imu", "c-king-harald", "c-kong", "c-lucy", "c-ryuma", "h-beast-luffy", "h-emet", "h-zunesha", "h-imu", "h-king-harald", "h-kong", "h-lucy", "h-ryuma", "d-imu", "d-king-harald", "d-kong", "d-lucy", "d-ryuma", "btnGold", "btnDark", "planks"], strip = pick("src/app/ranked/void-sprites.css", /vc-sprite/);
const SORRY = ".ir-sorry{position:fixed;inset:0;display:grid;place-content:center;gap:14px;padding:24px;text-align:center;color:#fff;font:22px/1.2 VT323,monospace}.ir-sorry button{min-height:46px;border:0;background:#ffd84a;color:#1c1204;font:inherit}";
const PAGES = {
  showdown: { mode: R + "showdown/Showdown.tsx", title: "Execution Grounds", bg: "#0a1830", css: () => ".fin *{box-sizing:border-box}" + pick("src/app/globals.css", /aura|portrait-/) + "\n" + read("src/app/ranked/ranked.css") + read(R + "finish/finish.css") + read(R + "showdown/sd.css"), extra: '<script>window.ART={cannon:"/arena/art/cannon.webp"}</script>' },
  "davy-back": { mode: R + "davyback/DavyBack.tsx", title: "Davy Back Fight", bg: "#0a1a3c", css: () => read(R + "davyback/dbf.css") },
  roulette: { mode: R + "roulette/Roulette.tsx", title: "Devil Fruit Roulette", bg: "#0c0512", css: () => read(R + "roulette/rl.css") },
  raid: { entry: "arena/raid.tsx", title: "Imu Raid", bg: "#0a0410", css: () => read(R + "raid/raid.css") + SORRY },
  voyage: { entry: "arena/voyage.tsx", title: "The Lost Voyage", bg: "#0a0c14", css: () => read("src/components/adventure/quest/qs.css") + SORRY },
};
/**
 * The question lists take a phone about half a second to put together, on every visit, and come out the same every time.
 * So they are put together here once and shipped finished: every different answer one time, and the lists as numbers.
 */
const inSrc = (b) => b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: path.join(root, "src"), kind: a.kind }));
const made = (await esbuild.build({ stdin: { contents: `export { RANKED_QUESTIONS, getRankedQuestion } from "@/lib/ranked-questions"; export { QUESTION_BANK, ORIGINAL_QUESTIONS } from "@/data/questions"; export { RANKED_POOL_QUESTIONS } from "@/data/bank/ranked-pool";`, resolveDir: root, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "warning", plugins: [{ name: "src", setup: inSrc }] })).outputFiles[0].text;
const Q = await import("data:text/javascript;base64," + Buffer.from(made).toString("base64")), WORDS = new Map();
const num = (w) => { if (!WORDS.has(w)) WORDS.set(w, WORDS.size); return WORDS.get(w); }, pack = (L) => L.map((q) => ({ ...q, tiers: Object.fromEntries(Object.entries(q.tiers).map(([t, l]) => [t, l.map(num)])) }));
const live = new Set(Q.RANKED_QUESTIONS.map((q) => q.id)), retired = [...new Set([...Q.ORIGINAL_QUESTIONS, ...Q.RANKED_POOL_QUESTIONS].map((q) => q.id))].filter((i) => !live.has(i)).map((i) => Q.getRankedQuestion(i));
// Voyages written ahead of time stay on the server, so nobody can read their answers here before the day.
const coming = new Set(JSON.parse(read("src/data/bank/curated/dec28-jan24.json")).map((q) => q.id));
const LISTS = JSON.stringify({ ranked: pack(Q.RANKED_QUESTIONS), retired: pack(retired), bank: pack(Q.QUESTION_BANK.filter((q) => !coming.has(q.id))), words: [...WORDS.keys()] });
const READY = {
  "finished-lists": `const D = JSON.parse(${JSON.stringify(LISTS)}); export const open = (n) => D[n].map((q) => { for (const t in q.tiers) q.tiers[t] = q.tiers[t].map((w) => D.words[w]); return q; });`,
  "ranked-questions": `import { open } from "ready:finished-lists"; import { acceptEnglishFruitNames } from "@/lib/daily"; export const RANKED_QUESTIONS = open("ranked"); const old = open("retired"); acceptEnglishFruitNames(RANKED_QUESTIONS); acceptEnglishFruitNames(old); const by = new Map([...old, ...RANKED_QUESTIONS].map((q) => [q.id, q])); export const getRankedQuestion = (id) => by.get(id);`,
  questions: `import { open } from "ready:finished-lists"; export const QUESTION_BANK = open("bank"); export const ORIGINAL_QUESTIONS = QUESTION_BANK;`,
  // Only a day's own voyage is checked again, and no voyage is dealt on these pages.
  "ranked-audit": `export const applyDailyAudit = (q) => q, applyAnswerAudit = (q) => q;`,
};
const finished = (b) => {
  b.onResolve({ filter: /^@\/(lib\/ranked-questions|data\/questions|data\/bank\/ranked-audit)$/ }, (a) => ({ path: a.path.split("/").pop(), namespace: "ready", sideEffects: false }));
  b.onResolve({ filter: /^ready:/ }, (a) => ({ path: a.path.slice(6), namespace: "ready", sideEffects: false }));
  b.onLoad({ filter: /.*/, namespace: "ready" }, (a) => ({ contents: READY[a.path], loader: "js", resolveDir: path.join(root, "src") }));
};
// Some phones refuse a skin's picture before it is even asked for. For them, each one can also be fetched as a small script, the way the battle itself is.
for (const f of fs.readdirSync(OUT)) if (/^pic-.*\.js$/.test(f)) fs.unlinkSync(OUT + f);
for (const n of ALL.filter((x) => /^[schd]-/.test(x))) {
  const url = /url\(["']?([^)"']+)/.exec(vars([n]))[1], file = path.basename(url), type = file.endsWith(".png") ? "png" : "webp";
  fs.writeFileSync(`${OUT}pic-${file.replace(/\.\w+$/, "")}.js`, `(window.arenaPics??={})[${JSON.stringify(url)}]="data:image/${type};base64,${fs.readFileSync("public" + url).toString("base64")}";\n`);
}
// `--preview <folder> corrida` builds one page that needs no account and no server, with everything it uses beside it.
const at = process.argv.indexOf("--preview"), TO = at > 0 ? process.argv[at + 1] : "";
if (TO) {
  for (const k of Object.keys(PAGES)) delete PAGES[k];
  for (const [from, to] of [["arena/art/corrida", "art"], ["arena/snd/corrida", "snd"]]) { fs.mkdirSync(`${TO}/${to}`, { recursive: true }); for (const f of fs.readdirSync(`public/${from}`)) fs.copyFileSync(`public/${from}/${f}`, `${TO}/${to}/${f}`); }
  fs.mkdirSync(`${TO}/chests`, { recursive: true }); for (const f of ["mythic", "legendary", "epic"]) fs.copyFileSync(`public/chests/${f}.png`, `${TO}/chests/${f}.png`);
  fs.copyFileSync("public/arena/art/roulette/flame.webp", `${TO}/art/flame.webp`); fs.copyFileSync("public/arena/snd/roulette/u_flame.mp3", `${TO}/snd/u_flame.mp3`);
  fs.mkdirSync(`${TO}/sounds`, { recursive: true }); for (const f of fs.readdirSync("public/sounds")) if (f.startsWith("count-roulette")) fs.copyFileSync(`public/sounds/${f}`, `${TO}/sounds/${f}`);
  fs.cpSync("public/arena/art/roulette", `${TO}/art`, { recursive: true }); fs.cpSync("public/arena/snd/roulette", `${TO}/snd/roulette`, { recursive: true });
  for (const k of ["corrida/menu", "deck/menu", "fruits/menu"]) fs.copyFileSync(`public/art/${k}.png`, `${TO}/art/${k.replace("/", "-")}.png`);
  PAGES.preview = { entry: "arena/corrida-preview.tsx", title: "The Grand Corrida preview", bg: "#1a0b10", css: () => "*{box-sizing:border-box}button{font:inherit}" + pick("src/app/globals.css", /aura|portrait-/) + read("src/app/ranked/ranked.css") + read(R + "finish/finish.css") + pick("src/components/chests.css", /./) + read(R + "corrida/corrida.css") + read(R + "corrida/clock.css") + read(R + "corrida/ticket.css") + read(R + "corrida-badge.css") + "@keyframes laugh-tale-eyes{50%{opacity:.6}}.laugh-tale-eyes{animation:laugh-tale-eyes 2.4s ease-in-out infinite}" + read("src/components/colosseum-home.css") + read(R + "corrida/blocks.css") + read(R + "corrida/parts.css") + read(R + "roulette/rl.css") + '.cd-teaser{scroll-margin-top:62px}.pv-menu .cb-clock{position:absolute;left:16px;bottom:10px;height:auto;margin:0;background:none;box-shadow:none}.pv-voy{min-height:calc(100dvh - 52px);display:grid;place-items:center;align-content:center;background:linear-gradient(#050a24,#0e2a66 62%,#14406a 62%,#12323a 78%,#3a2c28 78%)}.pv-voy section{box-sizing:border-box;width:min(94vw,576px);margin:24px 0 18px;padding:18px 15px 22px;display:grid;gap:12px;text-align:center;background:#07101ff0;color:#fff}.pv-voy section>small{color:#ff5a84;font:18px VT323;letter-spacing:.3em}.pv-voy h2{margin:0;font:700 26px Pixelify Sans}.pv-voy section>em{font:normal 19px VT323;color:#c4d4ec}.pv-alt,.pv-menu>.pv-jump{height:auto;min-height:48px;padding:8px 20px;border:0;background:#ffcf5c;color:#2a0d14;font:700 19px Pixelify Sans;cursor:pointer}.pv-alt{margin-bottom:24px;background:#1c3a70;color:#fff}.pv-menu>button{border:0;text-align:left;cursor:pointer}.pv-menu>button:disabled{cursor:default}.pv-menu>button.pv-jump{height:auto;text-align:center;background:#ffcf5c}.pv-voy .pv-sail{cursor:pointer;border:0;padding:10px;background:#ffb800;color:#3a2000;font:28px VT323;letter-spacing:.2em;box-shadow:0 0 0 2px #14070b,0 0 0 4px #fff;margin:4px 4px 8px}.pv-voy .cd-home{text-decoration:none}.pv-menu{display:grid;gap:12px;margin:0 0 20px}.pv-menu p{margin:4px 0 0;font:20px/1.2 VT323,monospace;color:#ffcf5c}.pv-menu>button{position:relative;height:88px;background:50% 92%/cover;box-shadow:0 0 0 3px #0a0410,0 0 0 6px #b87a2a,0 0 0 8px #0a0410;image-rendering:pixelated}.pv-menu .is-corrida{background-image:linear-gradient(90deg,#07062299,#07062200 46%),url(art/corrida-menu.png);background-position:50% 84%}.pv-menu .is-deck{background-image:url(art/deck-menu.png);background-position:72% 40%}.pv-menu .is-fruits{background-image:url(art/fruits-menu.png);background-position:50% 62%}@media(min-width:760px){.pv-menu .is-corrida{background-position:50% 55%}}.pv-menu>button>b,.pv-menu>button>small{position:absolute;left:16px}.pv-menu>button>b{bottom:36px;font:700 20px/1 "Pixelify Sans",monospace;color:#ffeeb0;text-shadow:2px 2px 0 #04041a,-2px 0 0 #04041a,0 -2px 0 #04041a}.pv-menu>button>small{bottom:10px;padding:2px 8px;background:#04041ae0;font:18px/1.1 VT323,monospace;color:#fff}.pv-full{position:fixed;inset:0;z-index:60;background:#000}.pv-full canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}.pv-full p{position:absolute;z-index:3;top:14px;left:0;right:0;display:flex;justify-content:center;gap:8px;margin:0}.pv-full p button{min-height:44px;padding:6px 16px;border:0;background:#ffcf5c;color:#2a0d14;font:700 17px/1 "Pixelify Sans",monospace;cursor:pointer}.pv{position:sticky;top:0;z-index:30;display:flex;gap:4px;align-items:center;padding:6px 10px;background:#0c0407;overflow-x:auto}.pv b{font:700 13px/1 "Pixelify Sans",monospace;color:#ffcf5c;margin-right:6px}.pv button{flex:none;min-height:40px;padding:4px 11px;border:0;background:#4a1a22;color:#fff3d6;font:18px/1 VT323,monospace;cursor:pointer}.pv button[aria-pressed=true]{background:#ffcf5c;color:#2a0d14}.pv button:focus-visible{outline:2px solid #fff}.pv-card{position:fixed;inset:0;z-index:500;display:grid;place-content:center;padding:16px;background:#07050bd0}.pv-card>*{width:min(440px,92vw)}' };
}
for (const [id, p] of Object.entries(PAGES)) {
  const js = (await esbuild.build({ entryPoints: [p.entry ?? "arena/entry.tsx"], bundle: true, write: false, minify: true, format: "iife", jsx: "automatic", target: "es2020", logLevel: "warning", define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_TREASURE_UPDATE": '"on"', "process.env": "{}", ARENA_ID: JSON.stringify(id) }, loader: { ".css": "empty" }, plugins: [{ name: "arena", setup(b) {
    b.onResolve({ filter: /^ARENA_MODE$/ }, () => ({ path: path.join(root, p.mode) })); b.onResolve({ filter: /^ARENA_SND\// }, (a) => ({ path: path.join(root, `arena/snd/${id}-${a.path.slice(10)}`) }));
    finished(b); inSrc(b);
  } }] })).outputFiles[0].text;
  const css = face("vt323.woff2", "VT323", 400) + face("pixelify-700.woff2", "Pixelify Sans", 700) + vars(ALL) + strip + `body{margin:0;background:${p.bg}}` + p.css();
  if (TO) {
    const near = css.replace(/url\(["']?\/((?:art|arena\/fonts)\/[^)"']+)["']?\)/g, (_, f) => `url(data:${f.endsWith("woff2") ? "font/woff2" : f.endsWith("webp") ? "image/webp" : "image/png"};base64,${fs.readFileSync("public/" + f).toString("base64")})`);
    fs.writeFileSync(`${TO}/corrida.js`, js.replaceAll("/chests/", "chests/").replaceAll("/sounds/", "sounds/").replaceAll("/arena/art/roulette/", "art/")); fs.writeFileSync(`${TO}/index.html`, `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>${p.title}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>${near}</style></head><body>\n<div id="root"></div>\n<script>window.CORRIDA_ART="art/";window.CORRIDA_SND="snd/"</script><script src="corrida.js"></script></body></html>`); console.log("preview in", TO); continue;
  }
  fs.writeFileSync(`${OUT}${id}.js`, js);
  fs.writeFileSync(`${OUT}${id}.html`, `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>${p.title}</title><style>${css}</style></head><body>\n<div id="root"></div>\n${p.extra ?? ""}<script src="/arena/${id}.js?v=${hash(js)}"></script></body></html>`);
  console.log(id, Math.round(js.length / 1024), "KB");
}
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
