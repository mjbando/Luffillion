import { notFound } from "next/navigation";
import ColosseumPreview from "./preview";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import "../ranked/void-art.css";
import "../ranked/void-sprites.css";
import "../ranked/void-ink.css";
import "../ranked/void-celestials.css";
import "../ranked/void.css";
import "../ranked/void-rooms.css";
import "../ranked/void-compact.css";
import "@/components/ranked/finish/finish.css";
import "@/components/chests.css";
import "@/components/ranked/vote/vote.css";

/** Isolated development preview. It is never routed in production. */
export default function PreviewColosseumPage() {
  if (process.env.NODE_ENV !== "development" || process.env.COLOSSEUM_PREVIEW !== "1") notFound();
  return <ColosseumPreview />;
}
