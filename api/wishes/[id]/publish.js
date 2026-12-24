// POST /api/wishes/:id/publish   (X-Edit-Key header)
// Final check that everything required is present and the photos uploaded,
// then make the wish live.
import { db, BUCKET } from "../../_lib/supabase.js";
import { RELATIONSHIPS } from "../../_lib/validate.js";
import { sendJson, ok, methodNot, serverError, hashEditKey, safeEqual } from "../../_lib/util.js";

// Build a set of object names present under a folder prefix.
async function namesUnder(prefix) {
  const { data, error } = await db().storage.from(BUCKET).list(prefix, { limit: 1000 });
  if (error || !data) return new Set();
  return new Set(data.map((o) => o.name));
}
function tail(path) { const i = path.lastIndexOf("/"); return i >= 0 ? path.slice(i + 1) : path; }

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNot(res, ["POST"]);
  const id = req.query.id;
  const editKey = req.headers["x-edit-key"] || "";

  const { data: w, error } = await db().from("wishes").select("*").eq("id", id).maybeSingle();
  if (error) return serverError(res);
  if (!w) return sendJson(res, 404, { error: "not_found" });
  if (!safeEqual(hashEditKey(id, String(editKey)), w.edit_key_hash))
    return sendJson(res, 403, { error: "forbidden" });

  // Content completeness
  const problems = [];
  if (!w.recipient_name?.trim()) problems.push("The name is missing.");
  if (!RELATIONSHIPS.includes(w.relationship)) problems.push("The relationship is missing.");
  if (!w.letter?.trim()) problems.push("The letter is missing.");
  if (!(w.candle_count >= 1 && w.candle_count <= 30)) problems.push("The candle count is out of range.");
  if (!w.hero_photo?.path) problems.push("The first-screen photo is missing.");
  if (!Array.isArray(w.moments) || w.moments.length < 1) problems.push("Add at least one moments photo.");
  if (!Array.isArray(w.album) || w.album.length < 1) problems.push("Add at least one album photo.");

  // Files actually uploaded?
  const rootNames = await namesUnder(id);
  const mNames = await namesUnder(`${id}/m`);
  const aNames = await namesUnder(`${id}/a`);
  const missing = [];
  if (w.hero_photo?.path && !rootNames.has(tail(w.hero_photo.path))) missing.push("first-screen photo");
  for (const m of w.moments || []) if (!mNames.has(tail(m.path))) missing.push("a moments photo");
  for (const a of w.album || []) if (!aNames.has(tail(a.path))) missing.push("an album photo");
  if (missing.length) problems.push("Some photos didn't finish uploading (" + missing.slice(0, 3).join(", ") + "). Please retry.");

  if (problems.length) return sendJson(res, 422, { error: "incomplete", problems });

  const upd = await db().from("wishes").update({ status: "published" }).eq("id", id);
  if (upd.error) return serverError(res);

  return ok(res, { status: "published", shareUrl: `/w/${id}`, editUrl: `/edit/${id}#${editKey}` });
}
