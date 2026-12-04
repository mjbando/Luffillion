import { NextRequest, NextResponse } from "next/server";
import { currentCaptain } from "@/lib/account-server";
import { capturePayPalBattlePassOrder } from "@/lib/battle-pass-server";

export const dynamic = "force-dynamic";

function resolvePublicOrigin(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || req.nextUrl.protocol.replace(":", "") || "https";
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || req.headers.get("host") || req.nextUrl.host;
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const origin = resolvePublicOrigin(req);
  const rawFrom = req.nextUrl.searchParams.get("from") || "/";
  const safeFrom = rawFrom.startsWith("/ranked") ? "/ranked" : rawFrom.startsWith("/adventure") ? "/adventure" : "/";
  const token = req.nextUrl.searchParams.get("token") || "";

  if (!token) {
    return NextResponse.redirect(`${origin}${safeFrom}?bp=error`);
  }

  try {
    const captain = await currentCaptain(req);
    await capturePayPalBattlePassOrder(token, captain?.id ?? null);
    return NextResponse.redirect(`${origin}${safeFrom}?bp=unlocked`);
  } catch (err) {
    console.error("PayPal Battle Pass capture failed:", err);
    return NextResponse.redirect(`${origin}${safeFrom}?bp=error`);
  }
}
