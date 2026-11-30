/**
 * js/theme-switcher.js — Persisted DaVinci Suite / Cyber Terminal theme switcher.
 */

const STORAGE_KEY = 'portfolio-theme';
const VALID_THEMES = new Set(['davinci', 'cyber']);

function applyTheme(theme) {
  const safeTheme = VALID_THEMES.has(theme) ? theme : 'davinci';
  document.documentElement.dataset.theme = safeTheme;

  document.querySelectorAll('.theme-btn[data-theme-choice]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === safeTheme));
  });

  try {
    localStorage.setItem(STORAGE_KEY, safeTheme);
  } catch {
    /* Ignore storage restrictions */
  }
}

export function initThemeSwitcher() {
  let saved = 'davinci';
  try {
    saved = localStorage.getItem(STORAGE_KEY) || 'davinci';
  } catch {
    saved = 'davinci';
  }

  applyTheme(saved);

  document.querySelectorAll('.theme-btn[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.themeChoice);
    });
  });
}
