"use client";
import "@/app/ranked/void-sprites.css";
import "@/app/ranked/void-celestials.css";
import "./corrida.css";
import "./blocks.css";
import { useEffect } from "react";
import type { ColosseumView } from "@/lib/colosseum";
import { FinalsShow } from "./Shows";
import { sleep } from "./audio";

/** The finals' big moment on any other page, with everything it needs brought along. */
export default function FinalsMoment({ event, go, later }: { event: ColosseumView; go: () => void; later: () => void }) {
  useEffect(() => () => sleep(), []);
  return <FinalsShow you={event.you!} captain={event.captain!.characterId} name={event.captain!.username} finalists={event.gladiators ?? 100} endsAt={event.endsAt!} music go="TO THE ARENA" done={go} later={later} />;
}
