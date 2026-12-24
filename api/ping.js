// GET /api/ping — a daily Vercel cron hits this so the free Supabase project
// doesn't pause from inactivity. Does one tiny query. Protected by CRON_SECRET.
import { db } from "./_lib/supabase.js";
import { sendJson, env } from "./_lib/util.js";

export default async function handler(req, res) {
  const expected = env("CRON_SECRET");
  const auth = req.headers["authorization"] || "";
  if (auth !== "Bearer " + expected) return sendJson(res, 401, { error: "unauthorized" });

  const { error } = await db().from("wishes").select("id", { head: true, count: "exact" }).limit(1);
  if (error) return sendJson(res, 500, { ok: false });
  return sendJson(res, 200, { ok: true, at: new Date().toISOString() });
}
