import { failure, privateJson } from "@/lib/account-server";
import { readHall } from "@/lib/colosseum-server";

export const dynamic = "force-dynamic";
export async function GET() { try { return privateJson({ rooms: await readHall() }); } catch (err) { return failure(err); } }
