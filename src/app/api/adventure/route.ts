import { NextRequest } from "next/server";
import { currentCaptain, ensureGuest, failure, privateJson, readMutation, RequestProblem, SESSION } from "@/lib/account-server";
import { adventureAction, readAdventure } from "@/lib/adventure-server";
import { equippedCharacterFor } from "@/lib/crew-server";
import { loadBattlePassState } from "@/lib/battle-pass-server";

export const dynamic="force-dynamic";
export async function GET(req: NextRequest) {
  try {
    const hasSessionCookie = Boolean(req.cookies.get(SESSION)?.value);
    let captain = null;
    try {
      captain = await currentCaptain(req);
    } catch (err) {
      if (hasSessionCookie) throw err;
      captain = null;
    }
    let result;
    let equippedCharacter: Awaited<ReturnType<typeof equippedCharacterFor>> = "luffy";
    let hintTokens = 0;
    try {
      const attemptParam = req.nextUrl.searchParams.get("attempt");
      if (captain) {
        [result, equippedCharacter, hintTokens] = await Promise.all([
          readAdventure(captain.id, attemptParam),
          equippedCharacterFor(captain.id),
          loadBattlePassState(captain.id).then((s) => s.hintTokens),
        ]);
      } else {
        result = await readAdventure(null, attemptParam);
      }
    } catch (err) {
      if (hasSessionCookie) throw err;
      captain = null;
      result = await readAdventure(null, null);
    }
    const res = privateJson({ ...result, captain, equippedCharacter, hintTokens, serverNow: Date.now() });
    ensureGuest(req, res);
    return res;
  } catch (error) { return failure(error); }
}
export async function POST(req: NextRequest) {
  try {
    const captain=await currentCaptain(req);
    if (!captain) throw new RequestProblem(401,"Sign in to save your Adventure progress and unlock islands.");
    const body=await readMutation(req,4096);
    if (body.accountId!==captain.id) throw new RequestProblem(409,"Your account changed. Reload before continuing.");
    const [result, passState] = await Promise.all([
      adventureAction(captain.id,body),
      loadBattlePassState(captain.id),
    ]);
    return privateJson({...result,captain,equippedCharacter:await equippedCharacterFor(captain.id),hintTokens:passState.hintTokens,serverNow:Date.now()});
  } catch(error){return failure(error);}
}
