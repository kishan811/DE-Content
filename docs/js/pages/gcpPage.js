import { icons } from '../utils/icons.js';
import { escapeHtml } from '../utils/state.js';
import { renderDocumentReader, getReadDocIds } from '../components/docReader.js';

const gcpCache = new Map();

export async function loadGcpIndex() {
  if (gcpCache.has('__index__')) return gcpCache.get('__index__');
  const res = await fetch('./data/gcp/index.json');
  const data = await res.json();
  gcpCache.set('__index__', data);
  return data;
}

export async function loadGcpItem(itemId) {
  if (gcpCache.has(itemId)) return gcpCache.get(itemId);
  const res = await fetch(`./data/gcp/${encodeURIComponent(itemId)}.json`);
  if (!res.ok) return null;
  const data = await res.json();
  gcpCache.set(itemId, data);
  return data;
}

export function renderGcpOverview(gcpIndex, uiState) {
  const services = gcpIndex?.services || [];
  const certs = gcpIndex?.certifications || [];
  const allItems = [...services, ...certs];
  const totalDocs = allItems.reduce((a, x) => a + (x.totalDocs || 0), 0);
  const totalPages = allItems.reduce((a, x) => a + (x.totalPages || 0), 0);
  const readCount = [...getReadDocIds()].filter((k) => k.startsWith('gcp:')).length;

  const activeTab = uiState.gcpTab || 'all';
  const query = (uiState.gcpSearch || '').trim().toLowerCase();

  const filterList = (list) =>
    list.filter(
      (item) =>
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.role.toLowerCase().includes(query) ||
        item.desc.toLowerCase().includes(query)
    );

  const visibleServices = activeTab === 'certs' ? [] : filterList(services);
  const visibleCerts = activeTab === 'services' ? [] : filterList(certs);

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">GCP</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.75rem, 3.2vw, 2.4rem);">
              Google Cloud Platform &amp; Certifications
            </h1>
            <p class="section-subtitle">
              9 core GCP Data Services (Theory &amp; Scenario Q&amp;As) + 3 Certification Tracks (${totalDocs} guides, ${totalPages.toLocaleString()} pages).
            </p>
          </div>
          <span class="badge badge-secondary">${icons.cloud(13)} 9 Services · 3 Certs</span>
        </div>

        <div class="filter-chips" style="margin-top:18px;">
          <button type="button" class="filter-chip ${activeTab === 'all' ? 'active' : ''}" data-gcp-tab="all">All (12)</button>
          <button type="button" class="filter-chip ${activeTab === 'services' ? 'active' : ''}" data-gcp-tab="services">GCP Services (9)</button>
          <button type="button" class="filter-chip ${activeTab === 'certs' ? 'active' : ''}" data-gcp-tab="certs">Certifications (3)</button>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="progress-strip">
        <div class="progress-track-wrap">
          <div class="progress-label-row">
            <span>GCP Mastery Progress</span>
            <span style="color:var(--accent-secondary); font-family:var(--font-mono);">${readCount} / ${totalDocs} Guides Read</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${totalDocs ? Math.round((readCount / totalDocs) * 100) : 0}%;"></div>
          </div>
        </div>
        <div class="search-box" style="max-width:340px;">
          ${icons.search(16)}
          <input
            type="text"
            class="search-input"
            id="gcp-search-input"
            value="${escapeHtml(uiState.gcpSearch || '')}"
            placeholder="Filter BigQuery, Dataflow, Pub/Sub, PDE..."
            aria-label="Filter GCP services and certifications"
          />
        </div>
      </div>

      ${
        visibleServices.length > 0
          ? `
            <h2 style="font-family:var(--font-display); font-size:1.28rem; margin:8px 0 16px;">GCP Data Services</h2>
            <div class="projects-grid" style="margin-bottom:36px;">
              ${visibleServices
                .map(
                  (svc, idx) => `
                  <a href="#/gcp/${escapeHtml(svc.id)}" class="project-card stagger-card" style="--stagger:${idx};">
                    <div class="project-card-top">
                      <span class="badge badge-secondary">${escapeHtml(svc.role)}</span>
                      <span class="badge badge-neutral" style="font-family:var(--font-mono);">${svc.totalPages}p</span>
                    </div>
                    <h3 class="project-title">${escapeHtml(svc.title)}</h3>
                    <p class="project-summary">${escapeHtml(svc.desc)}</p>
                    <div class="pillar-tags">
                      ${svc.docTitles.map((dt) => `<span class="tag-chip">${escapeHtml(dt)}</span>`).join('')}
                    </div>
                    <div class="project-card-footer">
                      <span style="font-size:0.8rem; color:var(--text-muted);">${svc.totalDocs} Q&amp;A Guides</span>
                      <span class="btn btn-primary btn-sm">
                        <span>Open</span>
                        ${icons.arrowRight(14)}
                      </span>
                    </div>
                  </a>
                `
                )
                .join('')}
            </div>
          `
          : ''
      }

      ${
        visibleCerts.length > 0
          ? `
            <h2 style="font-family:var(--font-display); font-size:1.28rem; margin:8px 0 16px;">Google Cloud Certifications</h2>
            <div class="projects-grid">
              ${visibleCerts
                .map(
                  (cert, idx) => `
                  <a href="#/gcp/${escapeHtml(cert.id)}" class="project-card stagger-card" style="--stagger:${idx};">
                    <div class="project-card-top">
                      <span class="badge badge-amber">${escapeHtml(cert.role)}</span>
                      <span class="badge badge-neutral" style="font-family:var(--font-mono);">${cert.totalPages}p</span>
                    </div>
                    <h3 class="project-title">${escapeHtml(cert.title)}</h3>
                    <p class="project-summary">${escapeHtml(cert.desc)}</p>
                    <div class="project-card-footer">
                      <span style="font-size:0.8rem; color:var(--text-muted);">Full Exam Prep Guide</span>
                      <span class="btn btn-primary btn-sm">
                        <span>Study Track</span>
                        ${icons.arrowRight(14)}
                      </span>
                    </div>
                  </a>
                `
                )
                .join('')}
            </div>
          `
          : ''
      }
    </section>
  `;
}

export function renderGcpItemDetail(
  item,
  uiState,
  codeBlocksCollector = null,
  logicalPagesCollector = null
) {
  if (!item) {
    return `
      <section class="container" style="padding:64px 20px; text-align:center;">
        <h1 class="section-title">GCP Module Not Found</h1>
        <a href="#/gcp" class="btn btn-primary" style="margin-top:16px;">Back to GCP Hub</a>
      </section>
    `;
  }

  const readSet = getReadDocIds();
  const activeDocId =
    uiState.gcpDocId && item.docs.some((d) => d.id === uiState.gcpDocId)
      ? uiState.gcpDocId
      : item.docs[0]?.id;

  const activeDoc = item.docs.find((d) => d.id === activeDocId) || item.docs[0];
  const docKey = activeDoc ? `gcp:${item.id}:${activeDoc.id}` : '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/gcp">GCP</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">${escapeHtml(item.title)}</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="badge ${item.kind === 'certification' ? 'badge-amber' : 'badge-secondary'}" style="margin-bottom:8px;">
              ${escapeHtml(item.role)}
            </span>
            <h1 class="section-title" style="font-size:clamp(1.65rem, 3vw, 2.25rem);">
              ${escapeHtml(item.title)}
            </h1>
            <p class="section-subtitle">${escapeHtml(item.desc)}</p>
          </div>
          <a href="#/gcp" class="btn btn-ghost btn-sm">
            ${icons.arrowLeft(15)}
            <span>All GCP Modules</span>
          </a>
        </div>

        ${
          item.docs.length > 1
            ? `<div class="filter-chips" style="margin-top:18px;">
                 ${item.docs
                   .map((d) => {
                     const k = `gcp:${item.id}:${d.id}`;
                     const done = readSet.has(k);
                     return `
                       <button type="button" class="filter-chip ${d.id === activeDoc?.id ? 'active' : ''}" data-gcp-doc="${escapeHtml(d.id)}">
                         ${escapeHtml(d.title)} (${d.pageCount}p)${done ? ' ✓' : ''}
                       </button>
                     `;
                   })
                   .join('')}
               </div>`
            : ''
        }
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      ${renderDocumentReader({
        doc: activeDoc,
        docKey,
        searchQuery: uiState.docInnerSearch || '',
        pageSliceStart: uiState.docPageStart || 0,
        pageTurnDir: uiState.docTurnDir || 'none',
        bookFocusMode: !!uiState.bookFocusMode,
        bookIndexOpen: !!uiState.bookIndexOpen,
        codeBlocksCollector,
        logicalPagesCollector
      })}
    </section>
  `;
}
