import { notFound } from "next/navigation";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import Season2Storyboards, { type StoryboardId } from "./storyboards";

export default async function Season2StoryboardsPage({
  searchParams,
}: {
  searchParams: Promise<{ finisher?: string }>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") {
    notFound();
  }
  const sp = await searchParams;
  const initial: StoryboardId =
    sp.finisher === "beast-storm-wrath" || sp.finisher === "nika-bonfire-dance"
      ? sp.finisher
      : "emet-haki-knot";
  return <Season2Storyboards initial={initial} />;
}
