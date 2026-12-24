# Architecture

## Stack
- Plain HTML, CSS and JavaScript modules. No framework, no heavy build step.
- GSAP with ScrollTrigger for scroll animation.
- Page turn: a small free library (for example StPageFlip) or CSS 3D.
- HEIC conversion in the browser with a free library.
- Vercel: static files plus serverless functions in `api/`.
- Supabase: Postgres table and a private Storage bucket `wish-photos`, region Mumbai (ap-south-1) if offered.

## Folders
```
public/     create, view and edit pages, demo, assets
api/        serverless functions
supabase/   SQL migrations
```

## Why uploads go straight to Supabase
Vercel functions limit request size. The server issues signed upload URLs and the browser sends each photo directly to Storage.

## Table `wishes`
id (random, 10+ characters), status (draft/published), recipient_name, relationship, code_hash, edit_key_hash, letter, greeting, final_message, candle_count, hero_photo (json), moments (json), album (json), failed_attempts, locked_until, created_at, updated_at.

Also a small table for counting wrong creator-password attempts.

## API
| Route | Who | Does |
|---|---|---|
| POST /api/creator-login | creator | checks password, returns a short-lived signed token |
| POST /api/wishes | token | creates a draft, returns id, edit key and upload URLs |
| POST /api/wishes/:id/publish | edit key | checks required fields and files exist |
| GET /api/wishes/:id/teaser | anyone with link | name and first photo only |
| POST /api/wishes/:id/unlock | anyone with link + code | the rest, with signed photo URLs |
| GET, PUT /api/wishes/:id/edit | edit key | read and change; blank code keeps the old one; delete removed photos |
| GET /api/ping | daily cron | one tiny database query |

## Security
- Row Level Security on, no public policies. Only server functions touch the data.
- Store the code and edit key as HMAC hashes using a server secret, never as plain text.
- Lock a wish for 15 minutes after 5 wrong codes; count attempts atomically. Limit creator-password attempts too.
- Signed photo URLs expire (a few hours). Refresh them if they expire while viewing.
- Edit key travels in the URL fragment and is sent in a header.
- Insert user text as text, never as HTML. Validate everything on the server, including file type and size.
- Add `noindex` to share and edit pages.

## Environment variables (Vercel; never in the repo)
SUPABASE_URL, SUPABASE_SECRET_KEY (server only), CREATOR_PASSWORD (typed by the user), SESSION_SECRET and CRON_SECRET (generate randomly, do not print).
Commit a `.env.example` with names only.

## Free plan limits
- Supabase pauses quiet free projects, so a daily Vercel cron calls /api/ping. This helps but is not guaranteed: open the link the day before the birthday.
- Storage and bandwidth are limited. There is no photo limit, so show the upload size in the form.
- Vercel's free plan is for non-commercial use only.
