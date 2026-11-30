/**
 * js/render-projects.js — Renders Selected Editing Work & hides empty filter tabs.
 */

import { CATEGORIES, PROJECTS } from './data/projects.js';

function createProjectCard(project) {
  const article = document.createElement('article');
  const isVertical = project.aspectRatio === '9/16';
  article.className = `project-item ${isVertical ? 'project-item--vertical' : ''}`.trim();
  article.dataset.category = project.category;

  const stage = document.createElement('div');
  stage.className = `video-stage ${isVertical ? 'video-stage--9x16' : 'video-stage--16x9'} tilt-card`;
  stage.dataset.youtubeId = project.youtubeId;
  stage.dataset.aspect = project.aspectRatio;

  const hasCustomThumb = Boolean(project.customThumb);
  const encodedId = encodeURIComponent(project.youtubeId);
  const thumbSrc = hasCustomThumb
    ? project.customThumb
    : isVertical
      ? `https://i.ytimg.com/vi/${encodedId}/oar2.jpg`
      : `https://i.ytimg.com/vi/${encodedId}/maxresdefault.jpg`;

  const img = document.createElement('img');
  img.className = 'yt-facade-poster';
  img.src = thumbSrc;
  img.alt = `${project.title} thumbnail`;
  img.decoding = 'async';
  img.loading = 'lazy';
  if (!hasCustomThumb) {
    img.addEventListener(
      'error',
      () => {
        img.src = `https://i.ytimg.com/vi/${encodedId}/hqdefault.jpg`;
      },
      { once: true }
    );
  }

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'yt-facade-trigger';
  trigger.setAttribute('aria-label', `Play ${project.title}`);

  const playLabel = document.createElement('span');
  playLabel.className = 'yt-facade-label';
  playLabel.textContent = 'Play';

  const metaTag = document.createElement('span');
  metaTag.className = 'meta-tag';
  metaTag.textContent = project.tag || project.aspectRatio;

  trigger.append(playLabel, metaTag);
  stage.append(img, trigger);

  const meta = document.createElement('div');
  meta.className = 'project-meta';

  const h3 = document.createElement('h3');
  h3.textContent = project.title;

  const summary = document.createElement('p');
  summary.textContent = project.summary;

  meta.append(h3, summary);
  article.append(stage, meta);

  return article;
}

export function renderProjects() {
  const grid = document.querySelector('[data-gallery-grid]');
  const filterBar = document.querySelector('.filter-bar');
  if (!grid) return;

  grid.replaceChildren(...PROJECTS.map(createProjectCard));

  if (!filterBar) return;
  const activeCategories = new Set(PROJECTS.map((p) => p.category));

  filterBar.replaceChildren(
    ...CATEGORIES.map((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn';
      btn.dataset.filter = cat.id;
      btn.setAttribute('aria-pressed', String(cat.id === 'all'));
      btn.textContent = cat.label;

      if (cat.id !== 'all' && !activeCategories.has(cat.id)) {
        btn.hidden = true;
      }
      return btn;
    })
  );
}
