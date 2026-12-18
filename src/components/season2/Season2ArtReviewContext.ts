"use client";

import { createContext } from "react";

/** Null in the game. The isolated development harness may substitute one portrait for review. */
export const Season2ArtReviewContext = createContext<"emet" | null>(null);
