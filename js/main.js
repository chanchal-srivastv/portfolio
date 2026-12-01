/**
 * js/main.js — Application bootstrapper for 3D Stage & Subpages.
 */

import { PROJECTS } from './data/projects.js';
import { initIntroAnimation } from './intro-animation.js';
import { init3DPortfolio } from './scene-3d.js';
import { initYouTubeFacades } from './youtube-facade.js';
import { initContactForm } from './contact-form.js';

const THEME_KEY = 'portfolio-theme';

function applyThemeUI(theme, sceneController = null) {
  const safe = theme === 'cyber' ? 'cyber' : 'davinci';
  document.documentElement.dataset.theme = safe;

  document.querySelectorAll('.theme-btn[data-theme-choice]').forEach((btn) => {
    const active = btn.dataset.themeChoice === safe;
    btn.setAttribute('aria-pressed', String(active));
    if (active) {
      btn.classList.add('bg-[var(--accent)]', 'text-[var(--cta-ink)]');
      btn.classList.remove('text-[var(--text-muted)]');
    } else {
      btn.classList.remove('bg-[var(--accent)]', 'text-[var(--cta-ink)]');
      btn.classList.add('text-[var(--text-muted)]');
    }
  });

  try {
    localStorage.setItem(THEME_KEY, safe);
  } catch {
    /* Ignore storage errors */
  }

  sceneController?.setTheme(safe);
}

function initModals(sceneController) {
  const videoModal = document.getElementById('video-modal');
  const videoIframe = document.getElementById('video-modal-iframe');
  const videoTitle = document.getElementById('video-modal-title');
  const videoTag = document.getElementById('video-modal-tag');
  const videoSummary = document.getElementById('video-modal-summary');
  const caseStudyModal = document.getElementById('case-study-modal');
  const workflowModal = document.getElementById('workflow-lightbox');
  const contactModal = document.getElementById('contact-modal');

  const closeDialog = (dlg) => {
    if (!dlg) return;
    if (dlg === videoModal && videoIframe) videoIframe.src = '';
    dlg.close();
  };

  document.querySelectorAll('dialog[data-modal]').forEach((dlg) => {
    dlg.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeDialog(dlg));
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) closeDialog(dlg);
    });
    dlg.addEventListener('cancel', () => {
      if (dlg === videoModal && videoIframe) videoIframe.src = '';
    });
  });

  const openVideo = (project) => {
    if (!videoModal || !project) return;
    if (videoTitle) videoTitle.textContent = project.title;
    if (videoTag) videoTag.textContent = project.tag || '9:16 · REEL';
    if (videoSummary) videoSummary.textContent = project.summary;
    if (videoIframe) {
      videoIframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(project.youtubeId)}?autoplay=1&rel=0&modestbranding=1`;
    }
    videoModal.showModal();
  };

  document.getElementById('cs-play-btn')?.addEventListener('click', () => {
    closeDialog(caseStudyModal);
    const promo = PROJECTS.find((p) => p.youtubeId === 'A4RbZ90x7nU') || PROJECTS[PROJECTS.length - 1];
    openVideo(promo);
  });

  document.getElementById('copy-email-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('chanchalsrivastava309@gmail.com');
    } catch {
      /* Fallback skipped */
    }
    const toast = document.getElementById('toast-pill');
    if (toast) {
      toast.style.opacity = '1';
      toast.style.transform = 'translate(-50%, 0)';
      window.setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translate(-50%, 8px)';
      }, 2400);
    }
  });

  // Sections dropdown jump menu
  const sectionsToggle = document.getElementById('sections-toggle');
  const sectionsMenu = document.getElementById('sections-menu');
  if (sectionsToggle && sectionsMenu) {
    sectionsToggle.addEventListener('click', () => {
      const open = sectionsMenu.hidden;
      sectionsMenu.hidden = !open;
      sectionsToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!sectionsMenu.hidden && !e.target.closest('#sections-menu') && !e.target.closest('#sections-toggle')) {
        sectionsMenu.hidden = true;
        sectionsToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('[data-glide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = Number(btn.dataset.glide);
      if (!Number.isNaN(p)) sceneController?.glideTo(p);
      if (sectionsMenu && sectionsToggle) {
        sectionsMenu.hidden = true;
        sectionsToggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  return {
    onOpenVideo: openVideo,
    onOpenCaseStudy: () => caseStudyModal?.showModal(),
    onOpenLightbox: () => workflowModal?.showModal(),
    onOpenContact: () => contactModal?.showModal(),
  };
}

document.addEventListener('DOMContentLoaded', () => {
  initIntroAnimation();

  let savedTheme = 'davinci';
  try {
    savedTheme = localStorage.getItem(THEME_KEY) || 'davinci';
  } catch {
    savedTheme = 'davinci';
  }

  let sceneController = null;
  if (document.getElementById('webgl-stage')) {
    const handlers = initModals(null);
    sceneController = init3DPortfolio(handlers);
    // Re-bind glide buttons now that sceneController exists
    document.querySelectorAll('[data-glide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = Number(btn.dataset.glide);
        if (!Number.isNaN(p)) sceneController?.glideTo(p);
      });
    });
  }

  applyThemeUI(savedTheme, sceneController);

  document.querySelectorAll('.theme-btn[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => applyThemeUI(btn.dataset.themeChoice, sceneController));
  });

  initYouTubeFacades();
  initContactForm();

  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
});
