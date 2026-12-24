// GET  /api/wishes/:id/edit   (X-Edit-Key)  -> current content to prefill
// PUT  /api/wishes/:id/edit   (X-Edit-Key)  -> save changes
//   - blank code keeps the old code
//   - photos removed in the editor are deleted from storage
//   - new photos get signed upload URLs returned (upload, then call /publish)
import { db, signedUpload, signPhotos, signedDownload, removeObjects } from "../../_lib/supabase.js";
import { normalizeWish } from "../../_lib/validate.js";
import {
  readJson, sendJson, ok, methodNot, serverError,
  hashEditKey, hashCode, safeEqual, makeId,
} from "../../_lib/util.js";

function extFor(type, fallback) {
  if (type === "image/png") return "png";
  if (type === "image/jpeg") return "jpg";
  return fallback === "png" ? "png" : "jpg";
}
async function loadAuthed(id, editKey) {
  const { data: w, error } = await db().from("wishes").select("*").eq("id", id).maybeSingle();
  if (error) return { err: "server" };
  if (!w) return { err: "not_found" };
  if (!safeEqual(hashEditKey(id, String(editKey)), w.edit_key_hash)) return { err: "forbidden" };
  return { w };
}

export default async function handler(req, res) {
  const id = req.query.id;
  const editKey = req.headers["x-edit-key"] || "";

  if (req.method === "GET") {
    const { w, err } = await loadAuthed(id, editKey);
    if (err) return sendJson(res, err === "forbidden" ? 403 : err === "not_found" ? 404 : 500, { error: err });
    return sendJson(res, 200, {
      name: w.recipient_name,
      relationship: w.relationship,
      greeting: w.greeting,
      letter: w.letter,
      finalMessage: w.final_message,
      candleCount: w.candle_count,
      status: w.status,
      hero: w.hero_photo
        ? { path: w.hero_photo.path, url: await signedDownload(w.hero_photo.path) }
        : null,
      moments: await withPaths(w.moments),
      album: await withPaths(w.album),
      shareUrl: `/w/${id}`,
    });
  }

  if (req.method === "PUT") {
    const { w, err } = await loadAuthed(id, editKey);
    if (err) return sendJson(res, err === "forbidden" ? 403 : err === "not_found" ? 404 : 500, { error: err });
    const body = await readJson(req);

    // Assign paths: keep existing (has .path), create new ones otherwise.
    const uploads = { hero: null, moments: [], album: [] };

    const hero = assignHero(id, body.hero, uploads);
    const moments = assignList(id, "m", body.moments, uploads.moments);
    const album = assignList(id, "a", body.album, uploads.album);

    const { out, errors } = normalizeWish({ ...body, hero, moments, album }, { requireCode: false });
    if (errors.length) return sendJson(res, 422, { error: "invalid", problems: errors });

    // Figure out which old objects are no longer referenced -> delete them.
    const keep = new Set();
    if (hero?.path) keep.add(hero.path);
    moments.forEach((m) => keep.add(m.path));
    album.forEach((a) => keep.add(a.path));
    const oldPaths = [];
    if (w.hero_photo?.path) oldPaths.push(w.hero_photo.path);
    (w.moments || []).forEach((m) => oldPaths.push(m.path));
    (w.album || []).forEach((a) => oldPaths.push(a.path));
    const toRemove = oldPaths.filter((p) => !keep.has(p));

    const patch = {
      recipient_name: out.recipient_name,
      relationship: out.relationship,
      greeting: out.greeting,
      letter: out.letter,
      final_message: out.final_message,
      candle_count: out.candle_count,
      hero_photo: hero,
      moments,
      album,
    };
    if (out._code) patch.code_hash = hashCode(id, out._code); // blank keeps old

    const upd = await db().from("wishes").update(patch).eq("id", id);
    if (upd.error) return serverError(res);

    // Create signed upload URLs for the new photos (after row is saved).
    try {
      if (uploads.hero) uploads.hero = await signedUpload(uploads.hero);
      uploads.moments = await Promise.all(uploads.moments.map((p) => signedUpload(p)));
      uploads.album = await Promise.all(uploads.album.map((p) => signedUpload(p)));
    } catch {
      return serverError(res, "Could not prepare the photo upload. Please try again.");
    }

    if (toRemove.length) await removeObjects(toRemove);
    return ok(res, { saved: true, uploads, shareUrl: `/w/${id}` });
  }

  return methodNot(res, ["GET", "PUT"]);
}

async function withPaths(list) {
  const signed = await signPhotos(list || []);
  return (list || []).map((p, i) => ({ path: p.path, caption: p.caption || "", url: signed[i]?.url || null }));
}
function extOf(item) { return extFor(item.type, item.ext); }

function assignHero(id, item, uploads) {
  if (!item) return null;
  if (item.path) return { path: item.path, w: item.w, h: item.h, type: item.type };
  const path = `${id}/hero-${makeId(6)}.${extOf(item)}`;
  uploads.hero = path;
  return { path, w: item.w, h: item.h, type: item.type };
}
function assignList(id, folder, list, uploadPaths) {
  return (list || []).map((item, i) => {
    if (item.path) return { path: item.path, caption: item.caption || "", w: item.w, h: item.h, type: item.type };
    const path = `${id}/${folder}/${i}-${makeId(6)}.${extOf(item)}`;
    uploadPaths.push(path);
    return { path, caption: item.caption || "", w: item.w, h: item.h, type: item.type };
  });
}
