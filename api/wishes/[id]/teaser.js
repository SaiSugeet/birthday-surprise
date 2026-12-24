// GET /api/wishes/:id/teaser  ->  { name, hero }  (published only)
// The locked screen needs just the name and the first photo.
import { db, signedDownload } from "../../_lib/supabase.js";
import { sendJson, notFound, methodNot, serverError } from "../../_lib/util.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNot(res, ["GET"]);
  const id = req.query.id;

  const { data, error } = await db()
    .from("wishes")
    .select("recipient_name, relationship, hero_photo, status")
    .eq("id", id)
    .maybeSingle();

  if (error) return serverError(res);
  if (!data || data.status !== "published") return notFound(res);

  const hero = data.hero_photo?.path ? await signedDownload(data.hero_photo.path) : null;
  return sendJson(res, 200, {
    name: data.recipient_name,
    relationship: data.relationship,
    hero,
  });
}
