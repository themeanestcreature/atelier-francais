# Atelier Français — DESIGN.md

Study dashboard for learning French. Feeling: a calm paper study desk — scrapbook warmth, planner clarity.
Direction is drawn from the user's own Pinterest boards (`assets/layout`, `assets/palette`, `assets/elements`),
not from a UXKIN comparison (UXKIN MCP is not reachable from this environment).

## Color
All colours come from `src/theme/themes.css` (8 curated presets, generated + WCAG-checked by `scripts/build_themes.py`).
| Token | Role |
|---|---|
| `--color-bg` | App canvas (under the paper texture) |
| `--color-surface` | Cards — all text lives here |
| `--color-surface-alt` | Header band, tracks, inset wells |
| `--color-text` / `--color-text-muted` | Body + headings / secondary text (≥ 4.5:1 on bg, surface, surface-alt) |
| `--color-primary` / `--color-on-primary` | Primary buttons, links, progress, card tabs |
| `--color-accent` / `--color-on-accent` | One highlight per card max (e.g. "due today" count) |
| `--color-border` | 1px card borders, hairlines, paper texture tint |
| `--color-focus` | Focus ring (≥ 3:1) |

## Typography
- Display: **Fraunces Variable** (soft serif, italic for headings — echoes the script/serif headings in layout-13/16/19).
- Body/UI: **Nunito Variable** (rounded, friendly, very legible).
- Scale (rem): 0.8125 / 0.875 / 1 (body, lh 1.55) / 1.125 / 1.375 / 1.75 / 2.25 (page title, lh 1.15). Weights 400, 600, 700.

## Spacing
4px base: 4 8 12 16 24 32 48 64. Content max-width 1120px; card padding 24px (20px mobile); grid gap 24px.

## Shape & depth
- Radius: `--r-sm` 8px (buttons, inputs), `--r-md` 14px (cards), `--r-pill` 999px (card tabs only).
- Shadow: one — `--shadow-paper` (1px warm edge + soft 10px drop), the "paper lifted off the desk" look.
- Paper texture: CSS gingham on the canvas only (from layout-02/14/18/19), tinted from `--color-border` so it follows the theme.
- Header: scalloped bottom edge (layout-04/19 bands).

## Components
- Card: surface + 1px border + paper shadow; title as a pill **tab straddling the top border** (layout-13 "Daily Checklist", layout-19 "about me").
- Buttons: primary (solid `--color-primary`), secondary (surface + border), quiet (text). Focus ring 3px `--color-focus`.
- Progress: track `--color-surface-alt`, fill `--color-primary`, always with a text value.

## Imagery (stickers)
- Only from `public/elements-clean/`. Always `alt="" aria-hidden`, `pointer-events: none`.
- Stickers sit on card **edges/corners or in reserved gutters** — never under text. Max 2 per card.
- Sizes: clip/tape 56–96px, badges 28–40px, album stickers 64px, mascot ≤ 140px. Hidden or shrunk below 720px if they would crowd text.
