import type { Metadata } from "next";
import WatchPage from "@/components/watch/WatchPage";

export const metadata: Metadata = { title: "Live battles | Luffillion", description: "Watch ranked One Piece trivia battles as they happen." };
export default function Watch() { return <WatchPage />; }
