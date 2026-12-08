# Atelier Français — design toolkit

Reusable kit for the study app **Atelier Français** (claude.ai artifact
`7d3b61c4-6efc-421d-895a-cc6d0d6cec19`, https://claude.ai/artifact/GTvVPBF4JMBrE4Q6QmS4yv).
Always EDIT that artifact (read_artifact / edit_version / publish_files); never make a new app unless asked.
Answer the owner in Vietnamese when they write in Vietnamese.

## Standing rules
- Colours: only the curated presets. No freeform colour picker. Every text/background pair ≥ 4.5:1 (WCAG AA), focus ≥ 3:1.
- Stickers are decoration: `aria-hidden`, `pointer-events:none`, never over text; hide side decor on mobile.
- Backgrounds may be the artifact's own images (`lib/bg/*.jpg`, per-tab `bg/*`) OR the seamless patterns (`lib/pt/pt-*.jpg`, tiled).
- Keep all existing features and content (languages vi/fr/en, music, Minou chat, DELF material, Settings tab).
- The artifact holds at most 512 files and all 512 are used. The 143 clean stickers without their own file are inlined as data URLs in `lib/ac-st.js` (window.AC_ST); `acU(name)` resolves a sticker. Add new images to that file, not as new files.
- Run Playwright QA on desktop (1280) and mobile (390) for every preset before publishing.

## Pipeline (scripts/)
1. `assets/` — Pinterest boards scraped via their RSS feeds (`<board>.rss`, Apify web-fetch). Host i.pinimg.com must be allowed.
2. `scripts/build_themes.py` — presets in `src/theme/presets.json` → `themes.css`, `presets.ts`, contrast report.
3. `scripts/artifact_themes.py` — maps presets to the artifact's CSS vars (--bg --paper --rose --ink …) and re-checks contrast → `artifact/themes.js`.
4. `scripts/clean_elements.py` — background removal → `public/elements-clean/`, `public/patterns/`.
5. `scripts/patch_artifact.py` — builds the edits for the artifact's index.html from `artifact/index.orig.html`.
   Refresh `index.orig.html` from the live artifact first (read_file), then publish with publish_files.
6. `qa/artifact-qa.cjs` — serves `artifact/serve/` on :8765 and screenshots every preset.

## Presets
atelier-rose (default light), atelier-nuit (default dark), vanilla-rose, mint-chocolate, sage-garden,
lavender-mist, cherry-planner, buttercup-sky, espresso-night, pine-winter.
