# Data Engineering Hub

Interactive static web application for end-to-end **Data Engineering** preparation—built with zero build steps (`HTML` + `CSS` + `Vanilla ES Modules` + pre-extracted `JSON` bundles) and served directly from `/docs` on **GitHub Pages**.

**Live Site (after enabling GitHub Pages on `main` / `/docs`):**  
`https://kishan811.github.io/DE-Content/`

---

## Features

- **1-Page Interactive Book Reader:** Realistic curled-corner page-turn animation (hover/drag corner, swipe on touch screens, keyboard `ArrowLeft`/`ArrowRight`, or Next/Prev controls), reflowed logically so Questions, Answers, and Code Blocks never split mid-item.
- **Live Book Index (Table of Contents):** Dynamically builds a clickable dotted-leader Table of Contents mapped to actual website page numbers (`Page 1..N`), visible by default on multi-page guides.
- **Distinct Q&A Layout:** Highlighted Question banners (`Q1`, `Q2`, …) paired with shaded Answer containers and step badges (`Step 1`, `Step 2`, …).
- **macOS-Style Dark Code Windows:** Automatic SQL, Python, PySpark, Shell, and Scala code-block detection with syntax highlighting and 1-click Copy buttons.
- **Responsive Across All Screens:** Works seamlessly across laptop, tablet, and mobile with **Light & Dark theme** persistence and **`Cmd/Ctrl + K` global search**.
- **100% Standalone `/docs` Deployment:** All content is embedded as structured JSON and JS modules inside `docs/`—no raw PDFs, `.docx`, `.txt` source files, or backend servers required.

---

## Content Included

1. **Core Topics (`docs/data/core/`):** 10 subjects across 47 guides — SQL, PySpark, Python, Data Modeling, Data Warehousing, System Design, DSA, Git, Linux, and CI/CD.
2. **GCP (`docs/data/gcp/`):** 9 GCP Data Services (BigQuery, Dataproc, Dataflow, Cloud Composer, Pub/Sub, Data Fusion, Bigtable, GCS, Cloud Functions) + 3 Certification guides (PDE, ACE, PCA).
3. **Mini Projects (`docs/js/data/miniProjectsData.js`):** 14 end-to-end hands-on DE projects with architecture pipelines, YouTube & GitHub links, completion tracker, plus 22 curated practice dataset portals.
4. **Additional (`docs/data/additional/`):** 30 company interview experience guides, 14 personal revision notes (Spark, Hive, HBase, Scala, Sqoop), resume guides/templates, and 11 career prep modules.

---

## Repository Structure

```text
.
├── .gitignore        # Keeps raw root PDF/DOCX/TXT folders local only
├── README.md         # Project overview, structure & publishing guide
└── docs/             # Standalone static site published via GitHub Pages
    ├── .nojekyll     # Enables ES module serving without Jekyll processing
    ├── index.html
    ├── styles/main.css
    ├── js/
    │   ├── app.js
    │   ├── components/
    │   ├── data/
    │   ├── pages/
    │   └── utils/
    └── data/
        ├── core/
        ├── gcp/
        └── additional/
```

---

## Local Preview & Future Updates

1. **Preview locally** (from repo root using Ruby or any static HTTP server):
   ```bash
   python3 -m http.server 8765 --directory docs
   ```
   Then open `http://127.0.0.1:8765/`.
2. **Add or edit topics later:**
   - Update or add topic JSON files under `docs/data/core/`, `docs/data/gcp/`, or `docs/data/additional/` (and register new topics in the corresponding `index.json`), or add projects in `docs/js/data/miniProjectsData.js`.
3. **Commit and push changes:**
   ```bash
   git add .gitignore README.md docs/
   git commit -m "Add new topic / update content"
   git push
   ```
   GitHub Pages automatically updates from `main` → `/docs`.
