import { notFound } from "next/navigation";

/** Grand Clash is not exposed until online play and progression are verified. */
export default function GrandClashPage() {
  notFound();
}
