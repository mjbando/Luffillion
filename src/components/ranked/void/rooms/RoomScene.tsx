"use client";
import { useEffect, useRef } from "react";
import { runScene } from "../../abyss/engine";
import { ROOMS, type RoomId } from "./scenes";

/** The painted, gently moving room behind a ranked window. */
export default function RoomScene({ room, step, scale = 2, fps = 12 }: { room: RoomId; step?: number; scale?: number; fps?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => ref.current ? runScene(ref.current, fps, (w, h) => ROOMS[room](w, h, { step }), () => scale) : undefined, [room, step, scale, fps]);
  return <canvas ref={ref} className="vr-scene" aria-hidden="true" />;
}
