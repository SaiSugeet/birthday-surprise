# Birthday Surprise

An editable birthday website. A creator fills in a form and gets a share link. The birthday person opens it, enters a 4-digit code and scrolls through an animated surprise.

Repository (public): https://github.com/SaiSugeet/birthday-surprise.git

## Read in this order
1. `handover.md` - where the work stands
2. `requirements.md` - what to build
3. `design.md` - how it looks and moves (open the images in `references/` too)
4. `architecture.md` - stack, data, API, security
5. `flow.md` - user journeys
6. `checklist.md` - tasks, in order

## Hard rules
- The repository is PUBLIC. Before the first `git add`, create `.gitignore` containing `references/`, `.env*`, `.vercel`, `node_modules/`, `supabase/.temp/`.
- Never commit `references/`, secrets, real names or real photos.
- Never ask the user to type a password or secret key into the chat, and never print one. Give them the terminal command and let them enter the value.
- Stop and wait for a clear "yes" after each phase in `checklist.md`. Do not deploy before the preview is approved.
- Ask before creating a Supabase project or anything that could cost money. Use free plans only.
- If these files disagree with a screenshot, the files win. If the files disagree with each other, ask.

## How to work
- Talk to the user in simple, non-technical language, with copy-pasteable commands.
- Check current official docs before using a library, the Supabase CLI or the Vercel CLI.
- Test phone width (360-430px) and laptop width (1280px and up) with screenshots before saying something works.
- After each phase, tick `checklist.md` and update `handover.md`.
