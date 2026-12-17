/**
 * js/scene-3d.js — 8-Stage Scroll-Linked Three.js Portfolio Choreography
 * Combines continuous Catmull-Rom camera flight, high-DPI CanvasTextures,
 * live YouTube/DaVinci textures, responsive portrait scaling, and raycast modals.
 */

import { PROJECTS } from './data/projects.js';

const PALETTES = {
  davinci: {
    bg: 0x0C0D10,
    fog: 0x0C0D10,
    cardBg: '#151820',
    cardBorder: '#3B4354',
    primary: 0xF59E0B,
    primaryHex: '#F59E0B',
    accent2: 0x2DD4BF,
    accent2Hex: '#2DD4BF',
    secondary: 0xF8F7F4,
    secondaryHex: '#F8F7F4',
    mutedHex: '#9AA3B2',
    clipV1: '#1B202B',
    clipAdj: '#282118',
    clipAudio: '#152524',
    playhead: 0xF59E0B,
    inkHex: '#0C0D10',
  },
  cyber: {
    bg: 0x060B0E,
    fog: 0x060B0E,
    cardBg: '#0C161B',
    cardBorder: '#245060',
    primary: 0x00FF9C,
    primaryHex: '#00FF9C',
    accent2: 0x38BDF8,
    accent2Hex: '#38BDF8',
    secondary: 0xE6FFF7,
    secondaryHex: '#E6FFF7',
    mutedHex: '#7FA8AE',
    clipV1: '#0F1E25',
    clipAdj: '#132724',
    clipAudio: '#0E212B',
    playhead: 0x00FF9C,
    inkHex: '#04100B',
  },
};

const SERVICES_DATA = [
  { tag: '01 · VERTICAL', title: 'Short-Form Content', desc: 'Tight, retention-driven edits engineered for vertical feeds without visual clutter.' },
  { tag: '02 · REELS', title: 'Instagram Reels', desc: 'Rhythmic storytelling, clean framing, and platform-native typography.' },
  { tag: '03 · SHORTS', title: 'YouTube Shorts', desc: 'Fast opening hooks, clear narrative arcs, and crisp audio leveling.' },
  { tag: '04 · PROMO', title: 'Social Promotional', desc: 'Concise product and launch edits built to communicate value clearly.' },
  { tag: '05 · CREATOR', title: 'Gaming & Creator', desc: 'Pacing-focused highlights, comedic timing, and momentum-driven cuts.' },
  { tag: '06 · FUSION', title: 'Captions & Motion', desc: 'Custom DaVinci Resolve Fusion titles and legible captions that support the cut.' },
];

const ABOUT_DATA = [
  {
    tag: '01 // ORIGIN & CRAFT',
    title: 'Background & Philosophy',
    desc: 'I started editing at age 10 in Filmora, cutting my first montages and building a foundation in rhythm, timing, and visual craft. Today I work in DaVinci Resolve, visualizing the complete narrative before opening the timeline—shaping every cut to serve the story and maximize retention.',
  },
  {
    tag: '02 // SYSTEMS MINDSET',
    title: 'Technical Perspective',
    desc: 'Alongside editing, my background in programming, AI, and cybersecurity shapes a disciplined, systems-minded workflow—keeping projects organized, deliverables reliable, and every post-production decision intentional.',
  },
];

const BEYOND_NODES = [
  {
    pos: [-3.9, 0.7, -0.4],
    tag: 'NODE 01 · DESKTOP AI',
    title: '01 · KANGARU AI',
    sub: 'Voice & Screen Context Assistant',
    desc: 'Hands-free PC control—launching apps, managing files, and reading live screen context.',
    code: 'IN_01',
  },
  {
    pos: [-1.3, -0.32, 0.35],
    tag: 'NODE 02 · OFFLINE LLM',
    title: '02 · LOCAL AI',
    sub: 'Portable USB Inference',
    desc: 'Bootable offline AI environment on USB providing reliable local inference with zero internet.',
    code: 'PROC_02',
  },
  {
    pos: [1.3, 0.72, -0.15],
    tag: 'NODE 03 · SECURITY',
    title: '03 · CYBERSECURITY',
    sub: 'Linux, OSINT & Burp Suite',
    desc: 'Completed all TryHackMe OSINT rooms and assisted with web pentesting for a local brand.',
    code: 'SEC_03',
  },
  {
    pos: [3.9, -0.25, 0.4],
    tag: 'NODE 04 · SYSTEMS & HW',
    title: '04 · PROGRAMMING',
    sub: 'Python, Java, C++ & Arduino',
    desc: 'Cross-disciplinary builds & Arduino hardware prototypes ranked Top 5 in the state.',
    code: 'OUT_04',
  },
];

const STAGE_LABELS = [
  [0.00, 'Intro'],
  [0.10, '02 · Showreel'],
  [0.23, '03 · DaVinci Resolve Workflow'],
  [0.39, '04 · Selected Editing Work'],
  [0.59, '05 · Services'],
  [0.74, '06 · About'],
  [0.85, '07 · Beyond Editing'],
  [0.97, '08 · Contact'],
];

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[n] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currY);
  return currY;
}

function dwellCursor(localT, count) {
  if (count <= 1) return 0;
  const clamped = Math.min(1, Math.max(0, localT));
  const scaled = clamped * count;
  const idx = Math.min(count - 1, Math.floor(scaled));
  const frac = scaled - idx;
  if (idx >= count - 1) return count - 1;
  /* Hold steady in the middle 55% of each card's slice, then glide smoothly */
  const move = THREE.MathUtils.smoothstep(frac, 0.72, 1.0);
  return idx + move;
}

export function init3DPortfolio({ onOpenVideo, onOpenCaseStudy, onOpenContact, onOpenLightbox }) {
  const container = document.getElementById('webgl-stage');
  if (!container || typeof THREE === 'undefined') return null;

  const state = {
    theme: document.documentElement.dataset.theme === 'cyber' ? 'cyber' : 'davinci',
    rawProgress: 0,
    masterProgress: 0,
    mouse: { x: 0, y: 0, targetX: 0, targetY: 0 },
    ndc: new THREE.Vector2(-99, -99),
    hoveredObj: null,
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 160);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const finalizeTex = (canvas) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  };

  // Continuous 8-Stage Camera Spline (Pulled back for generous side margins)
  const cameraPosSpline = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 9.2),   // 0.00: Stage 1 Hero Portal
    new THREE.Vector3(0.0, 0.1, 7.4),   // 0.16: Stage 2 Showreel Monitor
    new THREE.Vector3(0.0, 3.2, 9.8),   // 0.30: Stage 3 3D NLE Timeline
    new THREE.Vector3(0.0, 0.15, 8.2),  // 0.48: Stage 4 3D Reel & Case Study Deck
    new THREE.Vector3(0.0, 0.1, 9.4),   // 0.65: Stage 5 Services Matrix
    new THREE.Vector3(0.0, 0.05, 9.2),  // 0.77: Stage 6 About Slabs
    new THREE.Vector3(0.0, 0.25, 10.6), // 0.87: Stage 7 Beyond Editing Node Graph
    new THREE.Vector3(0.0, 0.05, 7.4),  // 1.00: Stage 8 Contact Slate
  ], false, 'catmullrom', 0.5);

  const cameraLookSpline = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.0, -0.25, 0.0),
    new THREE.Vector3(0.0, 0.0, 0.2),
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.0, 0.15, 0.0),
    new THREE.Vector3(0.0, 0.0, 0.0),
  ], false, 'catmullrom', 0.5);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.88);
  const keyLight = new THREE.DirectionalLight(0xF1F0ED, 1.15);
  keyLight.position.set(5, 8, 8);
  const rimLight = new THREE.DirectionalLight(0x8295A5, 0.95);
  rimLight.position.set(-6, 4, -5);
  scene.add(ambientLight, keyLight, rimLight);

  // Stage Groups + Atmospheric Environment Group
  const envGroup = new THREE.Group();
  const heroGroup = new THREE.Group();
  const showreelGroup = new THREE.Group();
  const timelineGroup = new THREE.Group();
  const workDeckGroup = new THREE.Group();
  const servicesGroup = new THREE.Group();
  const aboutGroup = new THREE.Group();
  const nodeGroup = new THREE.Group();
  const contactGroup = new THREE.Group();
  scene.add(envGroup, heroGroup, showreelGroup, timelineGroup, workDeckGroup, servicesGroup, aboutGroup, nodeGroup, contactGroup);

  let envParticles = null;
  const envRings = [];
  const stageWatermarks = [];
  let bracketMesh, gridBackMesh, heroTypoMesh;
  let showreelMesh, playheadGroup, timelinePreviewMesh, contactMesh;
  const timelineClips = [];
  const deckCards = [];
  const serviceMeshes = [];
  const aboutMeshes = [];
  const nodeMeshes = [];
  const nodePulses = [];
  let interactiveMeshes = [];

  // Texture Generators
  function makeHeroTypoTex(pal, isPortrait) {
    const w = isPortrait ? 1080 : 2048;
    const h = isPortrait ? 1350 : 1024;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    const kickerText = isPortrait
      ? 'VIDEO EDITOR · CREATIVE TECH'
      : 'CHANCHAL SRIVASTAVA — VIDEO EDITOR | CREATIVE TECHNOLOGIST | DEVELOPER';
    ctx.font = `600 ${isPortrait ? 26 : 22}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    const pillW = Math.min(w - 100, ctx.measureText(kickerText).width + 88);
    const pillY = isPortrait ? 240 : 185;

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = pal.primaryHex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(w / 2 - pillW / 2, pillY, pillW, 58, 29);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.accent2Hex;
    ctx.fillText(kickerText, w / 2, pillY + 37);

    if (isPortrait) {
      ctx.fillStyle = pal.secondaryHex;
      ctx.font = '800 88px "Manrope", sans-serif';
      ctx.fillText('Editing with', w / 2, 435);
      ctx.fillText('intention.', w / 2, 535);

      ctx.fillStyle = pal.primaryHex;
      ctx.font = '800 88px "Manrope", sans-serif';
      ctx.fillText('Stories with', w / 2, 650);
      ctx.fillText('impact.', w / 2, 750);

      ctx.fillStyle = pal.mutedHex;
      ctx.font = '400 36px "Inter", sans-serif';
      drawWrappedText(ctx, 'Short-form reels, DaVinci Resolve post-production, and creative tech.', w / 2, 855, w - 120, 50);

      ctx.fillStyle = pal.primaryHex;
      ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.fillText('SCROLL TO EXPLORE ↓', w / 2, 1055);
    } else {
      ctx.fillStyle = pal.secondaryHex;
      ctx.font = '800 108px "Manrope", sans-serif';
      ctx.fillText('Editing with intention.', w / 2, 375);

      ctx.fillStyle = pal.primaryHex;
      ctx.font = '800 108px "Manrope", sans-serif';
      ctx.fillText('Stories with impact.', w / 2, 505);

      ctx.fillStyle = pal.mutedHex;
      ctx.font = '400 32px "Inter", sans-serif';
      ctx.fillText('Short-form reels, DaVinci Resolve post-production, and systems engineering.', w / 2, 605);

      ctx.fillStyle = pal.primaryHex;
      ctx.font = '500 22px "JetBrains Mono", monospace';
      ctx.fillText('SCROLL TO EXPLORE WORK & WORKFLOW ↓', w / 2, 695);
    }
    return finalizeTex(c);
  }

  function makeShowreelTex(pal, isPortrait) {
    const w = isPortrait ? 1080 : 1600;
    const h = isPortrait ? 1200 : 900;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pal.primaryHex;
    ctx.fillRect(0, 0, w, 14);
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    const grad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 600);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.primaryHex;
    ctx.font = `700 ${isPortrait ? 28 : 26}px "JetBrains Mono", monospace`;
    ctx.fillText('● IN POST-PRODUCTION · 16:9', w / 2, isPortrait ? 220 : 230);

    ctx.fillStyle = pal.secondaryHex;
    ctx.font = `800 ${isPortrait ? 76 : 78}px "Manrope", sans-serif`;
    if (isPortrait) {
      ctx.fillText('2026 Editing', w / 2, 360);
      ctx.fillText('Showreel', w / 2, 455);
    } else {
      ctx.fillText('2026 Editing Showreel', w / 2, 360);
    }

    ctx.fillStyle = pal.mutedHex;
    ctx.font = `400 ${isPortrait ? 38 : 34}px "Inter", sans-serif`;
    drawWrappedText(
      ctx,
      'Curating short-form pacing, Fusion motion graphics, and Fairlight sound design.',
      w / 2,
      isPortrait ? 570 : 445,
      w - 140,
      isPortrait ? 54 : 46
    );

    ctx.fillStyle = pal.primaryHex;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 230, isPortrait ? 790 : 540, 460, 82, 16);
    ctx.fill();
    ctx.fillStyle = pal.inkHex;
    ctx.font = '800 26px "JetBrains Mono", monospace';
    ctx.fillText('JUMP TO REELS →', w / 2, isPortrait ? 840 : 590);

    ctx.fillStyle = pal.mutedHex;
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('REC // 24.00 FPS · DAVINCI RESOLVE', w / 2, isPortrait ? 1050 : 790);
    return finalizeTex(c);
  }

  function makeClipTex(opts) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 384;
    const ctx = c.getContext('2d');
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, 1024, 384);
    ctx.fillStyle = opts.accent;
    ctx.fillRect(0, 0, 1024, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 1020, 380);

    ctx.fillStyle = opts.accent;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(opts.stepTag, 36, 68);

    ctx.fillStyle = opts.textMain;
    ctx.font = '800 46px "Manrope", sans-serif';
    ctx.fillText(opts.title, 36, 150);

    ctx.fillStyle = opts.muted;
    ctx.font = '500 28px "Inter", sans-serif';
    drawWrappedText(ctx, opts.subtitle, 36, 208, 952, 38);

    for (let i = 0; i < 36; i++) {
      const barH = 14 + Math.abs(Math.sin(i * 0.6)) * 34;
      ctx.fillStyle = i % 5 === 0 ? opts.accent : 'rgba(255,255,255,0.15)';
      ctx.fillRect(36 + i * 26, 360 - barH, 12, barH);
    }
    return finalizeTex(c);
  }

  function makeReelCardTex(proj, pal, thumbImg = null) {
    const w = 900, h = 1600;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, 0, w, h);

    if (thumbImg) {
      // Cover-fit thumbnail across the 9:16 card
      const scale = Math.max(w / thumbImg.width, h / thumbImg.height);
      const dw = thumbImg.width * scale;
      const dh = thumbImg.height * scale;
      ctx.drawImage(thumbImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }

    // Dark editorial gradient scrim for crisp typography
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, 'rgba(12, 13, 16, 0.72)');
    grad.addColorStop(0.35, 'rgba(12, 13, 16, 0.15)');
    grad.addColorStop(0.65, 'rgba(12, 13, 16, 0.55)');
    grad.addColorStop(1.0, 'rgba(12, 13, 16, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = pal.primaryHex;
    ctx.fillRect(0, 0, w, 16);
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Top tag pill
    ctx.fillStyle = 'rgba(20, 20, 22, 0.85)';
    ctx.strokeStyle = pal.primaryHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(52, 58, 310, 58, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.primaryHex;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(proj.tag || '9:16 · REEL', 78, 96);

    // Center Play Button
    ctx.fillStyle = 'rgba(20, 20, 22, 0.78)';
    ctx.strokeStyle = pal.secondaryHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 40, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.primaryHex;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 20, h / 2 - 70);
    ctx.lineTo(w / 2 + 34, h / 2 - 40);
    ctx.lineTo(w / 2 - 20, h / 2 - 10);
    ctx.closePath();
    ctx.fill();

    // Bottom title + summary (with safe margin above footer CTA)
    ctx.fillStyle = pal.secondaryHex;
    ctx.font = '800 50px "Manrope", sans-serif';
    drawWrappedText(ctx, proj.title, 52, h - 460, w - 104, 62);

    ctx.fillStyle = pal.mutedHex;
    ctx.font = '400 28px "Inter", sans-serif';
    drawWrappedText(ctx, proj.summary, 52, h - 305, w - 104, 38);

    ctx.fillStyle = pal.primaryHex;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('[ CLICK TO PLAY REEL ]', 52, h - 48);

    return finalizeTex(c);
  }

  function makeCaseStudyCardTex(pal) {
    const w = 900, h = 1600;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pal.primaryHex;
    ctx.fillRect(0, 0, w, 16);
    ctx.strokeStyle = pal.primaryHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = pal.primaryHex;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('CASE STUDY · <24H TURNAROUND', 52, 94);

    ctx.fillStyle = pal.secondaryHex;
    ctx.font = '800 58px "Manrope", sans-serif';
    drawWrappedText(ctx, 'Music Promo Reel — Creator Collaboration', 52, 220, w - 104, 72);

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(52, 410); ctx.lineTo(w - 52, 410); ctx.stroke();

    ctx.fillStyle = pal.mutedHex;
    ctx.font = '400 32px "Inter", sans-serif';
    drawWrappedText(
      ctx,
      'Original score produced from scratch + DaVinci Resolve Fusion motion graphics, vocal-timed overlays, and Fairlight mix delivered in under 24 hours.',
      52, 480, w - 104, 48
    );

    const pills = ['Original Music', 'Fusion FX', 'Fairlight Mix', '<24h Delivery'];
    let py = 820;
    ctx.font = '600 28px "JetBrains Mono", monospace';
    pills.forEach((p) => {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = pal.primaryHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(52, py, w - 104, 76, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.secondaryHex;
      ctx.fillText(`→  ${p}`, 84, py + 48);
      py += 98;
    });

    ctx.fillStyle = pal.primaryHex;
    ctx.beginPath();
    ctx.roundRect(52, h - 150, w - 104, 86, 16);
    ctx.fill();
    ctx.fillStyle = pal.inkHex;
    ctx.textAlign = 'center';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.fillText('OPEN FULL CASE STUDY →', w / 2, h - 97);

    return finalizeTex(c);
  }

  function makeInfoCardTex(item, pal, footerLabel = '', isPortrait = false, variant = 'service') {
    const w = isPortrait ? 900 : 1024;
    const h = isPortrait ? 760 : 640;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, 0, w, h);

    if (variant === 'tech') {
      /* Tech / Node Blueprint Card (Same Theme Colors, Distinct Layout) */
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1.5;
      for (let gx = 0; gx < w; gx += 64) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 64) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      /* Node I/O port tabs on left & right edges */
      ctx.fillStyle = pal.primaryHex;
      ctx.fillRect(0, h / 2 - 36, 12, 72);
      ctx.fillRect(w - 12, h / 2 - 36, 12, 72);
    } else if (variant === 'about') {
      /* Editorial Story Card (Same Theme Colors, Corner L-Brackets + Quote Bar) */
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);

      ctx.strokeStyle = pal.primaryHex;
      ctx.lineWidth = 5;
      const arm = 48;
      ctx.beginPath(); ctx.moveTo(22, 22 + arm); ctx.lineTo(22, 22); ctx.lineTo(22 + arm, 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 22 - arm, h - 22); ctx.lineTo(w - 22, h - 22); ctx.lineTo(w - 22, h - 22 - arm); ctx.stroke();

      /* Vertical quote bar beside paragraph */
      ctx.fillStyle = pal.primaryHex;
      ctx.fillRect(52, 272, 4, h - 380);
    } else {
      /* Service Deliverable Card (Left Accent Bar + Watermark Index) */
      ctx.fillStyle = pal.primaryHex;
      ctx.fillRect(0, 0, 14, h);
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);

      const numMatch = item.tag.match(/^(\d+)/);
      if (numMatch) {
        ctx.fillStyle = pal.primaryHex;
        ctx.globalAlpha = 0.12;
        ctx.font = '800 130px "Manrope", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(numMatch[1], w - 44, 130);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
    }

    ctx.fillStyle = pal.primaryHex;
    ctx.font = `700 ${isPortrait ? 28 : 24}px "JetBrains Mono", monospace`;
    ctx.fillText(variant === 'tech' ? `> ${item.tag}` : item.tag, 54, 76);

    ctx.fillStyle = pal.secondaryHex;
    ctx.font = `800 ${isPortrait ? 56 : 48}px "Manrope", sans-serif`;
    ctx.fillText(item.title, 54, 158);

    if (item.sub) {
      ctx.fillStyle = pal.primaryHex;
      ctx.font = `600 ${isPortrait ? 30 : 28}px "Inter", sans-serif`;
      ctx.fillText(item.sub, 54, 212);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(54, 242); ctx.lineTo(w - 54, 242); ctx.stroke();

    const isLongAbout = variant === 'about' && isPortrait;
    const bodyX = variant === 'about' ? 76 : 54;
    const bodyY = isLongAbout ? 292 : 310;
    const bodySize = isLongAbout ? 35 : (isPortrait ? 43 : 32);
    const bodyLineH = isLongAbout ? 48 : (isPortrait ? 58 : 46);

    ctx.fillStyle = pal.mutedHex;
    ctx.font = `400 ${bodySize}px "Inter", sans-serif`;
    drawWrappedText(ctx, item.desc, bodyX, bodyY, w - bodyX - 54, bodyLineH);

    if (footerLabel) {
      ctx.fillStyle = pal.primaryHex;
      ctx.font = `600 ${isPortrait ? 24 : 22}px "JetBrains Mono", monospace`;
      ctx.fillText(footerLabel, 54, h - 42);
    }
    return finalizeTex(c);
  }

  function makeContactTex(pal, isPortrait = false) {
    const w = isPortrait ? 1080 : 1600;
    const h = isPortrait ? 1200 : 960;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = pal.cardBg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pal.primaryHex;
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 10, w, 10);
    ctx.strokeStyle = pal.primaryHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    const pad = isPortrait ? 68 : 84;
    ctx.fillStyle = pal.primaryHex;
    ctx.font = `700 ${isPortrait ? 26 : 25}px "JetBrains Mono", monospace`;
    ctx.fillText('● AVAILABLE FOR FREELANCE', pad, 115);

    ctx.fillStyle = pal.secondaryHex;
    ctx.font = `800 ${isPortrait ? 76 : 76}px "Manrope", sans-serif`;
    ctx.fillText('Let’s cut or build', pad, isPortrait ? 250 : 240);
    ctx.fillStyle = pal.primaryHex;
    if (isPortrait) {
      ctx.fillText('something', pad, 340);
      ctx.fillText('unforgettable.', pad, 430);
    } else {
      ctx.fillText('something unforgettable.', pad, 332);
    }

    ctx.fillStyle = pal.mutedHex;
    ctx.font = `400 ${isPortrait ? 34 : 34}px "Inter", sans-serif`;
    if (isPortrait) {
      ctx.fillText('chanchalsrivastava309@gmail.com', pad, 540);
      ctx.fillText('@kangaru_real (IG / YT)', pad, 595);
    } else {
      ctx.fillText('chanchalsrivastava309@gmail.com  ·  @kangaru_real (IG / YT)', pad, 420);
    }

    const btnY = isPortrait ? 720 : 520;
    const btnW = isPortrait ? w - pad * 2 : 560;
    ctx.fillStyle = pal.primaryHex;
    ctx.beginPath();
    ctx.roundRect(pad, btnY, btnW, 102, 18);
    ctx.fill();
    ctx.fillStyle = pal.inkHex;
    ctx.font = `800 ${isPortrait ? 30 : 30}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('OPEN ENQUIRY FORM →', pad + btnW / 2, btnY + 62);
    ctx.textAlign = 'left';

    ctx.fillStyle = pal.mutedHex;
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText('CHANCHAL SRIVASTAVA · DAVINCI RESOLVE', pad, isPortrait ? 1080 : 830);
    return finalizeTex(c);
  }

  function addStageWatermark(group, title, subtitle, pal, isPortrait, yPos) {
    const w = 1600;
    const h = 360;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.secondaryHex;
    ctx.globalAlpha = 0.14;
    ctx.font = `800 ${isPortrait ? 132 : 168}px "Manrope", sans-serif`;
    ctx.fillText(title.toUpperCase(), w / 2, 185);

    ctx.globalAlpha = 0.42;
    ctx.fillStyle = pal.primaryHex;
    ctx.font = `600 ${isPortrait ? 30 : 28}px "JetBrains Mono", monospace`;
    ctx.fillText(subtitle.toUpperCase(), w / 2, 255);

    const mat = new THREE.MeshBasicMaterial({ map: finalizeTex(c), transparent: true, depthWrite: false, opacity: 1 });
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isPortrait ? 6.8 : 14.5, isPortrait ? 1.55 : 3.25),
      mat
    );
    const baseY = yPos ?? (isPortrait ? 2.85 : 2.35);
    mesh.position.set(0, baseY, -3.2);
    group.add(mesh);
    stageWatermarks.push({ mesh, mat, baseY, phase: stageWatermarks.length * 1.1 });
  }

  let wasPortrait = window.innerWidth / window.innerHeight < 0.85;

  function buildScene() {
    const isPortrait = window.innerWidth / window.innerHeight < 0.85;
    wasPortrait = isPortrait;
    const runway = document.getElementById('master-runway');
    if (runway) runway.style.height = isPortrait ? '2800vh' : '1400vh';
    const pal = PALETTES[state.theme];
    scene.background = new THREE.Color(pal.bg);
    scene.fog = new THREE.FogExp2(pal.fog, 0.03);
    rimLight.color = new THREE.Color(pal.primary);

    [envGroup, heroGroup, showreelGroup, timelineGroup, workDeckGroup, servicesGroup, aboutGroup, nodeGroup, contactGroup].forEach((g) => {
      while (g.children.length) g.remove(g.children[0]);
    });
    envRings.length = 0;
    stageWatermarks.length = 0;
    envParticles = null;
    timelineClips.length = 0;
    deckCards.length = 0;
    serviceMeshes.length = 0;
    aboutMeshes.length = 0;
    nodeMeshes.length = 0;
    nodePulses.length = 0;
    interactiveMeshes = [];

    // 0. ATMOSPHERIC STUDIO ENVIRONMENT (Nebula Glow, Bokeh Particles, Horizon Grid & Depth Rings)
    const glowCan = document.createElement('canvas');
    glowCan.width = 1024; glowCan.height = 512;
    const glCtx = glowCan.getContext('2d');
    const g1 = glCtx.createRadialGradient(280, 220, 10, 280, 220, 340);
    g1.addColorStop(0, `${pal.primaryHex}38`);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    glCtx.fillStyle = g1;
    glCtx.fillRect(0, 0, 1024, 512);
    const g2 = glCtx.createRadialGradient(760, 300, 10, 760, 300, 360);
    g2.addColorStop(0, `${pal.accent2Hex}2E`);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    glCtx.fillStyle = g2;
    glCtx.fillRect(0, 0, 1024, 512);

    const backdropGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 28),
      new THREE.MeshBasicMaterial({ map: finalizeTex(glowCan), transparent: true, depthWrite: false })
    );
    backdropGlow.position.set(0, 0.5, -24);
    envGroup.add(backdropGlow);

    const gridFloor = new THREE.GridHelper(64, 42, pal.primary, 0x252A36);
    gridFloor.position.set(0, -3.9, -6);
    gridFloor.material.transparent = true;
    gridFloor.material.opacity = 0.22;
    envGroup.add(gridFloor);

    // Soft circular particle sprite
    const ptCan = document.createElement('canvas');
    ptCan.width = 64; ptCan.height = 64;
    const ptCtx = ptCan.getContext('2d');
    const ptGrad = ptCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    ptGrad.addColorStop(0, '#ffffff');
    ptGrad.addColorStop(0.4, `${pal.primaryHex}AA`);
    ptGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ptCtx.fillStyle = ptGrad;
    ptCtx.fillRect(0, 0, 64, 64);

    const ptCount = 380;
    const ptPos = new Float32Array(ptCount * 3);
    for (let i = 0; i < ptCount; i++) {
      ptPos[i * 3] = (Math.random() - 0.5) * 34;
      ptPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      ptPos[i * 3 + 2] = -28 + Math.random() * 34;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(ptPos, 3));
    envParticles = new THREE.Points(
      ptGeo,
      new THREE.PointsMaterial({
        map: finalizeTex(ptCan),
        size: 0.22,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    envGroup.add(envParticles);

    [-12, -17, -22].forEach((zPos, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(6.5 + idx * 2.4, 0.018, 8, 96),
        new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? pal.primary : pal.accent2, transparent: true, opacity: 0.16 })
      );
      ring.position.set(0, 0.2, zPos);
      envGroup.add(ring);
      envRings.push(ring);
    });

    const sideMat = new THREE.MeshStandardMaterial({ color: 0x161619, roughness: 0.4 });

    // 1. HERO PORTAL
    const gCan = document.createElement('canvas');
    gCan.width = 2048; gCan.height = 1024;
    const gCtx = gCan.getContext('2d');
    gCtx.strokeStyle = `${pal.primaryHex}55`;
    gCtx.lineWidth = 3;
    gCtx.strokeRect(72, 72, 1904, 880);
    gCtx.beginPath();
    gCtx.moveTo(706, 72); gCtx.lineTo(706, 952);
    gCtx.moveTo(1342, 72); gCtx.lineTo(1342, 952);
    gCtx.moveTo(72, 364); gCtx.lineTo(1976, 364);
    gCtx.moveTo(72, 660); gCtx.lineTo(1976, 660);
    gCtx.stroke();

    gridBackMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isPortrait ? 5.2 : 11.6, isPortrait ? 6.2 : 5.4),
      new THREE.MeshBasicMaterial({ map: finalizeTex(gCan), transparent: true, opacity: 0.9 })
    );
    gridBackMesh.position.set(0, 0, -2.0);
    heroGroup.add(gridBackMesh);

    heroTypoMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isPortrait ? 4.6 : 9.6, isPortrait ? 5.75 : 4.8),
      new THREE.MeshBasicMaterial({ map: makeHeroTypoTex(pal, isPortrait), transparent: true, depthWrite: false })
    );
    heroGroup.add(heroTypoMesh);

    const bCan = document.createElement('canvas');
    bCan.width = 2048; bCan.height = 1024;
    const bCtx = bCan.getContext('2d');
    bCtx.strokeStyle = pal.secondaryHex;
    bCtx.lineWidth = 7;
    const arm = 96;
    bCtx.beginPath(); bCtx.moveTo(180, 180 + arm); bCtx.lineTo(180, 180); bCtx.lineTo(180 + arm, 180); bCtx.stroke();
    bCtx.beginPath(); bCtx.moveTo(1868 - arm, 180); bCtx.lineTo(1868, 180); bCtx.lineTo(1868, 180 + arm); bCtx.stroke();
    bCtx.beginPath(); bCtx.moveTo(180, 844 - arm); bCtx.lineTo(180, 844); bCtx.lineTo(180 + arm, 844); bCtx.stroke();
    bCtx.beginPath(); bCtx.moveTo(1868 - arm, 844); bCtx.lineTo(1868, 844); bCtx.lineTo(1868, 844 - arm); bCtx.stroke();

    bracketMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isPortrait ? 4.4 : 8.6, isPortrait ? 5.4 : 4.3),
      new THREE.MeshBasicMaterial({ map: finalizeTex(bCan), transparent: true, depthWrite: false })
    );
    bracketMesh.position.set(0, 0, 2.2);
    heroGroup.add(bracketMesh);

    // 2. SHOWREEL MONITOR
    const showreelMat = new THREE.MeshStandardMaterial({ map: makeShowreelTex(pal, isPortrait), roughness: 0.25, transparent: true });
    showreelMesh = new THREE.Mesh(
      new THREE.BoxGeometry(isPortrait ? 4.3 : 5.8, isPortrait ? 4.78 : 3.26, 0.12),
      [sideMat, sideMat, sideMat, sideMat, showreelMat, sideMat]
    );
    showreelMesh.userData = { type: 'showreel', faceMat: showreelMat };
    showreelGroup.add(showreelMesh);
    interactiveMeshes.push(showreelMesh);
    addStageWatermark(showreelGroup, 'SHOWREEL', '2026 Highlight Cut', pal, isPortrait, isPortrait ? 3.25 : 2.5);

    // 3. 3D NLE TIMELINE + REAL iron-man-davinci.png TEXTURE
    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(isPortrait ? 4.4 : 13.6, 0.16, isPortrait ? 4.8 : 4.6),
      new THREE.MeshStandardMaterial({ color: 0x161619, roughness: 0.72, metalness: 0.25 })
    );
    deckMesh.position.set(0, -0.55, 0);
    timelineGroup.add(deckMesh);

    const texLoader = new THREE.TextureLoader();
    texLoader.load('assets/workflow/iron-man-davinci.png', (wfTex) => {
      wfTex.anisotropy = Math.min(8, maxAnisotropy);
      const wfMat = new THREE.MeshStandardMaterial({ map: wfTex, roughness: 0.3 });
      timelinePreviewMesh = new THREE.Mesh(
        new THREE.BoxGeometry(isPortrait ? 4.2 : 5.6, isPortrait ? 2.1 : 2.8, 0.1),
        [sideMat, sideMat, sideMat, sideMat, wfMat, sideMat]
      );
      timelinePreviewMesh.position.set(0, isPortrait ? 1.85 : 1.45, -2.55);
      timelinePreviewMesh.rotation.x = 0.08;
      timelinePreviewMesh.userData = { type: 'timeline-lightbox' };
      timelineGroup.add(timelinePreviewMesh);
      interactiveMeshes.push(timelinePreviewMesh);
    });

    const clipSpecs = isPortrait
      ? [
          { x: 0, w: 3.9, h: 0.42, d: 1.25, z: -1.45, bg: pal.clipV1, stepTag: '01 // WORKFLOW', title: '01 ASSEMBLY & PACING', subtitle: 'Stringout, selects & rhythm-first cut.' },
          { x: 0, w: 3.9, h: 0.42, d: 1.25, z: 0.0, bg: pal.clipV1, stepTag: '02 // WORKFLOW', title: '02 MOTION & CAPTIONS', subtitle: 'Fusion callouts & vocal-timed type.' },
          { x: 0, w: 3.9, h: 0.42, d: 1.25, z: 1.45, bg: pal.clipV1, stepTag: '03 // WORKFLOW', title: '03 COLOR & FAIRLIGHT', subtitle: 'Node grading & balanced SFX/dialogue.' },
        ]
      : [
          { x: -3.5, w: 3.1, h: 0.46, d: 1.25, z: 0.0, bg: pal.clipV1, stepTag: '01 // WORKFLOW', title: '01 ASSEMBLY & PACING', subtitle: 'Stringout, selects & rhythm-first cut.' },
          { x: -0.1, w: 3.1, h: 0.46, d: 1.25, z: 0.0, bg: pal.clipV1, stepTag: '02 // WORKFLOW', title: '02 MOTION & CAPTIONS', subtitle: 'Fusion callouts & vocal-timed type.' },
          { x: 3.3, w: 3.1, h: 0.46, d: 1.25, z: 0.0, bg: pal.clipV1, stepTag: '03 // WORKFLOW', title: '03 COLOR & FAIRLIGHT', subtitle: 'Node grading & balanced SFX/dialogue.' },
          { x: -2.2, w: 4.5, h: 0.34, d: 1.05, z: -1.35, bg: pal.clipAdj, stepTag: 'V2 · ADJUSTMENT', title: 'IRON MAN TIMELINE', subtitle: 'Click screenshot above to inspect full-res.' },
          { x: 2.6, w: 4.5, h: 0.34, d: 1.05, z: 1.35, bg: pal.clipAudio, stepTag: 'A1 · FAIRLIGHT BUS', title: 'BEAT-SYNCED AUDIO', subtitle: 'Layered risers, foley & loudness.' },
        ];
    clipSpecs.forEach((spec) => {
      const topMat = new THREE.MeshStandardMaterial({
        map: makeClipTex({ bg: spec.bg, accent: pal.primaryHex, textMain: pal.secondaryHex, muted: pal.mutedHex, stepTag: spec.stepTag, title: spec.title, subtitle: spec.subtitle }),
        roughness: 0.3,
        emissive: pal.primary,
        emissiveIntensity: 0.06,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, spec.d), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
      mesh.position.set(spec.x, -0.22, spec.z);
      timelineGroup.add(mesh);
      timelineClips.push({
        mesh,
        topMat,
        baseY: -0.22,
        minX: spec.x - spec.w / 2,
        maxX: spec.x + spec.w / 2,
        minZ: spec.z - spec.d / 2,
        maxZ: spec.z + spec.d / 2,
      });
    });

    playheadGroup = new THREE.Group();
    const cap = new THREE.Mesh(
      isPortrait ? new THREE.BoxGeometry(4.2, 0.2, 0.16) : new THREE.BoxGeometry(0.16, 0.22, 4.7),
      new THREE.MeshStandardMaterial({ color: pal.playhead, emissive: pal.playhead, emissiveIntensity: 0.45 })
    );
    cap.position.y = 1.05;
    playheadGroup.add(cap);
    const blade = new THREE.Mesh(
      isPortrait ? new THREE.PlaneGeometry(4.15, 1.65) : new THREE.PlaneGeometry(4.65, 1.65),
      new THREE.MeshBasicMaterial({ color: pal.playhead, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    blade.rotation.y = isPortrait ? 0 : Math.PI / 2;
    blade.position.y = 0.25;
    playheadGroup.add(blade);
    timelineGroup.add(playheadGroup);
    addStageWatermark(timelineGroup, 'WORKFLOW', 'Assembly · Motion · Color & Sound', pal, isPortrait, isPortrait ? 3.55 : 3.2);

    // 4. SELECTED WORK (3 REAL 9:16 REELS + 1 CASE STUDY CARD)
    const reelGeo = new THREE.BoxGeometry(2.35, 4.18, 0.09);
    PROJECTS.forEach((proj, idx) => {
      const faceMat = new THREE.MeshStandardMaterial({
        map: makeReelCardTex(proj, pal, null),
        roughness: 0.25,
        transparent: true,
      });
      const card = new THREE.Mesh(reelGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat]);
      card.userData = { type: 'reel-card', project: proj, faceMat, index: idx };
      workDeckGroup.add(card);
      deckCards.push(card);
      interactiveMeshes.push(card);

      // Load real YouTube 9:16 poster onto the 3D card face
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        faceMat.map = makeReelCardTex(proj, pal, img);
        faceMat.needsUpdate = true;
      };
      img.src = `https://i.ytimg.com/vi/${encodeURIComponent(proj.youtubeId)}/oar2.jpg`;
    });

    const csMat = new THREE.MeshStandardMaterial({ map: makeCaseStudyCardTex(pal), roughness: 0.25, transparent: true });
    const csCard = new THREE.Mesh(reelGeo, [sideMat, sideMat, sideMat, sideMat, csMat, sideMat]);
    csCard.userData = { type: 'case-study-card', faceMat: csMat, index: PROJECTS.length };
    workDeckGroup.add(csCard);
    deckCards.push(csCard);
    interactiveMeshes.push(csCard);
    addStageWatermark(workDeckGroup, 'SELECTED WORK', 'Reels & Client Case Study', pal, isPortrait, isPortrait ? 3.25 : 2.85);

    // 5. SERVICES MATRIX (3x2 desktop, full-width single-focus cards on portrait)
    const svcGeo = new THREE.BoxGeometry(isPortrait ? 4.1 : 2.65, isPortrait ? 3.45 : 1.65, 0.1);
    SERVICES_DATA.forEach((svc, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const mat = new THREE.MeshStandardMaterial({ map: makeInfoCardTex(svc, pal, 'SERVICE // DAVINCI', isPortrait, 'service'), roughness: 0.28, transparent: true });
      const mesh = new THREE.Mesh(svcGeo, [sideMat, sideMat, sideMat, sideMat, mat, sideMat]);
      if (!isPortrait) {
        mesh.position.set((col - 1) * 2.95, (0.5 - row) * 1.95, -Math.abs(col - 1) * 0.45);
        mesh.rotation.y = (1 - col) * 0.14;
      }
      mesh.userData = { faceMat: mat, baseY: mesh.position.y };
      servicesGroup.add(mesh);
      serviceMeshes.push(mesh);
    });
    addStageWatermark(servicesGroup, 'SERVICES', 'What I Edit & Deliver', pal, isPortrait, isPortrait ? 2.85 : 2.65);

    // 6. ABOUT SLABS (2x1 desktop, full-width single-focus cards on portrait)
    const abtGeo = new THREE.BoxGeometry(isPortrait ? 4.2 : 4.1, isPortrait ? 3.55 : 2.55, 0.12);
    ABOUT_DATA.forEach((abt, idx) => {
      const mat = new THREE.MeshStandardMaterial({ map: makeInfoCardTex(abt, pal, '— CHANCHAL SRIVASTAVA', isPortrait, 'about'), roughness: 0.28, transparent: true });
      const mesh = new THREE.Mesh(abtGeo, [sideMat, sideMat, sideMat, sideMat, mat, sideMat]);
      if (!isPortrait) {
        mesh.position.set(idx === 0 ? -2.25 : 2.25, 0, -0.2);
        mesh.rotation.y = idx === 0 ? 0.14 : -0.14;
      }
      mesh.userData = { faceMat: mat };
      aboutGroup.add(mesh);
      aboutMeshes.push(mesh);
    });
    addStageWatermark(aboutGroup, 'ABOUT', 'Background & Technical Perspective', pal, isPortrait, isPortrait ? 2.85 : 2.45);

    // 7. BEYOND EDITING NODE GRAPH (4-across desktop, full-width single-focus cards on portrait)
    const nodeGeo = new THREE.BoxGeometry(isPortrait ? 4.1 : 2.35, isPortrait ? 3.45 : 1.56, 0.14);
    const pulseGeo = new THREE.SphereGeometry(0.085, 16, 16);
    const pulseMat = new THREE.MeshBasicMaterial({ color: pal.secondary });
    const tubeMat = new THREE.MeshBasicMaterial({ color: pal.primary, transparent: true, opacity: 0.52 });

    BEYOND_NODES.forEach((n, idx) => {
      const vec = new THREE.Vector3(...n.pos);
      const mat = new THREE.MeshStandardMaterial({ map: makeInfoCardTex(n, pal, `● ${n.code} // SYSTEM ACTIVE`, isPortrait, 'tech'), roughness: 0.28, transparent: true });
      const mesh = new THREE.Mesh(nodeGeo, [sideMat, sideMat, sideMat, sideMat, mat, sideMat]);
      if (!isPortrait) mesh.position.copy(vec);
      mesh.userData = { basePos: vec, faceMat: mat, index: idx };
      nodeGroup.add(mesh);
      nodeMeshes.push(mesh);
    });

    if (!isPortrait) {
      for (let i = 0; i < BEYOND_NODES.length - 1; i++) {
        const posA = nodeMeshes[i].userData.basePos;
        const posB = nodeMeshes[i + 1].userData.basePos;
        const curve = new THREE.CubicBezierCurve3(
          posA.clone().add(new THREE.Vector3(1.2, 0, 0)),
          posA.clone().add(new THREE.Vector3(2.1, 0.45, 0.3)),
          posB.clone().add(new THREE.Vector3(-2.1, -0.45, -0.3)),
          posB.clone().add(new THREE.Vector3(-1.2, 0, 0))
        );
        nodeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.028, 8, false), tubeMat));
        const pulse = new THREE.Mesh(pulseGeo, pulseMat);
        nodeGroup.add(pulse);
        nodePulses.push({ mesh: pulse, curve, offset: i * 0.33 });
      }
    }
    addStageWatermark(nodeGroup, 'BEYOND EDITING', 'AI, Security & Engineering Builds', pal, isPortrait, isPortrait ? 2.85 : 2.55);

    // 8. CONTACT SLATE
    const contactMat = new THREE.MeshStandardMaterial({ map: makeContactTex(pal, isPortrait), roughness: 0.24, transparent: true });
    contactMesh = new THREE.Mesh(
      new THREE.BoxGeometry(isPortrait ? 4.3 : 5.2, isPortrait ? 4.78 : 3.12, 0.12),
      [sideMat, sideMat, sideMat, sideMat, contactMat, sideMat]
    );
    contactMesh.userData = { type: 'contact-slate', faceMat: contactMat };
    contactGroup.add(contactMesh);
    interactiveMeshes.push(contactMesh);
    addStageWatermark(contactGroup, 'CONTACT', 'Book an Edit or Collaboration', pal, isPortrait, isPortrait ? 3.25 : 2.5);
  }

  buildScene();

  // Raycasting
  const raycaster = new THREE.Raycaster();
  window.addEventListener('mousemove', (e) => {
    state.mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    state.mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    state.ndc.set(state.mouse.targetX, state.mouse.targetY);
  }, { passive: true });

  window.addEventListener('click', (e) => {
    if (e.target.closest('header') || e.target.closest('dialog') || e.target.closest('[data-modal]') || e.target.closest('#mobile-card-nav')) return;
    state.ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(state.ndc, camera);
    const visibleTargets = interactiveMeshes.filter((m) => m.parent && m.parent.visible);
    const hits = raycaster.intersectObjects(visibleTargets, false);
    if (!hits.length) return;

    const hit = hits[0].object.userData;
    if (hit.type === 'showreel') glideTo(0.45);
    else if (hit.type === 'timeline-lightbox') onOpenLightbox?.();
    else if (hit.type === 'reel-card') onOpenVideo?.(hit.project);
    else if (hit.type === 'case-study-card') onOpenCaseStudy?.();
    else if (hit.type === 'contact-slate') onOpenContact?.();
  });

  function updateRawScroll() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    state.rawProgress = maxScroll > 0 ? THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1) : 0;
  }
  window.addEventListener('scroll', updateRawScroll, { passive: true });
  updateRawScroll();

  function glideTo(targetP) {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: THREE.MathUtils.clamp(targetP, 0, 1) * maxScroll, behavior: 'smooth' });
  }

  // Animation Loop + Mobile Card Stage Controls
  const clock = new THREE.Clock();
  const scrollBarEl = document.getElementById('scroll-progress-bar');
  const stageContextWrap = document.getElementById('stage-context-wrap');
  const stageContextText = document.getElementById('stage-context-text');
  const mobileCardNav = document.getElementById('mobile-card-nav');
  const cardCounterEl = document.getElementById('card-counter');
  const cardPrevBtn = document.getElementById('card-prev-btn');
  const cardNextBtn = document.getElementById('card-next-btn');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let activeMobileNav = null;
  const stepMobileCard = (dir) => {
    if (!activeMobileNav) return;
    const { start, span, count, index } = activeMobileNav;
    const nextIdx = Math.min(count - 1, Math.max(0, index + dir));
    const targetP = start + ((nextIdx + 0.35) / count) * span;
    glideTo(targetP);
  };
  cardPrevBtn?.addEventListener('click', () => stepMobileCard(-1));
  cardNextBtn?.addEventListener('click', () => stepMobileCard(1));

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();
    const damp = reducedMotion ? 1 : 1 - Math.exp(-9.5 * dt);
    const mouseDamp = 1 - Math.exp(-7 * dt);

    state.masterProgress = THREE.MathUtils.lerp(state.masterProgress, state.rawProgress, damp);
    if (Math.abs(state.rawProgress - state.masterProgress) < 0.00004) state.masterProgress = state.rawProgress;

    state.mouse.x = THREE.MathUtils.lerp(state.mouse.x, state.mouse.targetX, mouseDamp);
    state.mouse.y = THREE.MathUtils.lerp(state.mouse.y, state.mouse.targetY, mouseDamp);

    const p = state.masterProgress;
    if (scrollBarEl) scrollBarEl.style.width = `${(p * 100).toFixed(1)}%`;
    if (stageContextWrap && stageContextText) {
      let currentLabel = STAGE_LABELS[0][1];
      for (const [minP, text] of STAGE_LABELS) {
        if (p >= minP) currentLabel = text;
      }
      stageContextText.textContent = currentLabel;
      stageContextWrap.style.opacity = p < 0.08 ? '0' : '1';
    }

    raycaster.setFromCamera(state.ndc, camera);
    const visibleTargets = interactiveMeshes.filter((m) => m.parent && m.parent.visible);
    const hits = raycaster.intersectObjects(visibleTargets, false);
    const hitObj = hits.length ? hits[0].object : null;
    if (hitObj !== state.hoveredObj) {
      state.hoveredObj = hitObj;
      document.body.style.cursor = hitObj ? 'pointer' : 'default';
    }

    // Stage 1: Hero (0.00 -> 0.14)
    const s1 = THREE.MathUtils.clamp(p / 0.14, 0, 1);
    heroGroup.visible = p < 0.16;
    if (bracketMesh && gridBackMesh && heroTypoMesh) {
      bracketMesh.position.z = 2.2 + s1 * 7.5;
      bracketMesh.scale.setScalar(1 + s1 * 1.4);
      bracketMesh.material.opacity = THREE.MathUtils.clamp(1 - Math.max(0, (s1 - 0.5) * 2.2), 0, 1);
      heroTypoMesh.position.z = s1 * 5.8;
      heroTypoMesh.scale.setScalar(1 + s1 * 0.95);
      heroTypoMesh.material.opacity = THREE.MathUtils.clamp(1 - Math.max(0, (s1 - 0.42) * 1.9), 0, 1);
      gridBackMesh.position.z = THREE.MathUtils.lerp(-2.0, 0, s1);
      gridBackMesh.position.y = THREE.MathUtils.lerp(0, -0.55, s1);
      gridBackMesh.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, s1);
      gridBackMesh.material.opacity = THREE.MathUtils.clamp(0.9 - Math.max(0, (s1 - 0.7) * 3.2), 0, 0.9);
    }

    // Stage 2: Showreel Monitor (0.11 -> 0.27)
    const srIn = THREE.MathUtils.smoothstep(p, 0.10, 0.16);
    const srOut = THREE.MathUtils.smoothstep(p, 0.22, 0.28);
    showreelGroup.visible = srIn > 0.005 && srOut < 0.995;
    if (showreelMesh) {
      showreelGroup.position.z = THREE.MathUtils.lerp(-5.0, 1.2, srIn) + srOut * 5.5;
      showreelGroup.rotation.y = state.mouse.x * 0.1;
      showreelGroup.rotation.x = -state.mouse.y * 0.06;
      const sc = Math.max(0.01, srIn * (state.hoveredObj === showreelMesh ? 1.03 : 1));
      showreelMesh.scale.setScalar(sc);
      showreelMesh.userData.faceMat.opacity = srIn * (1 - srOut);
    }

    // Stage 3: NLE Timeline (0.24 -> 0.43)
    const tlIn = THREE.MathUtils.smoothstep(p, 0.23, 0.29);
    const tlOut = THREE.MathUtils.smoothstep(p, 0.38, 0.44);
    const tlScrub = THREE.MathUtils.clamp((p - 0.25) / 0.14, 0, 1);
    timelineGroup.visible = tlIn > 0.005 && tlOut < 0.995;
    timelineGroup.position.y = THREE.MathUtils.lerp(-2.4, 0, tlIn) - tlOut * 3.4;
    timelineGroup.position.z = THREE.MathUtils.lerp(-3.5, 0, tlIn) - tlOut * 2.2;
    timelineGroup.rotation.x = THREE.MathUtils.lerp(0.35, 0.14, tlIn);
    if (wasPortrait) {
      const playheadZ = THREE.MathUtils.lerp(-2.1, 2.1, tlScrub);
      if (playheadGroup) {
        playheadGroup.position.x = 0;
        playheadGroup.position.z = playheadZ;
      }
      timelineClips.forEach((clip) => {
        const hit = playheadZ >= clip.minZ && playheadZ <= clip.maxZ;
        clip.mesh.position.y = THREE.MathUtils.lerp(clip.mesh.position.y, hit ? clip.baseY + 0.34 : clip.baseY, damp);
        clip.topMat.emissiveIntensity = THREE.MathUtils.lerp(clip.topMat.emissiveIntensity, hit ? 0.42 : 0.06, damp);
      });
    } else {
      const playheadX = THREE.MathUtils.lerp(-5.4, 5.4, tlScrub);
      if (playheadGroup) {
        playheadGroup.position.z = 0;
        playheadGroup.position.x = playheadX;
      }
      timelineClips.forEach((clip) => {
        const hit = playheadX >= clip.minX && playheadX <= clip.maxX;
        clip.mesh.position.y = THREE.MathUtils.lerp(clip.mesh.position.y, hit ? clip.baseY + 0.3 : clip.baseY, damp);
        clip.topMat.emissiveIntensity = THREE.MathUtils.lerp(clip.topMat.emissiveIntensity, hit ? 0.38 : 0.06, damp);
      });
    }

    // Stage 4: 9:16 Reel Deck & Case Study (0.39 -> 0.60)
    const wkIn = THREE.MathUtils.smoothstep(p, 0.39, 0.415);
    const wkOut = THREE.MathUtils.smoothstep(p, 0.575, 0.60);
    const deckCursor = wasPortrait
      ? dwellCursor((p - 0.425) / 0.13, deckCards.length)
      : THREE.MathUtils.clamp((p - 0.425) / 0.13, 0, 1) * (deckCards.length - 1);
    workDeckGroup.visible = wkIn > 0.005 && wkOut < 0.995;
    deckCards.forEach((card, idx) => {
      const rel = idx - deckCursor;
      const absRel = Math.abs(rel);
      const isHov = state.hoveredObj === card;
      const xSpacing = wasPortrait ? 5.2 : 1.95;
      card.position.lerp(new THREE.Vector3(rel * xSpacing, -absRel * 0.12 + (isHov ? 0.08 : 0) + wkOut * 1.6, 2.0 - absRel * 1.5 - wkOut * 5.0), damp);
      card.rotation.y = THREE.MathUtils.lerp(card.rotation.y, -rel * 0.24 + state.mouse.x * 0.1, damp);
      card.rotation.x = THREE.MathUtils.lerp(card.rotation.x, -state.mouse.y * 0.07, damp);
      const sc = Math.max(0.01, wkIn * THREE.MathUtils.clamp(1.04 - absRel * 0.14, 0.66, 1.04) * (isHov ? 1.03 : 1) * (1 - wkOut * 0.35));
      card.scale.setScalar(sc);
      const alphaDecay = wasPortrait ? 1.15 : 0.28;
      card.userData.faceMat.opacity = THREE.MathUtils.clamp(1 - absRel * alphaDecay, wasPortrait ? 0 : 0.24, 1) * wkIn * (1 - wkOut);
    });

    // Stage 5: Services (0.595 -> 0.745, buffered so Card 1 & Card 6 dwell 100% visible)
    const svIn = THREE.MathUtils.smoothstep(p, 0.595, 0.615);
    const svOut = THREE.MathUtils.smoothstep(p, 0.725, 0.745);
    servicesGroup.visible = svIn > 0.005 && svOut < 0.995;
    servicesGroup.position.z = THREE.MathUtils.lerp(-5.5, wasPortrait ? 1.6 : 0.2, svIn) + svOut * 5.5;
    servicesGroup.rotation.y = state.mouse.x * 0.1;
    servicesGroup.rotation.x = -state.mouse.y * 0.06;
    const svcCursor = dwellCursor((p - 0.625) / 0.09, serviceMeshes.length);
    serviceMeshes.forEach((m, idx) => {
      if (wasPortrait) {
        const rel = idx - svcCursor;
        const absRel = Math.abs(rel);
        m.position.set(rel * 5.6, -absRel * 0.1, -absRel * 1.2);
        m.rotation.y = -rel * 0.15;
        m.scale.setScalar(Math.max(0.01, svIn * THREE.MathUtils.clamp(1 - absRel * 0.15, 0.7, 1) * (1 - svOut * 0.2)));
        m.userData.faceMat.opacity = THREE.MathUtils.clamp(1 - absRel * 1.15, 0, 1) * svIn * (1 - svOut);
      } else {
        m.position.y = m.userData.baseY + Math.sin(elapsed * 1.2 + idx * 0.7) * 0.04;
        m.scale.setScalar(Math.max(0.01, svIn * (1 - svOut * 0.2)));
        m.userData.faceMat.opacity = svIn * (1 - svOut);
      }
    });

    // Stage 6: About (0.74 -> 0.855, buffered so Card 1 & Card 2 dwell 100% visible)
    const abIn = THREE.MathUtils.smoothstep(p, 0.74, 0.76);
    const abOut = THREE.MathUtils.smoothstep(p, 0.835, 0.855);
    aboutGroup.visible = abIn > 0.005 && abOut < 0.995;
    aboutGroup.position.z = THREE.MathUtils.lerp(-5.0, wasPortrait ? 1.8 : 0.6, abIn) + abOut * 5.5;
    aboutGroup.rotation.y = state.mouse.x * 0.1;
    const abtCursor = dwellCursor((p - 0.77) / 0.045, aboutMeshes.length);
    aboutMeshes.forEach((m, idx) => {
      if (wasPortrait) {
        const rel = idx - abtCursor;
        const absRel = Math.abs(rel);
        m.position.set(rel * 5.6, 0, -absRel * 1.2);
        m.rotation.y = -rel * 0.15;
        m.scale.setScalar(Math.max(0.01, abIn * THREE.MathUtils.clamp(1 - absRel * 0.15, 0.7, 1) * (1 - abOut * 0.2)));
        m.userData.faceMat.opacity = THREE.MathUtils.clamp(1 - absRel * 1.15, 0, 1) * abIn * (1 - abOut);
      } else {
        m.scale.setScalar(Math.max(0.01, abIn * (1 - abOut * 0.2)));
        m.userData.faceMat.opacity = abIn * (1 - abOut);
      }
    });

    // Stage 7: Beyond Editing (0.85 -> 0.975, buffered so Card 1 & Card 4 dwell 100% visible)
    const ndIn = THREE.MathUtils.smoothstep(p, 0.85, 0.87);
    const ndOut = THREE.MathUtils.smoothstep(p, 0.955, 0.975);
    nodeGroup.visible = ndIn > 0.005 && ndOut < 0.995;
    nodeGroup.position.z = THREE.MathUtils.lerp(-5.5, wasPortrait ? 2.2 : 0.35, ndIn) + ndOut * 6.0;
    nodeGroup.rotation.y = state.mouse.x * 0.12;
    nodeGroup.rotation.x = -state.mouse.y * 0.06;
    const ndCursor = dwellCursor((p - 0.88) / 0.065, nodeMeshes.length);
    nodeMeshes.forEach((m, idx) => {
      if (wasPortrait) {
        const rel = idx - ndCursor;
        const absRel = Math.abs(rel);
        m.position.set(rel * 5.6, -absRel * 0.1, -absRel * 1.2);
        m.rotation.y = -rel * 0.15;
        m.scale.setScalar(Math.max(0.01, ndIn * THREE.MathUtils.clamp(1 - absRel * 0.15, 0.7, 1) * (1 - ndOut * 0.2)));
        m.userData.faceMat.opacity = THREE.MathUtils.clamp(1 - absRel * 1.15, 0, 1) * ndIn * (1 - ndOut);
      } else {
        m.position.y = m.userData.basePos.y + Math.sin(elapsed * 1.45 + idx * 1.15) * 0.06;
        m.scale.setScalar(Math.max(0.01, ndIn * (1 - ndOut * 0.2)));
        m.userData.faceMat.opacity = ndIn * (1 - ndOut);
      }
    });

    // Update Mobile Prev/Next Card Nav visibility & counter
    if (mobileCardNav) {
      let nextNav = null;
      if (wasPortrait) {
        if (p >= 0.40 && p < 0.595) nextNav = { start: 0.425, span: 0.13, count: deckCards.length, index: Math.round(deckCursor) };
        else if (p >= 0.595 && p < 0.74) nextNav = { start: 0.625, span: 0.09, count: serviceMeshes.length, index: Math.round(svcCursor) };
        else if (p >= 0.74 && p < 0.85) nextNav = { start: 0.77, span: 0.045, count: aboutMeshes.length, index: Math.round(abtCursor) };
        else if (p >= 0.85 && p < 0.97) nextNav = { start: 0.88, span: 0.065, count: nodeMeshes.length, index: Math.round(ndCursor) };
      }
      activeMobileNav = nextNav;
      mobileCardNav.hidden = !nextNav;
      if (nextNav && cardCounterEl) {
        cardCounterEl.textContent = `${nextNav.index + 1} / ${nextNav.count}`;
        if (cardPrevBtn) cardPrevBtn.disabled = nextNav.index <= 0;
        if (cardNextBtn) cardNextBtn.disabled = nextNav.index >= nextNav.count - 1;
      }
    }
    nodePulses.forEach((po) => {
      po.mesh.position.copy(po.curve.getPointAt((elapsed * 0.48 + po.offset) % 1));
    });

    // Stage 8: Contact Slate (0.97 -> 1.00)
    const ctIn = THREE.MathUtils.smoothstep(p, 0.97, 0.992);
    contactGroup.visible = ctIn > 0.005;
    if (contactMesh) {
      contactGroup.position.z = THREE.MathUtils.lerp(-6.0, wasPortrait ? 1.2 : 0.2, ctIn);
      contactGroup.position.y = Math.sin(elapsed * 1.2) * 0.03;
      contactGroup.rotation.y = state.mouse.x * 0.08;
      contactGroup.rotation.x = -state.mouse.y * 0.05;
      const sc = Math.max(0.01, ctIn * (state.hoveredObj === contactMesh ? 1.03 : 1.0));
      contactMesh.scale.setScalar(sc);
      contactMesh.userData.faceMat.opacity = ctIn;
    }

    // Subtle animated watermark opacity & drift
    stageWatermarks.forEach((wm) => {
      wm.mat.opacity = 0.72 + Math.sin(elapsed * 1.5 + wm.phase) * 0.28;
      wm.mesh.position.y = wm.baseY + Math.sin(elapsed * 0.9 + wm.phase) * 0.07;
    });

    // Ambient Environment Motion
    if (envParticles) {
      envParticles.rotation.y = elapsed * 0.015 + p * 0.35;
      envParticles.position.y = Math.sin(elapsed * 0.25) * 0.25;
    }
    envRings.forEach((ring, idx) => {
      ring.rotation.z = elapsed * (idx % 2 === 0 ? 0.04 : -0.03) + p * 0.8;
      ring.rotation.x = Math.sin(elapsed * 0.18 + idx) * 0.08;
    });

    // Responsive Portrait Camera Scaling + Catmull-Rom Flight
    const aspect = window.innerWidth / window.innerHeight;
    const isPortraitNow = aspect < 0.85;
    const portraitDist = isPortraitNow ? 1.12 : 1.0;
    const baseFov = isPortraitNow ? 52 : 45;
    const targetFov = baseFov + Math.sin(p * Math.PI * 2) * 2.0;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp);
      camera.updateProjectionMatrix();
    }

    const splinePos = cameraPosSpline.getPoint(p);
    const splineLook = cameraLookSpline.getPoint(p);
    camera.position.set(
      splinePos.x + state.mouse.x * 0.35,
      splinePos.y + state.mouse.y * 0.25,
      splinePos.z * portraitDist
    );
    camera.lookAt(splineLook.x + state.mouse.x * 0.1, splineLook.y + state.mouse.y * 0.07, splineLook.z);

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const isPortraitNow = window.innerWidth / window.innerHeight < 0.85;
    if (isPortraitNow !== wasPortrait) {
      buildScene();
    }
    updateRawScroll();
  });

  updateRawScroll();
  animate();

  return {
    setTheme(theme) {
      state.theme = theme === 'cyber' ? 'cyber' : 'davinci';
      buildScene();
    },
    glideTo,
  };
}
