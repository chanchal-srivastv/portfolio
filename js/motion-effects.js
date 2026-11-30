/**
 * js/motion-effects.js — Scroll timecode + playhead, spotlight cards, 3D tilt, magnetic CTAs & lightbox.
 */

function initScrollTimecode() {
  const root = document.documentElement;
  const readout = document.getElementById('timecode-readout');
  const totalFrames = 90 * 24; /* 00:01:30:00 timeline duration */
  let ticking = false;

  const update = () => {
    ticking = false;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;

    root.style.setProperty('--scroll-progress', `${(ratio * 100).toFixed(2)}%`);
    root.style.setProperty('--playhead-active', ratio > 0.005 ? '1' : '0');

    if (readout) {
      const currentFrame = Math.round(ratio * totalFrames);
      const frames = currentFrame % 24;
      const totalSeconds = Math.floor(currentFrame / 24);
      const secs = totalSeconds % 60;
      const mins = Math.floor(totalSeconds / 60);
      readout.textContent = `TC 00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
    }
  };

  update();
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true }
  );
  window.addEventListener('resize', update, { passive: true });
}

function initPointerEffects() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (prefersReduced || !finePointer) return;

  document.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });

  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (card.querySelector('iframe.yt-embed-iframe')) {
        card.style.transform = '';
        return;
      }
      const rect = card.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      card.style.transform = `perspective(900px) rotateY(${(nx * 4.5).toFixed(2)}deg) rotateX(${(-ny * 4.5).toFixed(2)}deg) translateZ(4px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  document.querySelectorAll('.magnetic-target').forEach((btn) => {
    btn.addEventListener('pointermove', (event) => {
      const rect = btn.getBoundingClientRect();
      const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
      const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.22;
      btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });

    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

function initWorkflowLightbox() {
  const trigger = document.querySelector('.workflow-zoom-btn');
  const dialog = document.getElementById('workflow-lightbox');
  const closeBtn = dialog?.querySelector('.lightbox-close');
  if (!trigger || !dialog) return;

  trigger.addEventListener('click', () => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  });

  closeBtn?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

export function initMotionEffects() {
  initScrollTimecode();
  initPointerEffects();
  initWorkflowLightbox();
}
