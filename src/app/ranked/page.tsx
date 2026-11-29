import type { Metadata } from "next";
import Ranked from "@/components/ranked/Ranked";
import RankedBackNotice from "@/components/ranked/RankedBackNotice";
import RankedComingSoon from "@/components/ranked/RankedComingSoon";
import { RANKED_MAINTENANCE, UPDATE_LIVE } from "@/lib/release";
import "./ranked.css";

export const metadata: Metadata = {
  title: "Online Ranked Battle · Luffillion",
  description: "Queue for ranked One Piece trivia matchmaking or invite a friend to a no-rank-penalty battle.",
};

export default function RankedPage() {
  if (RANKED_MAINTENANCE) return <RankedComingSoon maintenance />;
  if (!UPDATE_LIVE) return <RankedComingSoon />;
  return (
    <>
      <RankedBackNotice />
      <Ranked />
    </>
  );
}
