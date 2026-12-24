# Handover

Update this after every working session. No secrets or real personal details.

## Status
Phase 1 approved (with a light front-end touch-up). Phase 2 (backend) built and tested end-to-end
on a local server; awaiting the user's approval before Phase 3 (deploy).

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

## Next
Phase 2 approval. Then Phase 3 (deploy) in `checklist.md`: push to GitHub, deploy to Vercel, set env vars
(incl. the real CREATOR_PASSWORD), daily cron, test live links, write README.

## Open issues
- Two throwaway test wishes ("Mia") remain in the Supabase DB/storage from testing; clean up before go-live if wanted.
- HEIC upload path not yet tested with a real device photo (no HEIC encoder locally).
