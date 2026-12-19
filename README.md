# Karthik Saraf · Portfolio

Personal portfolio for a Forward Deployed Engineer. Plain HTML, CSS and JavaScript with no build step.

**Live:** https://karthik-saraf.vercel.app

## What's inside

- Animated systems diagram (canvas) and scroll-driven reveals
- **Live demos**
  - *Cutover*: kill a checkpointed 1,000-row migration midway and resume it with zero duplicates (or turn checkpoints off and watch duplicates pile up)
  - *Dockside*: a budget slider that picks the cheapest of 81 supply-recovery strategies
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

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

Hosted on Vercel as a static site. Every push to `main` deploys automatically.
