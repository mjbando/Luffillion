import { NextRequest } from "next/server";
import { failure, privateJson } from "@/lib/account-server";
import { handleStripeEvent } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

/** Stripe calls this when somebody has paid. The signature is what proves it, not the address it came from. */
export async function POST(req: NextRequest) {
  try {
    return privateJson(await handleStripeEvent(await req.text(), req.headers.get("stripe-signature")));
  } catch (error) {
    return failure(error);
  }
}
