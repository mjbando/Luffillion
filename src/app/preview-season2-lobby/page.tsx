import { notFound } from "next/navigation";
import Season2PreviewDock from "@/components/Season2PreviewDock";
import Season2LobbyPreview from "./preview";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import "../ranked/void-century.css";

/** Isolated development-only preview of the real Ranked Lobby & Season 2 Pass. */
export default async function Season2LobbyPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") {
    notFound();
  }
  const params = await searchParams;
  const charParam = typeof params.char === "string" ? params.char : "nika";
  const premiumParam = params.premium === "1";
  const showDock = params.dock === "1";
  const xpRaw = typeof params.xp === "string" ? Number(params.xp) : NaN;
  const xpParam = Number.isFinite(xpRaw) && xpRaw >= 0 ? Math.floor(xpRaw) : 5200;
  const activeTab = !premiumParam ? "lobby-free" : charParam === "nika" ? "lobby-nika" : "lobby-paid";
  return (
    <>
      <Season2LobbyPreview characterId={charParam} premium={premiumParam} xp={xpParam} />
      {showDock && <Season2PreviewDock active={activeTab} />}
    </>
  );
}
