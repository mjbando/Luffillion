import { notFound } from "next/navigation";
import BeastRankedStudy from "./preview";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import "../ranked/void-century.css";

export default function BeastRankedStudyPage() {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") notFound();
  return <BeastRankedStudy />;
}
