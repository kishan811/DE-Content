import { icons } from '../utils/icons.js';
import { MINI_PROJECTS } from '../data/miniProjectsData.js';
import { getCompletedIds, escapeHtml } from '../utils/state.js';

const FILTER_OPTIONS = [
  'All',
  'Video',
  'Article',
  'GitHub',
  'BigQuery & Looker',
  'Airflow / Composer',
  'Dataflow / Beam',
  'dbt & Cloud Run'
];

export function renderMiniProjectsPage(uiState) {
  const completedSet = getCompletedIds();
  const completedCount = completedSet.size;
  const pct = Math.round((completedCount / MINI_PROJECTS.length) * 100);

  const query = (uiState.projectSearch || '').trim().toLowerCase();
  const activeFilter = uiState.projectFilter || 'All';
  const viewMode = uiState.projectView || 'grid';

  const filtered = MINI_PROJECTS.filter((p) => {
    const matchesFilter = activeFilter === 'All' || p.categories.includes(activeFilter);
    const matchesQuery =
      !query ||
      p.title.toLowerCase().includes(query) ||
      p.summary.toLowerCase().includes(query) ||
      p.techStack.some((t) => t.toLowerCase().includes(query)) ||
      `project ${p.number}`.includes(query);
    return matchesFilter && matchesQuery;
  });

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Mini Projects</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.75rem, 3.2vw, 2.4rem);">
              GCP &amp; Data Engineering Mini Projects
            </h1>
            <p class="section-subtitle">
              14 hands-on end-to-end projects + 22 curated practice dataset portals.
            </p>
          </div>
          <span class="badge badge-secondary">${icons.layers(13)} 14 Hands-On Pipelines</span>
        </div>

        <div class="subnav-tabs" role="tablist">
          <a href="#/mini-projects" class="subnav-tab active" role="tab" aria-selected="true">
            ${icons.layers(16)}
            <span>Projects (${MINI_PROJECTS.length})</span>
          </a>
          <a href="#/mini-projects/datasets" class="subnav-tab" role="tab" aria-selected="false">
            ${icons.database(16)}
            <span>Datasets to Practice (22)</span>
          </a>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <!-- Progress Tracker -->
      <div class="progress-strip">
        <div class="progress-track-wrap">
          <div class="progress-label-row">
            <span>Hands-on Build Progress</span>
            <span style="color:var(--accent-secondary); font-family:var(--font-mono);">${completedCount} / ${MINI_PROJECTS.length} Completed (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>
        <div style="font-size:0.82rem; color:var(--text-muted);">
          Mark projects complete as you build them — saved locally in your browser.
        </div>
      </div>

      <!-- Search + View Switcher + Filter Chips -->
      <div class="toolbar">
        <div class="toolbar-top">
          <div class="search-box">
            ${icons.search(17)}
            <input
              type="text"
              class="search-input"
              id="project-search-input"
              value="${escapeHtml(uiState.projectSearch || '')}"
              placeholder="Filter by title, BigQuery, Airflow, dbt, Dataflow, Flask..."
              aria-label="Search mini projects"
            />
            ${
              uiState.projectSearch
                ? `<button type="button" class="clear-search" id="clear-project-search" aria-label="Clear search">${icons.close(14)}</button>`
                : ''
            }
          </div>

          <div style="display:flex; align-items:center; gap:10px;">
            <span id="projects-count-label" style="font-size:0.82rem; color:var(--text-muted); font-weight:500;">
              Showing ${filtered.length} of ${MINI_PROJECTS.length}
            </span>
            <div class="view-switcher" role="group" aria-label="Layout view">
              <button type="button" class="view-btn ${viewMode === 'grid' ? 'active' : ''}" data-view-mode="grid">
                ${icons.grid(15)}
                <span>Grid</span>
              </button>
              <button type="button" class="view-btn ${viewMode === 'list' ? 'active' : ''}" data-view-mode="list">
                ${icons.list(15)}
                <span>List</span>
              </button>
            </div>
          </div>
        </div>

        <div class="filter-chips" role="group" aria-label="Project category filters">
          ${FILTER_OPTIONS.map(
            (cat) => `
            <button type="button" class="filter-chip ${activeFilter === cat ? 'active' : ''}" data-project-filter="${escapeHtml(cat)}">
              ${escapeHtml(cat)}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <!-- Results -->
      <div id="projects-results-region">
        ${renderProjectsResultsMarkup(filtered, completedSet, viewMode, false)}
      </div>
    </section>
  `;
}

export function renderProjectsResultsMarkup(filtered, completedSet, viewMode, skipAnim = false) {
  if (filtered.length === 0) {
    return `
      <div class="detail-card" style="text-align:center; padding:44px 20px;">
        <h3 style="margin:0 0 8px;">No matching projects found</h3>
        <p style="margin:0 0 18px; color:var(--text-secondary);">Try clearing your search query or switching back to "All".</p>
        <button type="button" class="btn btn-primary btn-sm" id="reset-project-filters">Reset Filters</button>
      </div>
    `;
  }
  return viewMode === 'grid'
    ? `<div class="projects-grid">${filtered.map((p, i) => renderProjectCard(p, completedSet.has(p.id), i, skipAnim)).join('')}</div>`
    : `<div class="projects-list">${filtered.map((p, i) => renderProjectRow(p, completedSet.has(p.id), i, skipAnim)).join('')}</div>`;
}

export function getFilteredProjects(uiState) {
  const query = (uiState.projectSearch || '').trim().toLowerCase();
  const activeFilter = uiState.projectFilter || 'All';
  return MINI_PROJECTS.filter((p) => {
    const matchesFilter = activeFilter === 'All' || p.categories.includes(activeFilter);
    const matchesQuery =
      !query ||
      p.title.toLowerCase().includes(query) ||
      p.summary.toLowerCase().includes(query) ||
      p.techStack.some((t) => t.toLowerCase().includes(query)) ||
      `project ${p.number}`.includes(query);
    return matchesFilter && matchesQuery;
  });
}

function renderResourceIcons(links) {
  const hasVideo = links.some((l) => l.type === 'video');
  const hasGithub = links.some((l) => l.type === 'github');
  const hasArticle = links.some((l) => l.type === 'medium' || l.type === 'freedium');

  return `
    <div class="resource-pills">
      ${hasVideo ? `<span class="badge badge-rose">${icons.video(12)} Video</span>` : ''}
      ${hasArticle ? `<span class="badge badge-violet">${icons.article(12)} Guide</span>` : ''}
      ${hasGithub ? `<span class="badge badge-neutral">${icons.github(12)} Code</span>` : ''}
    </div>
  `;
}

function renderProjectCard(project, isDone, idx, skipAnim = false) {
  return `
    <article class="project-card ${skipAnim ? '' : 'stagger-card'} ${isDone ? 'completed' : ''}" style="--stagger:${idx};">
      <div class="project-card-top">
        <span class="project-num">PROJECT ${String(project.number).padStart(2, '0')}</span>
        <button
          type="button"
          class="complete-toggle ${isDone ? 'done' : ''}"
          data-toggle-complete="${project.id}"
          aria-pressed="${isDone}"
        >
          ${icons.check(13)}
          <span>${isDone ? 'Completed' : 'Mark Done'}</span>
        </button>
      </div>

      <h2 class="project-title">
        <a href="#/mini-projects/${project.id}">${escapeHtml(project.title)}</a>
      </h2>

      <p class="project-summary">${escapeHtml(project.summary)}</p>

      <div class="mini-pipeline" aria-label="Pipeline architecture flow">
        ${project.pipelineStages
          .slice(0, 4)
          .map(
            (st, i) =>
              `<span class="mini-node">${escapeHtml(st.name)}</span>${
                i < Math.min(project.pipelineStages.length, 4) - 1 ? '<span class="mini-arrow">→</span>' : ''
              }`
          )
          .join('')}
        ${project.pipelineStages.length > 4 ? `<span class="mini-arrow">+${project.pipelineStages.length - 4}</span>` : ''}
      </div>

      <div class="pillar-tags">
        ${project.techStack.slice(0, 4).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
      </div>

      <div class="project-card-footer">
        ${renderResourceIcons(project.links)}
        <a href="#/mini-projects/${project.id}" class="btn btn-primary btn-sm">
          <span>Open</span>
          ${icons.arrowRight(14)}
        </a>
      </div>
    </article>
  `;
}

function renderProjectRow(project, isDone, idx, skipAnim = false) {
  return `
    <article class="project-row ${skipAnim ? '' : 'stagger-card'}" style="--stagger:${idx};">
      <div style="display:flex; align-items:center; gap:10px;">
        <span class="project-num">PROJECT ${String(project.number).padStart(2, '0')}</span>
        <button
          type="button"
          class="complete-toggle ${isDone ? 'done' : ''}"
          data-toggle-complete="${project.id}"
          aria-pressed="${isDone}"
        >
          ${icons.check(13)}
          <span>${isDone ? 'Done' : 'Mark'}</span>
        </button>
      </div>

      <div style="min-width:0;">
        <h2 class="project-title" style="margin-bottom:4px;">
          <a href="#/mini-projects/${project.id}">${escapeHtml(project.title)}</a>
        </h2>
        <div style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:8px;">
          ${escapeHtml(project.summary)}
        </div>
        <div class="pillar-tags">
          ${project.techStack.map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        ${renderResourceIcons(project.links)}
        <a href="#/mini-projects/${project.id}" class="btn btn-primary btn-sm">
          <span>View Pipeline</span>
          ${icons.arrowRight(14)}
        </a>
      </div>
    </article>
  `;
}
