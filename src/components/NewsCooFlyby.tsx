"use client";

import { useEffect, useRef, useState } from "react";

interface NewsCooFlybyProps {
  variant: "daily" | "ranked";
  hidden?: boolean;
}

// Chunky 26x19 retro pixel grid (same chunky block aesthetic as Luffy & PixelWorld)
const ART_W = 26;
const ART_H = 19;
const PX = 4;

const INITIAL_DELAY_MS = 1200;
const DAILY_PASS_MS = 13_500;
const RANKED_PASS_MS = 12_500;
const RANKED_INTERVAL_MS = 30_000; // 30 seconds between flybys on Ranked
const DAILY_SECOND_PASS_GAP_MS = 30_000; // 30 seconds between Pass 1 and Pass 2 on Daily Voyage
const DAILY_MAX_PASSES = 2;

const PAL: Record<string, string> = {
  k: "#182035", // Same ink outline as kit.ts
  K: "#2b3654", // Dark cap visor / black beak-tip / black wingtip (reads on night sky too)
  w: "#f7f8fb", // Crisp gull white
  s: "#cbd5e1", // Flat 1-step gull shade
  y: "#facc15", // Yellow beak & feet
  Y: "#ca8a04", // Lower beak / foot shade
  b: "#38bdf8", // Blue sailor hatband
  p: "#93a8f4", // Periwinkle neck scarf
  n: "#8c5a3c", // Brown aviator strap / paper holder
  r: "#dc2626", // Red NEWS mailbag
  R: "#991b1b", // Red bag bottom shade
  g: "#fbbf24", // Gold buckle
};

const SPRITE_FRAMES: string[][] = [
  // Frame 0: Wing Up
  [
    ".................kk.......",
    "........kkkkk...kKKk......",
    "......kkwwwwwk.kwwwKk.....",
    ".....kKKbbbbbk.kwwwwk.....",
    "......kkwwwwnkpppppkk.....",
    ".......kwwkwwnkppppk......",
    "..kkkkkyyyyyywnkkwwwk.....",
    ".kKKKyyyyyyyywk.kwwwwk....",
    ".kKKKyyyyyywwk..kwwssk....",
    "..kkkkkwrrwwk..kwwsskk....",
    ".......kwwrrrrkwsskwKKk...",
    "......kwwnrrrrssskkKKkk...",
    ".....kwswngrrrssskkkk.....",
    ".....kwwwkkRRRRkYy........",
    "......kkk..kkkkkkk........",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
  ],
  // Frame 1: Wing Level Glide
  [
    "..........................",
    "........kkkkk.............",
    "......kkwwwwwk............",
    ".....kKKbbbbbk............",
    "......kkwwwwnkpppppk......",
    ".......kwwkwwnkpppppk.....",
    "..kkkkkyyyyyywnk.kkkkk....",
    ".kKKKyyyyyyyywk.kwwwwKKk..",
    ".kKKKyyyyyywwkkkwssssKKKk.",
    "..kkkkkwrrwwwwwwsssskkkk..",
    ".......kwwrrrrssssskKKk...",
    "......kwwnrrrrssskkKKkk...",
    ".....kwswngrrrssskkkk.....",
    ".....kwwwkkRRRRkYy........",
    "......kkk..kkkkkkk........",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
  ],
  // Frame 2: Wing Down
  [
    "..........................",
    "........kkkkk.............",
    "......kkwwwwwk............",
    ".....kKKbbbbbk............",
    "......kkwwwwnkppppk.......",
    ".......kwwkwwnkpppppk.....",
    "..kkkkkyyyyyywnk..........",
    ".kKKKyyyyyyyywk...........",
    ".kKKKyyyyyywwkkkkkk.......",
    "..kkkkkwrrwwwwwwwwkk......",
    ".......kwwrrrrwwwwsKKk....",
    "......kwwnrrrrkwwsskkKk...",
    ".....kwswngrrrk.kwssKKk...",
    ".....kwwwkkRRRRkYyksKKk...",
    "......kkk..kkkkkkk.kKKk...",
    "....................kk....",
    "..........................",
    "..........................",
    "..........................",
  ],
];

const SEQUENCE = [0, 1, 2, 1];

export default function NewsCooFlyby({ variant, hidden = false }: NewsCooFlybyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [passNumber, setPassNumber] = useState(0);
  const [flying, setFlying] = useState(false);
  const [done, setDone] = useState(false);

  // Deterministic flyby schedule:
  // - Daily Voyage: flies twice total (Pass 1 after 1.2s, 30s break, Pass 2, then stops).
  // - Ranked Home: flies after 1.2s, then waits 30s between each flyby.
  useEffect(() => {
    let cancelled = false;
    let timer: number | null = null;
    const passDuration = variant === "daily" ? DAILY_PASS_MS : RANKED_PASS_MS;

    const startPass = (nextPass: number) => {
      if (cancelled) return;
      setPassNumber(nextPass);
      setFlying(true);
      timer = window.setTimeout(() => {
        if (cancelled) return;
        setFlying(false);
        if (variant === "daily" && nextPass >= DAILY_MAX_PASSES) {
          setDone(true);
          return;
        }
        const gap = variant === "daily" ? DAILY_SECOND_PASS_GAP_MS : RANKED_INTERVAL_MS;
        timer = window.setTimeout(() => startPass(nextPass + 1), gap);
      }, passDuration);
    };

    timer = window.setTimeout(() => startPass(1), INITIAL_DELAY_MS);
    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [variant]);

  // Animate the chunky pixel wings only while News Coo is actively flying on-screen
  useEffect(() => {
    if (!flying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let step = 0;
    const draw = (frameIdx: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const rows = SPRITE_FRAMES[frameIdx];
      for (let y = 0; y < ART_H; y++) {
        const row = rows[y] ?? "";
        for (let x = 0; x < ART_W; x++) {
          const ch = row[x];
          if (!ch || ch === ".") continue;
          const color = PAL[ch];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(x * PX, y * PX, PX, PX);
        }
      }
    };

    draw(SEQUENCE[0]);
    const timer = window.setInterval(() => {
      step = (step + 1) % SEQUENCE.length;
      draw(SEQUENCE[step]);
    }, 170);

    return () => window.clearInterval(timer);
  }, [flying, passNumber]);

  if (done) return null;

  return (
    <div
      className={`news-coo-lane ${variant === "daily" ? "is-daily" : "is-ranked"} ${hidden ? "opacity-0" : ""}`}
      aria-label="News Coo announcement: Big Update Coming Friday!"
    >
      {flying && (
        <div key={passNumber} className="news-coo-track">
          <div className="news-coo-bob">
            <div className="news-coo-rig">
              <canvas
                ref={canvasRef}
                width={ART_W * PX}
                height={ART_H * PX}
                className="news-coo-canvas"
                aria-hidden="true"
              />
              <div className="news-coo-cords" aria-hidden="true">
                <span className="news-coo-cord is-left" />
                <span className="news-coo-cord is-right" />
              </div>
              <div className="news-coo-banner">
                <span className="news-coo-msg">Big Update Coming Friday!</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
