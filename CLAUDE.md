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
- The artifact holds at most 512 files (508 used after removing the Xem gì / Nguồn học backgrounds). The 143 clean stickers without their own file are inlined as data URLs in `lib/ac-st.js` (window.AC_ST); `acU(name)` resolves a sticker. Add new images to that file, not as new files.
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

## AI: Google Gemini (since 2026-12)
- `app/index.html` is the source of truth (same file is published to the artifact; `artifact/index.html` mirrors it).
  `scripts/gemini_update.py` was a one-off transform of the pre-Gemini HTML; for new changes edit `app/index.html` directly.
- Minou chat, music assistant and all marking call Gemini REST at generativelanguage.googleapis.com, key from localStorage
  `af-gemini-key` (header ✦ Gemini button opens the key modal). `CL.sample = GEMS`. No hardcoded model: save/test calls
  `GET v1beta/models?key=…`, keeps Flash models with generateContent (list in `af-gemini-models`), auto-picks the newest
  (`af-gemini-model`; the modal dropdown overrides it). A 404 refreshes the list and falls through to the next model;
  503/429 retry the same request on the next Flash model in the stored list, and the one that answers becomes active
  (label on the header ✦ Gemini button via `gemInd()`; desktop only). If all are busy, the original model is restored.
  Never send thinkingConfig/thinkingBudget. Errors show the full Gemini `error.message` (askErr).
- Uploading audio plays it at once (blob URL in `#mp`, a native `<audio controls>` bar on the Music tab) and queues
  `hearAll`: ONE request with the file as base64 inlineData → lyrics + fr/vi/en per line + slang/structures → `distribute`.
- claude.ai's artifact CSP blocks outside fetches, so inside the artifact it falls back to Claude's helper (`CL.csample`)
  on `no_key`/`network`. Gemini only really runs when app/index.html is opened outside claude.ai.
- Music: MP3s are NEVER stored (no IndexedDB blob, no asset upload). User picks files/folder each visit; lyrics,
  translations (fr/vi/en per line) and analysis are kept. Analysis is saved to `S.mus={g,l,w,s,b}` and shown in a
  "♪ From your music" shelf in Grammar, Practice, Listening, Write, Salon; beaux mots go to the "Trong nhạc" group.
- Removed for good: "Xem gì" (decouvrir), "Nguồn học" (ressources), the cat photo album (only Minou's `PH.face` stays).
- New UI strings must use `L3(vi,en,fr)` + `data-notr`, or the word-by-word translator mangles them.
- QA: `qa/gemini-qa.cjs` and `qa/gemini-flow-qa.cjs` (mock Gemini; serve `qa/gem/` = copy of app/index.html + lib/),
  `qa/gemini-mp3-qa.cjs <file.mp3>` (serves app/; model list, 404 fallback, MP3 playback, one-request analysis),
  `qa/gemini-fallback-qa.cjs` (503/429 → next Flash model, indicator).

## Salon (localStorage, no claude.ai login)
- All Salon data (posts, likes, nested comments `re`, translations `tr{vi,en}` + `sl{w,vi,en,fr}`) lives in localStorage `af-salon-v1`
  (`SD`); `SEED` is a built-in bank of 20 French posts (em/Minou, jinwoo_à_paris, Margaux Noire + 4 more NPCs), `RB` canned replies.
- Daily batch `npcBatch()`: ONE Gemini request → JSON array of 2-3 posts, once per calendar day (`SD.meta.day`); the "New posts" button
  forces another batch (25 s cooldown). Any failure → unused bank items (`seedPick`).
- User post → `botComments` (1 request, 1-2 comments 1-2 s apart). User comment → `botReply` (1 request, the post's NPC, nested under
  the comment). AI comments carry `ai:1` and never trigger anything (loop-safe); canned reply if the request fails.
- `safeJSON()` strips ```json fences before JSON.parse (used by `gemJSON`). Salon strings use `L3()` + `data-notr`; French words/examples carry `lang="fr"`.
- Avatars/stickers come from `acU(name)` (`lib/st/<name>.png` or `AC_ST`), `aria-hidden`, hidden on mobile.

## Size settings (Settings → Size / Kích cỡ)
- `SET.sz={fs,bz,el,bw,rd}` (percent, default 100 via `SZDEF`) → CSS vars --fs (text), --bz (button zoom), --elz (sticker scale/zoom),
  --bw (border width), --rd (corner radius). All `font-size:Npx`, `font:… Npx`, `border*:Npx` and `border-radius:…px` in index.html are
  written as `calc(Npx*var(--x,1))`: keep that form for new CSS. el=0 adds body.af-noel (hides decorative stickers).

## Vercel (Root Directory = app/)
- `app/` is self-contained: bg/, fonts/, st/, lib/{ac-st.js,bt-sprite.jpg,st,pt,bg} are copies of the artifact's files at the same
  relative paths index.html uses. When adding an asset to the artifact, copy it into app/ too (check: serve app/ and look for 404s).

## Neural TTS (vocab, flashcards, quotes, examples)
- Engine `window.afSay(text)` in app/index.html (block before the Smart Flashcards one). Order: memory cache → browser Cache API (`af-tts-v1`) →
  `/api/tts` on the same origin (Vercel Python function `app/api/tts.py`, edge-tts, no key) → optional pre-generated pack `window.AF_TTSPACK[hsh(text)]`
  (none) → deepest local fr-FR male voice (pitch .82, rate 1.08). One shared `<audio>` unlocked by the first tap (iOS Safari).
- INSIDE claude.ai the artifact CSP blocks fetches, so it uses the fallback voice there; Vercel or `python3 scripts/edge_tts_server.py` (localhost:8787) get the neural voices.
  Settings persist in localStorage `af-tts` {v,spd,url}. `/api/tts` responses are immutable (CDN + browser cached).
- Voices: Henri fr-FR-HenriNeural (-14Hz,+10%, default), Rémy fr-FR-RemyMultilingualNeural (-10Hz,+8%), Antoine fr-CA-AntoineNeural (-12Hz,+10%).
  Speed toggle 0.85×/1.0× multiplies the rate. Voice bar + toggle are injected next to every `[data-act=say|fcsay]` button (MutationObserver) and in the flashcards tab.
- Not touched: uploaded/recorded audio, Music tab (`msay`, player), Listening/Thi dialogues, dictation games, Minou chat.
- AF_TTS_MOCK=1 returns a test tone (QA); AF_TTS_PROXY only for sandboxes that force an HTTP proxy.

## Smart Flashcards + cloud sync (Vercel)
- Tab `flash` (block "Smart Flashcards"): decks Grammar Concepts (from GR + CORE glossary), Music Vocab (built ONLY from analysed songs: `S.mzc`, `S.mus`,
  with the matching lyric line), Lesson Vocab (FC), Custom (localStorage `af-flash-v1`). `distribute()` is wrapped, so a finished Gemini analysis adds Music Vocab cards.
- Cloud sync (block "Cloud sync"): `/api/sync` (`app/api/sync.py`, Upstash REST; env `UPSTASH_REDIS_REST_URL/TOKEN` or `KV_REST_API_URL/TOKEN`, optional `SYNC_SALT`).
  Passcode in the ☁ header button (localStorage `af-sync`, base hashes `af-sync-base`). Items: `c:` custom cards, `s:` statuses, `p:` prefs (voice, speed, theme, sizes),
  `m:` songs (title, artist, lines, ts, an: never audio), `r:` SM-2 review schedule per card and `v:` Mistake Vault entries (both from `window.afRetSync` in retention.js; their
  timestamp is the item's own `mt`, so an older offline edit loses; a device holding a newer copy keeps it and pushes it; no r:/v: deletes are sent when retention.js is missing). Diff vs last-synced hash, newest `ts` wins per item (Lua merge), tombstones for deletes, poll ~30 s.
  Remote songs are applied via `applySong` → `distribute` so Music Vocab fills on every device. Gemini key is NOT synced.
- Songs & lyrics manager: modal from Flashcards (`mm_open`): paste lyrics (.lrc ok) → saved to AFM.MS → `afRunOne` (Gemini) → Music Vocab.
- Files: app/api/{tts,sync}.py, app/requirements.txt, app/vercel.json, scripts/edge_tts_server.py (local runner of the same functions), docs/CLOUD.md (setup steps).
- Keep regexes iOS-safe (no lookbehind in new code), inputs ≥16px on touch, buttons ≥44px on `pointer:coarse`.
- QA: `python3 qa/upstash_mock.py 8790 &` (fakeredis with real Lua) + `UPSTASH_REDIS_REST_URL=http://127.0.0.1:8790 UPSTASH_REDIS_REST_TOKEN=testtoken python3 scripts/edge_tts_server.py --mock &`
  + `(cd app && python3 -m http.server 8777 &)`, then `node qa/sync-qa.cjs`, `node qa/tts-qa.cjs`.

## Retention kit (app/lib/retention.js, loaded last by app/index.html)
- One classic script, no network/paid API. State `localStorage af-ret-v1` = `{sm, vault, hist, diag, snap, lastReview, swept, rp}`; JSON backup/restore
  (`afRetBackup.export`, buttons on Progress + Boîte à erreurs; the file also carries `af-flash-v1` and `af2`). It wraps (never edits) `mark`, `fcGrade`,
  `vProg`, `vSalon`, `chatDraw`, `renderMsgs`, `ACT.sf_mark`, `ACT.msck`, and adds the `vault` tab (TABS + `show()` dispatch + i18n "Hộp lỗi").
- A1 desk: SVG on Progress; score = mastered cards (SM-2 interval ≥ 7d, Leitner box ≥ 3, flashcard status "m") + 10 × lessons; unlocks at 10/30/60/100/160/240.
  Dust/cobwebs after >3 days without a completed review session (`R.lastReview`); a finished 5-card sprint, Leitner session or roleplay sweeps it. Never removes items.
- A2: real SM-2 (`afSm2(id,q)`), due cards ordered by lapses/low ease/overdue/vault count; "Je suis fatigué(e) — 2-Min Rescue" = 5 cards as cloze typing, word-order scramble or vi→fr typing.
- A3: 4 offline roleplays (job, café, formal email, opinion), regex highlighter for subjonctif / pronoms relatifs composés / connecteurs with a 1-click tooltip, also applied to Minou's replies.
- A4: Mistake Vault tags art/conj/spell/ff/other (auto + manual), fixed after 2 correct in a row, weekly 10-question diagnostic (`R.diag[monday]`), 8-week retention + mastery chart with data table.
- Cloud sync: SM-2 schedule (`r:`) and Mistake Vault (`v:`) sync through `window.afRetSync` {items, apply, done}; `persist()` calls `afSyncTouch`; editing a vault entry must bump `v.mt`.
  Desk, hist, diag, snap, rp stay per device. QA without a browser: `node qa/ret-sync-qa.cjs` (same server stack as sync-qa).
- QA: `(cd app && python3 -m http.server 8777 &)` then `node qa/retention-qa.cjs` (SM-2 maths, sprint, dust/sweep, hooks, backup round-trip, tooltips, 10 presets × 1280/390 contrast + overflow).
- Publishing to the artifact needs `lib/retention.js` as one extra file (509/512).
