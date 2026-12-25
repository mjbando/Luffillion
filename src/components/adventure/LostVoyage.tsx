"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { showLoading } from "../loading/loading";
import ArenaPage, { type ArenaNews } from "../ArenaPage";

/** The Lost Voyage: sixty levels, saved to the captain's account. */
export default function LostVoyage() {
  const router = useRouter(), [note, setNote] = useState("");
  const news = useCallback((d: ArenaNews) => { if (d.arena === "note" && d.text) { setNote(d.text); window.setTimeout(() => setNote(""), 9000); } if (d.arena === "saved") window.dispatchEvent(new Event("luffillion:pass-updated")); }, []);
  return <><h1 className="sr-only">The Lost Voyage</h1><ArenaPage page="voyage" title="The Lost Voyage" onNews={news} onQuit={() => { showLoading("home", "travel"); router.push("/"); }} />{note && <p role="status" className="fixed bottom-6 left-1/2 z-[90] w-max max-w-[calc(100vw-32px)] -translate-x-1/2 border-2 border-amber-300 bg-[#121c5c] px-4 py-3 text-center text-lg leading-tight text-white">{note}</p>}</>;
}
