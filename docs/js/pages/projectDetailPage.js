import { icons } from '../utils/icons.js';
import { MINI_PROJECTS } from '../data/miniProjectsData.js';
import { getCompletedIds, escapeHtml } from '../utils/state.js';

export function renderProjectDetailPage(projectId) {
  const index = MINI_PROJECTS.findIndex((p) => p.id === projectId);
  if (index === -1) {
    return `
      <section class="page-banner container" style="text-align:center; padding:64px 20px;">
        <h1 class="section-title">Project Not Found</h1>
        <p class="section-subtitle" style="margin-bottom:20px;">The requested mini project could not be located.</p>
        <a href="#/mini-projects" class="btn btn-primary">Back to Mini Projects</a>
      </section>
    `;
  }

  const project = MINI_PROJECTS[index];
  const prev = index > 0 ? MINI_PROJECTS[index - 1] : null;
  const next = index < MINI_PROJECTS.length - 1 ? MINI_PROJECTS[index + 1] : null;
  const isDone = getCompletedIds().has(project.id);

  const linkIcon = (type) => {
    if (type === 'video') return icons.video(16);
    if (type === 'github') return icons.github(16);
    return icons.article(16);
  };

  const linkBadge = (type) => {
    if (type === 'video') return '<span class="badge badge-rose">Video</span>';
    if (type === 'github') return '<span class="badge badge-neutral">Source Code</span>';
    if (type === 'freedium') return '<span class="badge badge-secondary">Free Mirror</span>';
    return '<span class="badge badge-violet">Article</span>';
  };

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/mini-projects">Mini Projects</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Project ${project.number}</span>
        </div>

        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="max-width:820px;">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px; flex-wrap:wrap;">
              <span class="project-num">PROJECT ${String(project.number).padStart(2, '0')}</span>
              <span class="badge badge-neutral">${project.techStack.length} Technologies</span>
            </div>
            <h1 class="section-title" style="font-size:clamp(1.6rem, 3vw, 2.25rem);">
              ${escapeHtml(project.title)}
            </h1>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button
              type="button"
              class="btn ${isDone ? 'btn-primary' : 'btn-secondary'}"
              data-toggle-complete="${project.id}"
            >
              ${icons.check(16)}
              <span>${isDone ? 'Completed' : 'Mark as Completed'}</span>
            </button>
            <a href="#/mini-projects" class="btn btn-ghost">
              ${icons.arrowLeft(16)}
              <span>All Projects</span>
            </a>
          </div>
        </div>
      </div>
    </section>

    <section class="container">
      <div class="detail-layout">
        <!-- Main Content Column -->
        <div style="display:flex; flex-direction:column; gap:20px; min-width:0;">
          <div class="detail-card">
            <h2 style="margin:0 0 10px; font-family:var(--font-display); font-size:1.15rem;">Project Overview</h2>
            <p style="margin:0; color:var(--text-secondary); font-size:0.98rem;">
              ${escapeHtml(project.summary)}
            </p>

            <h3 style="margin:22px 0 8px; font-family:var(--font-display); font-size:1rem;">Pipeline Architecture Flow</h3>
            <div class="pipeline-canvas">
              <div class="pipeline-flow">
                ${project.pipelineStages
                  .map(
                    (stage, idx) => `
                    <div class="pipeline-stage">
                      <span class="pipeline-stage-role">${escapeHtml(stage.role)}</span>
                      <span class="pipeline-stage-name">${escapeHtml(stage.name)}</span>
                    </div>
                    ${
                      idx < project.pipelineStages.length - 1
                        ? `<div class="pipeline-connector">${icons.arrowRight(18)}</div>`
                        : ''
                    }
                  `
                  )
                  .join('')}
              </div>
            </div>

            <h3 style="margin:22px 0 10px; font-family:var(--font-display); font-size:1rem;">Implementation Breakdown</h3>
            <div class="steps-timeline">
              ${project.steps
                .map(
                  (step, idx) => `
                  <div class="step-item">
                    <div class="step-index">${idx + 1}</div>
                    <div style="font-size:0.93rem; color:var(--text-primary);">${escapeHtml(step)}</div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <!-- Previous / Next Navigation -->
          <div class="detail-pagination">
            ${
              prev
                ? `<a href="#/mini-projects/${prev.id}" class="btn btn-secondary">
                     ${icons.arrowLeft(15)}
                     <span>Project ${prev.number}</span>
                   </a>`
                : '<span></span>'
            }
            ${
              next
                ? `<a href="#/mini-projects/${next.id}" class="btn btn-primary">
                     <span>Next: Project ${next.number}</span>
                     ${icons.arrowRight(15)}
                   </a>`
                : `<a href="#/mini-projects/datasets" class="btn btn-primary">
                     <span>Explore Practice Datasets</span>
                     ${icons.arrowRight(15)}
                   </a>`
            }
          </div>
        </div>

        <!-- Sidebar Column -->
        <aside style="display:flex; flex-direction:column; gap:20px; min-width:0;">
          <div class="detail-card">
            <h2 style="margin:0 0 14px; font-family:var(--font-display); font-size:1.08rem;">Project Resources &amp; Links</h2>
            <div class="resource-action-list">
              ${project.links
                .map(
                  (link) => `
                  <div class="resource-link-card">
                    <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="resource-link-main">
                      <span style="color:var(--accent-primary); flex-shrink:0;">${linkIcon(link.type)}</span>
                      <div class="resource-link-meta">
                        <div style="font-weight:600; font-size:0.88rem;">${escapeHtml(link.label)}</div>
                        <span class="resource-link-url">${escapeHtml(link.url)}</span>
                      </div>
                    </a>
                    <div class="resource-link-actions">
                      ${linkBadge(link.type)}
                      <button type="button" class="icon-btn" style="width:32px;height:32px;" data-copy-url="${escapeHtml(link.url)}" title="Copy URL" aria-label="Copy link">
                        ${icons.copy(14)}
                      </button>
                      <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="icon-btn" style="width:32px;height:32px;" title="Open in new tab" aria-label="Open external link">
                        ${icons.external(14)}
                      </a>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="detail-card">
            <h2 style="margin:0 0 12px; font-family:var(--font-display); font-size:1.08rem;">Tech Stack</h2>
            <div class="pillar-tags">
              ${project.techStack.map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
        </aside>
      </div>
    </section>
  `;
}
