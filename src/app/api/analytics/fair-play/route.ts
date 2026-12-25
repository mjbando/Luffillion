import { NextRequest } from "next/server";
import { currentCaptain, failure, privateJson, readMutation, RequestProblem } from "@/lib/account-server";
import { isCodeCreator } from "@/lib/codes-server";
import { fairPlayAction, readFairPlayDesk } from "@/lib/fair-play-server";
import { finishChampionMessage, readChampionMessages } from "@/lib/season-prize-server";

export const dynamic = "force-dynamic";

async function onlyLuffy(req: NextRequest) {
  const captain = await currentCaptain(req);
  if (!captain || !(await isCodeCreator(captain.id))) throw new RequestProblem(403, "Only captain luffy can open this.");
}
export async function GET(req: NextRequest) {
  try { await onlyLuffy(req); return privateJson({ ...(await readFairPlayDesk(req.nextUrl.searchParams.get("fresh") === "1")), messages: await readChampionMessages() }); } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try { await onlyLuffy(req); const body = await readMutation(req, 1024); if (body.action === "messageDone") { await finishChampionMessage(body.id); return privateJson({ ...(await readFairPlayDesk(false)), messages: await readChampionMessages() }); } return privateJson({ ...(await fairPlayAction(body.action, body.id)), messages: await readChampionMessages() }); } catch (error) { return failure(error); }
}
