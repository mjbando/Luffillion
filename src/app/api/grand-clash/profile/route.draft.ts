// DRAFT ONLY: intentionally not a Next.js route. See docs/grand-clash-development.md.
import { NextRequest } from "next/server";
import { currentCaptain, ensureGuest, guestId, privateJson, readMutation } from "@/lib/account-server";
import { equipGrandClashTitle, loadGrandClashProfile } from "@/grand-clash/progression/progression-server";

export const dynamic = "force-dynamic";

async function ownerKey(req: NextRequest): Promise<{ key: string; name: string }> {
  const captain = await currentCaptain(req);
  if (captain) return { key: `account:${captain.id}`, name: captain.username };
  const g = guestId(req) || "guest-local";
  return { key: `guest:${g}`, name: "Captain" };
}

export async function GET(req: NextRequest) {
  const { key, name } = await ownerKey(req);
  const profile = await loadGrandClashProfile(key, name);
  const res = privateJson({ profile });
  ensureGuest(req, res);
  return res;
}

export async function POST(req: NextRequest) {
  const body = await readMutation(req, 4096);
  if (body.action === "equip-title") {
    const { key } = await ownerKey(req);
    const profile = await equipGrandClashTitle(key, String(body.title || ""));
    return privateJson({ profile });
  }
  return privateJson({ error: "Unknown action." }, 400);
}
