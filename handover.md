# Handover

Update this after every working session. No secrets or real personal details.

## Status
LIVE. All three phases done, plus a round of fixes after the user's live testing.
- Live site: https://birthday-surprise-sooty-three.vercel.app
- Vercel project: saisugeets-projects/birthday-surprise (GitHub repo connected, auto-deploys on push to main)
- GitHub: https://github.com/SaiSugeet/birthday-surprise (main pushed)

### Round 2 (fixes after live testing) — done & deployed
- Album: photos shown whole (object-fit: contain), never cropped or spilling; arrows + counter below, clear.
- Letter: envelope eases down and fades; the letter slides out as a full sheet IN FRONT, below the heading
  (the flap never covers the heading). Markup restructured into `.letter-area` > `.envelope` + `.letter-sheet`.
- Moments: each card is sized by JS to its photo's shape (~90% photo, thin borders, ~10% caption strip); no crop.
- Final screen: heart beats twice -> bursts -> fixed neat row of lit candles + cherry on top -> message +
  confetti, all automatically. Removed candle tapping, the "tap each flame" text and the "candles left" counter.
  Removed the "number of candles" field from create + edit forms. Old wishes keep working (stored count ignored).
- Make a Wish: party poppers (confetti + streamers) from both sides; a more colourful, better-drawn cake.
- Removed the tap highlight and mouse/touch focus outline everywhere; kept a `:focus-visible` ring for keyboard.
- Favicon: drawn vanilla-cake-with-cherry `public/favicon.svg` linked on every page; `/favicon.ico` rewrites to it.
- Speed (item 7): functions pinned to Mumbai `"regions":["bom1"]` next to Supabase (ap-south-1); instant
  feedback on the 4th digit ("Opening…" + pulsing dots); moment/album photos lazy-load.
  - Measured on production (same path): a DB round trip (`/api/ping`) went from ~1.4s warm / 2.9s cold to
    ~0.3s warm / ~1.5s cold. Opening after the 4th digit: teaser ~0.35s, unlock ~0.4-0.5s warm (was "a few
    seconds"; the two causes were far-away functions, now co-located, and the per-photo signing fixed in round 1).
- Bug found & fixed: in PREVIEW mode `var DATA = null` (declared low in view.js) reset the data that the preview
  boot had already set, so screens 4-7 never built in preview. Declaration moved to the top. The demo page now
  reuses the real viewer in preview mode (seeds sample data), and the duplicate `viewer.js` was removed.
- Tested every item at laptop (1280) and phone (390) with tall/wide/square photos (headless Chrome), in preview
  and against a throwaway live test wish (created and deleted by me). The user's wish `4wnss2jkt38m` was untouched.

Decided during Phase 1: cake is **vanilla with a cherry** (design.md said both; user chose vanilla).
Sample demo uses a fictional "Mia", friend relationship, code 1234.

## Decided
- Plain web pages with GSAP, Vercel, Supabase
- Public repository; `references/` stays local
- Creator password, private edit link, no music
- HD photo copies, no photo limit
- Preview first, deploy after approval

## Done
- `.gitignore` (references/, .env*, .vercel, node_modules/, supabase/.temp/) — created before any git.
- `public/` static preview: demo.html (standalone 7-screen sample). (In Phase 2, index.html became the
  live create form and the old landing/create.html were removed.)
  - CSS: assets/css/base.css (tokens/fonts), viewer.css, create.css.
  - JS: assets/js/viewer.js (keypad, scroll reveals, cake build, polaroid toss, album flip, envelope, heart+candles, confetti), create.js (validation, photo pickers, reorder).
  - Drawn SVG placeholder "photos" in assets/img/ (no real photos).
  - GSAP 3.13.0 + ScrollTrigger via jsDelivr CDN. Respects reduced-motion; no-js fallback reveals content.
  - demo.html?screens=1 opens the whole scroll without the code (review helper only).
- Tested laptop 1280, phone 390x844 and 360x640 via headless Chrome; unlock/letter/cake/candles flows verified.

### Phase 2 (backend)
- Supabase project `birthday-surprise` (ref yjqjnygsiqzievljqhfy, region ap-south-1). Free plan.
  - Tables `wishes` + `rate_limits`, RLS on with NO public policies (only the server's secret key reads data).
  - Functions `attempt_unlock` (atomic 5-try / 15-min lockout), `check_rate_limit`, `register_failed_attempt`;
    all SECURITY DEFINER with search_path pinned to ''. Private Storage bucket `wish-photos`.
- Serverless API in `api/` (ESM): creator-login, wishes create/teaser/unlock/publish/edit, ping (cron).
  - Security: HMAC-SHA256 code + edit-key hashes (SESSION_SECRET), timing-safe compares, short-lived creator
    token, signed photo URLs (~4h), edit key in URL fragment via X-Edit-Key header, noindex on share/edit.
- `public/` live pages: index.html (create form), view.html (viewer), edit.html; photo.js (HEIC->JPEG,
  EXIF baked, resize longest side <=2560, metadata stripped), create.js, edit.js, view.js (data-driven viewer).
- Local env in `.env` (gitignored): SUPABASE_URL, SUPABASE_SECRET_KEY, CREATOR_PASSWORD (local test value only),
  auto-generated SESSION_SECRET + CRON_SECRET. User sets the REAL creator password on Vercel in Phase 3.
- Tested on a local Vercel-mimic server with headless Chrome: create -> publish, teaser, wrong code stays
  locked, 5-try lockout (DB-verified), right code unlocks and renders greeting, moments and album photos load,
  edit prefill + save. Wrong creator password -> 401, rate-limit and protected cron verified.
- Photo checks on stored files: large 4000x3000 downscaled to 2560, transparent PNG kept as PNG, JPG/JPEG/
  rotated handled, 30+ album photos, and EXIF/GPS/location metadata confirmed stripped. HEIC path verified by
  code only (no HEIC encoder locally) - test once with a real iPhone photo after deploy.
- Fixed a real performance bug: unlock signed every photo one-by-one (~6s for a big album). Now all photo URLs
  are signed in one batched request (`signPhotos` in `api/_lib/supabase.js`) -> unlock ~0.7s.

### Phase 3 (publish) — done
- Pushed to GitHub; Vercel project `birthday-surprise` linked (GitHub connected). Deployed to production.
- Env vars set in Vercel Production: SUPABASE_URL, SUPABASE_SECRET_KEY, SESSION_SECRET, CRON_SECRET
  (piped from .env, never printed) and CREATOR_PASSWORD (set by the user in their own terminal — the real
  password, not the local test value; not known to anyone else).
- Daily cron registered: `/api/ping` at `0 6 * * *` (keeps the free Supabase project awake).
- Test wishes + photos were deleted first; DB started empty (0 wishes, 0 photos).
- Production verified: homepage is the create form and is PUBLIC (no Vercel login wall); `/api/ping` with the
  correct CRON_SECRET returns 200 (proves prod functions + env + Supabase all wired); wrong creator password
  -> 401 (not a crash); `/w/:id` and `/edit/:id` rewrites work and send `noindex, nofollow`; missing wish -> 404;
  live form renders correctly on laptop (1280) and phone (390). Only console 404 is the (absent) favicon — harmless.

## Next
Nothing required. Optional polish: add a favicon; test one real HEIC (iPhone) upload end to end; attach a custom
domain in Vercel if wanted. A push to `main` auto-deploys.

## Open issues
- HEIC upload path verified by code only (no HEIC encoder locally) — worth one real iPhone-photo test.
- No favicon, so browsers log one harmless /favicon.ico 404.
