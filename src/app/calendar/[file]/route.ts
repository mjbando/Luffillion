import { NextRequest } from "next/server";
import { COLOSSEUM_NAME, COLOSSEUM_SCHEDULED_END_ISO, COLOSSEUM_SCHEDULED_FINALS_ISO, COLOSSEUM_SCHEDULED_START_ISO } from "@/lib/colosseum";

const at = (iso: string) => iso.replace(/[-:]|\.\d+/g, ""), safe = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
const event = (o: { id: string; start: string; end: string; title: string; note: string; early: string; rule?: string }) => ["BEGIN:VEVENT", `UID:${o.id}@luffillion.com`, `DTSTAMP:${at(new Date().toISOString())}`, `DTSTART:${o.start}`, `DTEND:${o.end}`, ...(o.rule ? [`RRULE:${o.rule}`] : []), `SUMMARY:${safe(o.title)}`, `DESCRIPTION:${safe(o.note)}`, "URL:https://luffillion.com", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe(o.title)}`, `TRIGGER:${o.early}`, "END:VALARM", "END:VEVENT"];
/** A calendar entry with an alarm, for phones and browsers that can't take reminders from a website. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params; let L: string[] | null = null;
  if (file === "corrida.ics") L = [...event({ id: "corrida-blocks", start: at(COLOSSEUM_SCHEDULED_START_ISO), end: at(COLOSSEUM_SCHEDULED_FINALS_ISO), title: `Luffillion: ${COLOSSEUM_NAME}, the blocks`, note: "Draw your block and finish in its top 25. https://luffillion.com/ranked", early: "-PT1H" }), ...event({ id: "corrida-finals", start: at(COLOSSEUM_SCHEDULED_FINALS_ISO), end: at(COLOSSEUM_SCHEDULED_END_ISO), title: `Luffillion: ${COLOSSEUM_NAME}, the finals`, note: "The final 100 fight for the crown. https://luffillion.com/ranked", early: "PT0S" })];
  if (file === "voyage.ics") { const h = Number(req.nextUrl.searchParams.get("h") ?? 18), d = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10).replace(/-/g, ""); if (!Number.isInteger(h) || h < 0 || h > 23) return new Response("Bad hour", { status: 400 }); const p = String(h).padStart(2, "0"); L = event({ id: "daily-voyage", start: `${d}T${p}0000`, end: `${d}T${p}1000`, title: "Luffillion: today's voyage", note: "Seven new questions every day. https://luffillion.com", early: "PT0S", rule: "FREQ=DAILY" }); }
  if (!L) return new Response("Not found", { status: 404 });
  return new Response(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Luffillion//Reminders//EN", "CALSCALE:GREGORIAN", ...L, "END:VCALENDAR", ""].join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="luffillion-${file}"`, "Cache-Control": "public, max-age=300" } });
}
