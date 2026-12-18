import { notFound, redirect } from "next/navigation";

/** Never expose the review harness in production. */
export default function Season2ArtReviewPage() {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") notFound();
  redirect("/preview-season2-lobby?dock=1&premium=1&xp=12000&char=beast-luffy");
}
