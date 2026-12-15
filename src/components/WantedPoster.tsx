"use client";

import { useEffect, useRef, useState } from "react";
import { characterById, type CharacterId } from "@/data/playable-characters";
import { DAILY_QUESTION_COUNT, MAX_POINTS, TIER_CONFIG, type Tier } from "@/data/tiers";
import { portraitSprite } from "./pixel/runners";
import { playClick, playMapUnroll } from "@/lib/sound";

export interface WantedPosterProps {
  day: string;
  score: number;
  solved: number;
  saga: string;
  captainName: string | null;
  characterId: CharacterId;
  tiers: (Tier | null)[];
  beatPercent: number | null;
  rank: number | null;
  totalPlayers: number | null;
}

const POSTER_W = 640;
const POSTER_H = 860;

const TIER_TILE_COLORS: Record<Tier, { fill: string; border: string; text: string; short: string }> = {
  common: { fill: "#64748b", border: "#cbd5e1", text: "#f8fafc", short: "10" },
  uncommon: { fill: "#059669", border: "#6ee7b7", text: "#ecfdf5", short: "25" },
  rare: { fill: "#2563eb", border: "#93c5fd", text: "#eff6ff", short: "45" },
  epic: { fill: "#9333ea", border: "#e879f9", text: "#fdf4ff", short: "75" },
  luffillion: { fill: "#d97706", border: "#fef08a", text: "#fffbeb", short: "★100" },
  "fake-luffillion": { fill: "#92400e", border: "#fbbf24", text: "#fffbeb", short: "20" },
};

function seededRand(seedStr: string) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawBerrySymbol(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2.5, size * 0.1);
  ctx.font = `900 ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("B", x, y);
  const strikeX = x + size * 0.27;
  ctx.beginPath();
  ctx.moveTo(strikeX, y - size * 0.88);
  ctx.lineTo(strikeX, y + size * 0.12);
  ctx.stroke();
  ctx.restore();
}

export function buildViralShareText(props: Pick<WantedPosterProps, "day" | "score" | "tiers" | "beatPercent" | "rank">): string {
  const grid = Array.from({ length: DAILY_QUESTION_COUNT }, (_, i) => {
    const t = props.tiers[i];
    return t ? TIER_CONFIG[t].emoji : "⬛";
  }).join("");
  const standingParts: string[] = [];
  if (props.beatPercent !== null) standingParts.push(`Beat ${props.beatPercent}% of pirates`);
  if (props.rank !== null) standingParts.push(`Rank #${props.rank}`);
  const standing = standingParts.length ? `\n${standingParts.join(" · ")}` : "";
  return `🏴‍☠️ Luffillion ${props.day}: ${props.score}/${MAX_POINTS} pts${standing}\n${grid}\nPlay today's voyage: https://luffillion.com`;
}

export function paintWantedPoster(canvas: HTMLCanvasElement, props: WantedPosterProps) {
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const rand = seededRand(`${props.day}:${props.captainName ?? "guest"}:${props.characterId}:${props.score}`);
  const character = characterById(props.characterId);

  // 1. Dark backing + stepped parchment sheet
  ctx.fillStyle = "#160d07";
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);

  const pad = 14;
  const grad = ctx.createLinearGradient(0, pad, 0, POSTER_H - pad);
  grad.addColorStop(0, "#f1ddb6");
  grad.addColorStop(0.5, "#e7cca0");
  grad.addColorStop(1, "#d9b884");
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, POSTER_W - pad * 2, POSTER_H - pad * 2);

  // Subtle aged parchment pixel grain & edge vignette
  for (let i = 0; i < 360; i++) {
    const gx = pad + Math.floor(rand() * (POSTER_W - pad * 2));
    const gy = pad + Math.floor(rand() * (POSTER_H - pad * 2));
    const gw = 2 + Math.floor(rand() * 4);
    ctx.fillStyle = rand() > 0.5 ? "rgba(92, 58, 33, 0.06)" : "rgba(255, 248, 230, 0.08)";
    ctx.fillRect(gx, gy, gw, gw);
  }

  // Double ink border + corner rivets
  ctx.strokeStyle = "#3b2313";
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 28, POSTER_W - 56, POSTER_H - 56);
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, POSTER_W - 72, POSTER_H - 72);

  for (const [rx, ry] of [[42, 42], [POSTER_W - 50, 42], [42, POSTER_H - 50], [POSTER_W - 50, POSTER_H - 50]] as const) {
    ctx.fillStyle = "#3b2313";
    ctx.fillRect(rx, ry, 8, 8);
    ctx.fillStyle = "#c89d5c";
    ctx.fillRect(rx + 2, ry + 2, 4, 4);
  }

  // 2. "WANTED" classic header
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(59, 35, 19, 0.18)";
  ctx.font = '900 84px Georgia, "Times New Roman", serif';
  ctx.fillText("WANTED", POSTER_W / 2 + 3, 118);
  ctx.fillStyle = "#2b170b";
  ctx.fillText("WANTED", POSTER_W / 2, 115);

  // 3. Framed Pixel Portrait Window
  const px = 64;
  const py = 136;
  const pw = POSTER_W - px * 2;
  const ph = 324;

  ctx.fillStyle = "#2b170b";
  ctx.fillRect(px - 6, py - 6, pw + 12, ph + 12);
  ctx.fillStyle = "#8c6239";
  ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);

  // Grand Line night sky + character aura backdrop inside frame
  const skyGrad = ctx.createLinearGradient(0, py, 0, py + ph);
  skyGrad.addColorStop(0, "#071124");
  skyGrad.addColorStop(0.7, "#102344");
  skyGrad.addColorStop(1, "#183766");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(px, py, pw, ph);

  // Pixel stars inside portrait sky
  for (let i = 0; i < 28; i++) {
    const sx = px + 12 + Math.floor(rand() * (pw - 24));
    const sy = py + 12 + Math.floor(rand() * (ph * 0.62));
    ctx.fillStyle = i % 4 === 0 ? "#fde68a" : "rgba(226, 232, 240, 0.65)";
    ctx.fillRect(sx, sy, i % 5 === 0 ? 4 : 3, i % 5 === 0 ? 4 : 3);
  }

  // Character color glow behind sprite
  const auraGrad = ctx.createRadialGradient(POSTER_W / 2, py + ph * 0.56, 16, POSTER_W / 2, py + ph * 0.56, 160);
  auraGrad.addColorStop(0, `${character.color}55`);
  auraGrad.addColorStop(1, "rgba(7, 17, 36, 0)");
  ctx.fillStyle = auraGrad;
  ctx.fillRect(px, py, pw, ph);

  // Pixel sea & deck floor at bottom of portrait window
  ctx.fillStyle = "#0c4a6e";
  ctx.fillRect(px, py + ph - 44, pw, 22);
  ctx.fillStyle = "#38bdf8";
  for (let wx = px + 8; wx < px + pw - 16; wx += 28) {
    ctx.fillRect(wx, py + ph - 44, 14, 3);
  }
  ctx.fillStyle = "#3e2718";
  ctx.fillRect(px, py + ph - 22, pw, 22);
  ctx.fillStyle = "#5c3a21";
  ctx.fillRect(px, py + ph - 22, pw, 4);

  // Draw character pixel sprite directly at crisp integer scale
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;

  const sprite = portraitSprite(props.characterId);
  const k = sprite.scale ?? 1;
  const bleed = sprite.bleed ?? 0;
  const box = Math.max(32 * k, sprite.width - bleed * 2, sprite.height - bleed * 2 + k);
  const targetBoxPx = 252;
  const cellPx = Math.max(2, Math.floor(targetBoxPx / box));
  const renderedBoxW = box * cellPx;
  const leftCell = Math.floor((box - sprite.width) / 2);
  const topCell = box - k - sprite.height + bleed;
  const originX = Math.floor(POSTER_W / 2 - renderedBoxW / 2) + leftCell * cellPx;
  const originY = py + ph - 18 - renderedBoxW + topCell * cellPx;

  for (let r = 0; r < sprite.rows.length; r++) {
    const row = sprite.rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      const color = sprite.palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(originX + c * cellPx, originY + r * cellPx, cellPx, cellPx);
    }
  }
  ctx.restore();

  // Subtle character tag in top-left of portrait window
  ctx.fillStyle = "rgba(6, 12, 24, 0.78)";
  ctx.fillRect(px + 10, py + 10, pw - 20, 28);
  ctx.fillStyle = character.color;
  ctx.fillRect(px + 10, py + 10, 4, 28);
  ctx.textAlign = "left";
  ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(`${character.shortName.toUpperCase()} · ${character.epithet.toUpperCase()}`, px + 22, py + 29);
  ctx.textAlign = "right";
  ctx.fillStyle = "#fcd34d";
  ctx.fillText(props.saga.toUpperCase(), px + pw - 16, py + 29);

  // 4. "DEAD OR ALIVE" sub-header
  ctx.textAlign = "center";
  ctx.fillStyle = "#2b170b";
  ctx.font = '900 32px Georgia, "Times New Roman", serif';
  ctx.fillText("DEAD OR ALIVE", POSTER_W / 2, 504);

  ctx.fillStyle = "#5c3a21";
  ctx.fillRect(64, 493, 122, 3);
  ctx.fillRect(POSTER_W - 186, 493, 122, 3);

  // 5. Captain Nameplate
  const displayName = (props.captainName?.trim() || character.shortName || "CAPTAIN").toUpperCase();
  const nameFontSize = displayName.length > 16 ? 34 : displayName.length > 11 ? 42 : 50;
  ctx.fillStyle = "#1f1007";
  ctx.font = `900 ${nameFontSize}px Georgia, "Times New Roman", serif`;
  ctx.fillText(displayName, POSTER_W / 2, 558);

  // 6. 7-Question Rarity Strip (spoiler-free!)
  const tileW = 64;
  const tileH = 56;
  const tileGap = 9;
  const totalStripW = DAILY_QUESTION_COUNT * tileW + (DAILY_QUESTION_COUNT - 1) * tileGap;
  const stripStartX = Math.floor((POSTER_W - totalStripW) / 2);
  const stripY = 578;

  let luffillionCount = 0;
  let nicheCount = 0;

  for (let i = 0; i < DAILY_QUESTION_COUNT; i++) {
    const t = props.tiers[i];
    const tx = stripStartX + i * (tileW + tileGap);
    if (t === "luffillion") luffillionCount++;
    if (t === "rare" || t === "epic" || t === "luffillion") nicheCount++;

    // Shadow
    ctx.fillStyle = "rgba(43, 23, 11, 0.35)";
    ctx.fillRect(tx + 3, stripY + 3, tileW, tileH);

    if (t) {
      const cfg = TIER_TILE_COLORS[t];
      ctx.fillStyle = "#2b170b";
      ctx.fillRect(tx, stripY, tileW, tileH);
      ctx.fillStyle = cfg.fill;
      ctx.fillRect(tx + 3, stripY + 3, tileW - 6, tileH - 6);
      ctx.strokeStyle = cfg.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 4, stripY + 4, tileW - 8, tileH - 8);

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.font = "bold 12px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`Q${i + 1}`, tx + tileW / 2, stripY + 20);

      ctx.fillStyle = cfg.text;
      ctx.font = "900 17px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(cfg.short, tx + tileW / 2, stripY + 43);
    } else {
      ctx.fillStyle = "#2b170b";
      ctx.fillRect(tx, stripY, tileW, tileH);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(tx + 3, stripY + 3, tileW - 6, tileH - 6);

      ctx.textAlign = "center";
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 12px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`Q${i + 1}`, tx + tileW / 2, stripY + 20);
      ctx.font = "bold 18px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText("✕", tx + tileW / 2, stripY + 43);
    }
  }

  // 7. Bounty / Score Line
  const posterBounty = Math.max(0, props.score) * 1_000_000;
  const bountyText = `${posterBounty.toLocaleString("en-US")} -`;
  ctx.font = '900 40px Georgia, "Times New Roman", serif';
  const bountyWidth = ctx.measureText(bountyText).width;
  const berryTotalW = 38 + bountyWidth;
  const berryStartX = Math.floor((POSTER_W - berryTotalW) / 2);

  drawBerrySymbol(ctx, berryStartX, 692, 38, "#2b170b");
  ctx.textAlign = "left";
  ctx.fillStyle = "#2b170b";
  ctx.font = '900 40px Georgia, "Times New Roman", serif';
  ctx.fillText(bountyText, berryStartX + 38, 692);

  // Score + Percentile + Rank pill bar
  ctx.fillStyle = "#2b170b";
  ctx.fillRect(64, 712, POSTER_W - 128, 46);
  ctx.strokeStyle = "#c89d5c";
  ctx.lineWidth = 2;
  ctx.strokeRect(67, 715, POSTER_W - 134, 40);

  const metaParts = [`SCORE ${props.score}/${MAX_POINTS} (${props.solved}/${DAILY_QUESTION_COUNT})`];
  if (props.beatPercent !== null) metaParts.push(`BEAT ${props.beatPercent}%`);
  if (props.rank !== null) metaParts.push(`RANK #${props.rank}`);
  else if (luffillionCount > 0) metaParts.push(`${luffillionCount}× LUFFILLION!`);
  else if (nicheCount > 0) metaParts.push(`${nicheCount} RARE+ PULLS`);

  ctx.textAlign = "center";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(metaParts.join("  ·  "), POSTER_W / 2, 741);

  // 8. Bottom Stamp Footer with LUFFILLION.COM
  ctx.fillStyle = "#5c3a21";
  ctx.fillRect(64, 774, POSTER_W - 128, 2);

  ctx.textAlign = "left";
  ctx.fillStyle = "#4a2c18";
  ctx.font = "bold 16px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`DAILY VOYAGE · ${props.day}`, 64, 804);

  ctx.textAlign = "right";
  ctx.fillStyle = "#8b1e2f";
  ctx.font = "900 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("LUFFILLION.COM", POSTER_W - 64, 805);
}

export function WantedPosterPreview({
  poster,
  onClick,
}: {
  poster: WantedPosterProps;
  onClick: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) paintWantedPoster(canvasRef.current, poster);
  }, [poster]);

  return (
    <button
      type="button"
      onClick={() => {
        playMapUnroll();
        onClick();
      }}
      className="group relative mx-auto mt-3 flex w-full items-center gap-3 border-2 border-[#8c6239] bg-[#1a110a]/90 p-2.5 text-left transition hover:border-amber-300"
      aria-label="Open and share your Pixel Wanted Poster"
    >
      <canvas
        ref={canvasRef}
        className="h-24 w-[72px] shrink-0 border border-[#5c3a21] shadow-md transition group-hover:scale-[1.03]"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold tracking-[0.22em] text-amber-300">★ YOUR WANTED POSTER</p>
        <p className="mt-0.5 font-pixel-display text-lg leading-tight text-white">
          Save or Share Poster Card
        </p>
        <p className="mt-0.5 text-sm leading-snug text-slate-300">
          Spoiler-free pixel bounty card with your character &amp; rarity pulls.
        </p>
      </div>
      <span className="shrink-0 bg-amber-400 px-2.5 py-1.5 font-pixel-display text-sm tracking-wider text-amber-950 group-hover:bg-amber-300">
        OPEN ▸
      </span>
    </button>
  );
}

export default function WantedPosterModal({
  poster,
  onClose,
}: {
  poster: WantedPosterProps;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<string>("");
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    if (canvasRef.current) paintWantedPoster(canvasRef.current, poster);
  }, [poster]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        playClick();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function getCanvasBlob(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (!canvasRef.current) return resolve(null);
      canvasRef.current.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  async function shareNative() {
    playClick();
    const text = buildViralShareText(poster);
    const blob = await getCanvasBlob();
    if (blob && typeof navigator.share === "function") {
      const file = new File([blob], `luffillion-wanted-${poster.day}.png`, { type: "image/png" });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `Luffillion ${poster.day}`, text });
          setStatus("Wanted Poster shared!");
          return;
        }
        await navigator.share({ title: `Luffillion ${poster.day}`, text, url: "https://luffillion.com" });
        setStatus("Shared link!");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    await downloadPoster();
  }

  async function downloadPoster() {
    playClick();
    const blob = await getCanvasBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `luffillion-wanted-${poster.day}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
    setStatus("Saved Wanted Poster PNG!");
  }

  async function copyPosterImage() {
    playClick();
    const blob = await getCanvasBlob();
    if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        setStatus("Copied Wanted Poster image! Paste into Discord, X, or iMessage.");
        return;
      } catch {
        // Fallback to copying share text if browser blocks image clipboard
      }
    }
    await copyShareText();
  }

  async function copyShareText() {
    playClick();
    const text = buildViralShareText(poster);
    await navigator.clipboard?.writeText(text);
    setStatus("Copied score + luffillion.com link!");
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-[#05070f]/90 px-3 py-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Your Pixel Wanted Poster"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          playClick();
          onClose();
        }
      }}
    >
      <div className="px-box px-scan countdown-pop relative w-full max-w-md px-4 py-4 text-center sm:px-6 sm:py-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="text-left">
            <p className="text-xs tracking-[0.25em] text-amber-300">GRAND LINE BOUNTY OFFICE</p>
            <h2 className="font-pixel-display text-xl font-bold text-white">Your Wanted Poster</h2>
          </div>
          <button
            type="button"
            aria-label="Close Wanted Poster"
            onClick={() => {
              playClick();
              onClose();
            }}
            className="grid h-9 w-9 place-items-center border border-white/15 bg-white/5 text-lg text-slate-300 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="mx-auto max-w-[300px] border-2 border-[#5c3a21] bg-[#160d07] p-1 shadow-[0_12px_32px_rgba(0,0,0,0.65)] sm:max-w-[330px]">
          <canvas ref={canvasRef} className="block h-auto w-full" />
        </div>

        {status && (
          <p role="status" className="mt-2.5 border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 text-sm text-emerald-200">
            {status}
          </p>
        )}

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {canNativeShare ? (
            <button
              type="button"
              onClick={() => void shareNative()}
              className="px-btn col-span-2 h-11 bg-[#c2345f] px-4 text-lg tracking-[0.18em] text-white hover:bg-[#d8406d]"
            >
              SHARE WANTED POSTER ▸
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void downloadPoster()}
            className="px-btn h-10 bg-amber-400 px-3 text-base tracking-[0.14em] text-amber-950 hover:bg-amber-300"
          >
            ⬇ SAVE PNG
          </button>
          <button
            type="button"
            onClick={() => void copyPosterImage()}
            className="px-btn h-10 bg-[#25415a] px-3 text-base tracking-[0.14em] text-cyan-100 hover:bg-[#31566e]"
          >
            📋 COPY IMAGE
          </button>
          <button
            type="button"
            onClick={() => void copyShareText()}
            className="px-btn col-span-2 h-10 border border-white/15 bg-white/5 px-3 text-base tracking-[0.15em] text-slate-100 hover:bg-white/10"
          >
            🔗 COPY SCORE + LUFFILLION.COM LINK
          </button>
        </div>
      </div>
    </div>
  );
}
