/**
 * js/mobile-nav.js — Accessible collapsible navigation drawer for mobile viewports.
 */

export function initMobileNav() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggle || !nav) return;

  const desktopMq = window.matchMedia('(min-width: 960px)');

  const setMenuState = (open) => {
    if (desktopMq.matches) {
      nav.hidden = false;
      toggle.setAttribute('aria-expanded', 'false');
      return;
    }
    nav.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };

  setMenuState(false);

  toggle.addEventListener('click', () => {
    const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
    setMenuState(!isExpanded);
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (!desktopMq.matches) {
        setMenuState(false);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !desktopMq.matches && toggle.getAttribute('aria-expanded') === 'true') {
      setMenuState(false);
      toggle.focus();
    }
  });

  desktopMq.addEventListener('change', () => setMenuState(false));
}
