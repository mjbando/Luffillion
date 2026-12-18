"use client";

import { useCallback, useEffect, useState } from "react";
import { Sparkles, Volume2 } from "lucide-react";
import {
  DEATH_ANIMATIONS,
  NAME_COLORS,
  VICTORY_ANIMATIONS,
  type BattlePassStateResponse,
  type CosmeticKind,
} from "@/data/battle-pass";
import {
  canEquipColosseumBoxing,
  isSeason2Finisher,
  requiredCharacterLabelForVictory,
} from "@/lib/colosseum";
import { SEASON_TWO_LIVE } from "@/lib/release";
import { TREASURE_RARITY_COLORS } from "@/lib/treasure";
import type { Captain } from "@/lib/voyage";
import { voyageRequest } from "@/lib/voyage-client";
import {
  playBeastStormWrathFinish,
  playBoxingFinish,
  playCannonFinish,
  playClick,
  playDrownFinish,
  playEmetHakiKnotFinish,
  playKrakenFinish,
  playNikaBonfireDanceFinish,
  playPlankFinish,
  playSuggest,
} from "@/lib/sound";

const RARITY_HEX: Record<string, string> = {
  common: "#94a3b8",
  uncommon: TREASURE_RARITY_COLORS.uncommon,
  rare: TREASURE_RARITY_COLORS.rare,
  epic: TREASURE_RARITY_COLORS.epic,
  legendary: TREASURE_RARITY_COLORS.legendary,
  mythic: "#2dd4bf",
};

const DEATH_UNLOCK_LEVEL: Record<string, number> = {
  drown: 4,
  plank: 18,
  cannon: 24,
};

const VICTORY_UNLOCK_LABEL: Record<string, string> = {
  "colosseum-boxing": "COLOSSEUM TOP 3 ONLY",
  "summon-kraken": "PASS LV. 27",
  "emet-haki-knot": "S2 PASS LV. 18",
  "nika-bonfire-dance": "S2 PASS LV. 24",
  "beast-storm-wrath": "S2 PASS LV. 27",
};

function previewFinisherSound(id: string) {
  if (id === "drown") playDrownFinish();
  else if (id === "plank") playPlankFinish();
  else if (id === "cannon") playCannonFinish();
  else if (id === "colosseum-boxing") playBoxingFinish();
  else if (id === "summon-kraken") playKrakenFinish();
  else if (id === "emet-haki-knot") playEmetHakiKnotFinish();
  else if (id === "beast-storm-wrath") playBeastStormWrathFinish();
  else if (id === "nika-bonfire-dance") playNikaBonfireDanceFinish();
  else playClick();
}

export default function LockerFxPanel({
  captain,
  onSignIn,
  onChanged,
}: {
  captain: Captain | null;
  onSignIn: () => void;
  onChanged?: () => void;
}) {
  const [state, setState] = useState<BattlePassStateResponse | null>(null);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const fresh = await voyageRequest<BattlePassStateResponse>("/api/battle-pass");
      setState(fresh);
    } catch {
      /* ignore */
    }
  }, []);

  const captainId = captain?.id;
  useEffect(() => {
    if (!captainId) return;
    let alive = true;
    let controller: AbortController | null = null;
    const load = () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      const timeout = setTimeout(() => current.abort(), 12_000);
      void voyageRequest<BattlePassStateResponse>("/api/battle-pass", "GET", undefined, current.signal)
        .then((fresh) => {
          if (alive && controller === current) { setState(fresh); setLoadError(""); }
        })
        .catch((error) => {
          if (alive && controller === current) setLoadError(current.signal.aborted ? "Boosts & FX is taking too long to respond." : error instanceof Error ? error.message : "Could not load Boosts & FX.");
        })
        .finally(() => clearTimeout(timeout));
    };
    load();
    window.addEventListener("luffillion:pass-updated", load);
    return () => {
      alive = false;
      controller?.abort();
      window.removeEventListener("luffillion:pass-updated", load);
    };
  }, [captainId, retry]);

  if (!captain) {
    return (
      <div className="m-4 border border-amber-300/30 bg-amber-300/[.07] p-5 text-center">
        <Sparkles size={30} className="mx-auto text-amber-300" />
        <p className="mt-2 text-lg text-slate-200">
          Sign in to equip Round Death Animations, Victory FX, Name Colors, and active Boosts.
        </p>
        <button
          type="button"
          onClick={() => {
            playClick();
            onSignIn();
          }}
          className="px-btn mt-3 h-9 bg-amber-400 px-5 text-base text-amber-950 hover:bg-amber-300"
        >
          SIGN IN / CREATE ACCOUNT ▸
        </button>
      </div>
    );
  }

  if (!state) {
    return loadError ? <div role="alert" className="p-6 text-center text-base text-rose-200">{loadError} <button type="button" className="underline" onClick={() => { setLoadError(""); setRetry(n => n + 1); }}>Try again</button></div>
      : <div className="p-6 text-center text-base text-amber-200">Loading Boosts &amp; FX…</div>;
  }

  async function equip(kind: CosmeticKind | "character", itemId: string) {
    setBusy(`${kind}:${itemId}`);
    setNote(null);
    try {
      const res = await voyageRequest<{ state?: BattlePassStateResponse }>("/api/battle-pass", "POST", {
        action: "equip",
        kind,
        itemId,
      });
      if (res.state) setState(res.state);
      else await refresh();
      if (kind === "death_anim" || kind === "victory") previewFinisherSound(itemId);
      else playSuggest();
      window.dispatchEvent(new CustomEvent("luffillion:pass-updated"));
      onChanged?.();
    } catch (e) {
      setNote({ kind: "error", text: e instanceof Error ? e.message : "Could not equip item." });
    } finally {
      setBusy(null);
    }
  }

  async function activateBoost(action: "activate_double_xp" | "activate_double_rp") {
    setBusy(action);
    setNote(null);
    try {
      const res = await voyageRequest<{ state?: BattlePassStateResponse }>("/api/battle-pass", "POST", { action });
      if (res.state) setState(res.state);
      else await refresh();
      playSuggest();
      setNote({
        kind: "ok",
        text: action === "activate_double_xp" ? "30m 2× XP Boost activated!" : "30m 2× RP Win Boost activated!",
      });
      window.dispatchEvent(new CustomEvent("luffillion:pass-updated"));
      onChanged?.();
    } catch (e) {
      setNote({ kind: "error", text: e instanceof Error ? e.message : "Could not activate boost." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5 p-4">
      {note && (
        <p
          role="status"
          className={`border px-3 py-2 text-sm ${
            note.kind === "error"
              ? "border-rose-400/50 bg-rose-950/50 text-rose-200"
              : "border-emerald-400/40 bg-emerald-950/40 text-emerald-200"
          }`}
        >
          {note.text}
        </p>
      )}

      {/* Round Death Animations */}
      <section>
        <p className="font-pixel-display text-xs tracking-[0.2em] text-amber-300">ROUND DEATH ANIMATIONS</p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEATH_ANIMATIONS.map((item) => {
            const owned = item.id === "default" || state.ownedCosmetics.death_anim.includes(item.id);
            const active = state.equipped.death === item.id;
            const rarityColor = RARITY_HEX[item.rarity] ?? "#94a3b8";
            const reqLv = DEATH_UNLOCK_LEVEL[item.id];
            return (
              <div
                key={item.id}
                data-death-fx={item.id}
                className={`flex flex-col justify-between border p-3 transition ${
                  active ? "border-amber-300 bg-amber-400/10" : "border-white/10 bg-[#0f1c33]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-pixel-display text-base text-white">{item.name}</strong>
                    <span
                      className="border px-1.5 py-0.5 font-pixel-display text-[10px] uppercase tracking-widest"
                      style={{ color: rarityColor, borderColor: `${rarityColor}66`, background: `${rarityColor}14` }}
                    >
                      {item.rarity}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-snug text-slate-300">{item.subtitle}</p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!owned || busy !== null || active}
                    onClick={() => void equip("death_anim", item.id)}
                    className={`px-btn h-8 flex-1 px-3 text-sm tracking-wider ${
                      active
                        ? "bg-emerald-500/20 text-emerald-200"
                        : owned
                          ? "bg-amber-400 text-amber-950 hover:bg-amber-300"
                          : "bg-slate-800 text-slate-400 opacity-70"
                    }`}
                  >
                    {!owned ? `PASS LV. ${reqLv}` : active ? "EQUIPPED" : "EQUIP ▸"}
                  </button>
                  {item.id !== "default" && (
                    <button
                      type="button"
                      onClick={() => previewFinisherSound(item.id)}
                      title={`Preview ${item.name} sound effect`}
                      aria-label={`Preview ${item.name} sound effect`}
                      className="grid h-8 w-8 shrink-0 place-items-center border border-white/15 bg-white/[.05] text-cyan-200 hover:border-cyan-300 hover:text-white"
                    >
                      <Volume2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Match Victory Animations */}
      <section>
        <p className="font-pixel-display text-xs tracking-[0.2em] text-amber-300">MATCH VICTORY ANIMATIONS</p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {VICTORY_ANIMATIONS.filter(
            (item) => !isSeason2Finisher(item.id) || SEASON_TWO_LIVE || state.ownedCosmetics.victory.includes(item.id),
          ).map((item) => {
            const owned = item.id === "default" || state.ownedCosmetics.victory.includes(item.id);
            const active = state.equipped.victory === item.id;
            const skinRequired = !canEquipColosseumBoxing(item.id, state.equipped.character);
            const reqLabel = requiredCharacterLabelForVictory(item.id) ?? "Afro Luffy";
            const rarityColor = RARITY_HEX[item.rarity] ?? "#94a3b8";
            return (
              <div
                key={item.id}
                data-victory-fx={item.id}
                className={`flex flex-col justify-between border p-3 transition ${
                  active ? "border-amber-300 bg-amber-400/10" : "border-white/10 bg-[#0f1c33]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-pixel-display text-base text-white">{item.name}</strong>
                    <span
                      className="border px-1.5 py-0.5 font-pixel-display text-[10px] uppercase tracking-widest"
                      style={{ color: rarityColor, borderColor: `${rarityColor}66`, background: `${rarityColor}14` }}
                    >
                      {item.rarity}{item.id === "colosseum-boxing" ? " · limited" : isSeason2Finisher(item.id) ? " · season 2" : ""}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-snug text-slate-300">{item.subtitle}</p>
                  {active && skinRequired && <p className="mt-1 text-xs text-amber-300">Inactive until {reqLabel} is equipped.</p>}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!owned || busy !== null || (active && !skinRequired) || (!active && skinRequired)}
                    onClick={() => void equip("victory", item.id)}
                    className={`px-btn h-8 flex-1 px-3 text-sm tracking-wider ${
                      active && !skinRequired
                        ? "bg-emerald-500/20 text-emerald-200"
                        : owned && !skinRequired
                          ? "bg-amber-400 text-amber-950 hover:bg-amber-300"
                          : "bg-slate-800 text-slate-400 opacity-70"
                    }`}
                  >
                    {!owned
                      ? (VICTORY_UNLOCK_LABEL[item.id] ?? "PASS LV. 27")
                      : skinRequired
                        ? `EQUIP ${reqLabel.toUpperCase()} FIRST`
                        : active
                          ? "EQUIPPED"
                          : "EQUIP ▸"}
                  </button>
                  {item.id !== "default" && (
                    <button
                      type="button"
                      onClick={() => previewFinisherSound(item.id)}
                      title={`Preview ${item.name} sound effect`}
                      aria-label={`Preview ${item.name} sound effect`}
                      className="grid h-8 w-8 shrink-0 place-items-center border border-white/15 bg-white/[.05] text-cyan-200 hover:border-cyan-300 hover:text-white"
                    >
                      <Volume2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Name Colors */}
      <section>
        <p className="font-pixel-display text-xs tracking-[0.2em] text-amber-300">NAME COLORS</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {NAME_COLORS.filter((item) => item.id === "default" || state.ownedCosmetics.name_color.includes(item.id)).map(
            (item) => {
              const active = state.equipped.nameColor === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  disabled={busy !== null}
                  onClick={() => void equip("name_color", item.id)}
                  className={`border px-3 py-1.5 text-sm transition ${
                    active ? "border-amber-300 bg-amber-400/15" : "border-white/15 bg-[#0f1c33] hover:border-white/35"
                  }`}
                >
                  <span className={item.cssClass}>{item.name}</span>
                  {active ? " · EQUIPPED" : ""}
                </button>
              );
            },
          )}
        </div>
      </section>

      {/* Boosts & Inventory */}
      <section className="border-t border-white/10 pt-4">
        <p className="font-pixel-display text-xs tracking-[0.2em] text-amber-300">BOOSTS &amp; SUPPLIES</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-200">
          <span className="border border-white/10 bg-[#0f1c33] px-2.5 py-1">
            HINTS <b className="text-amber-300">{state.hintTokens}</b>
          </span>
          <span className="border border-white/10 bg-[#0f1c33] px-2.5 py-1">
            STREAK SHIELDS <b className="text-amber-300">{state.streakProtectors}</b>
          </span>
          <span className="border border-white/10 bg-[#0f1c33] px-2.5 py-1">
            2× XP <b className="text-amber-300">{state.doubleXpTokens}</b>
          </span>
          {state.doubleXpActive ? (
            <span className="border border-emerald-400/50 bg-emerald-950/50 px-2.5 py-1 text-emerald-200">
              2× XP ACTIVE
            </span>
          ) : (
            state.doubleXpTokens > 0 && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void activateBoost("activate_double_xp")}
                className="border border-amber-300/60 bg-amber-400/20 px-2.5 py-1 text-amber-100 hover:bg-amber-400/30"
              >
                USE 2× XP
              </button>
            )
          )}
          <span className="border border-white/10 bg-[#0f1c33] px-2.5 py-1">
            2× RP <b className="text-cyan-300">{state.doubleRpTokens}</b>
          </span>
          {state.doubleRpActive ? (
            <span className="border border-cyan-400/50 bg-cyan-950/50 px-2.5 py-1 text-cyan-200">
              2× RP ACTIVE
            </span>
          ) : (
            state.doubleRpTokens > 0 && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void activateBoost("activate_double_rp")}
                className="border border-cyan-300/60 bg-cyan-400/20 px-2.5 py-1 text-cyan-100 hover:bg-cyan-400/30"
              >
                USE 2× RP
              </button>
            )
          )}
        </div>
      </section>
    </div>
  );
}
