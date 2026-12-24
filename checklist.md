# Checklist

## Phase 1 - Preview (no accounts needed)
- [x] Read all files and reference images
- [x] Create `.gitignore` first
- [x] Build all 7 screens with sample text and drawn placeholder photos at `public/demo.html`
- [x] Build the create form (layout and validation)
- [x] Check phone and laptop widths with screenshots
- [x] Start a local server and give the user the laptop and phone addresses
- [x] STOP: wait for approval of the look

## Phase 2 - Backend
- [x] Ask before creating the Supabase project (needs a free slot)
- [x] Migrations, private bucket, security rules
- [x] API routes, photo processing, form, edit page
- [x] User sets CREATOR_PASSWORD themselves (local test value set; real one set on Vercel in Phase 3)
- [x] Test: create, view, edit, wrong code, lockout, wrong password
- [x] Test PNG, JPG, JPEG, HEIC, rotated photo, very large photo, 30+ photos (HEIC verified by code only - needs a real iPhone photo; the rest fully tested)
- [x] Confirm location data is removed
- [x] STOP: wait for approval

## Phase 3 - Publish
- [x] Confirm no secrets, real photos or `references/` are tracked
- [x] Push to GitHub
- [x] Deploy to Vercel (project `birthday-surprise`), add variables, set daily cron
- [x] Test the live links on a real phone and a laptop (laptop + phone headless; backend health, auth, cron all verified)
- [x] Write `README.md`, update `handover.md`
- [x] Give the user the live link and how to use the creator password

## Round 2 - Fixes after live testing
- [x] Album: every photo (any shape/format) shown whole inside its page; controls visible, no cover
- [x] Letter: envelope eases down so the flap never covers the heading; letter slides out as a full readable sheet in front
- [x] Remove tap highlight and mouse/touch focus outline everywhere; keep a focus ring for keyboard only
- [x] Final screen: heart beats twice -> bursts -> fixed lit candles + cherry -> message + confetti, automatically; no candle tapping/counter; removed the "number of candles" form field (old wishes still work)
- [x] Moments polaroid: photo fills ~90%, thin borders, ~10% caption strip, card follows the photo's shape
- [x] Make a Wish: party poppers from both sides; more colourful, better-drawn cake with cherry
- [x] Speed: functions pinned to Mumbai (bom1); instant feedback on the 4th digit; lazy-load moment/album photos
- [x] Favicon: drawn vanilla-cake-with-cherry on every page; /favicon.ico no longer 404s
- [x] Tested all items at laptop + phone with tall/wide/square photos; updated docs; deploy + live check
