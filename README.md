# Birthday Surprise

An editable birthday website. A creator fills in a form and gets a private share link.
The birthday person opens the link, enters a 4-digit code, and scrolls through an
animated surprise (letter, cake, photos, album, envelope, candles, confetti).

**Live site:** https://birthday-surprise-sooty-three.vercel.app

## How to use it

1. Open the live site and enter your **creator password**.
2. Fill in the name, a short letter, the photos, and a 4-digit code.
3. Preview it, then publish to get two links:
   - a **share link** (`/w/...`) to send to the birthday person, plus the 4-digit code
   - a **private edit link** (`/edit/...#key`) to change it later — keep this one to yourself
4. The birthday person opens the share link, types the code, and enjoys the surprise.

The creator password is **not** in this repository. It is set only as an environment
variable in Vercel. To change it: Vercel → Project → Settings → Environment Variables,
or `vercel env add CREATOR_PASSWORD production` (then redeploy).

## How it is built

- **Front end:** plain HTML/CSS/JS in `public/`, GSAP + ScrollTrigger (from a CDN) for
  the scroll animations. No framework, no build step. Honors reduced-motion.
- **Back end:** Vercel serverless functions in `api/` (ESM, Node) backed by Supabase
  (Postgres + a private Storage bucket for photos).
- **Photos:** processed in the browser before upload — HEIC is converted to JPEG, EXIF
  rotation is baked in, images are downscaled (longest side ≤ 2560px) and **all camera
  and location metadata is stripped**. Uploads go straight to short-lived signed URLs.

## Security

- The database has Row-Level Security on with **no public policies** — only the server's
  secret key can read or write. The browser never holds a Supabase key.
- The 4-digit code and the edit key are stored only as HMAC hashes; comparisons are
  timing-safe. Wrong codes lock a wish for 15 minutes after 5 tries (atomic, server-side).
- The creator password is rate-limited per IP. Photo links are signed and expire.
- Share and edit pages send `noindex, nofollow`.

## Project layout

```
api/              serverless functions (creator-login, wishes CRUD, unlock, ping cron)
api/_lib/         shared helpers (supabase client, validation, hashing, signed URLs)
public/           index.html (create form), view.html, edit.html, demo.html, assets/
vercel.json       routes (/w/:id, /edit/:id), noindex headers, daily cron
.env.example      the environment variables to set (names only)
```

## Running the backend

Environment variables (set in Vercel, and in a local `.env` — see `.env.example`):
`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `CREATOR_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`.

A daily cron (`/api/ping`, 06:00 UTC) keeps the free Supabase project from pausing.

> The `references/` folder and `.env` are intentionally not committed (the repo is public).
