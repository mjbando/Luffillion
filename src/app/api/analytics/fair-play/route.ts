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
/** Each part of the inbox stands alone, so one that fails never hides the others. */
const messages = () => readChampionMessages().catch((e) => { console.error("Champion messages unavailable:", e); return []; });
const refuse = (e: unknown) => { if (!(e instanceof RequestProblem)) console.error("Inbox unavailable:", e); return failure(e); };
export async function GET(req: NextRequest) {
  try { await onlyLuffy(req); const [desk, mail] = await Promise.all([readFairPlayDesk(req.nextUrl.searchParams.get("fresh") === "1"), messages()]); return privateJson({ ...desk, messages: mail }); } catch (error) { return refuse(error); }
}
export async function POST(req: NextRequest) {
  try { await onlyLuffy(req); const body = await readMutation(req, 1024); if (body.action === "messageDone") { await finishChampionMessage(body.id); return privateJson({ ...(await readFairPlayDesk(false)), messages: await messages() }); } return privateJson({ ...(await fairPlayAction(body.action, body.id)), messages: await messages() }); } catch (error) { return refuse(error); }
}
