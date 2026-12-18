import { notFound } from "next/navigation";
import BeastStudy from "./study";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";

export default function BeastStudyPage() {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") notFound();
  return <BeastStudy />;
}
