/**
 * js/scroll-observer.js — IntersectionObserver reveals that also handle anchor jumps cleanly.
 */

export function initScrollObserver() {
  const targets = document.querySelectorAll(
    'main > section:not(#hero), .project-item, .case-study-preview, .services-list li, .beyond-list li'
  );

  if (!targets.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  document.documentElement.classList.add('js-motion');

  targets.forEach((el) => {
    el.setAttribute('data-reveal', '');
  });

  const revealVisibleAndAbove = (obs) => {
    const viewportBottom = window.innerHeight + 60;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= viewportBottom) {
        el.classList.add('is-visible');
        obs.unobserve(el);
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    },
    {
      threshold: 0.08,
      rootMargin: '0px 0px -24px 0px',
    }
  );

  targets.forEach((el) => observer.observe(el));

  /* Reveal anything already above the fold or reached via anchor jump */
  requestAnimationFrame(() => revealVisibleAndAbove(observer));
  window.addEventListener('hashchange', () => {
    window.setTimeout(() => revealVisibleAndAbove(observer), 60);
  });
}
