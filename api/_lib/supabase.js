// Server-side Supabase client using the SECRET (service) key.
// This key bypasses Row-Level Security, so it must only ever run on the
// server. RLS has no public policies, so nothing else can read the data.
import { createClient } from "@supabase/supabase-js";
import { env } from "./util.js";

let client = null;
export function db() {
  if (!client) {
    client = createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export const BUCKET = "wish-photos";

// A signed URL the browser can PUT one photo to (expires quickly).
export async function signedUpload(path) {
  const { data, error } = await db().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error) throw error;
  return data; // { signedUrl, token, path }
}

// A signed URL to view a photo (default ~4 hours).
export async function signedDownload(path, expires = 4 * 3600) {
  if (!path) return null;
  const { data, error } = await db().storage.from(BUCKET).createSignedUrl(path, expires);
  if (error) return null;
  return data.signedUrl;
}

// Sign many photo records ({ path, caption, ... }) for the viewer.
// All paths are signed in one batched request (not one round-trip each),
// so a wish with many album photos unlocks quickly.
export async function signPhotos(list, expires = 4 * 3600) {
  if (!Array.isArray(list)) return [];
  const items = list.filter((p) => p && p.path);
  if (!items.length) return [];
  const { data, error } = await db()
    .storage.from(BUCKET)
    .createSignedUrls(items.map((p) => p.path), expires);
  // createSignedUrls returns results in the same order as the input paths.
  return items.map((p, i) => {
    const signed = !error && data && data[i] && !data[i].error ? data[i].signedUrl : null;
    return { url: signed, caption: p.caption || "", w: p.w, h: p.h };
  });
}

// Does an object exist in the bucket?
export async function objectExists(path) {
  if (!path) return false;
  const slash = path.lastIndexOf("/");
  const dir = slash >= 0 ? path.slice(0, slash) : "";
  const name = slash >= 0 ? path.slice(slash + 1) : path;
  const { data, error } = await db().storage.from(BUCKET).list(dir, { search: name, limit: 100 });
  if (error || !data) return false;
  return data.some((o) => o.name === name);
}

// Remove a set of objects (used when editing removes photos).
export async function removeObjects(paths) {
  const clean = (paths || []).filter(Boolean);
  if (!clean.length) return;
  await db().storage.from(BUCKET).remove(clean);
}
