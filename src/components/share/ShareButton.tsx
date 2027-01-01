"use client";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { Share2 } from "lucide-react";
import { playClick } from "@/lib/sound";
import type { Card } from "./card";
import "./share-button.css";

const ShareSheet = dynamic(() => import("./ShareSheet"), { ssr: false });
/** Opens the card for whatever it is next to. The card is only put together once somebody asks for it. */
export default function ShareButton({ card, children, className = "" }: { card: () => Card | Promise<Card>; children: ReactNode; className?: string }) {
  const [on, setOn] = useState<Card | null>(null);
  return <><button type="button" className={`sb ${className}`} onClick={() => { playClick(); void Promise.resolve(card()).then(setOn); }}><Share2 size={17} aria-hidden="true" /> {children}</button>{on && <ShareSheet card={on} onClose={() => setOn(null)} />}</>;
}
