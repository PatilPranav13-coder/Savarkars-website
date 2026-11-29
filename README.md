# Savarkars-website

An interactive historical website about Vinayak Damodar Savarkar, transferred from the existing Work site.

## Explore

- Chronology with people, places, and works filters
- Works, sources, and contextual notes
- Comparisons of ideas and historical records
- Image gallery with provenance and credits
- Light and dark display modes

## Run locally

This is a static HTML, CSS, and JavaScript site. No package installation or build is required.

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/`. The Works section is at `/#works`.

## GitHub Pages

Publish from **Settings → Pages → Deploy from a branch → main → /(root)**.
The root `.nojekyll` file tells Pages to serve the static files directly.

The configured project address is `https://patilpranav13-coder.github.io/Savarkars-website/` once GitHub Pages finishes its first deployment.

All local assets and JavaScript imports use relative paths, and navigation uses URL fragments, so the site works beneath the repository path.

## Files

- `index.html`: page structure
- `app.js`: navigation, filters, dialogs, and rendering
- `data.js`: historical records and source citations
- `comparisons.js`: comparisons of ideas
- `theme.js`: theme preference and controls
- `styles.css`: responsive layouts and visual styling
- `assets/`: the existing historical images and scans

## Sources and image credits

The website retains the source project's citations, editorial method, and image provenance. See the **Sources** and **Gallery** sections for individual source and image details. Third-party materials retain their respective rights and licenses.

## Transfer record

Transferred from `https://savarkar-life-in-records.meshlink-res-1707.chatgpt.site/`, saved version 3, source commit `4ae3b1586e7a61e027de6cc407ac5edc4b487538`. The website files are unchanged from that version; this repository adds GitHub Pages setup and this README.
