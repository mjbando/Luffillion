import { notFound } from "next/navigation";
import Storyboard from "./storyboard";

export default function BeastStoryboardPage() {
  if (process.env.NODE_ENV !== "development" || process.env.SEASON2_ART_PREVIEW !== "1") notFound();
  return <Storyboard />;
}
