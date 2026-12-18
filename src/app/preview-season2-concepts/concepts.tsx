"use client";

import { useEffect, useState } from "react";
import CharacterPortrait from "@/components/CharacterPortrait";
import type { BattleCharacterId } from "@/data/playable-characters";
import { spriteDataUrl } from "@/components/pixel/sprite-image";
import type { RunnerSprite } from "@/components/pixel/kit";
import { nikaConceptSprite } from "@/components/pixel/nika-hd";
import { emetConcepts, emetFinisherSprite, type EmetFinisherPoseId } from "@/components/pixel/emet-hd";
import { zuneshaConcepts } from "@/components/pixel/zunesha-hd";
import {
  beastLuffyConcepts,
  beastLuffyFinisherSprite,
  type BeastFinisherPoseId,
} from "@/components/pixel/beast-luffy-hd";

export type FocusId = "nika" | "emet" | "zunesha" | "beast-luffy";

function NativeSpriteCard({
  sprite,
  size,
  label,
  note,
  tier,
}: {
  sprite: RunnerSprite;
  size: number;
  label: string;
  note: string;
  tier: "epic" | "legendary" | "mythic";
}) {
  const k = sprite.scale ?? 1;
  const bleed = sprite.bleed ?? 0;
  const box = Math.max(32 * k, sprite.width - bleed * 2, sprite.height - bleed * 2 + k);
  const left = Math.floor((box - sprite.width) / 2);
  const top = box - k - sprite.height + bleed;
  return (
    <article className="card">
      <div className="stage" style={{ minHeight: size + 18 }}>
        <svg
          viewBox={`0 0 ${box} ${box}`}
          width={size}
          height={size}
          shapeRendering="crispEdges"
          overflow={bleed ? "visible" : undefined}
          className={`portrait-${tier}`}
          role="img"
          aria-label={label}
        >
          <image
            href={spriteDataUrl(sprite)}
            x={left}
            y={top}
            width={sprite.width}
            height={sprite.height}
            style={{ imageRendering: "pixelated" }}
          />
        </svg>
      </div>
      <strong>{label}</strong>
      <small>
        {tier} · {sprite.width}×{sprite.height} grid · {k}x
      </small>
      <p>{note}</p>
    </article>
  );
}

const EMET_RIG_BEATS: Array<{ id: EmetFinisherPoseId; label: string }> = [
  { id: "awakening", label: "1. Awakening" },
  { id: "chest-unlatch", label: "2. Chest Unlatch" },
  { id: "reach-chest", label: "3. Reach In" },
  { id: "retrieve-knot", label: "4. Retrieve Knot" },
  { id: "two-hand-grip", label: "5. Two-Hand Grip" },
  { id: "pull-taut", label: "6. Pull Taut" },
  { id: "knot-unleash", label: "7. Knot Unleash" },
];

const BEAST_RIG_BEATS: Array<{ id: BeastFinisherPoseId; label: string }> = [
  { id: "storm-crouch", label: "1. Storm Crouch" },
  { id: "sky-launch", label: "2. Sky Launch" },
  { id: "bolt-catch", label: "3. Physical Bolt Catch" },
  { id: "bolt-windup", label: "4. Individual Windup" },
  { id: "bolt-release", label: "5. Throw Release" },
  { id: "titan-spear-hoist", label: "6. Final Great-Lance" },
  { id: "hero-landing", label: "7. Scorched Landing" },
];

export default function Season2ConceptsLab({ initialFocus = "nika" }: { initialFocus?: FocusId }) {
  const [focus, setFocus] = useState<FocusId>(initialFocus);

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

  const refs: Array<{ id: BattleCharacterId; label: string }> =
    focus === "zunesha"
      ? [
          { id: "koleniko", label: "Koleniko · S1 Epic" },
          { id: "gecko-moria", label: "Gecko Moria · Epic" },
          { id: "magellan", label: "Magellan · Epic" },
          { id: "capone-bege", label: "Capone Bege · Epic" },
        ]
      : focus === "emet"
        ? [
            { id: "maccus", label: "Maccus · S1 Legendary" },
            { id: "whitebeard", label: "Whitebeard · Legendary" },
            { id: "jack", label: "Jack · Legendary" },
            { id: "kid-awakened", label: "Eustass Kid · Legendary" },
          ]
        : [
            { id: "davy-jones", label: "Davy Jones · S1 Mythic" },
            { id: "afro-luffy", label: "Afro Luffy · Mythic" },
            { id: "luffy-gear-5-bajrang", label: "Gear 5 · Mythic" },
            { id: "joy-boy", label: "Joy Boy · Mythic" },
          ];

  const concepts: Array<{
    key: string;
    sprite: RunnerSprite;
    label: string;
    note: string;
    tier: "epic" | "legendary" | "mythic";
  }> =
    focus === "beast-luffy"
      ? [
          {
            key: "storm-warrior",
            sprite: beastLuffyConcepts["storm-warrior"](-1, 0),
            label: "Beast · Concept A (Storm Warrior)",
            note: "Ch. 1198–1199 monkey form: raised jagged lightning lance, cloud-fire shield, dark fur, fangs, X-scar, curling tail.",
            tier: "mythic",
          },
          {
            key: "primal-vanguard",
            sprite: beastLuffyConcepts["primal-vanguard"](-1, 0),
            label: "Beast · Concept B (Primal Vanguard)",
            note: "Broad unarmed simian brawler: long hanging ape arms, wrist flame-clouds, clawed hands, high tail.",
            tier: "mythic",
          },
          {
            key: "thunder-predator",
            sprite: beastLuffyConcepts["thunder-predator"](-1, 0),
            label: "Beast · Concept C (Thunder Predator)",
            note: "Low coiled hunter crouch: overarching tail, knuckles-down anchor, foreshortened lunging grasp.",
            tier: "mythic",
          },
        ]
      : focus === "zunesha"
        ? [
            {
              key: "millennial-wanderer",
              sprite: zuneshaConcepts["millennial-wanderer"](-1, 0),
              label: "Zunesha · Concept A (Millennial Wanderer)",
              note: "3/4 sea-striding Zou profile: sunken eye, torn ear, ringed trunk, curved ivory tusks, Zou Whale-Tree crown.",
              tier: "epic",
            },
            {
              key: "trunk-judgment",
              sprite: zuneshaConcepts["trunk-judgment"](-1, 0),
              label: "Zunesha · Concept B (Trunk of Judgment)",
              note: "Low-angle frontal sweep: flared ragged ears, twin tusks, S-curve trunk whipping ocean spray.",
              tier: "epic",
            },
            {
              key: "mist-titan",
              sprite: zuneshaConcepts["mist-titan"](-1, 0),
              label: "Zunesha · Concept C (Abyssal Mist Titan)",
              note: "Chapter 821 vertical stilt-leg silhouette: high body & Zou island above dual cloud layers.",
              tier: "epic",
            },
          ]
        : focus === "emet"
          ? [
              {
                key: "awakened-colossus",
                sprite: emetConcepts["awakened-colossus"](-1, 0),
                label: "Emet · Concept A (Awakened Colossus)",
                note: "Egghead march: U-collar, intact curved right horn + snapped left horn, accordion arms, huge bell gauntlets.",
                tier: "legendary",
              },
              {
                key: "scrapyard-slumber",
                sprite: emetConcepts["scrapyard-slumber"](-1, 0),
                label: "Emet · Concept B (Scrapyard Slumber)",
                note: "3/4 kneeling scrapyard relic: heavy moss patina, bowed head, anchored foreground bell gauntlet.",
                tier: "legendary",
              },
              {
                key: "knot-sentinel",
                sprite: emetConcepts["knot-sentinel"](-1, 0),
                label: "Emet · Concept C (Knot Sentinel)",
                note: "Hinged chest flung open, both bell gauntlets gripping Joy Boy's taut Haki Knot, crimson sparks.",
                tier: "legendary",
              },
            ]
          : [
              {
                key: "sun-dancer",
                sprite: nikaConceptSprite("sun-dancer"),
                label: "Nika · Concept A (Sun Dancer)",
                note: "Iconic mid-air liberation leap: overhead short-sword, diagonal spear, flame hair streaming right.",
                tier: "mythic",
              },
              {
                key: "dawn-sentinel",
                sprite: nikaConceptSprite("dawn-sentinel"),
                label: "Nika · Concept B (Dawn Sentinel)",
                note: "Symmetrical grounded herald: vertical planted spear, hip blade, upward sun-flame crown.",
                tier: "mythic",
              },
              {
                key: "drum-reveler",
                sprite: nikaConceptSprite("drum-reveler"),
                label: "Nika · Concept C (Drum Reveler)",
                note: "High-knee skank dance: weapons crossed behind back, arms flung wide beating rhythm.",
                tier: "mythic",
              },
            ];

  return (
    <main className="lab">
      <header className="head">
        <div>
          <h1>Season Two · Native HD Concept Comparisons</h1>
          <p>Actual in-game sizes (64px chest, 88px crew, 150px Ranked) beside existing Luffillion portraits.</p>
        </div>
        <label>
          Focus{" "}
          <select value={focus} onChange={(e) => setFocus(e.target.value as FocusId)}>
            <option value="nika">Mythic Nika</option>
            <option value="beast-luffy">Mythic Beast Luffy</option>
            <option value="emet">Legendary Emet</option>
            <option value="zunesha">Epic Zunesha</option>
          </select>
        </label>
      </header>

      {[64, 88, 150].map((size) => (
        <section key={size} data-size={size} className="band">
          <h2>
            {size}px · {size === 64 ? "Chest Collection" : size === 88 ? "Crew Collection" : "Ranked Arena"}
          </h2>
          <div className="grid">
            {refs.map((ref) => (
              <article key={ref.id} className="card">
                <div className="stage" style={{ minHeight: size + 18 }}>
                  <CharacterPortrait characterId={ref.id} size={size} />
                </div>
                <strong>{ref.label}</strong>
                <small>existing reference</small>
              </article>
            ))}
            {concepts.map((c) => (
              <NativeSpriteCard
                key={c.key}
                sprite={c.sprite}
                size={size}
                label={c.label}
                note={c.note}
                tier={c.tier}
              />
            ))}
          </div>
        </section>
      ))}

      {focus === "emet" && (
        <section className="band">
          <h2>Independently Articulated Emet Rig · Chest Hatch, Segmented Arms, Bell Gauntlets & Haki Knot (112px)</h2>
          <div className="grid">
            {EMET_RIG_BEATS.map((beat) => (
              <NativeSpriteCard
                key={beat.id}
                sprite={emetFinisherSprite(beat.id, 0)}
                size={112}
                label={beat.label}
                note={`Rig pose: ${beat.id}`}
                tier="legendary"
              />
            ))}
          </div>
        </section>
      )}

      {focus === "beast-luffy" && (
        <section className="band">
          <h2>Articulated Beast Luffy Storm Rig · Crouch, Catch, Windup, Throw & Final Great-Lance (112px)</h2>
          <div className="grid">
            {BEAST_RIG_BEATS.map((beat) => (
              <NativeSpriteCard
                key={beat.id}
                sprite={beastLuffyFinisherSprite(beat.id, 0)}
                size={112}
                label={beat.label}
                note={`Rig pose: ${beat.id}`}
                tier="mythic"
              />
            ))}
          </div>
        </section>
      )}

      <style jsx>{`
        .lab { background: #07121e; color: #e2e8f0; padding: 20px; font-family: system-ui, sans-serif; }
        .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; }
        h1 { font-size: 22px; margin: 0 0 4px; color: #fef3c7; }
        h2 { font-size: 15px; margin: 14px 0 8px; color: #93c5fd; }
        p { margin: 0; font-size: 12px; color: #94a3b8; }
        select { background: #0f172a; color: #fde68a; border: 1px solid #475569; padding: 4px 8px; }
        .grid { display: grid; grid-template-columns: repeat(7, minmax(150px, 1fr)); gap: 8px; }
        :global(.card) { background: #0d1c2c; border: 1px solid #1e3a52; padding: 8px 6px; text-align: center; }
        :global(.stage) { display: grid; place-items: center; background: #06101a; }
        :global(.card strong) { display: block; margin-top: 6px; font-size: 11px; color: #f8fafc; }
        :global(.card small) { display: block; margin-top: 2px; font-size: 10px; color: #64748b; }
        :global(.card p) { margin-top: 4px; font-size: 10px; color: #94a3b8; line-height: 1.3; }
      `}</style>
    </main>
  );
}
