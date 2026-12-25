import { SAGAS } from "@/data/arcs";
import { CHRISTMAS_NAMES } from "./pixel/christmas-voyage";

/** Shared by the game and the local voyage preview so arrivals look identical. */
export default function SagaArrivalBanner({ saga, christmas = false }: { saga: number; christmas?: boolean }) {
  const entry = SAGAS[saga];
  if (!entry) return null;
  const final = saga === SAGAS.length - 1;
  return (
    <div className={`saga-banner pointer-events-none fixed inset-x-0 bottom-[118px] z-30 flex justify-center px-3${final ? " saga-banner-final" : ""}`}>
      <div className={`px-box px-scan border-t-2 border-amber-300 px-6 py-2 text-center${final ? " saga-banner-final-card" : ""}${christmas ? " saga-banner-christmas" : ""}`}>
        <p className="text-sm tracking-[0.4em] text-amber-300">
          {final ? "THE FINAL ISLAND" : `SAGA ${saga + 1} / ${SAGAS.length}`}
        </p>
        <p className="font-pixel-display text-2xl font-bold text-white">{entry.name}</p>
        <p className="text-base text-slate-400">{christmas ? CHRISTMAS_NAMES[saga] : final ? "The end of the Grand Line" : entry.subtitle}</p>
      </div>
    </div>
  );
}
