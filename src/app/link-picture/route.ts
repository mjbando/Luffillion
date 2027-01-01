import { readFile } from "node:fs/promises";
import path from "node:path";
import { linkPicture } from "@/lib/colosseum";

export const dynamic = "force-dynamic";
/** The picture chat apps show next to a link to the game. It follows the tournament by itself, so nobody is ever shown an old date. */
export async function GET() {
  const pic = await readFile(path.join(process.cwd(), "public/art/share", `${linkPicture(Date.now())}.jpg`));
  return new Response(new Uint8Array(pic), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=600" } });
}
