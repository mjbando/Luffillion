import { notFound } from "next/navigation";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import Season2ConceptsLab, { type FocusId } from "./concepts";

export default async function Season2ConceptsPage({
  searchParams,
}: {
  searchParams: Promise<{ char?: string }>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") {
    notFound();
  }
  const sp = await searchParams;
  const initialFocus: FocusId =
    sp.char === "emet" || sp.char === "zunesha" || sp.char === "beast-luffy" ? sp.char : "nika";
  return <Season2ConceptsLab initialFocus={initialFocus} />;
}
