# Karthik Saraf · Portfolio

Personal portfolio for a Forward Deployed Engineer. Plain HTML, CSS and JavaScript with no build step.

**Live:** https://karthiksaraf.dev

## What's inside

- A short **KS intro** (3D letters drawn on a canvas), replayable from the footer
- Pixel-art cursor, synthesized UI sounds (Web Audio, no audio files) with an on/off switch, light and dark mode
- **Experience**, **projects** with Prepd featured (including a 29-second tour of its real app screens), **highlights**, **how I work**
- **Live demos**
  - *Cutover*: kill a checkpointed 1,000-row migration midway and resume it with zero duplicates (or turn checkpoints off and watch duplicates pile up)
  - *Dockside*: a budget slider that picks the cheapest of 81 supply-recovery strategies
  - *Eligibility*: synthetic insurance-eligibility reconciliation (auto-resolve, retry queue, human review)
- **Recently shipped**: my latest public commits, live from GitHub (`api/activity.js`)
- **Case studies** (`/projects/*`) and **notes** (`/notes/*`)
- **Ask about my work**: chat answered by Google Gemini from a fixed set of sources, with citations (`api/chat.js`, sources in `api/_corpus.js`)
- In-page résumé viewer with PDF download, ⌘K / Ctrl K command menu on every page
- Reduced-motion support, Vercel Web Analytics
- **Prepd's landing page** at `/prepd`

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The homepage: structure, styles and behaviour |
| `assets/site.css`, `assets/site.js` | Shared style and behaviour for the case studies and notes |
| `assets/cmdk.js` | ⌘K command menu, used on every page |
| `assets/fonts/` | Switzer, from Fontshare (free for commercial use) |
| `assets/avatar.png` | 3D portrait |
| `assets/prepd/` | Prepd tour video, its poster, and `make-tour.swift`, which builds the video from Prepd's screenshots |
| `demos.js` | Cutover, Dockside and Eligibility simulations |
| `resume.pdf`, `resume-*.png` | Résumé file and its page images |
| `og.png` | Social preview image |
| `projects/`, `notes/` | Case study and note pages |
| `prepd/` | Prepd's landing page, privacy page and installer |
| `api/chat.js`, `api/_corpus.js` | Chat function and the only sources it may answer from |
| `api/activity.js` | Latest public GitHub commits (repo, message, date and link only), cached 30 minutes |
| `vercel.json`, `robots.txt`, `sitemap.xml`, `404.html` | Hosting config and SEO |

## Keeping it fresh

- **Now line**: edit `NOW` in `index.html` (reading, learning). Prepd's version is read from `prepd/version.json` automatically.
- **Recently shipped** updates itself from GitHub.
- **New note**: copy a page in `notes/`, then add it to `notes/index.html`, the notes grid in `index.html`, `assets/cmdk.js`, `sitemap.xml` and, if the chat should know it, `api/_corpus.js`.

## Run locally

```sh
npx vercel dev      # serves the pages and the functions in api/
```

Plain `python3 -m http.server` also works for the pages, but not for the chat or Recently shipped.

## Deploy

Hosted on Vercel. Every push to `main` deploys automatically.

The chat needs one environment variable in the Vercel project: `GEMINI_API_KEY` (Production), from Google AI Studio. Optional: `GEMINI_MODEL` to choose the model (default: the newest stable Flash-Lite model the key can use, found automatically; Flash-Lite has the most generous free-tier daily quota). Without a key the chat replies that it isn't available; the rest of the site is unaffected. The function's own rate limits are per instance and best-effort; Gemini's quota is the hard ceiling.

`api/activity.js` works without any setup. Optional: `GITHUB_TOKEN` raises GitHub's rate limit.

To change what the chat knows, edit `api/_corpus.js`. Keep every statement true; the assistant repeats it.
