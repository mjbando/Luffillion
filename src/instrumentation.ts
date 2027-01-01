/** Runs once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_TREASURE_UPDATE !== "on" || process.env.REMINDERS === "off" || !process.env.DATABASE_URL) return;
  const { startReminders } = await import("./lib/reminders-server"); startReminders();
}
