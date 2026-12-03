// Application State: Theme, Completed Mini Projects, Filters, & Toast Helper

const THEME_KEY = 'ks_de_theme';
const PROGRESS_KEY = 'ks_de_completed_projects';

export function getTheme() {
  return document.documentElement.getAttribute('data-theme') || 'dark';
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  const apply = () => {
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
  };

  if (document.startViewTransition) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
  return next;
}

export function getCompletedIds() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch (_) {
    return new Set();
  }
}

export function toggleCompletedId(id) {
  const set = getCompletedIds();
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify([...set]));
  } catch (_) {}
  return set;
}

let toastTimer = null;
export function showToast(message) {
  let el = document.getElementById('ks-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ks-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 2400);
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function copyText(text, label = 'Link copied') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(label);
    } catch (__) {
      showToast('Could not copy');
    }
    document.body.removeChild(ta);
  }
}
