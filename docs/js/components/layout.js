import { icons } from '../utils/icons.js';
import { getTheme, escapeHtml } from '../utils/state.js';
import { MINI_PROJECTS, PRACTICE_DATASETS } from '../data/miniProjectsData.js';

export function renderNavbar(currentRoute) {
  const theme = getTheme();
  const navItems = [
    { label: 'Home', href: '#/', match: (r) => r === '/' || r === '' },
    { label: 'Core Topics', href: '#/core-topics', match: (r) => r.startsWith('/core-topics') },
    { label: 'GCP', href: '#/gcp', match: (r) => r.startsWith('/gcp') },
    { label: 'Mini Projects', href: '#/mini-projects', match: (r) => r.startsWith('/mini-projects') },
    { label: 'Additional', href: '#/additional', match: (r) => r.startsWith('/additional') }
  ];

  const linksHtml = navItems
    .map((item) => {
      const isActive = item.match(currentRoute);
      return `
        <a href="${item.href}" class="nav-link ${isActive ? 'active' : ''}" data-nav>
          <span>${item.label}</span>
        </a>
      `;
    })
    .join('');

  const mobileLinksHtml = navItems
    .map((item) => {
      const isActive = item.match(currentRoute);
      return `
        <a href="${item.href}" class="mobile-nav-item ${isActive ? 'active' : ''}" data-mobile-nav>
          <span>${item.label}</span>
          ${icons.arrowRight(14)}
        </a>
      `;
    })
    .join('');

  return `
    <header class="navbar">
      <div class="container navbar-inner">
        <a href="#/" class="brand" aria-label="Data Engineering Hub Home">
          <div class="brand-mark">DE</div>
          <div class="brand-text">
            <span class="brand-name">DE Hub</span>
            <span class="brand-sub">Data Engineering</span>
          </div>
        </a>

        <nav class="nav-links" aria-label="Primary navigation">
          ${linksHtml}
        </nav>

        <div class="nav-actions">
          <button type="button" class="search-trigger" id="open-cmd-palette" aria-label="Quick search">
            ${icons.search(16)}
            <span class="search-trigger-label">Search</span>
            <span class="kbd">⌘K</span>
          </button>

          <button
            type="button"
            class="icon-btn theme-toggle"
            id="theme-toggle-btn"
            aria-label="Toggle dark and light theme"
            title="Switch to ${theme === 'dark' ? 'light' : 'dark'} theme"
          >
            ${theme === 'dark' ? icons.sun(18) : icons.moon(18)}
          </button>

          <button
            type="button"
            class="icon-btn mobile-menu-btn"
            id="mobile-menu-open"
            aria-label="Open navigation menu"
          >
            ${icons.menu(20)}
          </button>
        </div>
      </div>
    </header>

    <div class="mobile-drawer-backdrop" id="mobile-drawer-backdrop"></div>
    <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile navigation">
      <div class="mobile-drawer-header">
        <div class="brand">
          <div class="brand-mark">DE</div>
          <div class="brand-text">
            <span class="brand-name">DE Hub</span>
            <span class="brand-sub">Data Engineering</span>
          </div>
        </div>
        <button type="button" class="icon-btn" id="mobile-menu-close" aria-label="Close menu">
          ${icons.close(18)}
        </button>
      </div>
      <div class="mobile-nav-list">
        ${mobileLinksHtml}
      </div>
      <div style="margin-top:auto; padding-top:16px; border-top:1px solid var(--border-subtle); font-size:0.8rem; color:var(--text-muted);">
        Structured Data Engineering Curriculum — Desktop, Tablet &amp; Mobile.
      </div>
    </aside>
  `;
}

export function renderCommandPalette() {
  return `
    <div class="modal-backdrop" id="cmd-palette-modal" role="dialog" aria-modal="true" aria-label="Quick search">
      <div class="modal-panel">
        <div class="modal-search-bar">
          ${icons.search(18)}
          <input type="text" id="cmd-palette-input" placeholder="Search Core Topics, GCP, Mini Projects, Interviews, Datasets..." autocomplete="off" />
          <button type="button" class="icon-btn" id="cmd-palette-close" aria-label="Close search" style="width:30px;height:30px;">
            ${icons.close(16)}
          </button>
        </div>
        <div class="modal-results" id="cmd-palette-results"></div>
      </div>
    </div>
  `;
}

const QUICK_TOPICS = [
  { label: 'SQL Mastery (Notes, 175+ Theory, 170+ Coding)', href: '#/core-topics/sql', group: 'Core Topics' },
  { label: 'PySpark & Spark (Functions, Data Cleaning, 166+ Q&A)', href: '#/core-topics/pyspark', group: 'Core Topics' },
  { label: 'Python, Pandas & NumPy', href: '#/core-topics/python', group: 'Core Topics' },
  { label: 'Data Modeling', href: '#/core-topics/data-modeling', group: 'Core Topics' },
  { label: 'Data Warehousing', href: '#/core-topics/data-warehousing', group: 'Core Topics' },
  { label: 'System Design for DEs (Batch & Streaming)', href: '#/core-topics/system-design', group: 'Core Topics' },
  { label: 'DSA for Data Engineers', href: '#/core-topics/dsa', group: 'Core Topics' },
  { label: 'Git & Version Control', href: '#/core-topics/git', group: 'Core Topics' },
  { label: 'Linux Commands', href: '#/core-topics/linux', group: 'Core Topics' },
  { label: 'CI/CD for Data Pipelines', href: '#/core-topics/cicd', group: 'Core Topics' },
  { label: 'BigQuery (Theory & Scenarios)', href: '#/gcp/bigquery', group: 'GCP' },
  { label: 'Cloud Dataflow (Beam)', href: '#/gcp/dataflow', group: 'GCP' },
  { label: 'Cloud Dataproc (Spark/Hadoop)', href: '#/gcp/dataproc', group: 'GCP' },
  { label: 'Cloud Composer (Airflow)', href: '#/gcp/cloud-composer', group: 'GCP' },
  { label: 'Cloud Pub/Sub', href: '#/gcp/pubsub', group: 'GCP' },
  { label: 'Cloud Data Fusion', href: '#/gcp/data-fusion', group: 'GCP' },
  { label: 'Cloud Functions', href: '#/gcp/cloud-function', group: 'GCP' },
  { label: 'Cloud Bigtable', href: '#/gcp/cloud-bigtable', group: 'GCP' },
  { label: 'Google Cloud Storage (GCS)', href: '#/gcp/gcs', group: 'GCP' },
  { label: 'Certification: Professional Data Engineer', href: '#/gcp/cert-pde', group: 'GCP' },
  { label: 'Certification: Associate Cloud Engineer', href: '#/gcp/cert-ace', group: 'GCP' },
  { label: 'Certification: Professional Cloud Architect', href: '#/gcp/cert-pca', group: 'GCP' },
  { label: '30 Company Interview Experiences (Google, Amazon, Uber...)', href: '#/additional/interviews', group: 'Additional' },
  { label: 'Personal Notes (Spark 1-8, Hive, HBase, Scala, Sqoop)', href: '#/additional/personal-notes', group: 'Additional' },
  { label: 'Resumes, AI Prompts & 6 Templates', href: '#/additional/resumes', group: 'Additional' },
  { label: 'GCP Data Engineer Roadmap', href: '#/additional/roadmap', group: 'Additional' },
  { label: 'Behavioral Interview Q&A', href: '#/additional/behavioral', group: 'Additional' },
  { label: 'Product Sense Interview for DEs', href: '#/additional/product-sense', group: 'Additional' },
  { label: 'LinkedIn & Naukri Profile Guides', href: '#/additional/linkedin', group: 'Additional' },
  { label: 'Referral Templates (Hiring Manager & LinkedIn)', href: '#/additional/referrals', group: 'Additional' }
];

export function renderPaletteResults(query) {
  const q = query.trim().toLowerCase();
  const topicMatches = QUICK_TOPICS.filter((item) =>
    !q ? item.group === 'Core Topics' : item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)
  ).slice(0, 6);

  const projectMatches = MINI_PROJECTS.filter((p) => {
    if (!q) return p.number <= 4;
    return (
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.techStack.some((t) => t.toLowerCase().includes(q)) ||
      `project ${p.number}`.includes(q)
    );
  }).slice(0, 6);

  const datasetMatches = PRACTICE_DATASETS.filter((d) => {
    if (!q) return false;
    return (
      d.name.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q)
    );
  }).slice(0, 4);

  if (topicMatches.length === 0 && projectMatches.length === 0 && datasetMatches.length === 0) {
    return `<div style="padding:24px; text-align:center; color:var(--text-muted); font-size:0.9rem;">No matching topics, projects, or datasets for "${escapeHtml(query)}".</div>`;
  }

  let html = '';
  if (topicMatches.length > 0) {
    html += `<div style="padding:6px 10px; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted);">Curriculum &amp; Guides</div>`;
    html += topicMatches
      .map(
        (t) => `
      <a href="${t.href}" class="modal-result-item" data-palette-link>
        <div style="min-width:0;">
          <div style="font-weight:600; font-size:0.9rem;">${escapeHtml(t.label)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${escapeHtml(t.group)}</div>
        </div>
        ${icons.arrowRight(15)}
      </a>
    `
      )
      .join('');
  }

  if (projectMatches.length > 0) {
    html += `<div style="padding:10px 10px 6px; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted);">Mini Projects</div>`;
    html += projectMatches
      .map(
        (p) => `
      <a href="#/mini-projects/${p.id}" class="modal-result-item" data-palette-link>
        <div style="min-width:0;">
          <div style="font-weight:600; font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            <span style="color:var(--accent-primary); font-family:var(--font-mono); margin-right:6px;">#${String(p.number).padStart(2, '0')}</span>
            ${escapeHtml(p.title)}
          </div>
          <div style="font-size:0.76rem; color:var(--text-muted); margin-top:2px;">
            ${p.techStack.slice(0, 4).map(escapeHtml).join(' · ')}
          </div>
        </div>
        ${icons.arrowRight(15)}
      </a>
    `
      )
      .join('');
  }

  if (datasetMatches.length > 0) {
    html += `<div style="padding:10px 10px 6px; font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted);">Practice Datasets</div>`;
    html += datasetMatches
      .map(
        (d) => `
      <a href="#/mini-projects/datasets" class="modal-result-item" data-palette-link>
        <div style="min-width:0;">
          <div style="font-weight:600; font-size:0.9rem;">${escapeHtml(d.name)}</div>
          <div style="font-size:0.76rem; color:var(--text-muted);">${escapeHtml(d.category)}</div>
        </div>
        ${icons.database(15)}
      </a>
    `
      )
      .join('');
  }

  return html;
}

export function renderFooter() {
  return `
    <footer class="footer">
      <div class="container footer-inner">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <span class="badge badge-primary">${icons.shield(13)} Original Content © Kishan Singhal</span>
          <span>All rights reserved.</span>
        </div>
        <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
          <a href="#/core-topics" style="color:var(--text-secondary); font-weight:500;">Core Topics</a>
          <a href="#/gcp" style="color:var(--text-secondary); font-weight:500;">GCP</a>
          <a href="#/mini-projects" style="color:var(--text-secondary); font-weight:500;">Mini Projects</a>
          <a href="#/additional" style="color:var(--text-secondary); font-weight:500;">Additional</a>
        </div>
      </div>
    </footer>
  `;
}
