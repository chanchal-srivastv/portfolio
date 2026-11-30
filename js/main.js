/**
 * js/main.js — Application bootstrapper.
 */

import { initThemeSwitcher } from './theme-switcher.js';
import { initMobileNav } from './mobile-nav.js';
import { initIntroAnimation } from './intro-animation.js';
import { renderProjects } from './render-projects.js';
import { initYouTubeFacades } from './youtube-facade.js';
import { initGalleryFilter } from './gallery-filter.js';
import { initScrollObserver } from './scroll-observer.js';
import { initMotionEffects } from './motion-effects.js';
import { initContactForm } from './contact-form.js';

document.addEventListener('DOMContentLoaded', () => {
  initThemeSwitcher();
  initMobileNav();
  initIntroAnimation();
  renderProjects();
  initYouTubeFacades();
  initGalleryFilter();
  initScrollObserver();
  initMotionEffects();
  initContactForm();

  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
});
