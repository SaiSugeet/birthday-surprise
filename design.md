# Design

## Reference images
`references/1.jpeg` to `10.jpeg` are phone photos of another website shown on a laptop. Ignore the phone status bar, the "Pov" caption, the laptop and the browser. Copy the mood and layout only. Draw original decorations (CSS/SVG); do not extract or reuse their artwork, photos, text or brand.

| Image | Shows |
|---|---|
| 1 | Secret code screen |
| 2 | Greeting card |
| 3 | Cake (theirs is chocolate and strawberry) |
| 4 | Moments photo stack |
| 5 | Album |
| 6 | Sealed envelope |
| 7 | Opened letter |
| 8 | Heart before tapping |
| 9, 10 | After tapping the heart |

## Style
Colours (starting points):
- Crimson `#C4083A`, deep red `#9E0029` - accents, the double card border
- Cream `#F7F1EC` - the content card; blush `#EBD8D2`
- Deep maroon `#5A0003` with small cream hearts `#DDD2C8` - the share-page backdrop
- Bow pink `#E79AD0`, envelope tan `#E3B898`, ink `#3B2328`

Fonts: Playfair Display (headings, often italic), Caveat (handwritten lines), Nunito (body).
Few colours, soft shadows. Animation should feel special but not busy.

### Share-page backdrop (the `/w/<id>` surprise)
Behind every surprise screen is a deep maroon page scattered loosely (not a tight
grid) with small cream hearts, drawn in SVG so it stays sharp at any size (no image
file). All content — from the code screen to the last screen — sits on a centred
cream card with a simple double crimson line around it (two thin lines with a small
gap) and a soft shadow, so no text or photo is ever directly on the maroon. On
laptops the card is narrow enough that the hearts show clearly on both sides; on
phones the card is nearly full width with a slim heart margin, so photos stay large
and there is no sideways scrolling. Because the code and final screens now sit on
cream (they were red), their text and keypad use crimson/ink instead of white. This
backdrop is the share page only — the create and edit forms are unchanged.

## Layout
- Screen 1 fills the window: photo left, keypad right. On phones, photo above keypad, all visible without scrolling on a 360x640 screen.
- Screens 2-7: a centred column about 480px wide with soft sides on laptops, full width on phones. One vertical scroll.

## Screens
1. **Secret code** (on the cream card). Tilted polaroid with the first photo, a pink bow and a small teddy, name underneath. Lock icon, "something special is waiting", "Enter our secret code", 4 dots, round keys 0-9 and backspace. No enter button: check on the 4th digit. Physical keyboard also works. Wrong code: gentle shake, clear dots. No code hint. Footer: "made with love, for [Name]".
2. **Greeting card** (cream). Confetti on entry, bow, "THE BEST DAY OF THE YEAR", "Happy Birthday", name with a heart, greeting line. A small "scroll" cue.
3. **Make a Wish** (cream). A colourful vanilla cake — three aligned tiers, white icing, sprinkles, a cherry on top. Tiers build as it scrolls into view and the cherry drops last. On entry, party poppers fire colourful confetti and streamers from both sides. Tasteful, smooth on phones, and off under reduced motion.
4. **Moments With You** (on the cream card). Stack of polaroids. Each card follows its photo's shape: the photo fills ~90% with thin borders and a ~10% caption strip — never cropped or stretched. Tap, swipe or drag to toss the top one aside; it goes to the back. Position dots (switch to "3 / 40" when there are many). Captions in Caveat.
5. **Our Little Album** (cream). Pages that turn by dragging a corner, swiping, or arrow buttons. Every photo of any shape is shown whole (contained) inside its page — no cropping or spilling. Arrows and the page counter sit below the page and never cover the photo.
6. **A Letter, Sealed** (cream). Envelope with a heart wax seal and "tap the seal to open". On tap the envelope eases down and fades back (so the opening flap never reaches the heading), and the letter slides out as a full sheet in front of the envelope, below the heading. Only the creator's message, addressed to the name. Long letters scroll comfortably on phone and laptop.
7. **One last thing** (on the cream card). Big heart, "tap it". On tap it beats twice, bursts into petals, then flows into the vanilla cherry cake — a fixed, neat row of lit candles that fills (but doesn't exceed) the top tier, with the cherry clearly on top. No candle tapping. Then, on its own: confetti, "Happy Birthday [Name]" and the final message.

## Accessibility
Buttons at least 44px, readable contrast, alt text. A focus ring shows for keyboard users only (`:focus-visible`); mouse and touch show no focus box and no grey tap highlight. With reduced motion, replace movement with simple fades and keep every step usable.

## Favicon
A small drawn cake (vanilla tiers, white icing, a cherry) on a crimson rounded tile, clear at tab size. `public/favicon.svg`, linked on every page; `/favicon.ico` rewrites to it.

## Create and edit pages
Same colours and fonts, calm and plain. One column, clear required marks, friendly error messages.
