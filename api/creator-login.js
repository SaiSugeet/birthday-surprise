// POST /api/creator-login  { password }  ->  { token }
// Checks the creator password with IP rate-limiting. Never reveals whether
// the password was close; just right or wrong (or "wait").
import { db } from "./_lib/supabase.js";
import {
  readJson, clientIp, sendJson, ok, methodNot, env, safeEqual, signCreatorToken,
} from "./_lib/util.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNot(res, ["POST"]);

  const ip = clientIp(req);
  const key = "creator:" + ip;

  // Already locked out?
  const gate = await db().rpc("check_rate_limit", {
    p_key: key, p_max: 8, p_window_secs: 600, p_lock_secs: 900,
  });
  if (gate.error) return sendJson(res, 500, { error: "server" });
  if (gate.data?.status === "locked") {
    return sendJson(res, 429, { error: "locked", message: "Too many tries. Please wait 15 minutes." });
  }

  const { password } = await readJson(req);
  const expected = env("CREATOR_PASSWORD");

  if (typeof password === "string" && safeEqual(password, expected)) {
    return ok(res, { token: signCreatorToken(1800) }); // valid 30 minutes
  }

  // Wrong — count it, maybe lock.
  const reg = await db().rpc("register_failed_attempt", {
    p_key: key, p_max: 8, p_lock_secs: 900,
  });
  if (reg.data?.status === "locked") {
    return sendJson(res, 429, { error: "locked", message: "Too many tries. Please wait 15 minutes." });
  }
  return sendJson(res, 401, { error: "wrong", message: "That password doesn't match. Try again." });
}
