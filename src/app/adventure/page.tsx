import type { Metadata } from "next";
import LostVoyage from "@/components/adventure/LostVoyage";

export const metadata: Metadata = { title: "The Lost Voyage · Luffillion", description: "Sixty levels through twenty places of One Piece, from Foosha Village to the Ancient Kingdom. Answer to win, find ten relics, and sail again on a harder voyage." };
export default function AdventurePage() { return <LostVoyage />; }
