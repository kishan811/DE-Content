# Data Engineering Hub

Static interactive web application (deployed directly from `/docs` via GitHub Pages) containing structured Data Engineering guides, GCP architectures & exam prep, 14 hands-on mini projects, practice datasets, and company interview experiences.

## Repo Layout

- `docs/` — Standalone static web app (`HTML` + `CSS` + `Vanilla ES Modules` + `JSON` bundles). No build step or backend required.
- Raw local reference folders (`CORE TOPICS/`, `GCP/`, `MINI PROJECTS/`, `ADDITIONAL/`) are excluded via `.gitignore` and are not pushed to Git.

## Adding or Updating Content Later

1. Edit or add structured guide JSON files in `docs/data/core/`, `docs/data/gcp/`, or `docs/data/additional/` (and register new topics in the matching `index.json`), or add projects in `docs/js/data/miniProjectsData.js`.
2. Preview locally from the repo root:
   ```bash
   python3 -m http.server 8765 --directory docs
   ```
3. Commit and push to `main` — GitHub Pages automatically republishes from `/docs`.
