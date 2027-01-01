"use client";
import Link from "next/link";
import { playClick } from "@/lib/sound";
import "../hall/hall-link.css";
import "./watch-link.css";

/** The way to the stands, from the lobby. */
export default function WatchLink() { return <Link href="/watch" onClick={playClick} className="hl is-watch"><span><b>LIVE BATTLES</b><small>Watch ranked battles as they happen</small></span></Link>; }
