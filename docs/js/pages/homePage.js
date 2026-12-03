import { icons } from '../utils/icons.js';
import { SITE_SECTIONS, MINI_PROJECTS, PRACTICE_DATASETS } from '../data/miniProjectsData.js';
import { getCompletedIds } from '../utils/state.js';

export function renderHomePage() {
  const completedCount = getCompletedIds().size;

  const folderIcons = {
    'mini-projects': { icon: icons.layers(18), bg: 'var(--accent-primary-soft)', color: 'var(--accent-primary)' },
    'core-topics': { icon: icons.folder(18), bg: 'var(--accent-violet-soft)', color: 'var(--accent-violet)' },
    gcp: { icon: icons.cloud(18), bg: 'var(--accent-secondary-soft)', color: 'var(--accent-secondary)' },
    additional: { icon: icons.briefcase(18), bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)' }
  };

  return `
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <div class="hero-eyebrow">
            <span class="status-dot"></span>
            <span>End-to-End Data Engineering Curriculum</span>
          </div>

          <h1 class="hero-title">
            Master <span class="gradient-text">Data Engineering</span> from Pipelines to Production.
          </h1>

          <p class="hero-desc">
            A structured, responsive knowledge hub turning a complete Data Engineering curriculum into an interactive web experience — spanning <strong>Core Topics</strong>, <strong>GCP Services &amp; Certs</strong>, <strong>14 Mini Projects</strong>, and <strong>30 Company Interview Experiences</strong>.
          </p>

          <div class="hero-cta">
            <a href="#/core-topics" class="btn btn-primary">
              <span>Start Core Topics</span>
              ${icons.arrowRight(16)}
            </a>
            <a href="#/mini-projects" class="btn btn-secondary">
              ${icons.layers(16)}
              <span>Mini Projects</span>
            </a>
          </div>

          <div class="hero-metrics">
            <div class="metric-box">
              <div class="metric-val">47</div>
              <div class="metric-lbl">Core Guides</div>
            </div>
            <div class="metric-box">
              <div class="metric-val">12</div>
              <div class="metric-lbl">GCP Modules</div>
            </div>
            <div class="metric-box">
              <div class="metric-val">${MINI_PROJECTS.length}</div>
              <div class="metric-lbl">Mini Projects</div>
            </div>
            <div class="metric-box">
              <div class="metric-val">30</div>
              <div class="metric-lbl">Interviews</div>
            </div>
          </div>
        </div>

        <div class="hero-panel">
          <div class="hero-panel-header">
            <div class="window-dots">
              <span></span><span></span><span></span>
            </div>
            <span class="badge badge-neutral" style="font-family:var(--font-mono); font-size:0.72rem;">DE Content/</span>
          </div>

          <div class="folder-tree">
            ${SITE_SECTIONS.map((sec) => {
              const style = folderIcons[sec.key];
              return `
                <a href="${sec.route}" class="folder-node">
                  <div class="folder-node-left">
                    <div class="folder-icon" style="background:${style.bg}; color:${style.color};">
                      ${style.icon}
                    </div>
                    <div style="min-width:0;">
                      <div class="folder-title">${sec.folder}</div>
                      <div class="folder-meta">${sec.countLabel}</div>
                    </div>
                  </div>
                  ${
                    sec.status === 'live'
                      ? `<span class="badge badge-secondary">Explore</span>`
                      : `<span class="badge badge-neutral">Next Phase</span>`
                  }
                </a>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </section>

    <section class="section-block">
      <div class="container">
        <div class="section-header">
          <div>
            <h2 class="section-title">Curriculum Architecture</h2>
            <p class="section-subtitle">
              Organized into four core pillars covering projects, theory, cloud services, and interview prep.
            </p>
          </div>
          <a href="#/additional/interviews" class="btn btn-ghost btn-sm">
            <span>30 Company Interviews</span>
            ${icons.arrowRight(15)}
          </a>
        </div>

        <div class="pillars-grid">
          ${SITE_SECTIONS.map((sec, idx) => {
            const style = folderIcons[sec.key];
            return `
              <a href="${sec.route}" class="pillar-card stagger-card" style="--stagger:${idx};">
                <div class="pillar-top">
                  <div style="display:flex; align-items:center; gap:12px;">
                    <div class="folder-icon" style="background:${style.bg}; color:${style.color}; width:42px; height:42px;">
                      ${style.icon}
                    </div>
                    <div>
                      <div style="font-family:var(--font-mono); font-size:0.72rem; color:var(--text-muted);">${sec.folder}/</div>
                      <h3 style="margin:0; font-family:var(--font-display); font-size:1.12rem;">${sec.title}</h3>
                    </div>
                  </div>
                  ${
                    sec.status === 'live'
                      ? `<span class="badge badge-secondary">${icons.sparkles(12)} Ready</span>`
                      : `<span class="badge badge-neutral">Queued</span>`
                  }
                </div>

                <p style="margin:0; color:var(--text-secondary); font-size:0.9rem;">
                  ${sec.description}
                </p>

                <div class="pillar-tags">
                  ${sec.subfolders.slice(0, 6).map((sf) => `<span class="tag-chip">${sf}</span>`).join('')}
                  ${sec.subfolders.length > 6 ? `<span class="tag-chip">+${sec.subfolders.length - 6} more</span>` : ''}
                </div>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    </section>
  `;
}
