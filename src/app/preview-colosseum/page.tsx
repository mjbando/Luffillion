import { notFound } from "next/navigation";
import ColosseumPreview from "./preview";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import "../ranked/void-century.css";

/** Isolated development preview. It is never routed in production. */
export default function PreviewColosseumPage() {
  if (process.env.NODE_ENV !== "development" || process.env.COLOSSEUM_PREVIEW !== "1") notFound();
  return <ColosseumPreview />;
}
