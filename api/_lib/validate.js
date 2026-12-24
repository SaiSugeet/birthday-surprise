// Validation for wish content. User text is always stored as plain text and
// rendered with textContent on the client — never as HTML.

export const LIMITS = {
  name: 40,
  greeting: 120,
  letter: 3000,
  finalMessage: 300,
  caption: 80,
  candleMin: 1,
  candleMax: 30,
};

export const RELATIONSHIPS = ["friend", "family", "partner"];

function str(v) { return typeof v === "string" ? v : ""; }

// Clean a photo list to only { path, caption, w, h, type }.
function cleanPhotos(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && typeof p.path === "string" && p.path.length)
    .map((p) => ({
      path: p.path,
      caption: str(p.caption).slice(0, LIMITS.caption),
      w: Number.isFinite(p.w) ? p.w : undefined,
      h: Number.isFinite(p.h) ? p.h : undefined,
      type: typeof p.type === "string" ? p.type : undefined,
    }));
}

// Normalise incoming fields into a safe object + list of problems.
export function normalizeWish(input, { requireCode }) {
  const errors = [];
  const out = {};

  out.recipient_name = str(input.name).trim().slice(0, LIMITS.name);
  if (!out.recipient_name) errors.push("Please add the birthday person's name.");

  out.relationship = str(input.relationship).trim();
  if (!RELATIONSHIPS.includes(out.relationship))
    errors.push("Please choose a relationship.");

  out.greeting = str(input.greeting).trim().slice(0, LIMITS.greeting);
  out.letter = str(input.letter).replace(/\r\n/g, "\n").slice(0, LIMITS.letter);
  if (!out.letter.trim()) errors.push("Please write a letter message.");
  out.final_message = str(input.finalMessage).replace(/\r\n/g, "\n").slice(0, LIMITS.finalMessage);

  let candles = parseInt(input.candleCount, 10);
  if (!Number.isFinite(candles)) candles = 5;
  candles = Math.min(LIMITS.candleMax, Math.max(LIMITS.candleMin, candles));
  out.candle_count = candles;

  // Code: exactly 4 digits. On edit it may be blank (keep the old one).
  const code = str(input.code).trim();
  if (requireCode) {
    if (!/^\d{4}$/.test(code)) errors.push("The secret code must be exactly 4 digits.");
    out._code = code;
  } else if (code) {
    if (!/^\d{4}$/.test(code)) errors.push("The secret code must be exactly 4 digits.");
    else out._code = code;
  }

  // Photos
  const hero = input.hero && input.hero.path
    ? { path: input.hero.path, w: input.hero.w, h: input.hero.h, type: input.hero.type }
    : null;
  out.hero_photo = hero;
  out.moments = cleanPhotos(input.moments);
  out.album = cleanPhotos(input.album);

  if (!hero) errors.push("Please add exactly one first-screen photo.");
  if (out.moments.length < 1) errors.push("Please add at least one moments photo.");
  if (out.album.length < 1) errors.push("Please add at least one album photo.");

  return { out, errors };
}

// A readable set of labels that shift slightly by relationship.
export function labelsFor(relationship) {
  const base = {
    albumTitle: "Our Little Album",
    albumEyebrow: "turn the pages of us",
    momentsTitle: "Moments With You",
    finalSign: "with love",
  };
  if (relationship === "family") {
    base.albumEyebrow = "turn the pages of us";
  }
  return base;
}
