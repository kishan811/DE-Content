import { icons } from '../utils/icons.js';
import { PRACTICE_DATASETS, SITE_SECTIONS } from '../data/miniProjectsData.js';
import { escapeHtml } from '../utils/state.js';

export function renderDatasetsPage(uiState) {
  const categories = ['All', ...new Set(PRACTICE_DATASETS.map((d) => d.category))];
  const activeCat = uiState.datasetFilter || 'All';
  const query = (uiState.datasetSearch || '').trim().toLowerCase();

  const filtered = PRACTICE_DATASETS.filter((d) => {
    const matchCat = activeCat === 'All' || d.category === activeCat;
    const matchQ =
      !query ||
      d.name.toLowerCase().includes(query) ||
      d.description.toLowerCase().includes(query) ||
      d.category.toLowerCase().includes(query) ||
      d.url.toLowerCase().includes(query);
    return matchCat && matchQ;
  });

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/mini-projects">Mini Projects</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Datasets to Practice</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.75rem, 3.2vw, 2.4rem);">
              100+ Datasets to Practice &amp; Build Projects
            </h1>
            <p class="section-subtitle">
              22 curated open dataset repositories &amp; cloud catalogs for hands-on data pipelines.
            </p>
          </div>
          <span class="badge badge-secondary">${icons.database(13)} 22 Open Portals</span>
        </div>

        <div class="subnav-tabs" role="tablist">
          <a href="#/mini-projects" class="subnav-tab" role="tab" aria-selected="false">
            ${icons.layers(16)}
            <span>Projects (14)</span>
          </a>
          <a href="#/mini-projects/datasets" class="subnav-tab active" role="tab" aria-selected="true">
            ${icons.database(16)}
            <span>Datasets to Practice (${PRACTICE_DATASETS.length})</span>
          </a>
        </div>
      </div>
    </section>

    <section class="container">
      <div class="toolbar">
        <div class="toolbar-top">
          <div class="search-box">
            ${icons.search(17)}
            <input
              type="text"
              class="search-input"
              id="dataset-search-input"
              value="${escapeHtml(uiState.datasetSearch || '')}"
              placeholder="Search datasets (BigQuery, Kaggle, AWS, logs, census, energy...)"
              aria-label="Search datasets"
            />
            ${
              uiState.datasetSearch
                ? `<button type="button" class="clear-search" id="clear-dataset-search" aria-label="Clear search">${icons.close(14)}</button>`
                : ''
            }
          </div>
          <span id="datasets-count-label" style="font-size:0.82rem; color:var(--text-muted); font-weight:500;">
            Showing ${filtered.length} of ${PRACTICE_DATASETS.length} portals
          </span>
        </div>

        <div class="filter-chips">
          ${categories
            .map(
              (cat) => `
              <button type="button" class="filter-chip ${activeCat === cat ? 'active' : ''}" data-dataset-filter="${escapeHtml(cat)}">
                ${escapeHtml(cat)}
              </button>
            `
            )
            .join('')}
        </div>
      </div>

      <div id="datasets-results-region">
        ${renderDatasetsResultsMarkup(filtered, false)}
      </div>
    </section>
  `;
}

export function getFilteredDatasets(uiState) {
  const activeCat = uiState.datasetFilter || 'All';
  const query = (uiState.datasetSearch || '').trim().toLowerCase();
  return PRACTICE_DATASETS.filter((d) => {
    const matchCat = activeCat === 'All' || d.category === activeCat;
    const matchQ =
      !query ||
      d.name.toLowerCase().includes(query) ||
      d.description.toLowerCase().includes(query) ||
      d.category.toLowerCase().includes(query) ||
      d.url.toLowerCase().includes(query);
    return matchCat && matchQ;
  });
}

export function renderDatasetsResultsMarkup(filtered, skipAnim = false) {
  if (filtered.length === 0) {
    return `
      <div class="detail-card" style="text-align:center; padding:40px 20px; margin-bottom:48px;">
        <h3 style="margin:0 0 8px;">No matching dataset portals</h3>
        <p style="margin:0; color:var(--text-secondary);">Try another keyword or switch category to "All".</p>
      </div>
    `;
  }
  return `
    <div class="datasets-grid">
      ${filtered
        .map(
          (ds, idx) => `
          <article class="dataset-card ${skipAnim ? '' : 'stagger-card'}" style="--stagger:${idx};">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <span class="badge badge-secondary">${escapeHtml(ds.category)}</span>
              <div style="display:flex; gap:6px;">
                <button type="button" class="icon-btn" style="width:30px;height:30px;" data-copy-url="${escapeHtml(ds.url)}" title="Copy dataset URL" aria-label="Copy dataset URL">
                  ${icons.copy(13)}
                </button>
                <a href="${escapeHtml(ds.url)}" target="_blank" rel="noopener noreferrer" class="icon-btn" style="width:30px;height:30px;" title="Visit portal" aria-label="Visit dataset portal">
                  ${icons.external(13)}
                </a>
              </div>
            </div>
            <h2 style="margin:2px 0 0; font-family:var(--font-display); font-size:1.02rem; line-height:1.3;">
              <a href="${escapeHtml(ds.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ds.name)}</a>
            </h2>
            <p style="margin:0; font-size:0.86rem; color:var(--text-secondary);">
              ${escapeHtml(ds.description)}
            </p>
            <div class="dataset-url" style="margin-top:auto; padding-top:8px; border-top:1px solid var(--border-subtle);">
              ${escapeHtml(ds.url)}
            </div>
          </article>
        `
        )
        .join('')}
    </div>
  `;
}

export function renderUpcomingSectionPage(sectionKey) {
  const section = SITE_SECTIONS.find((s) => s.key === sectionKey);
  if (!section) return '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">${escapeHtml(section.folder)}</span>
        </div>

        <div class="detail-card" style="padding:36px; margin-top:8px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
            <span class="badge badge-amber">Phase 2 Roadmap</span>
            <span class="badge badge-neutral" style="font-family:var(--font-mono);">${escapeHtml(section.folder)}/</span>
          </div>

          <h1 class="section-title" style="font-size:clamp(1.7rem, 3vw, 2.3rem); margin-bottom:10px;">
            ${escapeHtml(section.title)}
          </h1>
          <p style="margin:0 0 24px; color:var(--text-secondary); max-width:65ch; font-size:1rem;">
            ${escapeHtml(section.description)}
          </p>

          <h2 style="font-family:var(--font-display); font-size:1.05rem; margin:0 0 12px;">
            Subfolders Ready to Build (${section.countLabel})
          </h2>
          <div class="pillar-tags" style="margin-bottom:28px;">
            ${section.subfolders.map((sf) => `<span class="tag-chip">${escapeHtml(sf)}</span>`).join('')}
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; padding-top:18px; border-top:1px solid var(--border-subtle);">
            <span style="font-size:0.88rem; color:var(--text-muted);">
              Once you review and approve the <strong>Mini Projects</strong> section, we will populate all subfolders here with full interactive content.
            </span>
            <a href="#/mini-projects" class="btn btn-primary">
              <span>Review Mini Projects</span>
              ${icons.arrowRight(15)}
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}
