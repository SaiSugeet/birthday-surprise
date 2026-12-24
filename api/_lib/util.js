// Shared server helpers. Files under /api/_lib are not routes (underscore).
import crypto from "node:crypto";

// ---- required environment -------------------------------------------------
export function env(name) {
  const v = process.env[name];
  if (!v) throw new Error("Missing environment variable: " + name);
  return v;
}

// ---- JSON responses -------------------------------------------------------
export function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}
export const ok = (res, body) => sendJson(res, 200, body || { ok: true });
export const bad = (res, msg) => sendJson(res, 400, { error: msg || "Bad request" });
export const notFound = (res) => sendJson(res, 404, { error: "not_found" });
export const serverError = (res, msg) =>
  sendJson(res, 500, { error: msg || "Something went wrong. Please try again in a moment." });

// ---- read a JSON body (Vercel usually parses, but be safe) ----------------
export async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.length) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { return {}; }
}

// ---- client IP (for rate limiting) ----------------------------------------
export function clientIp(req) {
  const xf = req.headers["x-forwarded-for"];
  if (xf) return String(xf).split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

// ---- HMAC helpers ---------------------------------------------------------
export function hmac(data) {
  return crypto.createHmac("sha256", env("SESSION_SECRET")).update(data).digest("hex");
}
export const hashCode = (id, code) => hmac("code:" + id + ":" + code);
export const hashEditKey = (id, key) => hmac("edit:" + id + ":" + key);

// Constant-time string compare
export function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

// ---- id / key generation --------------------------------------------------
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no look-alikes
export function makeId(len = 12) {
  const bytes = crypto.randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return s;
}
export const makeEditKey = () => crypto.randomBytes(24).toString("hex"); // 48 chars

// ---- creator session token (short-lived, signed) --------------------------
export function signCreatorToken(ttlSeconds = 1800) {
  const payload = { exp: Date.now() + ttlSeconds * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = hmac("token:" + body);
  return body + "." + sig;
}
export function verifyCreatorToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const [body, sig] = token.split(".");
  if (!safeEqual(sig, hmac("token:" + body))) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return payload.exp && payload.exp > Date.now();
  } catch { return false; }
}

// ---- method guard ---------------------------------------------------------
export function methodNot(res, allowed) {
  res.setHeader("Allow", allowed.join(", "));
  sendJson(res, 405, { error: "method_not_allowed" });
}
