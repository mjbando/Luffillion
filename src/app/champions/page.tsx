import type { Metadata } from "next";
import "../ranked/void-sprites.css";
import "../ranked/void-celestials.css";
import HallPage from "@/components/hall/HallPage";

export const metadata: Metadata = { title: "Hall of Champions | Luffillion", description: "The top 3 captains of every Luffillion tournament." };
export default function ChampionsPage() { return <HallPage />; }
