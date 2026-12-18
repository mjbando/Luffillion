import { notFound } from "next/navigation";
import GrandClashPreview from "@/grand-clash/ui/GrandClashPreview";
import "./preview.css";

// Explicit opt-in for a disposable development server; never a production entry point.
export default function GrandClashPreviewPage() {
  if (process.env.NODE_ENV !== "development" || process.env.GRAND_CLASH_PREVIEW !== "1") notFound();
  return <GrandClashPreview />;
}
