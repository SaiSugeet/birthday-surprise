# Requirements

## People
- Creator: fills in the form (protected by a creator password).
- Birthday person: views with the share link and 4-digit code. Never needs the creator password.
- First real use: one creator, one viewer. Build it as a finished product.

## Form fields
| Field | Required | Rules |
|---|---|---|
| Birthday person's name | Yes | |
| Relationship | Yes | friend, family or partner |
| Secret code | Yes | exactly 4 digits |
| Letter message | Yes | keep line breaks |
| First screen photo | Yes | exactly 1 |
| Moments photos | Yes | at least 1, no upper limit |
| Album photos | Yes | at least 1, no upper limit |
| Greeting line | No | one sentence; hide if blank |
| Final message | No | 1-2 lines; hide if blank |
| Photo captions | No | hide if blank |

The final cake shows a fixed, neat set of lit candles with a cherry on top — there is no "number of candles" field (removed). Old wishes that still store a candle count keep working; the count is ignored.

Relationship only changes small labels (for example "Our Little Album"). Keep partner-style wording such as "my love" for partner only. Never invent personal messages.

## Photos
- Accept PNG, JPG, JPEG. Also accept iPhone HEIC/HEIF and convert it.
- Save an HD copy: longest side at most 2560px, JPEG quality about 0.9. Never enlarge a smaller photo.
- Keep PNG if the image has transparency.
- No cropping, no filters, no stretching. Frames adapt to each photo's shape.
- Respect the photo's rotation. Remove location and other metadata.
- Show upload progress, allow reordering and removing, and retry a failed upload without losing the form.
- Because there is no photo limit, upload a few at a time and lazy-load on the viewer's side.

## Links
- Create page: https://<project>.vercel.app
- Share link: https://<project>.vercel.app/w/<id>
- Private edit link: https://<project>.vercel.app/edit/<id>#<editKey>

The project name is `birthday-surprise`; if that address is taken, use what Vercel assigns.

## Also required
- Preview before creating the link.
- After publishing: show both links with copy buttons and remind the creator to save the private one.
- Works on phones and laptops, touch and mouse.
- Respects "reduce motion" settings.

## Not included
Background music, accounts or sign-up, payments, a "Reasons I Love You" section.
