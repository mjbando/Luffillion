import type { Metadata } from "next";
import Ranked from "@/components/ranked/Ranked";
import RankedComingSoon from "@/components/ranked/RankedComingSoon";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import "./ranked.css";
import "./davy-jones.css";
import "./void-art.css";
import "./void-sprites.css";
import "./void-ink.css";
import "./void-celestials.css";
import "./void.css";
import "./void-rooms.css";
import "./void-compact.css";
import "@/components/ranked/finish/finish.css";
import "@/components/treasure.css";
import "@/components/chests.css";
import "@/components/ranked/vote/vote.css";
import "@/components/ranked/season-badge.css";
import "@/components/ranked/champion.css";

export const metadata: Metadata = {
  title: "Online Ranked Battle · Luffillion",
  description: "Queue for ranked One Piece trivia matchmaking or invite a friend to a no-rank-penalty battle.",
};

export default function RankedPage() {
  if (RANKED_MAINTENANCE) return <RankedComingSoon maintenance />;
  if (!UPDATE_LIVE) return <RankedComingSoon />;
  return <Ranked />;
}
