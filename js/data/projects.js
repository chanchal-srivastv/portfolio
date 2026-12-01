/**
 * js/data/projects.js — Single source of truth for editing projects & categories.
 */

export const SHOWREEL = {
  id: 'showreel',
  title: 'Editing Showreel',
  youtubeId: '',
  aspectRatio: '16/9',
  status: 'In Post-Production',
};

export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'reels', label: 'Reels & Shorts' },
  { id: 'promo', label: 'Promo' },
  { id: 'gaming', label: 'Gaming & Creator' },
  { id: 'motion', label: 'Motion & Captions' },
];

export const PROJECTS = [
  {
    id: 'reel-01',
    slug: 'experimental-vertical-reel',
    title: 'Experimental Vertical Reel',
    category: 'reels',
    aspectRatio: '9/16',
    tag: '9:16 · Reel',
    youtubeId: 'wO2gxOXbC4Y',
    summary:
      'An experimental short-form edit exploring tighter pacing, stylized visual transitions, and rhythm-led storytelling in DaVinci Resolve.',
  },
  {
    id: 'reel-02',
    slug: 'microwave-edit-pacing-study',
    title: 'Microwave Edit — Pacing Study',
    category: 'reels',
    aspectRatio: '9/16',
    tag: '9:16 · Study',
    youtubeId: 'EeFflX0rZck',
    summary:
      'A rapid, high-energy vertical cut experimenting with micro-transitions, beat alignment, and compact visual storytelling.',
  },
  {
    id: 'reel-03',
    slug: 'music-promo-reel-creator-collab',
    title: 'Music Promo Reel — Creator Collaboration',
    category: 'reels',
    aspectRatio: '9/16',
    tag: '9:16 · Reel',
    youtubeId: 'A4RbZ90x7nU',
    summary:
      'A promotional Instagram Reel for an independent artist\'s original music — featuring custom Fusion motion graphics, rhythm-driven pacing, text overlays, and an original score produced end-to-end alongside the visual edit.',
  },
];
