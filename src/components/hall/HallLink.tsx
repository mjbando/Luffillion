"use client";
import Link from "next/link";
import { playClick } from "@/lib/sound";
import "./hall-link.css";

/** The way into the Hall of Champions: a strip of the hall itself. */
export default function HallLink() { return <Link href="/champions" onClick={playClick} className="hl"><span><b>HALL OF CHAMPIONS</b><small>Every tournament&apos;s top 3</small></span></Link>; }
