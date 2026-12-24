// POST /api/wishes   (creator token required)
// Creates a draft wish, assigns photo paths, returns signed upload URLs.
import { db, signedUpload } from "../_lib/supabase.js";
import { normalizeWish } from "../_lib/validate.js";
import {
  readJson, sendJson, ok, bad, methodNot, serverError,
  verifyCreatorToken, makeId, makeEditKey, hashCode, hashEditKey,
} from "../_lib/util.js";

const MAX_PER_LIST = 100; // generous safety cap (free storage is limited)

function extFor(type, fallback) {
  if (type === "image/png") return "png";
  if (type === "image/jpeg") return "jpg";
  return fallback === "png" ? "png" : "jpg";
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNot(res, ["POST"]);

  const auth = req.headers["authorization"] || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!verifyCreatorToken(token))
    return sendJson(res, 401, { error: "unauthorized", message: "Please sign in again." });

  const body = await readJson(req);

  if ((body.moments?.length || 0) > MAX_PER_LIST || (body.album?.length || 0) > MAX_PER_LIST)
    return bad(res, "That's a lot of photos — please keep each section under " + MAX_PER_LIST + ".");

  const id = makeId(12);

  // Assign a storage path to each requested photo.
  const hero = body.hero
    ? { path: `${id}/hero.${extFor(body.hero.type, body.hero.ext)}`, w: body.hero.w, h: body.hero.h, type: body.hero.type }
    : null;
  const moments = (body.moments || []).map((m, i) => ({
    path: `${id}/m/${i}-${makeId(6)}.${extFor(m.type, m.ext)}`,
    caption: m.caption || "", w: m.w, h: m.h, type: m.type,
  }));
  const album = (body.album || []).map((a, i) => ({
    path: `${id}/a/${i}-${makeId(6)}.${extFor(a.type, a.ext)}`,
    caption: a.caption || "", w: a.w, h: a.h, type: a.type,
  }));

  // Validate the text + that photo slots are present.
  const { out, errors } = normalizeWish(
    { ...body, hero, moments, album },
    { requireCode: true }
  );
  if (errors.length) return sendJson(res, 422, { error: "invalid", problems: errors });

  const editKey = makeEditKey();

  const row = {
    id,
    status: "draft",
    recipient_name: out.recipient_name,
    relationship: out.relationship,
    code_hash: hashCode(id, out._code),
    edit_key_hash: hashEditKey(id, editKey),
    letter: out.letter,
    greeting: out.greeting,
    final_message: out.final_message,
    candle_count: out.candle_count,
    hero_photo: hero,
    moments,
    album,
  };

  const ins = await db().from("wishes").insert(row);
  if (ins.error) return serverError(res);

  // Signed upload URLs for the browser to PUT each processed photo to.
  try {
    const uploads = { hero: null, moments: [], album: [] };
    if (hero) uploads.hero = await signedUpload(hero.path);
    for (const m of moments) uploads.moments.push(await signedUpload(m.path));
    for (const a of album) uploads.album.push(await signedUpload(a.path));

    return ok(res, {
      id,
      editKey,
      shareUrl: `/w/${id}`,
      editUrl: `/edit/${id}#${editKey}`,
      uploads,
    });
  } catch (e) {
    return serverError(res, "Could not prepare the photo upload. Please try again.");
  }
}
