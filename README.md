# Karthik Saraf · Portfolio

Personal portfolio for a Forward Deployed Engineer. Plain HTML, CSS and JavaScript with no build step.

**Live:** https://karthiksaraf.dev

## What's inside

- Animated systems diagram (canvas) and scroll-driven reveals
- **Live demos**
  - *Cutover*: kill a checkpointed 1,000-row migration midway and resume it with zero duplicates (or turn checkpoints off and watch duplicates pile up)
  - *Dockside*: a budget slider that picks the cheapest of 81 supply-recovery strategies
- **Eligibility demo**: synthetic insurance-eligibility reconciliation (auto-resolve, retry queue, human review)
- **Case studies** (`/projects/*`) and **notes** (`/notes/*`): static pages
- **Ask about my work**: chat answered by Google Gemini from a fixed set of sources, with citations (`api/chat.js`, sources in `api/_corpus.js`)
- In-page résumé viewer with PDF download
- ⌘K / Ctrl K command menu
- Light and dark mode, reduced-motion support
- Vercel Web Analytics

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and content |
| `styles.css` | All styling |
| `script.js` | Hero animation, scroll effects, projects, command menu, résumé viewer |
| `demos.js` | Cutover and Dockside simulations |
| `resume.pdf`, `resume-*.png` | Résumé file and its page images |
| `photo.jpg`, `og.png` | Profile photo and social preview image |
| `projects/`, `notes/` | Case study and note pages |
| `api/chat.js`, `api/_corpus.js` | Chat function and the only sources it may answer from |
| `vercel.json`, `robots.txt`, `sitemap.xml`, `404.html` | Hosting config and SEO |

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Hosted on Vercel. Every push to `main` deploys automatically.

The chat needs one environment variable in the Vercel project: `GEMINI_API_KEY` (Production), from Google AI Studio. Optional: `GEMINI_MODEL` to choose the model (default: the newest stable Flash-Lite model the key can use, found automatically; Flash-Lite has the most generous free-tier daily quota). Without a key the chat replies that it isn't available; the rest of the site is unaffected. The function's own rate limits are per instance and best-effort; Gemini's quota is the hard ceiling.

To change what the chat knows, edit `api/_corpus.js`. Keep every statement true; the assistant repeats it.
