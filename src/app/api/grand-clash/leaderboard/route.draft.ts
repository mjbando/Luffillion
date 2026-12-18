// DRAFT ONLY: intentionally not a Next.js route. See docs/grand-clash-development.md.
import { NextRequest } from "next/server";
import { getGrandClashLeaderboard } from "@/grand-clash/progression/progression-server";
import { privateJson } from "@/lib/account-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limit = Math.max(1, Math.min(100, Number(req.nextUrl.searchParams.get("limit") || 25)));
  const entries = await getGrandClashLeaderboard(limit);
  return privateJson({ entries });
}
