"use client";

import { createContext } from "react";
import type { RunnerSprite } from "@/components/pixel/kit";

/** Null in the game. Only isolated development harnesses provide draft portraits. */
export type Season2ArtReview = "emet" | { kind: "beast-study"; sprite: RunnerSprite } | { kind: "beast-image-study"; src: string } | null;
export const Season2ArtReviewContext = createContext<Season2ArtReview>(null);
