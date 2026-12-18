import { notFound } from "next/navigation";
import Season2PreviewDock from "@/components/Season2PreviewDock";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import Season2FinishersPreview from "./preview";
import type { Season2FinisherId } from "@/lib/colosseum";

export default async function Season2FinishersPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ finisher?: string; winner?: string; mode?: string; dock?: string }>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") {
    notFound();
  }
  const sp = await searchParams;
  const finisher: Season2FinisherId =
    sp.finisher === "beast-storm-wrath" || sp.finisher === "nika-bonfire-dance"
      ? sp.finisher
      : "emet-haki-knot";
  const winner: "left" | "right" = sp.winner === "right" ? "right" : "left";
  const mode: "finisher" | "active" = sp.mode === "active" ? "active" : "finisher";
  return (
    <>
      <Season2FinishersPreview initialFinisher={finisher} initialWinner={winner} initialMode={mode} />
      {sp.dock === "1" && <Season2PreviewDock active="finishers" />}
    </>
  );
}
