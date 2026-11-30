/**
 * js/intro-animation.js — Once-per-session scissor-cut reveal with on-demand replay.
 */

const SESSION_KEY = 'intro-cut-played';

export function initIntroAnimation() {
  const curtain = document.getElementById('intro-curtain');
  const replayBtns = document.querySelectorAll('.replay-intro-btn');
  if (!curtain) {
    document.documentElement.classList.remove('intro-locked');
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let revealTimer = null;
  let cleanupTimer = null;

  const finishCut = () => {
    window.clearTimeout(revealTimer);
    window.clearTimeout(cleanupTimer);
    document.documentElement.classList.remove('intro-locked');
    document.documentElement.style.overflow = '';
    curtain.classList.remove('is-playing');
    curtain.hidden = true;
  };

  const playCut = ({ lockPage = true } = {}) => {
    if (prefersReduced) {
      finishCut();
      return;
    }

    window.clearTimeout(revealTimer);
    window.clearTimeout(cleanupTimer);

    curtain.hidden = false;
    curtain.classList.remove('is-playing');
    void curtain.offsetWidth;

    if (lockPage) {
      document.documentElement.classList.add('intro-locked');
    }
    document.documentElement.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      curtain.classList.add('is-playing');
    });

    revealTimer = window.setTimeout(() => {
      document.documentElement.classList.remove('intro-locked');
    }, 840);

    cleanupTimer = window.setTimeout(finishCut, 1480);

    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* Ignore storage restrictions */
    }
  };

  curtain.addEventListener('click', finishCut);

  replayBtns.forEach((btn) => {
    btn.addEventListener('click', () => playCut({ lockPage: false }));
  });

  let alreadyPlayed = false;
  try {
    alreadyPlayed = sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    alreadyPlayed = false;
  }

  if (prefersReduced || alreadyPlayed) {
    finishCut();
    return;
  }

  playCut({ lockPage: true });
}
