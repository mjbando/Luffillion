"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { playClick } from "@/lib/sound";
import Hall from "./Hall";

export default function HallPage() {
  return <main className="hc-page"><nav><Link href="/ranked" onClick={playClick}><ArrowLeft size={18} aria-hidden="true" /> Ranked</Link></nav>
    <header><p>LUFFILLION</p><h1>HALL OF CHAMPIONS</h1><span>The three captains who won each tournament. Their names stay here for good.</span></header><Hall heading="h2" /></main>;
}
