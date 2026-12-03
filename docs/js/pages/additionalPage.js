import { icons } from '../utils/icons.js';
import { escapeHtml } from '../utils/state.js';
import { renderDocumentReader, getReadDocIds } from '../components/docReader.js';

const addCache = new Map();

async function fetchJson(key, url) {
  if (addCache.has(key)) return addCache.get(key);
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  addCache.set(key, data);
  return data;
}

export const loadAdditionalIndex = () => fetchJson('index', './data/additional/index.json');
export const loadInterviews = () => fetchJson('interviews', './data/additional/interviews.json');
export const loadPersonalNotes = () => fetchJson('personal-notes', './data/additional/personal-notes.json');
export const loadResumes = () => fetchJson('resumes', './data/additional/resumes.json');
export const loadCareerPrep = () => fetchJson('career-prep', './data/additional/career-prep.json');

export function renderAdditionalOverview(summary, uiState) {
  if (!summary) return '';
  const readCount = [...getReadDocIds()].filter((k) => k.startsWith('additional:')).length;
  const totalDocs =
    summary.interviews.docCount +
    summary.personalNotes.docCount +
    summary.resumes.guideCount +
    summary.resumes.templateCount +
    summary.careerModules.reduce((a, m) => a + m.totalDocs, 0);

  const query = (uiState.addSearch || '').trim().toLowerCase();

  const featuredCards = [
    {
      route: '#/additional/interviews',
      badge: '30 Companies',
      badgeClass: 'badge-primary',
      title: '30 Interview Experiences',
      desc: 'Real DE interview rounds, CTC breakdowns, SQL/Spark/System Design questions from Google, Amazon, Uber, Netflix, Flipkart, Goldman Sachs, BCG & more.',
      meta: `${summary.interviews.docCount} Guides · ${summary.interviews.pageCount} Pages`,
      tags: ['Google', 'Amazon', 'Uber', 'Netflix', 'Flipkart', 'Snowflake']
    },
    {
      route: '#/additional/personal-notes',
      badge: 'Handwritten / Raw Notes',
      badgeClass: 'badge-secondary',
      title: 'My Personal Notes',
      desc: 'Focused revision notes covering Spark (Parts 1–8), Hive (1–2), HBase, Scala, Sqoop, and key exam/interview reminders.',
      meta: `${summary.personalNotes.groupCount} Topics · ${summary.personalNotes.docCount} Files`,
      tags: ['SPARK (1-8)', 'HIVE', 'HBASE', 'SCALA', 'SQOOP', 'IMP NOTE']
    },
    {
      route: '#/additional/resumes',
      badge: 'Resumes & Prompts',
      badgeClass: 'badge-violet',
      title: 'Resumes, Theory & 6 Templates',
      desc: 'DE resume walkthroughs, bullet-pointer AI prompts, resume review websites, and 6 ATS-ready templates.',
      meta: `${summary.resumes.guideCount} Guides · ${summary.resumes.templateCount} Templates`,
      tags: ['Explanation', 'DE Theory', 'AI Prompts', 'Templates 1–6']
    }
  ];

  const careerCards = summary.careerModules.map((m) => ({
    route: `#/additional/${m.id}`,
    badge: m.badge,
    badgeClass: 'badge-amber',
    title: m.title,
    desc: m.desc,
    meta: `${m.totalDocs} ${m.totalDocs === 1 ? 'Guide' : 'Guides'} · ${m.totalPages} Pages`,
    tags: [m.folder]
  }));

  const allCards = [...featuredCards, ...careerCards].filter(
    (c) =>
      !query ||
      c.title.toLowerCase().includes(query) ||
      c.desc.toLowerCase().includes(query) ||
      c.badge.toLowerCase().includes(query) ||
      c.tags.some((t) => t.toLowerCase().includes(query))
  );

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Additional</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.75rem, 3.2vw, 2.4rem);">
              Interviews, Career Prep &amp; Personal Notes
            </h1>
            <p class="section-subtitle">
              All 12 career &amp; interview subfolders — 30 company experiences, personal big-data notes, resumes, referrals, roadmap, blogs &amp; GitHub repos.
            </p>
          </div>
          <span class="badge badge-amber">${icons.briefcase(13)} ${totalDocs} Resources</span>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="progress-strip">
        <div class="progress-track-wrap">
          <div class="progress-label-row">
            <span>Career &amp; Interview Prep Progress</span>
            <span style="color:var(--accent-secondary); font-family:var(--font-mono);">${readCount} / ${totalDocs} Resources Read</span>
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
            id="add-overview-search"
            value="${escapeHtml(uiState.addSearch || '')}"
            placeholder="Filter interviews, Spark notes, resumes, referral..."
            aria-label="Filter additional resources"
          />
        </div>
      </div>

      <div class="projects-grid">
        ${allCards
          .map(
            (card, idx) => `
            <a href="${card.route}" class="project-card stagger-card" style="--stagger:${idx};">
              <div class="project-card-top">
                <span class="badge ${card.badgeClass}">${escapeHtml(card.badge)}</span>
                <span class="badge badge-neutral" style="font-family:var(--font-mono);">${escapeHtml(card.meta)}</span>
              </div>
              <h2 class="project-title">${escapeHtml(card.title)}</h2>
              <p class="project-summary">${escapeHtml(card.desc)}</p>
              <div class="pillar-tags">
                ${card.tags.map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
              </div>
              <div class="project-card-footer">
                <span style="font-size:0.8rem; color:var(--text-muted);">Open Section</span>
                <span class="btn btn-primary btn-sm">
                  <span>Explore</span>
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

export function renderInterviewsPage(
  data,
  companyId,
  uiState,
  codeBlocksCollector = null,
  logicalPagesCollector = null
) {
  const companies = data?.companies || [];
  const query = (uiState.companySearch || '').trim().toLowerCase();
  const filteredCompanies = companies.filter(
    (c) => !query || c.company.toLowerCase().includes(query)
  );

  const selectedCompany =
    companies.find((c) => c.id === companyId) ||
    filteredCompanies[0] ||
    companies[0];

  const activeDocId =
    uiState.addDocId && selectedCompany?.docs.some((d) => d.id === uiState.addDocId)
      ? uiState.addDocId
      : selectedCompany?.docs[0]?.id;

  const activeDoc =
    selectedCompany?.docs.find((d) => d.id === activeDocId) || selectedCompany?.docs[0];

  const readSet = getReadDocIds();
  const docKey = activeDoc ? `additional:interviews:${selectedCompany.id}:${activeDoc.id}` : '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/additional">Additional</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">30 Interview Experiences</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.65rem, 3vw, 2.25rem);">
              30 Company Data Engineer Interview Experiences
            </h1>
            <p class="section-subtitle">
              Real interview rounds, architectures, SQL/PySpark problems, and compensation breakdowns.
            </p>
          </div>
          <a href="#/additional" class="btn btn-ghost btn-sm">
            ${icons.arrowLeft(15)}
            <span>All Additional</span>
          </a>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="workspace-split">
        <aside class="doc-sidebar">
          <div class="detail-card" style="padding:16px;">
            <div class="search-box" style="margin-bottom:12px; max-width:none;">
              ${icons.search(15)}
              <input
                type="text"
                class="search-input"
                id="company-filter-input"
                value="${escapeHtml(uiState.companySearch || '')}"
                placeholder="Search 30 companies..."
                style="height:36px; font-size:0.84rem;"
              />
            </div>
            <div class="doc-nav-list" id="company-list-region">
              ${filteredCompanies
                .map((c) => {
                  const isSel = c.id === selectedCompany?.id;
                  const anyDone = c.docs.some((d) =>
                    readSet.has(`additional:interviews:${c.id}:${d.id}`)
                  );
                  return `
                    <a
                      href="#/additional/interviews/${escapeHtml(c.id)}"
                      class="doc-nav-item ${isSel ? 'active' : ''}"
                    >
                      <div style="min-width:0; text-align:left;">
                        <div class="doc-nav-title">${escapeHtml(c.company)}</div>
                        <div class="doc-nav-meta">${c.totalDocs} ${c.totalDocs === 1 ? 'experience' : 'experiences'} · ${c.totalPages}p</div>
                      </div>
                      ${anyDone ? `<span class="badge badge-secondary" style="padding:2px 7px;">${icons.check(11)}</span>` : ''}
                    </a>
                  `;
                })
                .join('')}
            </div>
          </div>
        </aside>

        <div style="min-width:0;">
          ${
            selectedCompany && selectedCompany.docs.length > 1
              ? `<div class="filter-chips" style="margin-bottom:14px;">
                   ${selectedCompany.docs
                     .map(
                       (d) => `
                       <button
                         type="button"
                         class="filter-chip ${d.id === activeDoc?.id ? 'active' : ''}"
                         data-add-doc="${escapeHtml(d.id)}"
                       >
                         ${escapeHtml(d.title)}
                       </button>
                     `
                     )
                     .join('')}
                 </div>`
              : ''
          }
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

export function renderPersonalNotesPage(
  data,
  groupId,
  uiState,
  codeBlocksCollector = null,
  logicalPagesCollector = null
) {
  const groups = data?.groups || [];
  const selectedGroup = groups.find((g) => g.id === groupId) || groups[0];
  const activeDocId =
    uiState.addDocId && selectedGroup?.docs.some((d) => d.id === uiState.addDocId)
      ? uiState.addDocId
      : selectedGroup?.docs[0]?.id;
  const activeDoc =
    selectedGroup?.docs.find((d) => d.id === activeDocId) || selectedGroup?.docs[0];

  const readSet = getReadDocIds();
  const docKey = activeDoc ? `additional:notes:${selectedGroup.id}:${activeDoc.id}` : '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/additional">Additional</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Personal Notes</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.65rem, 3vw, 2.25rem);">
              Personal Big Data &amp; Spark Notes
            </h1>
            <p class="section-subtitle">
              Revision notes across Spark (1–8), Hive, HBase, Scala, Sqoop, and essential tips.
            </p>
          </div>
          <a href="#/additional" class="btn btn-ghost btn-sm">
            ${icons.arrowLeft(15)}
            <span>All Additional</span>
          </a>
        </div>

        <div class="filter-chips" style="margin-top:18px;">
          ${groups
            .map(
              (g) => `
              <a
                href="#/additional/personal-notes/${escapeHtml(g.id)}"
                class="filter-chip ${g.id === selectedGroup?.id ? 'active' : ''}"
              >
                ${escapeHtml(g.title)} (${g.totalDocs})
              </a>
            `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="workspace-split">
        <aside class="doc-sidebar">
          <div class="detail-card" style="padding:16px;">
            <div style="font-size:0.76rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); margin-bottom:10px;">
              ${escapeHtml(selectedGroup?.title || 'Notes')}
            </div>
            <div class="doc-nav-list">
              ${(selectedGroup?.docs || [])
                .map((d) => {
                  const key = `additional:notes:${selectedGroup.id}:${d.id}`;
                  const done = readSet.has(key);
                  return `
                    <button
                      type="button"
                      class="doc-nav-item ${d.id === activeDoc?.id ? 'active' : ''}"
                      data-add-doc="${escapeHtml(d.id)}"
                    >
                      <div style="min-width:0; text-align:left;">
                        <div class="doc-nav-title">${escapeHtml(d.title)}</div>
                        <div class="doc-nav-meta">${d.pageCount} ${d.pageCount === 1 ? 'note' : 'pages'}</div>
                      </div>
                      ${done ? `<span class="badge badge-secondary" style="padding:2px 7px;">${icons.check(11)}</span>` : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </aside>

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

export function renderResumesPage(
  data,
  uiState,
  codeBlocksCollector = null,
  logicalPagesCollector = null
) {
  const guides = data?.guides || [];
  const templates = data?.templates || [];
  const allDocs = [
    ...guides.map((g) => ({ ...g, groupLabel: 'Resume Guide' })),
    ...templates.map((t) => ({ ...t, groupLabel: 'Resume Template' }))
  ];

  const activeDocId =
    uiState.addDocId && allDocs.some((d) => d.id === uiState.addDocId)
      ? uiState.addDocId
      : allDocs[0]?.id;
  const activeDoc = allDocs.find((d) => d.id === activeDocId) || allDocs[0];
  const readSet = getReadDocIds();
  const docKey = activeDoc ? `additional:resumes:${activeDoc.id}` : '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/additional">Additional</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">Resumes &amp; Templates</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <h1 class="section-title" style="font-size:clamp(1.65rem, 3vw, 2.25rem);">
              DE Resumes, Prompts &amp; Templates
            </h1>
            <p class="section-subtitle">
              Resume explanation, DE theory for resumes, bullet-point prompts, websites, and 6 ATS templates.
            </p>
          </div>
          <a href="#/additional" class="btn btn-ghost btn-sm">
            ${icons.arrowLeft(15)}
            <span>All Additional</span>
          </a>
        </div>
      </div>
    </section>

    <section class="container" style="padding-bottom:60px;">
      <div class="workspace-split">
        <aside class="doc-sidebar">
          <div class="detail-card" style="padding:16px;">
            <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); margin-bottom:8px;">
              Resume Guides (${guides.length})
            </div>
            <div class="doc-nav-list" style="margin-bottom:14px;">
              ${guides
                .map((d) => {
                  const done = readSet.has(`additional:resumes:${d.id}`);
                  return `
                    <button type="button" class="doc-nav-item ${d.id === activeDoc?.id ? 'active' : ''}" data-add-doc="${escapeHtml(d.id)}">
                      <div style="min-width:0; text-align:left;">
                        <div class="doc-nav-title">${escapeHtml(d.title)}</div>
                        <div class="doc-nav-meta">${d.pageCount} pages</div>
                      </div>
                      ${done ? `<span class="badge badge-secondary" style="padding:2px 7px;">${icons.check(11)}</span>` : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>

            <div style="font-size:0.74rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); margin-bottom:8px;">
              Resume Templates (${templates.length})
            </div>
            <div class="doc-nav-list">
              ${templates
                .map((d) => {
                  const done = readSet.has(`additional:resumes:${d.id}`);
                  return `
                    <button type="button" class="doc-nav-item ${d.id === activeDoc?.id ? 'active' : ''}" data-add-doc="${escapeHtml(d.id)}">
                      <div style="min-width:0; text-align:left;">
                        <div class="doc-nav-title">${escapeHtml(d.title)}</div>
                        <div class="doc-nav-meta">${d.pageCount} ${d.pageCount === 1 ? 'template' : 'pages'}</div>
                      </div>
                      ${done ? `<span class="badge badge-secondary" style="padding:2px 7px;">${icons.check(11)}</span>` : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </aside>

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

export function renderCareerModulePage(
  careerData,
  moduleId,
  uiState,
  codeBlocksCollector = null,
  logicalPagesCollector = null
) {
  const mod = (careerData?.modules || []).find((m) => m.id === moduleId);
  if (!mod) {
    return `
      <section class="container" style="padding:64px 20px; text-align:center;">
        <h1 class="section-title">Module Not Found</h1>
        <a href="#/additional" class="btn btn-primary" style="margin-top:16px;">Back to Additional</a>
      </section>
    `;
  }

  const activeDocId =
    uiState.addDocId && mod.docs.some((d) => d.id === uiState.addDocId)
      ? uiState.addDocId
      : mod.docs[0]?.id;
  const activeDoc = mod.docs.find((d) => d.id === activeDocId) || mod.docs[0];
  const docKey = activeDoc ? `additional:${mod.id}:${activeDoc.id}` : '';

  return `
    <section class="page-banner">
      <div class="container">
        <div class="breadcrumbs">
          <a href="#/">Home</a>
          <span>/</span>
          <a href="#/additional">Additional</a>
          <span>/</span>
          <span style="color:var(--text-primary); font-weight:600;">${escapeHtml(mod.title)}</span>
        </div>

        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div>
            <span class="badge badge-amber" style="margin-bottom:8px;">${escapeHtml(mod.badge)}</span>
            <h1 class="section-title" style="font-size:clamp(1.65rem, 3vw, 2.25rem);">
              ${escapeHtml(mod.title)}
            </h1>
            <p class="section-subtitle">${escapeHtml(mod.desc)}</p>
          </div>
          <a href="#/additional" class="btn btn-ghost btn-sm">
            ${icons.arrowLeft(15)}
            <span>All Additional</span>
          </a>
        </div>

        ${
          mod.docs.length > 1
            ? `<div class="filter-chips" style="margin-top:18px;">
                 ${mod.docs
                   .map(
                     (d) => `
                     <button type="button" class="filter-chip ${d.id === activeDoc?.id ? 'active' : ''}" data-add-doc="${escapeHtml(d.id)}">
                       ${escapeHtml(d.title)} (${d.pageCount}p)
                     </button>
                   `
                   )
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
