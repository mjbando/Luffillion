import { notFound } from "next/navigation";
import Season2ArtReview from "./preview";
import "../ranked/ranked.css";
import "../ranked/davy-jones.css";
import "../ranked/void-century.css";

/** Never expose the review harness in production. */
export default function Season2ArtReviewPage() {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") notFound();
  return <Season2ArtReview />;
}
