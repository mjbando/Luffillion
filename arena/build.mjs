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
const ALL = ["s-beast-luffy", "s-emet", "s-zunesha", "c-imu", "c-king-harald", "c-kong", "c-ryuma", "btnGold", "btnDark", "planks"], strip = pick("src/app/ranked/void-sprites.css", /vc-sprite/);
const SORRY = ".ir-sorry{position:fixed;inset:0;display:grid;place-content:center;gap:14px;padding:24px;text-align:center;color:#fff;font:22px/1.2 VT323,monospace}.ir-sorry button{min-height:46px;border:0;background:#ffd84a;color:#1c1204;font:inherit}";
const PAGES = {
  showdown: { mode: R + "showdown/Showdown.tsx", title: "Execution Grounds", wait: "Loading the cannon…", bg: "#0a1830", css: () => ".fin *{box-sizing:border-box}" + pick("src/app/globals.css", /aura|portrait-/) + "\n" + read("src/app/ranked/ranked.css") + read(R + "finish/finish.css") + read(R + "showdown/sd.css"), extra: '<script>window.ART={cannon:"/arena/art/cannon.webp"}</script>' },
  "davy-back": { mode: R + "davyback/DavyBack.tsx", title: "Davy Back Fight", wait: "Raising the sails…", bg: "#0a1a3c", css: () => read(R + "davyback/dbf.css") },
  roulette: { mode: R + "roulette/Roulette.tsx", title: "Devil Fruit Roulette", wait: "Opening the doors…", bg: "#0c0512", css: () => read(R + "roulette/rl.css") },
  raid: { entry: "arena/raid.tsx", title: "Imu Raid", wait: "Opening the gates…", bg: "#0a0410", css: () => read(R + "raid/raid.css") + SORRY },
  voyage: { entry: "arena/voyage.tsx", title: "The Lost Voyage", wait: "Raising the sails…", bg: "#0a0c14", css: () => read("src/components/adventure/quest/qs.css") + SORRY },
};
for (const [id, p] of Object.entries(PAGES)) {
  const js = (await esbuild.build({ entryPoints: [p.entry ?? "arena/entry.tsx"], bundle: true, write: false, minify: true, format: "iife", jsx: "automatic", target: "es2020", logLevel: "warning", define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_TREASURE_UPDATE": '"on"', "process.env": "{}", ARENA_ID: JSON.stringify(id) }, loader: { ".css": "empty" }, plugins: [{ name: "arena", setup(b) {
    b.onResolve({ filter: /^ARENA_MODE$/ }, () => ({ path: path.join(root, p.mode) })); b.onResolve({ filter: /^ARENA_SND\// }, (a) => ({ path: path.join(root, `arena/snd/${id}-${a.path.slice(10)}`) }));
    b.onResolve({ filter: /^@\// }, (a) => b.resolve("./" + a.path.slice(2), { resolveDir: path.join(root, "src"), kind: a.kind }));
  } }] })).outputFiles[0].text;
  const css = face("vt323.woff2", "VT323", 400) + face("pixelify-700.woff2", "Pixelify Sans", 700) + vars(ALL) + strip + `body{margin:0;background:${p.bg}}` + p.css();
  fs.writeFileSync(`${OUT}${id}.js`, js);
  fs.writeFileSync(`${OUT}${id}.html`, `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>${p.title}</title><style>${css}</style></head><body>\n<div id="root"><p style="padding:40px;text-align:center;font:20px monospace;color:#ffd050">${p.wait}</p></div>\n${p.extra ?? ""}<script src="/arena/${id}.js?v=${hash(js)}"></script></body></html>`);
  console.log(id, Math.round(js.length / 1024), "KB");
}
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
