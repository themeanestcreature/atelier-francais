# Cloud setup: neural voices + sync on Vercel

Everything runs from the Vercel project whose **Root Directory is `app/`**. Two Python functions live in `app/api/`:

| Function | What it does | Needs |
|---|---|---|
| `/api/tts` | Edge neural voices (Henri / Rémy / Antoine) as MP3 | nothing: no key, no env var |
| `/api/sync` | Passcode sync of cards, progress, review schedule, Mistake Vault, songs + lyrics, voice, theme | an Upstash Redis database (free) |

`app/requirements.txt` (`edge-tts`) is installed by Vercel automatically.

## 1. Check the project settings (once)
Vercel → your project → **Settings → General**
- **Root Directory:** `app` · **Framework Preset:** Other · no build command, no output directory.
- **Settings → Git:** production branch `main` (every push to `main` redeploys).

## 2. Create the free Redis database (for sync)
**Option A, from Vercel (easiest):** project → **Storage** tab → **Create Database** → **Upstash** → **Redis** → *Free* plan → name it `atelier-sync` → **Connect Project** (tick Production, Preview, Development).
Vercel adds the env vars for you (`KV_REST_API_URL`, `KV_REST_API_TOKEN` and a few more). The function reads those names, so you paste nothing.

**Option B, manual:** create a free database at <https://console.upstash.com> → open it → **REST API** section → copy the URL and token. In Vercel → **Settings → Environment Variables** add, for all environments:

| Name | Value |
|---|---|
| `UPSTASH_REDIS_REST_URL` | `https://xxxx.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | the REST token (the normal one, not the read-only one) |

**Optional hardening:** add `SYNC_SALT` = any long random string (e.g. from `openssl rand -hex 24`). It is mixed into the key that stores your data. Set it once and never change it, or you lose the link to existing data.

## 3. Redeploy
Env vars only apply to new deployments: **Deployments → ⋯ on the latest → Redeploy** (or push any commit).

## 4. Verify (replace the domain)
- `https://YOUR-APP.vercel.app/api/sync` → `{"configured":true}` (`false` = env vars missing or not redeployed).
- `https://YOUR-APP.vercel.app/api/tts?voice=fr-FR-HenriNeural&pitch=-14Hz&rate=%2B10%25&text=Bonjour` → plays audio.

## 5. Use it on every device
1. Mac: open the Vercel URL → tap **☁** in the header → **Create a new code** → copy it (👁 shows it, ⧉ copies it).
2. iPhone / iPad: open the same URL → **☁** → paste the code under **Enter an existing code** → **Connect**.
3. Optional: Safari → Share → **Add to Home Screen** for an app-like icon.

The Gemini key is per device (✦ Gemini on each device). It is deliberately not synced.

## How sync behaves
- Near real-time, not instant: every ~30 s while the page is visible, right after changes, and when you return to the tab.
- Per item, the newest edit wins (device clocks should be correct). Deletes sync too.
- Synced: custom cards, Hard/Learning/Mastered, the SM-2 review schedule (one item per card), the Mistake Vault (one item per entry), songs + lyrics + analysis (so Music Vocab fills on every device), voice + speed, theme + sizes.
- Review schedule and Mistake Vault use the time of the review or edit itself, so a change made offline earlier never overwrites a newer one from another device.
- Still per device: the desk (dust, unlocked objects), the 8-week history chart, weekly diagnostic results and roleplay scores.
- Not synced: audio files (never uploaded), Gemini key, backgrounds/stickers you uploaded.
- `localStorage` / IndexedDB stay as the offline cache; **Export JSON / Import JSON** in Flashcards is the manual backup.
- Anyone who knows your code can read and edit your data; the server never stores the code itself, only a hash. Use the generated code (80 bits).

## Limits and costs
- Upstash free tier: ~500K commands/month. A poll is 1 command, so 3 devices open all day stay well inside it.
- `/api/tts` responses are cached for a year at the CDN and in the browser; repeated phrases cost nothing. Microsoft's Edge TTS is an unofficial endpoint and can change or throttle without notice; the page then falls back to the best local French male voice.

## Local development
`pip install edge-tts` then `python3 scripts/edge_tts_server.py` → <http://localhost:8787/> runs the same two functions (`--mock` for a test tone). Set the two Upstash env vars to test sync locally.
Tests: `python3 qa/upstash_mock.py 8790` (Lua-backed fake Upstash), then `node qa/sync-qa.cjs`, `node qa/ret-sync-qa.cjs` (review schedule + vault, no browser needed) and `node qa/tts-qa.cjs`.
