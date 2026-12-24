// POST /api/wishes/:id/unlock  { code }  ->  full surprise OR wrong/locked
// Counting + locking happens atomically inside the DB function.
import { db, signPhotos, signedDownload } from "../../_lib/supabase.js";
import { labelsFor } from "../../_lib/validate.js";
import { readJson, sendJson, bad, methodNot, serverError, hashCode } from "../../_lib/util.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNot(res, ["POST"]);
  const id = req.query.id;
  const { code } = await readJson(req);

  if (!/^\d{4}$/.test(String(code || ""))) return bad(res, "Enter the 4-digit code.");

  const attempt = await db().rpc("attempt_unlock", {
    p_id: id, p_code_hash: hashCode(id, String(code)),
  });
  if (attempt.error) return serverError(res);

  const r = attempt.data;
  if (r.status === "notfound") return sendJson(res, 404, { status: "notfound" });
  if (r.status === "locked")
    return sendJson(res, 423, { status: "locked", lockedUntil: r.locked_until });
  if (r.status === "wrong")
    return sendJson(res, 401, { status: "wrong", remaining: r.remaining });

  // Correct code — fetch and sign everything.
  const { data, error } = await db()
    .from("wishes")
    .select("recipient_name, relationship, greeting, letter, final_message, candle_count, hero_photo, moments, album")
    .eq("id", id)
    .single();
  if (error || !data) return serverError(res);

  const labels = labelsFor(data.relationship);
  return sendJson(res, 200, {
    status: "ok",
    wish: {
      name: data.recipient_name,
      relationship: data.relationship,
      greeting: data.greeting,
      letter: data.letter,
      finalMessage: data.final_message,
      candleCount: data.candle_count,
      hero: data.hero_photo?.path ? await signedDownload(data.hero_photo.path) : null,
      moments: await signPhotos(data.moments),
      album: await signPhotos(data.album),
      labels,
    },
  });
}
