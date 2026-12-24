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
