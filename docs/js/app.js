import {
  renderNavbar,
  renderCommandPalette,
  renderPaletteResults,
  renderFooter
} from './components/layout.js';
import { renderHomePage } from './pages/homePage.js';
import {
  renderMiniProjectsPage,
  renderProjectsResultsMarkup,
  getFilteredProjects
} from './pages/miniProjectsPage.js';
import { renderProjectDetailPage } from './pages/projectDetailPage.js';
import {
  renderDatasetsPage,
  renderDatasetsResultsMarkup,
  getFilteredDatasets
} from './pages/datasetsAndUpcoming.js';
import {
  loadCoreIndex,
  loadCoreTopic,
  renderCoreTopicsOverview,
  renderCoreTopicDetail
} from './pages/coreTopicsPage.js';
import {
  loadGcpIndex,
  loadGcpItem,
  renderGcpOverview,
  renderGcpItemDetail
} from './pages/gcpPage.js';
import {
  loadAdditionalIndex,
  loadInterviews,
  loadPersonalNotes,
  loadResumes,
  loadCareerPrep,
  renderAdditionalOverview,
  renderInterviewsPage,
  renderPersonalNotesPage,
  renderResumesPage,
  renderCareerModulePage
} from './pages/additionalPage.js';
import { toggleReadDocId } from './components/docReader.js';
import { attachBookFlipInteractions } from './utils/bookFlip.js';
import { MINI_PROJECTS, PRACTICE_DATASETS } from './data/miniProjectsData.js';
import { toggleTheme, toggleCompletedId, getCompletedIds, showToast, copyText } from './utils/state.js';

const uiState = {
  projectSearch: '',
  projectFilter: 'All',
  projectView: 'grid',
  datasetSearch: '',
  datasetFilter: 'All',
  coreSearch: '',
  coreSubfolderId: null,
  coreDocId: null,
  gcpTab: 'all',
  gcpSearch: '',
  gcpDocId: null,
  addSearch: '',
  companySearch: '',
  addDocId: null,
  docInnerSearch: '',
  docPageStart: 0,
  docTurnDir: 'none',
  bookFocusMode: false,
  bookIndexOpen: false
};

let lastRoute = null;
let currentActivePages = [];
let currentCodeBlocks = [];

function parseRoute() {
  const hash = window.location.hash || '#/';
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  return clean || '/';
}

async function resolvePageMarkup(route) {
  currentActivePages = [];
  currentCodeBlocks = [];

  if (route === '/' || route === '') {
    return renderHomePage();
  }

  // Mini Projects
  if (route === '/mini-projects') {
    return renderMiniProjectsPage(uiState);
  }
  if (route === '/mini-projects/datasets') {
    return renderDatasetsPage(uiState);
  }
  if (route.startsWith('/mini-projects/project-')) {
    const id = route.replace('/mini-projects/', '');
    return renderProjectDetailPage(id);
  }

  // Core Topics
  if (route === '/core-topics') {
    const idx = await loadCoreIndex();
    return renderCoreTopicsOverview(idx, uiState);
  }
  if (route.startsWith('/core-topics/')) {
    const topicId = route.replace('/core-topics/', '').split('/')[0];
    const topic = await loadCoreTopic(topicId);
    return renderCoreTopicDetail(topic, uiState, currentCodeBlocks, currentActivePages);
  }

  // GCP
  if (route === '/gcp') {
    const idx = await loadGcpIndex();
    return renderGcpOverview(idx, uiState);
  }
  if (route.startsWith('/gcp/')) {
    const itemId = route.replace('/gcp/', '').split('/')[0];
    const item = await loadGcpItem(itemId);
    return renderGcpItemDetail(item, uiState, currentCodeBlocks, currentActivePages);
  }

  // Additional
  if (route === '/additional') {
    const summary = await loadAdditionalIndex();
    return renderAdditionalOverview(summary, uiState);
  }
  if (route === '/additional/interviews' || route.startsWith('/additional/interviews/')) {
    const data = await loadInterviews();
    const companyId = route.startsWith('/additional/interviews/')
      ? route.replace('/additional/interviews/', '').split('/')[0]
      : null;
    return renderInterviewsPage(data, companyId, uiState, currentCodeBlocks, currentActivePages);
  }
  if (route === '/additional/personal-notes' || route.startsWith('/additional/personal-notes/')) {
    const data = await loadPersonalNotes();
    const groupId = route.startsWith('/additional/personal-notes/')
      ? route.replace('/additional/personal-notes/', '').split('/')[0]
      : null;
    return renderPersonalNotesPage(data, groupId, uiState, currentCodeBlocks, currentActivePages);
  }
  if (route === '/additional/resumes') {
    const data = await loadResumes();
    return renderResumesPage(data, uiState, currentCodeBlocks, currentActivePages);
  }
  if (route.startsWith('/additional/')) {
    const modId = route.replace('/additional/', '').split('/')[0];
    const careerData = await loadCareerPrep();
    return renderCareerModulePage(careerData, modId, uiState, currentCodeBlocks, currentActivePages);
  }

  return renderHomePage();
}

async function renderApp({ withPageTransition = false, preserveFocusId = null } = {}) {
  const root = document.getElementById('app');
  if (!root) return;

  const route = parseRoute();
  if (route !== lastRoute) {
    uiState.docInnerSearch = '';
    uiState.docPageStart = 0;
    uiState.docTurnDir = 'none';
    uiState.bookIndexOpen = false;
    if (!route.startsWith('/core-topics/')) {
      uiState.coreSubfolderId = null;
      uiState.coreDocId = null;
    }
    if (!route.startsWith('/gcp/')) {
      uiState.gcpDocId = null;
    }
    if (!route.startsWith('/additional/')) {
      uiState.addDocId = null;
    }
  }

  const pageHtml = await resolvePageMarkup(route);

  const updateDom = () => {
    const useFallbackAnim = withPageTransition && !document.startViewTransition;

    root.innerHTML = `
      ${renderNavbar(route)}
      <main class="page-transition-stage ${useFallbackAnim ? 'page-enter-fallback' : ''}" id="page-stage">
        ${pageHtml}
      </main>
      ${renderFooter()}
      ${renderCommandPalette()}
    `;

    attachDynamicListeners();
    uiState.docTurnDir = 'none';

    if (preserveFocusId) {
      const el = document.getElementById(preserveFocusId);
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }
  };

  if (withPageTransition) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (document.startViewTransition) {
      document.startViewTransition(updateDom);
    } else {
      updateDom();
    }
  } else {
    updateDom();
  }

  lastRoute = route;
}

function openMobileDrawer() {
  document.getElementById('mobile-drawer')?.classList.add('open');
  document.getElementById('mobile-drawer-backdrop')?.classList.add('open');
}

function closeMobileDrawer() {
  document.getElementById('mobile-drawer')?.classList.remove('open');
  document.getElementById('mobile-drawer-backdrop')?.classList.remove('open');
}

function openCommandPalette() {
  const modal = document.getElementById('cmd-palette-modal');
  const input = document.getElementById('cmd-palette-input');
  const results = document.getElementById('cmd-palette-results');
  if (!modal || !input || !results) return;

  modal.classList.add('open');
  input.value = '';
  results.innerHTML = renderPaletteResults('');
  setTimeout(() => input.focus(), 40);
}

function closeCommandPalette() {
  document.getElementById('cmd-palette-modal')?.classList.remove('open');
}

function attachDynamicListeners() {
  // Theme Toggle
  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    const next = toggleTheme();
    renderApp({ withPageTransition: false });
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} mode`);
  });

  // Mobile Menu
  document.getElementById('mobile-menu-open')?.addEventListener('click', openMobileDrawer);
  document.getElementById('mobile-menu-close')?.addEventListener('click', closeMobileDrawer);
  document.getElementById('mobile-drawer-backdrop')?.addEventListener('click', closeMobileDrawer);
  document.querySelectorAll('[data-mobile-nav]').forEach((el) => {
    el.addEventListener('click', closeMobileDrawer);
  });

  // Command Palette
  document.getElementById('open-cmd-palette')?.addEventListener('click', openCommandPalette);
  document.getElementById('cmd-palette-close')?.addEventListener('click', closeCommandPalette);
  document.getElementById('cmd-palette-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'cmd-palette-modal') closeCommandPalette();
  });

  const paletteInput = document.getElementById('cmd-palette-input');
  const paletteResults = document.getElementById('cmd-palette-results');
  if (paletteInput && paletteResults) {
    paletteInput.addEventListener('input', (e) => {
      paletteResults.innerHTML = renderPaletteResults(e.target.value);
      paletteResults.querySelectorAll('[data-palette-link]').forEach((link) => {
        link.addEventListener('click', closeCommandPalette);
      });
    });
    paletteResults.querySelectorAll('[data-palette-link]').forEach((link) => {
      link.addEventListener('click', closeCommandPalette);
    });
  }

  // Mini Projects Search & Filters
  document.getElementById('project-search-input')?.addEventListener('input', (e) => {
    uiState.projectSearch = e.target.value;
    const region = document.getElementById('projects-results-region');
    const countLabel = document.getElementById('projects-count-label');
    if (region) {
      const filtered = getFilteredProjects(uiState);
      region.innerHTML = renderProjectsResultsMarkup(filtered, getCompletedIds(), uiState.projectView, true);
      if (countLabel) {
        countLabel.textContent = `Showing ${filtered.length} of ${MINI_PROJECTS.length}`;
      }
      attachResultListeners();
    }
  });

  document.getElementById('clear-project-search')?.addEventListener('click', () => {
    uiState.projectSearch = '';
    renderApp({ withPageTransition: false, preserveFocusId: 'project-search-input' });
  });

  document.querySelectorAll('[data-project-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.projectFilter = btn.getAttribute('data-project-filter');
      renderApp({ withPageTransition: false });
    });
  });

  document.querySelectorAll('[data-view-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.projectView = btn.getAttribute('data-view-mode');
      renderApp({ withPageTransition: false });
    });
  });

  // Datasets Search & Filters
  document.getElementById('dataset-search-input')?.addEventListener('input', (e) => {
    uiState.datasetSearch = e.target.value;
    const region = document.getElementById('datasets-results-region');
    const countLabel = document.getElementById('datasets-count-label');
    if (region) {
      const filtered = getFilteredDatasets(uiState);
      region.innerHTML = renderDatasetsResultsMarkup(filtered, true);
      if (countLabel) {
        countLabel.textContent = `Showing ${filtered.length} of ${PRACTICE_DATASETS.length} portals`;
      }
      attachResultListeners();
    }
  });

  document.getElementById('clear-dataset-search')?.addEventListener('click', () => {
    uiState.datasetSearch = '';
    renderApp({ withPageTransition: false, preserveFocusId: 'dataset-search-input' });
  });

  document.querySelectorAll('[data-dataset-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.datasetFilter = btn.getAttribute('data-dataset-filter');
      renderApp({ withPageTransition: false });
    });
  });

  // Core Topics Overview & Detail Listeners
  document.getElementById('core-topic-search')?.addEventListener('input', (e) => {
    uiState.coreSearch = e.target.value;
    renderApp({ withPageTransition: false, preserveFocusId: 'core-topic-search' });
  });

  document.querySelectorAll('[data-core-subfolder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.coreSubfolderId = btn.getAttribute('data-core-subfolder');
      uiState.coreDocId = null;
      uiState.docInnerSearch = '';
      uiState.docPageStart = 0;
      uiState.bookIndexOpen = false;
      renderApp({ withPageTransition: false });
    });
  });

  document.querySelectorAll('[data-core-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.coreDocId = btn.getAttribute('data-core-doc');
      uiState.docInnerSearch = '';
      uiState.docPageStart = 0;
      uiState.bookIndexOpen = false;
      renderApp({ withPageTransition: false });
    });
  });

  // GCP Overview & Detail Listeners
  document.querySelectorAll('[data-gcp-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.gcpTab = btn.getAttribute('data-gcp-tab');
      renderApp({ withPageTransition: false });
    });
  });

  document.getElementById('gcp-search-input')?.addEventListener('input', (e) => {
    uiState.gcpSearch = e.target.value;
    renderApp({ withPageTransition: false, preserveFocusId: 'gcp-search-input' });
  });

  document.querySelectorAll('[data-gcp-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.gcpDocId = btn.getAttribute('data-gcp-doc');
      uiState.docInnerSearch = '';
      uiState.docPageStart = 0;
      uiState.bookIndexOpen = false;
      renderApp({ withPageTransition: false });
    });
  });

  // Additional Overview & Detail Listeners
  document.getElementById('add-overview-search')?.addEventListener('input', (e) => {
    uiState.addSearch = e.target.value;
    renderApp({ withPageTransition: false, preserveFocusId: 'add-overview-search' });
  });

  document.getElementById('company-filter-input')?.addEventListener('input', (e) => {
    uiState.companySearch = e.target.value;
    renderApp({ withPageTransition: false, preserveFocusId: 'company-filter-input' });
  });

  document.querySelectorAll('[data-add-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.addDocId = btn.getAttribute('data-add-doc');
      uiState.docInnerSearch = '';
      uiState.docPageStart = 0;
      uiState.bookIndexOpen = false;
      renderApp({ withPageTransition: false });
    });
  });

  // Document Reader Controls with Curled Corner + 3D Book Page Turn
  const commitBookFlip = (dir) => {
    const cur = uiState.docPageStart || 0;
    uiState.docPageStart = dir === 'next' ? cur + 1 : Math.max(0, cur - 1);
    uiState.docTurnDir = dir;
    renderApp({ withPageTransition: false });
    document.querySelector('.doc-reader-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  document.getElementById('doc-inner-search')?.addEventListener('input', (e) => {
    uiState.docInnerSearch = e.target.value;
    uiState.docPageStart = 0;
    uiState.docTurnDir = 'none';
    renderApp({ withPageTransition: false, preserveFocusId: 'doc-inner-search' });
  });

  document.querySelector('[data-toggle-book-focus]')?.addEventListener('click', () => {
    uiState.bookFocusMode = !uiState.bookFocusMode;
    renderApp({ withPageTransition: false });
  });

  document.querySelector('[data-toggle-book-index]')?.addEventListener('click', () => {
    uiState.bookIndexOpen = !uiState.bookIndexOpen;
    renderApp({ withPageTransition: false });
  });

  const prevBtn = document.getElementById('doc-prev-chunk');
  const nextBtn = document.getElementById('doc-next-chunk');
  const desk = document.getElementById('book-desk');

  attachBookFlipInteractions({
    hasPrev: Boolean(prevBtn && !prevBtn.disabled),
    hasNext: Boolean(nextBtn && !nextBtn.disabled),
    onCommitFlip: commitBookFlip
  });

  prevBtn?.addEventListener('click', () => {
    if (desk && typeof desk._triggerBookTurn === 'function') {
      desk._triggerBookTurn('prev');
    } else {
      commitBookFlip('prev');
    }
  });

  nextBtn?.addEventListener('click', () => {
    if (desk && typeof desk._triggerBookTurn === 'function') {
      desk._triggerBookTurn('next');
    } else {
      commitBookFlip('next');
    }
  });

  document.querySelectorAll('[data-jump-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-jump-page'));
      const current = uiState.docPageStart || 0;
      if (target === current) return;
      uiState.docTurnDir = target > current ? 'next' : 'prev';
      uiState.docPageStart = target;
      renderApp({ withPageTransition: false });
      document.querySelector('.book-desk')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.querySelectorAll('[data-toggle-read-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-toggle-read-doc');
      const updated = toggleReadDocId(key);
      renderApp({ withPageTransition: false });
      showToast(updated.has(key) ? 'Marked guide as read!' : 'Marked guide as unread');
    });
  });

  document.querySelectorAll('[data-copy-text-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pageNum = Number(btn.getAttribute('data-copy-text-idx'));
      const found = currentActivePages.find((p) => p.page === pageNum);
      if (found) {
        copyText(found.text, `Page ${pageNum} copied to clipboard`);
      }
    });
  });

  document.querySelectorAll('[data-copy-code-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-copy-code-idx'));
      if (idx >= 0 && currentCodeBlocks[idx]) {
        copyText(currentCodeBlocks[idx], 'Code snippet copied to clipboard');
      }
    });
  });

  attachResultListeners();
}

function attachResultListeners() {
  document.getElementById('reset-project-filters')?.addEventListener('click', () => {
    uiState.projectSearch = '';
    uiState.projectFilter = 'All';
    renderApp({ withPageTransition: false });
  });

  document.querySelectorAll('[data-toggle-complete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-complete');
      const updated = toggleCompletedId(id);
      renderApp({ withPageTransition: false });
      showToast(updated.has(id) ? 'Marked project as completed!' : 'Marked project as incomplete');
    });
  });

  document.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.getAttribute('data-copy-url');
      copyText(url, 'Resource link copied to clipboard');
    });
  });
}

// Global keyboard shortcuts (Cmd/Ctrl+K search, Esc modals, Left/Right Arrow book page flip)
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const modal = document.getElementById('cmd-palette-modal');
    if (modal?.classList.contains('open')) {
      closeCommandPalette();
    } else {
      openCommandPalette();
    }
  } else if (e.key === 'Escape') {
    closeCommandPalette();
    closeMobileDrawer();
  } else if (
    (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
    !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
  ) {
    const desk = document.getElementById('book-desk');
    if (desk && typeof desk._triggerBookTurn === 'function') {
      const dir = e.key === 'ArrowRight' ? 'next' : 'prev';
      const btn = document.getElementById(dir === 'next' ? 'doc-next-chunk' : 'doc-prev-chunk');
      if (btn && !btn.disabled) {
        desk._triggerBookTurn(dir);
      }
    }
  }
});

// Hash route listener with smooth page transition
window.addEventListener('hashchange', () => {
  const nextRoute = parseRoute();
  renderApp({ withPageTransition: nextRoute !== lastRoute });
});

// Initial render
renderApp({ withPageTransition: false });
