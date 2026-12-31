# Handoff notes (for Vedant or any AI assistant picking this up)

Live site: https://vedant-95.github.io (GitHub Pages, deploys automatically 1-2 min after a push to `main`).
Plain static site: no build step, no framework. Run locally with `python3 -m http.server 8080` and open http://localhost:8080.

## Where things are
| File | What it holds |
| --- | --- |
| `index.html` | Page skeleton: Bliss wallpaper, spinning photo, spinning photo, desktop icons, XP taskbar (Start, open-window buttons, clock) |
| `content.js` | **All text and data.** `FOLDERS` = desktop icons and their windows. `JOBS` = work timeline. `BUILDS` = "passion projects" tiles |
| `app.js` | Window behaviour: open/drag/stack/minimise, timeline hover, project hover previews |
| `style.css` | All styling. Mobile layout is the `@media (max-width:768px)` block at the end |
| `icons.js` | Fallback flat SVG icons (only used if a folder has no `img`) |
| `img/icons/*.webp` | Desktop icons (custom Blender renders) |
| `img/builds/*` | Project icons and the short silent `.mp4` loops shown on hover |
| `img/vedant-3d.webp` | Spinning 3D portrait (animated WebP, 60 frames, one turn per ~4.8 s) |
| `tools/` | Scripts used to make the assets above (not loaded by the site) |

## Common edits
- **New desktop icon/section:** add an entry to `FOLDERS` in `content.js` (`id`, `label`, `img`, `title`, `html`, optional `width`).
- **New job / timeline bar:** add to `JOBS`. `from`/`to` are decimal years (2025.5 = July 2025). `client: true` puts it inside the dashed EXL box. `badge` adds a yellow sticker. `pts` are the hover bullets. Keep `now: true` on the current role (it is shown by default).
- **New project:** add to `BUILDS` with `icon`, `video` (short muted loop, ~640px wide, under ~2 MB) and a one-line `text`.
- **Music:** upload videos to YouTube (Public or Unlisted), then embed with `<iframe src="https://www.youtube.com/embed/VIDEO_ID">` in the music folder. Don't put big videos in this repo (GitHub rejects files over 100 MB).

## Decisions already made (keep these)
- Financial markets window = his YouTube channel "Not a Hedge Fund" (@not.a.hedgefund, channel ID UCnMzS62iq4tpQ1WdRh0-AyA). It embeds the uploads playlist (`list=UU...`, the channel ID with UC swapped for UU), so new videos show up automatically. YouTube embeds only play on a real site (error 153 when opened directly or in previews).
- Theme is Windows XP (Dec 2026): Bliss wallpaper (`img/bliss.jpg`), blue taskbar, XP window chrome, icons in two columns on the left (`side` in `FOLDERS`): "left" = passion projects, music, gaming, financial markets; "right" = work, resume, LinkedIn, GitHub (since Dec 31 the "right" column sits beside the left one, not at the screen edge); Mail (`side: "top"`) sits right above the photo so contacting him is easy. The "vedant is a" and status windows were removed on purpose. Start is decorative for now; `START_MENU` in `content.js` is the hook for making it work later.
- Icons with `href` (LinkedIn, GitHub, Mail) open links instead of windows. Brand logos are in `img/icons/*.svg`.
- Look is inspired by tulsi.design (retro desktop OS), but every asset is original. Don't copy her images.
- Section icons (work, passion projects, gaming) should be shiny/metallic 3D in the site's blue / lime / purple palette, not flat stock icons.
- Work section is written for a hiring manager: results first, numbers on top. Jobs since 2021 were all through EXL: show one dashed "EXL 2021-now" box, no "client" wording. The current role is labelled "ML platform" (the client is confidential).
- SpoilerGuard links to the Chrome Web Store, not GitHub.
- Phone number and visa status stay off the site.
- The raw 3D scan (`.ply`) must never be committed. `scan/` is gitignored for that reason.
- "About me" was removed on purpose.
- The "What's This Charge?" hover video is a mock iMessage chat (`tools/previews/wtc.html`), not a real recording. Swap it in if a real one exists.

## Not a Hedge Fund shorts row
- Maximising the Financial Markets window shows a row of recent shorts, newest on the left, as many as fit at 230px each (`loadShorts` in app.js). The small window keeps the single playlist embed.
- `data/shorts.json` is written by `scripts/sync_youtube.py` from the channel's public RSS feed (Shorts only, no API key). `.github/workflows/youtube-sync.yml` runs it every 6 hours, on demand, and when the script changes.
- Instagram (@not.a.hedge.fund) and TikTok (@not.a.hedgefund) buttons sit next to Subscribe.

## Not a Hedge Fund markets panel (maximised window)
- Shows a stats strip (return on money put in, time-weighted growth vs the S&P 500, best day, worst day, trading days), a growth chart vs the S&P 500 with 1M/3M/6M/1Y/5Y/All buttons, positions (share of portfolio and unrealized P&L %), and the top 5 and bottom 5 tickers all-time (points of total return, closed trades plus open positions). Code: `loadMarkets` / `drawMarkets` in app.js.
- Data: `data/markets.json`, percentages only. Build it with `python3 tools/markets/build_markets.py PATH/TO/ledger.md`. The ledger lives in Vedant's "Not a Hedge Fund" Claude project; it has deposits and dollar values, so it must never be committed here.
- S&P 500 = SPY daily closes in `tools/markets/spy.csv`. Filled automatically by `tools/markets/sync_spy.py` via `.github/workflows/markets-sync.yml` (weekdays 22:30 UTC, and on every push of `data/markets.json`); it fetches Yahoo's chart API, falls back to Stooq, and only touches spy.csv plus the "s" values and stats.spy in markets.json. No keys needed.
- Refresh of positions/stats: run the build script on the newest ledger (the ledger file in his "Not a Hedge Fund" Claude project is updated after every daily session), commit `data/markets.json`, push. The S&P column fills itself a minute later. A day with no SPY close yet is written as `"s": null` and the chart stops at the last day that has one.
- Footer reads "Updated <date>. Not financial advice." (Vedant asked on Dec 30 to drop "from my trading ledger" and "Percentages only"). The data is still percentages only.
- Tracking started Nov 10, 2026, so the longer ranges show everything so far.

## Reviews window
- Brought back Dec 31, 2026 (Vedant asked). It is a real XP window (`#reviews` in index.html), open on arrival and docked top right on desktop, so social proof is visible without a click; close or minimise sends it to the taskbar, and maximising shows every review in full. On phones it sits in the page flow right under the photo and balloon.
- Reviews live in `REVIEWS` in `content.js`: `name`, `url` (their site, the name links to it), `site` (link text), optional `img` (small round logo/photo), `text` (one string per paragraph, the person's words verbatim). Each review folds after a few lines with a "Read full review" button.
- First review: Leo Teles (leohealingheart.com), the site built for him.

## Old Versions
- Bottom-right "Old Versions" folder (`side: "corner"`) shows screenshots of past designs from `img/old/`. When the design changes again, screenshot the current site into `img/old/v2.webp` and add a `<figure>` to that folder's html in `content.js`.

## Still to do
- Music: YouTube links.
- Gaming: Dota 2. Window shows live rank, all-time win rate and last-20 record from the OpenDota API (`loadDota` in app.js, player 88101533; needs his Dota "Expose Public Match Data" on) plus a Dotabuff link. Twitch/YouTube links to come when he starts streaming.
- resume.pdf: lives at the repo root (`resume.pdf`). Vedant chose to publish it with the phone number included. The Resume.pdf window shows the whole resume as HTML (the `resume` entry in `FOLDERS`, styles under `.cv` in style.css) with a Download PDF button, so when the resume changes, replace `resume.pdf` AND update that HTML, and bump the `?v=` on the download link. The HTML copy leaves the phone number out (site rule).

## Webull auto-sync idea (not built)
Webull has an official OpenAPI (https://developer.webull.com) with Account Balance, Account Positions and Order History endpoints (Python SDK: `webull-openapi-python-sdk`).
1. Apply for it: webull.com, log in, avatar menu, Developer Tool, OpenAPI Management, My Application. Review takes 1-2 working days. Then create an App Key + App Secret under API Keys Management. (Use read-only access if offered.)
2. The keys must **never** be in this public repo or in browser JavaScript. Store them as GitHub Actions secrets (repo Settings, Secrets and variables, Actions).
3. A scheduled GitHub Action (e.g. daily) runs a small Python script that calls the API and writes `data/markets.json`, then commits it. The markets window reads that JSON.
4. Privacy: publish % returns, tickers and dates, not dollar balances or account IDs, unless Vedant explicitly wants dollar amounts public.

## Robinhood (not built, CHOSEN)
Vedant decided to use Robinhood instead of Webull for the financial markets window. Ignore the Webull plan unless he changes his mind.
- No official API key for stocks like Webull has. The official Crypto Trading API (docs.robinhood.com/crypto/trading) covers crypto only.
- Official option for stocks: the Robinhood Trading MCP (https://agent.robinhood.com/mcp/trading). Add it in Claude Desktop (Settings > Connectors > Add custom connector) or Claude Code, then sign in. It can read all accounts, positions, balances and order history. It can also place trades (only in a separate "Agentic" account), so only ask it to read.
- Simple manual flow: every so often ask Claude, with the connector on, to update `data/markets.json` (% returns, tickers, dates only) and push. This is not unattended: the connector signs in through your browser.
- Avoid unofficial libraries (e.g. robin_stocks) that log in with your password. They can break, and they put your login in a script.

## How assets were made (`tools/`)
- `tools/icons/icons.py`: Blender (4.2, Cycles CPU) script that renders each desktop icon to a transparent PNG: `blender -b -P icons.py -- OUTDIR [names]`. The PNGs were then resized to webp with Pillow.
- `tools/previews/rec.py URL NAME`: records a scrolling video of a website with Playwright and compresses it with ffmpeg into `img/builds/NAME.mp4`. Run it from `tools/previews/`.
- `tools/portrait-3d/`: `gs.py` is a small CPU Gaussian-splat renderer (numba) and `turntable.py` renders 60 frames of the Scaniverse scan. The scan's vertex data was first converted from `.ply` to `raw.npy` (a numpy structured array with the PLY property names). Frames were combined into the animated WebP with Pillow.
