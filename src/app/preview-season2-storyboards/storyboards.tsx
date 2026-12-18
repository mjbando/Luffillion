"use client";

import { useEffect, useState } from "react";
import { spriteDataUrl } from "@/components/pixel/sprite-image";
import { portraitSprite, type RunnerSprite } from "@/components/pixel/runners";
import { emetFinisherSprite, type EmetFinisherPoseId } from "@/components/pixel/emet-hd";
import { beastLuffyFinisherSprite, type BeastFinisherPoseId } from "@/components/pixel/beast-luffy-hd";
import { nikaFinisherFrames, type NikaFinisherPose } from "@/components/pixel/nika-hd";

export type StoryboardId = "emet-haki-knot" | "beast-storm-wrath" | "nika-bonfire-dance";

function SpriteThumb({
  sprite,
  x,
  y,
  size,
  flip = false,
  rotate = 0,
  opacity = 1,
}: {
  sprite: RunnerSprite;
  x: number;
  y: number;
  size: number;
  flip?: boolean;
  rotate?: number;
  opacity?: number;
}) {
  return (
    <g
      transform={`translate(${x},${y}) rotate(${rotate}) scale(${flip ? -1 : 1},1)`}
      opacity={opacity}
    >
      <image
        href={spriteDataUrl(sprite)}
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
        style={{ imageRendering: "pixelated" }}
      />
    </g>
  );
}

export default function Season2Storyboards({
  initial = "emet-haki-knot",
}: {
  initial?: StoryboardId;
}) {
  const [active, setActive] = useState<StoryboardId>(initial);

  useEffect(() => {
    const original = window.fetch;
    const isolated: typeof window.fetch = (input, init) => {
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
        return Promise.resolve(Response.json({ ok: true, ban: null }));
      }
      return original(input, init);
    };
    window.fetch = isolated;
    return () => {
      if (window.fetch === isolated) window.fetch = original;
    };
  }, []);

  const oppSprite = portraitSprite("saint-saturn");
  const nikaRig = nikaFinisherFrames();

  const emetBeats: Array<{
    time: string;
    title: string;
    pose: EmetFinisherPoseId;
    cam: string;
    audio: string;
    oppState: "stand" | "brace" | "struggle" | "shatter" | "ash";
    hakiBurst?: number;
  }> = [
    {
      time: "0.0s – 1.4s",
      title: "1. Ancient Awakening & Heavy Stomp",
      pose: "awakening",
      cam: "Wide stage · heavy vertical stomp tremor",
      audio: "Sub-bass iron footfall + ancient furnace ignition",
      oppState: "stand",
    },
    {
      time: "1.4s – 2.8s",
      title: "2. Boiler Chest Hatch Unlatches",
      pose: "chest-unlatch",
      cam: "Push-in 1.03× on Emet's hinged brass-iron chest",
      audio: "Rusted twin latch clank + steam hiss + warm resonance",
      oppState: "stand",
    },
    {
      time: "2.8s – 3.7s",
      title: "3. Articulated Hand Reaches Inside",
      pose: "reach-chest",
      cam: "Hold 1.04× · crimson core rim-lights gauntlet",
      audio: "Segmented iron ring ratchet + ancient rope whisper",
      oppState: "brace",
    },
    {
      time: "3.7s – 4.7s",
      title: "4. Retrieves Joy Boy's Braided Knot",
      pose: "retrieve-knot",
      cam: "Slight pan as white braided Haki Knot emerges",
      audio: "Deep harmonic sub-drone rises + metallic finger lock",
      oppState: "brace",
    },
    {
      time: "4.7s – 5.6s",
      title: "5. Two-Hand Mechanical Grip",
      pose: "two-hand-grip",
      cam: "Zoom 1.06× · both giant bell gauntlets clamp rope ends",
      audio: "Twin hydraulic gauntlet clamp + taut hemp creak",
      oppState: "brace",
    },
    {
      time: "5.6s – 6.4s",
      title: "6. Rope Pulled Taut · Haki Leaks",
      pose: "pull-taut",
      cam: "Tight tension hold · first black-red Kokusen sparks",
      audio: "Straining rope fiber snap-creak + rising Haki crackle",
      oppState: "struggle",
      hakiBurst: 1,
    },
    {
      time: "6.4s – 8.8s",
      title: "7. Knot Pulled Apart · Conqueror's Wave",
      pose: "knot-unleash",
      cam: "Wide impact recoil · radial crimson-obsidian waves (no white strobe)",
      audio: "Sharp knot-snap crack + colossal layered Conqueror's roar & thunder",
      oppState: "shatter",
      hakiBurst: 3,
    },
    {
      time: "8.8s – 10.2s",
      title: "8. Energy Dust Dissolution & Solemn Stand",
      pose: "aftermath-stand",
      cam: "Settle to 1.0× · drifting crimson embers & ash mound",
      audio: "Reverberant bronze tail + quiet settling dust shimmer",
      oppState: "ash",
    },
  ];

  const beastBeats: Array<{
    time: string;
    title: string;
    pose: BeastFinisherPoseId;
    cam: string;
    audio: string;
    boltMode: "none" | "sky-catch" | "windup" | "throw-hit" | "great-lance" | "crater-ash";
    attackerY: number;
    oppShock?: number;
  }> = [
    {
      time: "0.0s – 1.3s",
      title: "1. Void-Storm Gathers & Primal Crouch",
      pose: "storm-crouch",
      cam: "Wide arena · Beast Luffy at 1.3× scale coils on all fours",
      audio: "Low rolling storm thunder + primal chest growl",
      boltMode: "none",
      attackerY: 108,
    },
    {
      time: "1.3s – 2.2s",
      title: "2. Explosive Sky Launch",
      pose: "sky-launch",
      cam: "Vertical tilt-up · cracked deck shock-ring under feet",
      audio: "Supersonic wind rush + deck timber boom",
      boltMode: "none",
      attackerY: 58,
    },
    {
      time: "2.2s – 3.6s",
      title: "3. Bolt #1 · Physical Sky Catch & Windup",
      pose: "bolt-catch",
      cam: "Upper storm framing · fingers clamp directly onto bolt",
      audio: "Sharp electric snap-catch + sizzling arc hum",
      boltMode: "sky-catch",
      attackerY: 52,
    },
    {
      time: "3.0s – 3.6s",
      title: "4. Bolt #1 · Throw & Synchronized Shock",
      pose: "bolt-release",
      cam: "Snap-pan to target · opponent jolts in golden shock cage",
      audio: "Whip-crack hurl + synchronized thunderclap electrocution #1",
      boltMode: "throw-hit",
      attackerY: 56,
      oppShock: 1,
    },
    {
      time: "3.6s – 6.4s",
      title: "5. Bolts #2 & #3 · Individual Catch, Coil & Hurl",
      pose: "bolt-windup",
      cam: "Dynamic lateral sky-hops · distinct windup per bolt",
      audio: "Escalating pitch thunder-catches #2 & #3 + twin shock impacts",
      boltMode: "windup",
      attackerY: 48,
      oppShock: 2,
    },
    {
      time: "6.4s – 7.6s",
      title: "6. Two-Handed Colossal Void-Thunder Great-Lance",
      pose: "titan-spear-hoist",
      cam: "Epic pull-back · colossal forked Great-Lance spans half stage",
      audio: "Massive harmonic storm-choir swell + roaring high-voltage arc",
      boltMode: "great-lance",
      attackerY: 44,
      oppShock: 2,
    },
    {
      time: "7.6s – 8.9s",
      title: "7. Cataclysmic Lance Strike & Ash Shatter",
      pose: "titan-spear-hurl",
      cam: "Diagonal impact quake · molten crater & rising ash column",
      audio: "Earth-splitting thunder detonation + crackling ash hiss",
      boltMode: "crater-ash",
      attackerY: 56,
    },
    {
      time: "8.9s – 10.8s",
      title: "8. Scorched-Earth Three-Point Landing",
      pose: "hero-landing",
      cam: "Return to 1.0× · Beast Luffy remains 1.3× larger on scorched floor",
      audio: "Heavy crouched thud + residual static crackle",
      boltMode: "crater-ash",
      attackerY: 108,
    },
  ];

  const nikaBeats: Array<{
    time: string;
    title: string;
    pose: NikaFinisherPose;
    cam: string;
    audio: string;
    nikaX: number;
    nikaY: number;
    oppMode: "stand" | "grabbed" | "hoisted" | "tossed-arc" | "fire-impact" | "ash-gone";
    dancers?: boolean;
  }> = [
    {
      time: "0.0s – 1.2s",
      title: "1. Stacked Log Bonfire Ignites & Liberation Rush",
      pose: "rush",
      cam: "Skypiea twilight glade · central log-crib pyre ignites",
      audio: "Roaring bonfire whoosh + opening Don-Do-To-To heartbeat",
      nikaX: 95,
      nikaY: 106,
      oppMode: "stand",
    },
    {
      time: "1.2s – 1.9s",
      title: "2. Physical Opponent Grab",
      pose: "grab",
      cam: "Push-in on opponent slot · Nika's hands latch onto foe",
      audio: "Rubber stretch snap + percussive woodblock accent",
      nikaX: 205,
      nikaY: 106,
      oppMode: "grabbed",
    },
    {
      time: "1.9s – 2.6s",
      title: "3. Joyful Overhead Spin-Hoist",
      pose: "lift-spin",
      cam: "Opponent physically lifted upside-down above Nika's hands",
      audio: "Playful rising slide-drum roll + spinning wind",
      nikaX: 202,
      nikaY: 102,
      oppMode: "hoisted",
    },
    {
      time: "2.6s – 3.4s",
      title: "4. Parabolic Toss Toward Central Fire",
      pose: "toss-release",
      cam: "Pan back to center · opponent arcs high toward bonfire",
      audio: "Elastic launch twang + falling whistle into drum fill",
      nikaX: 196,
      nikaY: 104,
      oppMode: "tossed-arc",
    },
    {
      time: "3.4s – 4.3s",
      title: "5. Bonfire Plunge, Fireball & Ash Plume",
      pose: "dance-arms-up",
      cam: "Central pyre erupts · sparks, smoke ring & rising ash",
      audio: "Deep flame-boom impact + crackling ember burst",
      nikaX: 98,
      nikaY: 104,
      oppMode: "fire-impact",
    },
    {
      time: "4.3s – 6.4s",
      title: "6. Dancers Gather · Coordinated Beat 1 (Left Kick)",
      pose: "dance-kick-l",
      cam: "Supplied Skypiea composition · depth ring orbits fire",
      audio: "Full DON-DO-TO-TO taiko + djembe + handclap groove",
      nikaX: 92,
      nikaY: 108,
      oppMode: "ash-gone",
      dancers: true,
    },
    {
      time: "6.4s – 8.5s",
      title: "7. Coordinated Circle Dance · Beat 2 (Right Kick)",
      pose: "dance-kick-r",
      cam: "Back silhouettes pass behind pyre · front cast long shadows",
      audio: "Syncopated festival shakers + warm bass drum pulse",
      nikaX: 112,
      nikaY: 108,
      oppMode: "ash-gone",
      dancers: true,
    },
    {
      time: "8.5s – 10.4s",
      title: "8. Joyful Finale Hop & Towering Smoke Column",
      pose: "dance-hop",
      cam: "Golden firelight crescendo · smoke curls high overhead",
      audio: "Triumphant liberation drum roll + resonant final DON!",
      nikaX: 102,
      nikaY: 96,
      oppMode: "ash-gone",
      dancers: true,
    },
  ];

  return (
    <main className="sb-root">
      <header className="sb-head">
        <div>
          <h1>Season Two · Pre-Implementation Visual Storyboards (8–12s Cinematics)</h1>
          <p>
            Authored multi-pose character rigs, physical object handoffs, opponent reactions/ash dissolution,
            camera framing, and synchronized Web Audio percussion cues verified before RankedBattle integration.
          </p>
        </div>
        <label>
          Cinematic{" "}
          <select value={active} onChange={(e) => setActive(e.target.value as StoryboardId)}>
            <option value="emet-haki-knot">Emet · Joy Boy&apos;s Haki Knot (10.2s)</option>
            <option value="beast-storm-wrath">Beast Luffy · Wrath of the Storm (10.8s)</option>
            <option value="nika-bonfire-dance">Nika · Bonfire Dance of Liberation (10.4s)</option>
          </select>
        </label>
      </header>

      {active === "emet-haki-knot" && (
        <section className="sb-grid" data-storyboard="emet-haki-knot">
          {emetBeats.map((b) => (
            <article key={b.title} className="sb-card">
              <div className="sb-meta">
                <span>{b.time}</span>
                <strong>{b.title}</strong>
              </div>
              <svg viewBox="0 0 320 156" className="sb-stage">
                <defs>
                  <linearGradient id="sbEmetSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#09070f" />
                    <stop offset="65%" stopColor="#1e1120" />
                    <stop offset="100%" stopColor="#2f1724" />
                  </linearGradient>
                </defs>
                <rect width="320" height="122" fill="url(#sbEmetSky)" />
                <rect y="122" width="320" height="34" fill="#1b1922" />
                <line x1="0" y1="122" x2="320" y2="122" stroke="#524656" strokeWidth="2" />

                {/* Conqueror's Haki radial shock-rings & jagged black-crimson lightning */}
                {b.hakiBurst && (
                  <g>
                    <circle
                      cx="88"
                      cy="92"
                      r={b.hakiBurst === 3 ? 135 : 38}
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth={b.hakiBurst === 3 ? 4 : 2}
                      opacity="0.8"
                    />
                    {b.hakiBurst === 3 && (
                      <>
                        <circle cx="88" cy="92" r="88" fill="none" stroke="#1a040a" strokeWidth="5" />
                        <polyline
                          points="88,92 138,68 182,82 238,58 272,88"
                          fill="none"
                          stroke="#140308"
                          strokeWidth="6"
                        />
                        <polyline
                          points="88,92 138,68 182,82 238,58 272,88"
                          fill="none"
                          stroke="#fb7185"
                          strokeWidth="2"
                        />
                      </>
                    )}
                  </g>
                )}

                <SpriteThumb sprite={emetFinisherSprite(b.pose, 0)} x={86} y={92} size={82} />

                {b.oppState === "stand" && <SpriteThumb sprite={oppSprite} x={242} y={96} size={62} flip />}
                {b.oppState === "brace" && (
                  <SpriteThumb sprite={oppSprite} x={244} y={97} size={62} flip rotate={5} />
                )}
                {b.oppState === "struggle" && (
                  <SpriteThumb sprite={oppSprite} x={250} y={98} size={62} flip rotate={14} />
                )}
                {b.oppState === "shatter" && (
                  <g>
                    <SpriteThumb sprite={oppSprite} x={258} y={96} size={60} flip rotate={24} opacity={0.55} />
                    {[0, 1, 2, 3, 4, 5].map((k) => (
                      <rect
                        key={k}
                        x={242 + k * 9}
                        y={68 + (k % 3) * 14}
                        width="5"
                        height="5"
                        fill={k % 2 === 0 ? "#fb7185" : "#271018"}
                      />
                    ))}
                  </g>
                )}
                {b.oppState === "ash" && (
                  <g>
                    <ellipse cx="256" cy="126" rx="20" ry="5" fill="#332730" />
                    <ellipse cx="256" cy="125" rx="12" ry="3" fill="#644957" />
                    <circle cx="252" cy="110" r="2" fill="#fb7185" opacity="0.7" />
                    <circle cx="262" cy="100" r="1.5" fill="#fda4af" opacity="0.6" />
                  </g>
                )}
              </svg>
              <p className="sb-note">
                <b>Camera:</b> {b.cam}
              </p>
              <p className="sb-note">
                <b>Audio:</b> {b.audio}
              </p>
            </article>
          ))}
        </section>
      )}

      {active === "beast-storm-wrath" && (
        <section className="sb-grid" data-storyboard="beast-storm-wrath">
          {beastBeats.map((b) => (
            <article key={b.title} className="sb-card">
              <div className="sb-meta">
                <span>{b.time}</span>
                <strong>{b.title}</strong>
              </div>
              <svg viewBox="0 0 320 156" className="sb-stage">
                <rect width="320" height="122" fill="#080d1d" />
                <path d="M0,0 H320 V30 Q250,46 160,28 Q80,44 0,28 Z" fill="#172038" />
                <rect y="122" width="320" height="34" fill="#141b29" />
                <line x1="0" y1="122" x2="320" y2="122" stroke="#3b4c6b" strokeWidth="2" />

                {/* 1.3x larger Beast Luffy pose */}
                <SpriteThumb
                  sprite={beastLuffyFinisherSprite(b.pose, 0)}
                  x={88}
                  y={b.attackerY - 14}
                  size={84}
                />

                {b.boltMode === "sky-catch" && (
                  <polyline
                    points="108,0 116,18 106,28 110,36"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="3"
                  />
                )}
                {b.boltMode === "throw-hit" && (
                  <polyline
                    points="118,44 166,62 158,72 238,94"
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="3.5"
                  />
                )}
                {b.boltMode === "great-lance" && (
                  <g>
                    <line x1="28" y1="26" x2="162" y2="14" stroke="#facc15" strokeWidth="6" />
                    <line x1="28" y1="26" x2="162" y2="14" stroke="#ffffff" strokeWidth="2" />
                  </g>
                )}

                {b.boltMode !== "crater-ash" ? (
                  <g>
                    <SpriteThumb
                      sprite={oppSprite}
                      x={244 + (b.oppShock ? 5 : 0)}
                      y={96}
                      size={60}
                      flip
                      rotate={b.oppShock ? 12 : 0}
                    />
                    {b.oppShock && (
                      <polyline
                        points="232,72 252,84 236,98 256,114"
                        fill="none"
                        stroke="#fef08a"
                        strokeWidth="2.5"
                      />
                    )}
                  </g>
                ) : (
                  <g>
                    <ellipse cx="246" cy="125" rx="26" ry="6" fill="#090b10" />
                    <ellipse cx="246" cy="125" rx="16" ry="3" fill="#facc15" opacity="0.65" />
                    <polyline
                      points="170,12 216,58 204,70 246,124"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="4"
                      opacity={b.pose === "titan-spear-hurl" ? 1 : 0.25}
                    />
                    {[0, 1, 2, 3, 4].map((k) => (
                      <circle
                        key={k}
                        cx={234 + k * 6}
                        cy={112 - k * 6}
                        r="2"
                        fill={k % 2 === 0 ? "#94a3b8" : "#fde047"}
                      />
                    ))}
                  </g>
                )}
              </svg>
              <p className="sb-note">
                <b>Camera:</b> {b.cam}
              </p>
              <p className="sb-note">
                <b>Audio:</b> {b.audio}
              </p>
            </article>
          ))}
        </section>
      )}

      {active === "nika-bonfire-dance" && (
        <section className="sb-grid" data-storyboard="nika-bonfire-dance">
          {nikaBeats.map((b) => (
            <article key={b.title} className="sb-card">
              <div className="sb-meta">
                <span>{b.time}</span>
                <strong>{b.title}</strong>
              </div>
              <svg viewBox="0 0 320 156" className="sb-stage">
                <defs>
                  <radialGradient id="sbFireGlow" cx="0.5" cy="0.68" r="0.52">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.65" />
                    <stop offset="55%" stopColor="#ea580c" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#0f1021" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="320" height="120" fill="#131024" />
                <rect y="120" width="320" height="36" fill="#3a2a1a" />
                <rect width="320" height="156" fill="url(#sbFireGlow)" />

                {/* Background silhouette dancers behind the stacked log-crib bonfire */}
                {b.dancers && (
                  <g fill="#09080f" opacity="0.9">
                    <circle cx="126" cy="96" r="4" />
                    <path d="M126,100 L124,112 L119,118 M124,110 L131,108 L133,115 M120,103 L132,101" stroke="#09080f" strokeWidth="2.5" fill="none" />
                    <circle cx="194" cy="96" r="4" />
                    <path d="M194,100 L196,112 L201,118 M196,110 L189,108 L187,115 M188,101 L200,103" stroke="#09080f" strokeWidth="2.5" fill="none" />
                  </g>
                )}

                {/* Central Skypiea stacked log-crib bonfire + smoke column */}
                <g>
                  <path
                    d="M152,48 Q142,24 154,6 Q168,-4 176,10 Q168,28 168,48 Z"
                    fill="#cbd5e1"
                    opacity="0.55"
                  />
                  <path
                    d="M144,98 Q138,72 152,54 Q156,70 162,46 Q174,66 170,80 Q180,68 176,98 Z"
                    fill="#f97316"
                  />
                  <path
                    d="M149,98 Q146,78 156,64 Q162,76 165,58 Q172,76 171,98 Z"
                    fill="#fde047"
                  />
                  {/* Stacked horizontal log crib */}
                  {[100, 106, 112, 118].map((ly, idx) => (
                    <rect
                      key={ly}
                      x="142"
                      y={ly}
                      width="36"
                      height="4"
                      fill={idx % 2 === 0 ? "#451a03" : "#78350f"}
                      stroke="#0c0a09"
                      strokeWidth="1"
                    />
                  ))}
                </g>

                {/* Opponent states through grab -> hoist -> arc toss -> bonfire impact -> ash */}
                {b.oppMode === "stand" && <SpriteThumb sprite={oppSprite} x={240} y={96} size={60} flip />}
                {b.oppMode === "grabbed" && (
                  <SpriteThumb sprite={oppSprite} x={228} y={94} size={58} flip rotate={16} />
                )}
                {b.oppMode === "hoisted" && (
                  <SpriteThumb sprite={oppSprite} x={202} y={56} size={56} flip rotate={168} />
                )}
                {b.oppMode === "tossed-arc" && (
                  <>
                    <path d="M200,56 Q178,24 160,76" fill="none" stroke="#fde047" strokeDasharray="3 3" />
                    <SpriteThumb sprite={oppSprite} x={174} y={48} size={52} flip rotate={-118} />
                  </>
                )}
                {b.oppMode === "fire-impact" && (
                  <g>
                    <circle cx="160" cy="84" r="22" fill="#fef08a" opacity="0.7" />
                    {[0, 1, 2, 3, 4, 5].map((k) => (
                      <circle key={k} cx={145 + k * 6} cy={62 - (k % 3) * 8} r="2.2" fill="#fde047" />
                    ))}
                  </g>
                )}

                {/* Nika in his dedicated 8-pose rig */}
                <SpriteThumb sprite={nikaRig[b.pose]} x={b.nikaX} y={b.nikaY - 12} size={72} />

                {/* Foreground silhouette dancers with radial fire shadows (matching supplied panel) */}
                {b.dancers && (
                  <g>
                    <ellipse cx="62" cy="132" rx="14" ry="3" fill="#09080f" opacity="0.55" />
                    <circle cx="66" cy="96" r="5" fill="#09080f" />
                    <path
                      d="M66,101 L64,115 L57,125 M64,113 L74,110 L76,119 M57,105 L75,101"
                      stroke="#09080f"
                      strokeWidth="3.2"
                      fill="none"
                    />
                    <ellipse cx="250" cy="132" rx="14" ry="3" fill="#09080f" opacity="0.55" />
                    <circle cx="246" cy="96" r="5" fill="#09080f" />
                    <path
                      d="M246,101 L248,115 L255,125 M248,113 L238,110 L236,119 M237,101 L255,105"
                      stroke="#09080f"
                      strokeWidth="3.2"
                      fill="none"
                    />
                  </g>
                )}
              </svg>
              <p className="sb-note">
                <b>Camera:</b> {b.cam}
              </p>
              <p className="sb-note">
                <b>Audio:</b> {b.audio}
              </p>
            </article>
          ))}
        </section>
      )}

      <style>{`
        .sb-root { background: #070d18; color: #e2e8f0; padding: 20px; font-family: system-ui, sans-serif; }
        .sb-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
        h1 { font-size: 21px; margin: 0 0 4px; color: #fde68a; }
        p { margin: 0; font-size: 12px; color: #94a3b8; }
        select { background: #0f172a; color: #fde68a; border: 1px solid #475569; padding: 5px 10px; }
        .sb-grid { display: grid; grid-template-columns: repeat(4, minmax(220px, 1fr)); gap: 10px; }
        @media (max-width: 720px) { .sb-grid { grid-template-columns: 1fr; } }
        .sb-card { background: #0d1726; border: 1px solid #1e334d; padding: 8px; }
        .sb-meta { display: flex; flex-direction: column; gap: 2px; margin-bottom: 6px; }
        .sb-meta span { font-size: 10px; color: #38bdf8; letter-spacing: 0.08em; }
        .sb-meta strong { font-size: 12px; color: #f8fafc; }
        .sb-stage { width: 100%; height: auto; display: block; border: 1px solid #1e293b; margin-bottom: 6px; }
        .sb-note { font-size: 10.5px; color: #cbd5e1; line-height: 1.35; margin-top: 3px; }
        .sb-note b { color: #fbbf24; }
      `}</style>
    </main>
  );
}
