# Element audit & proposed placement map — STATUS: awaiting your confirmation

Sources: `assets/elements/elements-01…25.jpg` (Pinterest board "atelier elements").
Clean output: `public/elements-clean/*.png` (185 transparent PNGs, list in `manifest.json`),
`public/patterns/*.png` (7 full-bleed tiles, backgrounds kept on purpose).
Visual index: `docs/elements-clean-review.png` (labels = `sheet-piece`, e.g. `07-15` → `elements-07-15.png`).

## 1. What each source image is

| Src | What it is | Cleaned as | Output |
|---|---|---|---|
| 01 | Watercolour pink lily on lined notepaper | pattern | `patterns/elements-01.png` |
| 02 | 12 polka-dot / patterned stars (black, cream, pink) | split | `02-01…12` |
| 03 | Pink gingham & felt paper squares, scalloped flower notes, torn script-paper corner | split | `03-01…06` |
| 04 | Scalloped cream note frame with pink stitching, sage edge | single | `elements-04` |
| 05 | 15 pink/berry washi-tape strips (gingham, strawberry, hearts, flowers) | split | `05-01…15` |
| 06 | Patchwork of pastel papers (gingham, stars, dots) | pattern | `patterns/elements-06.png` |
| 07 | Pink binder clips, puffy berry stars, push pins, heart/star paperclips, mini washi | split | `07-01…33` |
| 08 | Lace borders (black, blush, rose) + Canva title text | split (title removed) | `08-04…10` |
| 09 | Paper strips: pastel plaid, cocoa dots, damask | pattern (strips touch) | `patterns/elements-09.png` |
| 10 | Illustrated fluffy lavender cat with sparkles | rembg | `elements-10` |
| 11 | Clipped paper notes on grey photo backdrop | **skipped** (overlapping, not separable; 13 covers it) | — |
| 12 | 12 gingham / polka stars in cocoa, pink, periwinkle, cream | split | `12-01…12` |
| 13 | Clipped & pinned notes (pink, plaid, gingham, torn paper) | split | `13-01…06` |
| 14 | Pink/blue vertical stripes with tiny stars | pattern | `patterns/elements-14.png` |
| 15 | Pastel scalloped/ric-rac border strips + grid paper (Canva logo & creator bar removed) | split | `15-03…26` |
| 16 | Retro character stickers: fish, tomato trio, buttons, banana-cat, duck, juice box, snail, black cats, sun, dachshund, tomato cat, star | split | `16-01…18` |
| 17 | Floral bow frame card (sage/cream) | single | `elements-17` |
| 18 | Stripe swatches (pink, berry, green, blue) | pattern | `patterns/elements-18.png` |
| 19 | Blue gingham notepaper with pink stars | single | `elements-19` |
| 20 | "To Do List" notepaper with bow, bunny, bear doodles | single | `elements-20` |
| 21 | 12 mini frames (bows, gingham, florals, checker) | split | `21-01…12` |
| 22 | Bow/ribbon/lace border strips (Canva header removed) | split | `22-02…12` |
| 23 | Green gingham / stripe / polka-dot papers | pattern | `patterns/elements-23.png` |
| 24 | Puffy 3D buttons, hearts, stars, bows, pins, music note, swirl | split | `24-01…25` |
| 25 | Kitten & apple repeat pattern on pink | pattern | `patterns/elements-25.png` |

## 2. Proposed placement on the study web UI

### Icons (functional, small 20–32px)
| Use | Elements |
|---|---|
| Pin / pinned note | push pins `07-15, 07-30, 07-32, 07-33, 24-06, 24-07` |
| Attachments / resources | paperclips `07-17…07-29` |
| Favourite / bookmark a note | heart buttons `24-05, 24-08, 24-19` |
| Task checkbox (done state) | round buttons `24-10, 24-14, 24-25, 16-04, 16-06, 16-09` |
| Focus music toggle (Pomodoro) | music note `24-12` |
| Loading spinner (CSS rotate) | swirl `24-21` |

### Badges (gamification, 40–64px)
| Use | Elements |
|---|---|
| Streak / daily goal stars | polka stars `02-01…12` (dark = mastered, pastel = in progress) |
| Topic progress tiers | gingham stars `12-01…12` |
| Quiz "perfect score" reward | puffy berry stars `07-09, 07-11, 07-31`; smiley stars `16-18, 24-16` |
| Collectible sticker album (earned per session) | characters `16-01…18`, cat `elements-10` |

### Stickers (decorative, absolutely positioned, `aria-hidden`)
| Use | Elements |
|---|---|
| Subject cards — clip at top edge | binder clips `07-01…07-08` |
| Card corners / headings | washi tapes `05-01…15`, `07-10, 07-12, 07-14` |
| Section heading ornament | bows `24-03, 24-04, 24-09, 24-17, 24-20, 24-22` |
| Empty states & onboarding mascot | cat `elements-10`, duck `16-11`, banana-cat `16-07` |
| Page corner ornament | torn script corner `03-01` |

### Dividers (full-width, between dashboard sections)
| Use | Elements |
|---|---|
| Between dashboard sections | scallop / ric-rac borders `15-03…15-24`, `22-02…22-12` |
| Under page titles (elegant) | lace `08-04…08-10` (blush/rose for light themes, black lace only on light bg) |

### Cards & surfaces
| Use | Elements |
|---|---|
| Flashcards (front face) | clipped notes `13-01…06` |
| Deck covers / subject thumbnails | mini frames `21-01…12` |
| Quick sticky notes widget | paper squares `03-02…03-06` |
| "Goal of the day" / quote card | scalloped frame `elements-04` |
| Notes editor paper | gingham notepaper `elements-19` |
| Session-complete certificate | floral frame `elements-17` |
| To-do panel illustration | `elements-20` (has baked-in text; decorative only) |

### Backgrounds (`public/patterns/`), paired with themes
`14` stripes → Buttercup Sky / Lavender Mist · `23` green gingham → Sage Garden · `06` patchwork → Mint Chocolate ·
`18` stripes → Cherry Planner · `25` kittens → login / landing hero · `01` lily paper → journal page.
Rule: text is **never** placed directly on a pattern, only on a `--color-surface` card, so the WCAG AA guarantees still hold.

## 3. Known issues to decide on
- Grouped pieces (items touching on the sheet): `03-05` (2 flower notes), `16-08` (fish ×2), `16-10` (caterpillar + 2 cats), `16-14` (snail + cat), `24-02`, `24-07` (bow pair), `24-15`. Can split by hand if wanted.
- Sources are ~736px Pinterest previews, so each sticker is ~60–200px. Fine at icon/sticker size, soft if enlarged.
- **Licensing:** these are other creators' works collected on Pinterest (several carry creator credits / "no repost"). OK for a personal prototype; replace or license before any public release.
