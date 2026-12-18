import { notFound } from "next/navigation";
import RosterReference from "./roster";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";

/** Internal review only, never accessible in production. */
export default function Season2RosterReferencePage() {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") notFound();
  return <RosterReference />;
}
