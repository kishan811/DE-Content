import { icons } from '../utils/icons.js';
import { escapeHtml } from '../utils/state.js';
import { renderDocumentReader, getReadDocIds } from '../components/docReader.js';

const topicCache = new Map();

export async function loadCoreIndex() {
  if (topicCache.has('__index__')) return topicCache.get('__index__');
  const res = await fetch('./data/core/index.json');
  const data = await res.json();
  topicCache.set('__index__', data);
  return data;
}

export async function loadCoreTopic(topicId) {
  if (topicCache.has(topicId)) return topicCache.get(topicId);
  const res = await fetch(`./data/core/${encodeURIComponent(topicId)}.json`);
  if (!res.ok) return null;
  const data = await res.json();
  topicCache.set(topicId, data);
  return data;
}

export function renderCoreTopicsOverview(topicsIndex, uiState) {
  const query = (uiState.coreSearch || '').trim().toLowerCase();
  const readSet = getReadDocIds();

  const filtered = (topicsIndex || []).filter((t) => {
    if (!query) return true;
    return (
      t.title.toLowerCase().includes(query) ||
      t.desc.toLowerCase().includes(query) ||
      t.badge.toLowerCase().includes(query) ||
      t.subfolderNames.some((s) => s.toLowerCase().includes(query))
    );
  });

  const totalDocs = (topicsIndex || []).reduce((acc, t) => acc + (t.totalDocs || 0), 0);
  const totalPages = (topicsIndex || []).reduce((acc, t) => acc + (t.totalPages || 0), 0);
  const readCount = [...readSet].filter((k) => k.startsWith('core:')).length;

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Core Topics</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.75rem, 3.2vw, 2.4rem);">
              Core Data Engineering Topics
            </h1>
            <p class="section-subtitle">
              All 10 technical pillars &amp; subfolders — ${totalDocs} guides, cheatsheets, Q&amp;As &amp; coding sets (${totalPages.toLocaleString()} pages).
            </p>
          </div>
          <span class="badge badge-violet">${icons.folder(13)} 10 Topic Modules</span>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="progress-strip">
        <div class="progress-track-wrap">
          <div class="progress-label-row">
            <span>Core Topics Reading Progress</span>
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
            id="core-topic-search"
            value="${escapeHtml(uiState.coreSearch || '')}"
            placeholder="Filter SQL, PySpark, System Design..."
            aria-label="Filter core topics"
          />
        </div>
      </div>

      <div id="core-topics-grid-region" class="pillars-grid">
        ${filtered
          .map(
            (t, idx) => `
            <a href="#/core-topics/${escapeHtml(t.id)}" class="pillar-card stagger-card" style="--stagger:${idx};">
              <div class="pillar-top">
                <div>
                  <span class="badge badge-violet" style="margin-bottom:8px;">${escapeHtml(t.badge)}</span>
                  <h2 style="margin:0; font-family:var(--font-display); font-size:1.18rem;">${escapeHtml(t.title)}</h2>
                </div>
                <span class="badge badge-neutral" style="font-family:var(--font-mono);">${t.totalDocs} Docs</span>
              </div>

              <p style="margin:0; color:var(--text-secondary); font-size:0.9rem;">
                ${escapeHtml(t.desc)}
              </p>

              <div class="pillar-tags">
                ${t.subfolderNames.map((sf) => `<span class="tag-chip">${escapeHtml(sf)}</span>`).join('')}
              </div>

              <div class="project-card-footer">
                <span style="font-size:0.8rem; color:var(--text-muted);">${t.totalPages.toLocaleString()} total pages</span>
                <span class="btn btn-primary btn-sm">
                  <span>Open Subfolders</span>
                  ${icons.arrowRight(14)}
                </span>
              </div>
            </a>
          `
          )
          .join('')}
      </div>
    </section>
  `;
}

export function renderCoreTopicDetail(
  topic,
  uiState,
  codeBlocksCollector = null,
  logicalPagesCollector = null
) {
  if (!topic) {
    return `
      <section class="container" style="padding:64px 20px; text-align:center;">
        <h1 class="section-title">Topic Not Found</h1>
        <a href="#/core-topics" class="btn btn-primary" style="margin-top:16px;">Back to Core Topics</a>
      </section>
    `;
  }

  const readSet = getReadDocIds();
  const activeSfId =
    uiState.coreSubfolderId && topic.subfolders.some((s) => s.id === uiState.coreSubfolderId)
      ? uiState.coreSubfolderId
      : topic.subfolders[0]?.id;

  const activeSf = topic.subfolders.find((s) => s.id === activeSfId) || topic.subfolders[0];
  const activeDocId =
    uiState.coreDocId && activeSf?.docs.some((d) => d.id === uiState.coreDocId)
      ? uiState.coreDocId
      : activeSf?.docs[0]?.id;

  const activeDoc = activeSf?.docs.find((d) => d.id === activeDocId) || activeSf?.docs[0];
  const docKey = activeDoc ? `core:${topic.id}:${activeSf.id}:${activeDoc.id}` : '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/core-topics">Core Topics</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">${escapeHtml(topic.title)}</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="badge badge-violet" style="margin-bottom:8px;">${escapeHtml(topic.badge)}</span>
            <h1 class="section-title" style="font-size:clamp(1.65rem, 3vw, 2.25rem);">
              ${escapeHtml(topic.title)}
            </h1>
            <p class="section-subtitle">${escapeHtml(topic.desc)}</p>
          </div>

          <a href="#/core-topics" class="btn btn-ghost btn-sm">
            ${icons.arrowLeft(15)}
            <span>All Core Topics</span>
          </a>
        </div>

        <!-- Subfolder Tabs -->
        <div class="filter-chips" style="margin-top:18px;" role="tablist" aria-label="Subfolders">
          ${topic.subfolders
            .map(
              (sf) => `
              <button
                type="button"
                class="filter-chip ${sf.id === activeSf?.id ? 'active' : ''}"
                data-core-subfolder="${escapeHtml(sf.id)}"
              >
                ${escapeHtml(sf.name)} (${sf.docs.length})
              </button>
            `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="workspace-split">
        <!-- Document Selector List -->
        <aside class="doc-sidebar">
          <div class="detail-card" style="padding:16px;">
            <div style="font-size:0.76rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); margin-bottom:10px;">
              ${escapeHtml(activeSf?.name || 'Documents')}
            </div>
            <div class="doc-nav-list">
              ${(activeSf?.docs || [])
                .map((d) => {
                  const key = `core:${topic.id}:${activeSf.id}:${d.id}`;
                  const isDone = readSet.has(key);
                  const isSelected = d.id === activeDoc?.id;
                  return `
                    <button
                      type="button"
                      class="doc-nav-item ${isSelected ? 'active' : ''}"
                      data-core-doc="${escapeHtml(d.id)}"
                    >
                      <div style="min-width:0; text-align:left;">
                        <div class="doc-nav-title">${escapeHtml(d.title)}</div>
                        <div class="doc-nav-meta">${d.pageCount} pages</div>
                      </div>
                      ${isDone ? `<span class="badge badge-secondary" style="padding:2px 7px;">${icons.check(11)}</span>` : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </aside>

        <!-- Active Document Reader -->
        <div style="min-width:0;">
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
        </div>
      </div>
    </section>
  `;
}
