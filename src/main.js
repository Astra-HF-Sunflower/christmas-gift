import * as THREE from 'three';
import { startLetter, envelope } from './letter.js';
import { makeItems } from './items.js';
import { startCredits, primeCredits } from './credits.js';

const canvas = document.getElementById('scene');
const intro = document.getElementById('intro');
const startButton = document.getElementById('startButton');
const loading = document.getElementById('loading');
const chapterBox = document.getElementById('chapter');
const chapterNumber = document.getElementById('chapterNumber');
const chapterTitle = document.getElementById('chapterTitle');
const chapterText = document.getElementById('chapterText');
const knockBubble = document.getElementById('knockBubble');
const actionPrompt = document.getElementById('actionPrompt');
const promptText = document.getElementById('promptText');
const toastEl = document.getElementById('toast');
const biteCounter = document.getElementById('biteCounter');
const biteCounterNumber = biteCounter.querySelector('strong');
const finalUI = document.getElementById('finalUI');
const focusButton = document.getElementById('focusButton');
const flipButton = document.getElementById('flipButton');
const replayButton = document.getElementById('replayButton');
const soundToggle = document.getElementById('soundToggle');
const webglError = document.getElementById('webglError');

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const shortestAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function mulberry32(seed) {
  return function rand() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTexture(width, height, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

const woodTexture = makeCanvasTexture(1024, 1024, (ctx, w, h) => {
  const rand = mulberry32(20261225);
  ctx.fillStyle = '#6f5946';
  ctx.fillRect(0, 0, w, h);
  const rows = 8;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const tone = 96 + rand() * 28;
    ctx.fillStyle = `rgb(${tone + 18},${tone - 6},${tone - 38})`;
    ctx.fillRect(0, r * rowH, w, rowH);
    for (let i = 0; i < 74; i++) {
      const y = r * rowH + rand() * rowH;
      const alpha = 0.04 + rand() * 0.11;
      ctx.strokeStyle = rand() > 0.5 ? `rgba(43,30,20,${alpha})` : `rgba(255,226,188,${alpha * 0.55})`;
      ctx.lineWidth = 0.7 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(-20, y);
      for (let x = 0; x <= w; x += 90) ctx.lineTo(x, y + Math.sin(x * 0.01 + r + i) * 2 + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(35,24,17,0.55)';
    ctx.fillRect(0, r * rowH - 1, w, 2);
    const seam = rand() * w;
    ctx.fillRect(seam, r * rowH, 2, rowH);
  }
}, 3, 3);

const doorTexture = makeCanvasTexture(512, 1024, (ctx, w, h) => {
  const rand = mulberry32(1225);
  ctx.fillStyle = '#654a37';
  ctx.fillRect(0, 0, w, h);
  const cols = 5;
  for (let c = 0; c < cols; c++) {
    const x = (c * w) / cols;
    ctx.fillStyle = `rgba(${92 + rand() * 24},${66 + rand() * 18},${47 + rand() * 12},0.72)`;
    ctx.fillRect(x, 0, w / cols, h);
    for (let i = 0; i < 46; i++) {
      const gx = x + rand() * (w / cols);
      ctx.strokeStyle = `rgba(34,22,14,${0.06 + rand() * 0.13})`;
      ctx.lineWidth = 0.8 + rand() * 1.7;
      ctx.beginPath();
      ctx.moveTo(gx, -10);
      ctx.bezierCurveTo(gx + 8, h * 0.32, gx - 8, h * 0.66, gx + 3, h + 10);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(28,18,12,0.58)';
    ctx.fillRect(x, 0, 2, h);
  }
});

const wallTexture = makeCanvasTexture(512, 512, (ctx, w, h) => {
  const rand = mulberry32(7788);
  ctx.fillStyle = '#d8d0c0';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 7000; i++) {
    const a = rand() * 0.045;
    ctx.fillStyle = rand() > 0.5 ? `rgba(104,94,76,${a})` : `rgba(255,251,239,${a})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 1.6, 1 + rand() * 1.6);
  }
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = `rgba(124,112,92,${0.008 + rand() * 0.016})`;
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 50 + rand() * 90, 18 + rand() * 34, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}, 2, 1);

const rugTexture = makeCanvasTexture(1024, 680, (ctx, w, h) => {
  const rand = mulberry32(4242);
  ctx.fillStyle = '#71463b';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 13000; i++) {
    ctx.fillStyle = `rgba(${50 + rand() * 70},${32 + rand() * 38},${26 + rand() * 30},${0.08 + rand() * 0.12})`;
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }
  ctx.strokeStyle = '#b59a72';
  ctx.lineWidth = 10;
  ctx.strokeRect(38, 38, w - 76, h - 76);
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, w - 144, h - 144);
  ctx.strokeStyle = 'rgba(217,190,143,0.48)';
  for (let x = 112; x < w - 80; x += 92) {
    for (let y = 112; y < h - 80; y += 92) {
      ctx.beginPath();
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x + 24, y);
      ctx.lineTo(x, y + 24);
      ctx.lineTo(x - 24, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
});

const paperTexture = makeCanvasTexture(256, 256, (ctx, w, h) => {
  const rand = mulberry32(99);
  ctx.fillStyle = '#f2eee7';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4500; i++) {
    const a = 0.025 + rand() * 0.07;
    ctx.fillStyle = rand() > 0.5 ? `rgba(70,62,50,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5);
  }
}, 2, 2);

const appleTexture = makeCanvasTexture(512, 512, (ctx, w, h) => {
  const rand = mulberry32(2026);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ac544b');
  grad.addColorStop(0.45, '#9d4740');
  grad.addColorStop(1, '#8b3d39');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 45; i++) {
    const x = rand() * w;
    const wide = 2 + rand() * 10;
    const g = ctx.createLinearGradient(x, 0, x + wide, 0);
    const col = rand() > 0.45 ? '255,176,150' : '98,28,30';
    g.addColorStop(0, `rgba(${col},0)`);
    g.addColorStop(0.5, `rgba(${col},${0.018 + rand() * 0.04})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, wide, h);
  }
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(255,214,183,${0.015 + rand() * 0.05})`;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 0.6 + rand() * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  const pale = ctx.createLinearGradient(0, h * 0.72, 0, h);
  pale.addColorStop(0, 'rgba(242,211,160,0)');
  pale.addColorStop(1, 'rgba(242,211,160,0.18)');
  ctx.fillStyle = pale;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
});

const backdropTexture = makeCanvasTexture(1024, 512, (ctx, w, h) => {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#283834');
  grad.addColorStop(0.55, '#1b2826');
  grad.addColorStop(1, '#111a19');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const rand = mulberry32(7);
  ctx.fillStyle = 'rgba(223,232,226,0.72)';
  for (let i = 0; i < 110; i++) {
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h * 0.42, 0.8 + rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#0d1715';
  for (let i = 0; i < 24; i++) {
    const x = (i / 23) * w + (rand() - 0.5) * 18;
    const base = h * 0.92;
    const th = 120 + rand() * 170;
    ctx.beginPath();
    ctx.moveTo(x - 30 - rand() * 22, base);
    ctx.lineTo(x, base - th);
    ctx.lineTo(x + 30 + rand() * 22, base);
    ctx.closePath();
    ctx.fill();
  }
});

const windowTexture = makeCanvasTexture(512, 512, (ctx, w, h) => {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#aebfc0');
  grad.addColorStop(0.6, '#c3cbc0');
  grad.addColorStop(1, '#8fa09b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const rand = mulberry32(31);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,250,${0.06 + rand() * 0.18})`;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 8 + rand() * 42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,252,0.22)';
  for (let i = 0; i < 18; i++) {
    const x = rand() * w;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, rand() * h * 0.3);
    ctx.lineTo(x + 4, h * (0.45 + rand() * 0.5));
    ctx.stroke();
  }
});

const artTexture = makeCanvasTexture(512, 384, (ctx, w, h) => {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#b8bcae');
  grad.addColorStop(0.62, '#7c8374');
  grad.addColorStop(1, '#596354');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3f4b40';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.bezierCurveTo(w * 0.3, h * 0.52, w * 0.62, h * 0.84, w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e3d33';
  for (const [x, s] of [[112, 1], [164, 0.72], [356, 0.9], [404, 0.62]]) {
    ctx.beginPath();
    ctx.moveTo(x - 38 * s, h * 0.78);
    ctx.lineTo(x, h * (0.78 - 0.42 * s));
    ctx.lineTo(x + 38 * s, h * 0.78);
    ctx.closePath();
    ctx.fill();
  }
});

function drawSparkle(ctx, x, y, s, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.16, -s * 0.22, s * 0.32, -s * 0.1, s, 0);
  ctx.bezierCurveTo(s * 0.32, s * 0.1, s * 0.16, s * 0.22, 0, s);
  ctx.bezierCurveTo(-s * 0.16, s * 0.22, -s * 0.32, s * 0.1, -s, 0);
  ctx.bezierCurveTo(-s * 0.32, -s * 0.1, -s * 0.16, -s * 0.22, 0, -s);
  ctx.fill();
  ctx.restore();
}

function drawEngraved(ctx, text, x, y, font, color = '#463113') {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,241,197,0.42)';
  ctx.fillText(text, x, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function createSceneTexture() {
  return makeCanvasTexture(1024, 1024, (ctx, w) => {
    const g = ctx.createLinearGradient(0, 0, 0, w);
    g.addColorStop(0, '#1d2455'); g.addColorStop(1, '#4a4f86');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
    const rnd = mulberry32(25);
    for (let i = 0; i < 90; i++) drawSparkle(ctx, rnd() * w, rnd() * 640, 3 + rnd() * 6, 'rgba(255,233,185,0.8)');
    for (const [x, y] of [[270, 390], [760, 390]]) drawSparkle(ctx, x, y, 36, '#f3dca6');
    const pine = (x, top, half, h, color) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, top);
      for (let k = 1; k <= 4; k++) { ctx.lineTo(x + half * k / 4, top + h * k / 4); ctx.lineTo(x + half * k / 9, top + h * k / 4 - 12); }
      for (let k = 4; k >= 1; k--) { ctx.lineTo(x - half * k / 9, top + h * k / 4 - 12); ctx.lineTo(x - half * k / 4, top + h * k / 4); }
      ctx.fill();
    };
    pine(235, 500, 95, 290, '#cfd0dc'); pine(800, 510, 90, 280, '#cfd0dc');
    pine(512, 215, 245, 560, '#f1e9d8');
    ctx.strokeStyle = '#b9975c'; ctx.lineWidth = 9;
    for (const y of [430, 540, 650]) { ctx.beginPath(); ctx.moveTo(400, y); ctx.quadraticCurveTo(512, y + 75, 650, y + 5); ctx.stroke(); }
    drawSparkle(ctx, 512, 215, 62, '#e8c983');
    ctx.fillStyle = '#eeeaf0'; ctx.beginPath(); ctx.moveTo(0, 790); ctx.quadraticCurveTo(512, 690, w, 790); ctx.lineTo(w, w); ctx.lineTo(0, w); ctx.fill();
    for (const [x, y] of [[255, 690], [345, 725], [630, 725], [720, 685]]) {
      ctx.fillStyle = '#3b3c6b'; ctx.fillRect(x, y, 78, 92);
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + 27, y + 30, 24, 30);
    }
  });
}

function createRibbonTexture() {
  return makeCanvasTexture(256, 256, (ctx, w) => {
    ctx.fillStyle = '#8f2f37'; ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#eadfd0'; ctx.fillRect(0, 40, w, 34); ctx.fillRect(0, 190, w, 12);
    for (const [x, y, r] of [[50, 130, 18], [180, 145, 12], [120, 225, 9]]) drawSparkle(ctx, x, y, r, '#e7cd92');
  }, 4, 4);
}

function createMedallionFrontTexture() {
  return makeCanvasTexture(1024, 460, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const hand = '"Ma Shan Zheng", "Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC Subset", serif';
    drawEngraved(ctx, '2026.12.25', 512, 95, '104px "Great Vibes", cursive');
    drawEngraved(ctx, 'To：小云姐姐', 512, 222, `112px ${hand}`);
    drawEngraved(ctx, '我们的第一个圣诞节！', 512, 366, `92px ${hand}`);
  });
}

function createMedallionBackTexture() {
  return makeCanvasTexture(1024, 460, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    drawEngraved(ctx, 'From：Astra', 512, 230, '120px "Great Vibes", "Noto Serif SC Subset", cursive');
  });
}

let renderer;
let scene;
let camera;
let clock;
let elapsedTime = 0;
let storyState = 'idle';
let started = false;
let busy = false;
let soundOn = true;

let doorPivot;
let treeGroup;
let treeStar;
let treeLight;
let lampLight;
let doorwayLight;
let windGainNode = null;
const gifts = [];
const giftRings = [];
let selectedGift = null;

let appleGroup;
let appleMesh;
let biteCuttersGroup;
const MAX_BITES = 36;
const biteData = [];
const biteUniformValues = Array.from({ length: MAX_BITES }, () => new THREE.Vector4(0, 0, 0, 0));
const biteCountUniform = { value: 0 };
const appleBiteUniforms = { uBites: { value: biteUniformValues }, uBiteCount: biteCountUniform };
const appleInverseUniform = { value: new THREE.Matrix4() };
let biteNumber = 0;
let appleBaseYaw = 0.12;

let innerBoxGroup;
let innerLidPivot;
let medallionGroup;
let medallionFrontZ = 0.04;

const TABLE_TOP = 0.665;
const tableCenter = new THREE.Vector3(0, TABLE_TOP, 0.78);

let snowPoints;
let snowData;
let dustPoints;
let puffPoints;
let puffData = [];
let puffLife = 0;
const crumbs = [];

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const tweens = new Set();
let cameraTween = null;
const currentTarget = new THREE.Vector3(0, 1.3, -2.45);
let nextKnockAt = 0;
let treeShake = 0;
let toastTimer = null;

let promptAnchorFn = null;
let promptVisible = false;

const pointers = new Map();
let downInfo = null;
let draggingMedallion = false;
let dragLast = { x: 0, y: 0 };
let dragMoved = false;
let pinchStartDistance = 0;
let pinchStartInspectDistance = 2.2;

let inspectYaw = 0;
let inspectPitch = 0;
let inspectYawTarget = 0;
let inspectPitchTarget = 0;
let inspectDistance = 2.2;
let inspectDistanceTarget = 2.2;
let medallionFocused = false;
let lastInspectInteract = 0;

function tween(duration, update, options = {}) {
  const tw = {
    t: -(options.delay || 0),
    duration,
    update,
    ease: options.ease || easeInOut,
    onComplete: options.onComplete,
  };
  tweens.add(tw);
  return tw;
}

function after(delay, fn) {
  return tween(0.01, () => {}, { delay, onComplete: fn });
}

function updateTweens(dt) {
  for (const tw of Array.from(tweens)) {
    tw.t += dt;
    if (tw.t < 0) continue;
    const raw = clamp(tw.t / tw.duration, 0, 1);
    tw.update(tw.ease(raw), raw);
    if (raw >= 1) {
      tweens.delete(tw);
      if (cameraTween === tw) cameraTween = null;
      if (tw.onComplete) tw.onComplete(raw);
    }
  }
}

function moveCamera(position, target, duration = 2, onComplete = null, ease = easeInOut) {
  if (cameraTween) tweens.delete(cameraTween);
  const startPos = camera.position.clone();
  const startTarget = currentTarget.clone();
  cameraTween = tween(duration, (e) => {
    camera.position.lerpVectors(startPos, position, e);
    currentTarget.lerpVectors(startTarget, target, e);
    camera.lookAt(currentTarget);
  }, { ease, onComplete });
  return cameraTween;
}

function setChapter(number, title, text, show = true) {
  chapterNumber.textContent = number;
  chapterTitle.textContent = title;
  chapterText.textContent = text;
  chapterBox.classList.toggle('show', show);
}

function hideChapter() {
  chapterBox.classList.remove('show');
}

function showToast(message, duration = 2600) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), duration);
}

function showPrompt(text, anchor) {
  promptText.textContent = text;
  promptAnchorFn = typeof anchor === 'function' ? anchor : () => anchor.clone();
  promptVisible = true;
  actionPrompt.classList.add('show');
}

function hidePrompt() {
  promptVisible = false;
  actionPrompt.classList.remove('show');
}

function updatePromptPosition() {
  if (!promptVisible || !promptAnchorFn) return;
  const world = promptAnchorFn(new THREE.Vector3());
  if (!world) return;
  const projected = world.clone().project(camera);
  if (projected.z > 1 || projected.z < -1) {
    actionPrompt.style.opacity = '0';
    return;
  }
  actionPrompt.style.opacity = '';
  const x = ((projected.x + 1) / 2) * window.innerWidth;
  const y = ((-projected.y + 1) / 2) * window.innerHeight;
  actionPrompt.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -58%)`;
  if (storyState === 'knocking') {
    knockBubble.style.transform = `translate(${x + 72}px, ${y - 138}px) translate(-50%, -50%)`;
  }
}

/* ---------- Audio: gentle synthesized sounds, no harsh samples ---------- */
let audioCtx = null;
let masterGain = null;
let sharedNoiseBuffer = null;

function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value = -24;
  compressor.knee.value = 24;
  compressor.ratio.value = 5;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.24;
  compressor.connect(audioCtx.destination);
  masterGain = audioCtx.createGain();
  masterGain.gain.value = soundOn ? 0.9 : 0;
  masterGain.connect(compressor);

  const length = audioCtx.sampleRate * 2;
  sharedNoiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = sharedNoiseBuffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    data[i] = (white * 0.42 + brown * 1.8) * 0.72;
  }
  startRoomTone();
  return audioCtx;
}

function noiseSource(loop = false) {
  const src = audioCtx.createBufferSource();
  src.buffer = sharedNoiseBuffer;
  src.loop = loop;
  return src;
}

function startRoomTone() {
  if (!audioCtx || !masterGain) return;
  const src = noiseSource(true);
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 230;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.012;
  src.connect(filter).connect(gain).connect(masterGain);
  src.start();
  const wind = noiseSource(true);
  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 520;
  bp.Q.value = 0.45;
  windGainNode = audioCtx.createGain();
  windGainNode.gain.value = 0.0001;
  wind.connect(bp).connect(windGainNode).connect(masterGain);
  wind.start();
}

function setWindLevel(level, time = 1.4) {
  if (!audioCtx || !windGainNode) return;
  windGainNode.gain.cancelScheduledValues(audioCtx.currentTime);
  windGainNode.gain.linearRampToValueAtTime(level, audioCtx.currentTime + time);
}

function tone({ f1 = 440, f2 = null, dur = 0.3, type = 'sine', gain = 0.08, delay = 0, filterFreq = null }) {
  if (!audioCtx || !masterGain) return;
  const t = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, t);
  if (f2 !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (filterFreq) {
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    osc.connect(filter).connect(g).connect(masterGain);
  } else {
    osc.connect(g).connect(masterGain);
  }
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst({ dur = 0.16, gain = 0.08, delay = 0, type = 'lowpass', freq = 800, freq2 = null, q = 0.8 }) {
  if (!audioCtx || !masterGain || !sharedNoiseBuffer) return;
  const t = audioCtx.currentTime + delay;
  const src = noiseSource(false);
  src.playbackRate.value = 0.85 + Math.random() * 0.3;
  const filter = audioCtx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  if (freq2 !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freq2), t + dur);
  filter.Q.value = q;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(masterGain);
  src.start(t, Math.random() * 1.2);
  src.stop(t + dur + 0.05);
}

function playKnock() {
  if (!audioCtx) return;
  for (const delay of [0, 0.22]) {
    tone({ f1: 96, f2: 54, dur: 0.22, gain: 0.2, delay, filterFreq: 420 });
    tone({ f1: 188, f2: 142, dur: 0.07, type: 'triangle', gain: 0.025, delay, filterFreq: 650 });
    noiseBurst({ dur: 0.085, gain: 0.07, delay, freq: 460, q: 0.5 });
  }
}

function playDoorSound() {
  if (!audioCtx) return;
  noiseBurst({ dur: 0.07, gain: 0.06, freq: 1700, type: 'bandpass', q: 1.4 });
  tone({ f1: 74, f2: 126, dur: 1.15, type: 'sawtooth', gain: 0.028, delay: 0.08, filterFreq: 270 });
  tone({ f1: 118, f2: 72, dur: 0.24, gain: 0.07, delay: 1.18, filterFreq: 380 });
  noiseBurst({ dur: 0.16, gain: 0.045, delay: 1.13, freq: 320, q: 0.6 });
}

function playThud() {
  if (!audioCtx) return;
  tone({ f1: 72, f2: 34, dur: 0.34, gain: 0.32, filterFreq: 260 });
  noiseBurst({ dur: 0.28, gain: 0.13, freq: 230, freq2: 110, q: 0.5 });
}

function playPaper() {
  if (!audioCtx) return;
  for (let i = 0; i < 3; i++) {
    noiseBurst({ dur: 0.13 + i * 0.025, gain: 0.045 - i * 0.008, delay: i * 0.11, type: 'bandpass', freq: 980 + i * 160, freq2: 620, q: 1.1 });
  }
}

function playSoftPop() {
  tone({ f1: 420, f2: 610, dur: 0.18, gain: 0.045, filterFreq: 1400 });
}

function playCrunch() {
  if (!audioCtx) return;
  noiseBurst({ dur: 0.15, gain: 0.13, freq: 1750, freq2: 680, type: 'bandpass', q: 1.15 });
  noiseBurst({ dur: 0.09, gain: 0.055, delay: 0.055, freq: 1250, freq2: 560, type: 'bandpass', q: 1 });
  tone({ f1: 176, f2: 118, dur: 0.07, type: 'triangle', gain: 0.035, filterFreq: 700 });
}

function playChime(big = false) {
  if (!audioCtx) return;
  const notes = big ? [659.25, 783.99, 987.77, 1318.51] : [783.99, 987.77, 1174.66];
  notes.forEach((freq, i) => {
    tone({ f1: freq, dur: big ? 1.35 : 0.85, gain: big ? 0.04 : 0.032, delay: i * 0.09 });
    tone({ f1: freq * 2, dur: 0.5, gain: 0.008, delay: i * 0.09 });
  });
}

function playClick() {
  noiseBurst({ dur: 0.06, gain: 0.045, freq: 1500, type: 'bandpass', q: 1.5 });
  tone({ f1: 310, f2: 210, dur: 0.09, type: 'triangle', gain: 0.032, filterFreq: 900 });
}

/* ---------- Geometry helpers ---------- */
function addMesh(parent, geometry, material, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (opts.rotation) mesh.rotation.set(opts.rotation[0] || 0, opts.rotation[1] || 0, opts.rotation[2] || 0);
  if (opts.scale) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  if (opts.name) mesh.name = opts.name;
  parent.add(mesh);
  return mesh;
}

function box(parent, w, h, d, material, x, y, z, opts = {}) {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z, opts);
}

function cyl(parent, rTop, rBottom, h, material, x, y, z, opts = {}) {
  const seg = opts.segments || 32;
  return addMesh(parent, new THREE.CylinderGeometry(rTop, rBottom, h, seg), material, x, y, z, opts);
}

function makeStarShape(outer = 0.34, inner = 0.16, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const ang = Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function setActionRecursive(root, action, extra = {}) {
  root.traverse((obj) => {
    obj.userData.storyAction = action;
    Object.assign(obj.userData, extra);
  });
}

/* ---------- Scene construction ---------- */
function buildEnvironmentTexture() {
  const tex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5d6d6b');
    g.addColorStop(0.45, '#2a332f');
    g.addColorStop(0.72, '#4c3d2d');
    g.addColorStop(1, '#17120e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,214,150,0.5)';
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.32, 22, 0, Math.PI * 2);
    ctx.fill();
  });
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

function buildRoom(mats) {
  const room = new THREE.Group();
  scene.add(room);

  const floor = addMesh(room, new THREE.PlaneGeometry(8.4, 7.9, 1, 1), mats.floor, 0, 0, 1.25, { rotation: [-Math.PI / 2, 0, 0], cast: false });
  floor.receiveShadow = true;

  const rug = addMesh(room, new THREE.PlaneGeometry(4.7, 3.05), mats.rug, 0, 0.012, 0.72, { rotation: [-Math.PI / 2, 0, 0], cast: false });
  rug.receiveShadow = true;

  // Back wall with a real doorway opening (door: x -0.68..0.68, height 2.45).
  box(room, 3.52, 3.5, 0.12, mats.wall, -2.44, 1.75, -2.6, { cast: false });
  box(room, 3.52, 3.5, 0.12, mats.wall, 2.44, 1.75, -2.6, { cast: false });
  box(room, 1.38, 1.06, 0.12, mats.wall, 0, 2.98, -2.6, { cast: false });
  box(room, 0.12, 3.5, 7.9, mats.wall, -4.2, 1.75, 1.25, { cast: false });
  box(room, 0.12, 3.5, 7.9, mats.wall, 4.2, 1.75, 1.25, { cast: false });
  box(room, 8.5, 0.12, 7.9, mats.ceiling, 0, 3.56, 1.25, { cast: false });

  // Baseboards.
  box(room, 3.45, 0.14, 0.035, mats.trim, -2.42, 0.07, -2.52, { cast: false });
  box(room, 3.45, 0.14, 0.035, mats.trim, 2.42, 0.07, -2.52, { cast: false });
  box(room, 0.035, 0.14, 7.7, mats.trim, -4.12, 0.07, 1.25, { cast: false });
  box(room, 0.035, 0.14, 7.7, mats.trim, 4.12, 0.07, 1.25, { cast: false });

  // Door frame.
  box(room, 0.13, 2.56, 0.2, mats.trim, -0.73, 1.28, -2.55);
  box(room, 0.13, 2.56, 0.2, mats.trim, 0.73, 1.28, -2.55);
  box(room, 1.59, 0.13, 0.2, mats.trim, 0, 2.52, -2.55);
  box(room, 1.8, 0.035, 0.42, mats.darkWood, 0, 0.018, -2.48, { cast: false });

  // Framed winter picture, left of the door.
  const picture = new THREE.Group();
  picture.position.set(-2.35, 1.72, -2.48);
  room.add(picture);
  box(picture, 1.08, 0.82, 0.045, mats.darkWood, 0, 0, 0);
  addMesh(picture, new THREE.PlaneGeometry(0.94, 0.68), mats.art, 0, 0, 0.026, { cast: false });

  // Low sideboard with a few books and a vase.
  const sideboard = new THREE.Group();
  sideboard.position.set(-2.35, 0, -2.18);
  room.add(sideboard);
  box(sideboard, 1.65, 0.52, 0.42, mats.darkWood, 0, 0.39, 0);
  box(sideboard, 1.72, 0.045, 0.47, mats.tableWood, 0, 0.675, 0);
  for (const [x, z] of [[-0.72, -0.15], [0.72, -0.15], [-0.72, 0.15], [0.72, 0.15]]) {
    cyl(sideboard, 0.025, 0.02, 0.16, mats.darkMetal, x, 0.08, z, { segments: 12 });
  }
  const bookCols = [0x7d4b42, 0x5f6d61, 0x8a764f];
  bookCols.forEach((col, i) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
    box(sideboard, 0.28, 0.045, 0.2, m, -0.45 + i * 0.012, 0.72 + i * 0.048, 0.02, { rotation: [0, (i - 1) * 0.08, 0] });
  });
  cyl(sideboard, 0.055, 0.085, 0.24, mats.ceramic, 0.48, 0.82, -0.02, { segments: 24 });

  // Frosted window on the left wall.
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-4.12, 1.95, 0.55);
  windowGroup.rotation.y = Math.PI / 2;
  room.add(windowGroup);
  addMesh(windowGroup, new THREE.PlaneGeometry(1.55, 1.45), mats.window, 0, 0, 0.01, { cast: false });
  box(windowGroup, 1.68, 0.08, 0.07, mats.trim, 0, 0.76, 0.035);
  box(windowGroup, 1.68, 0.08, 0.07, mats.trim, 0, -0.76, 0.035);
  box(windowGroup, 0.08, 1.6, 0.07, mats.trim, -0.8, 0, 0.035);
  box(windowGroup, 0.08, 1.6, 0.07, mats.trim, 0.8, 0, 0.035);
  box(windowGroup, 0.045, 1.45, 0.05, mats.trim, 0, 0, 0.04, { cast: false });
  box(windowGroup, 1.55, 0.045, 0.05, mats.trim, 0, 0, 0.04, { cast: false });
  box(windowGroup, 1.8, 0.06, 0.16, mats.trim, 0, -0.83, 0.08);

  // Floor lamp, right side.
  const lamp = new THREE.Group();
  lamp.position.set(2.52, 0, -0.82);
  room.add(lamp);
  cyl(lamp, 0.19, 0.23, 0.035, mats.darkMetal, 0, 0.018, 0, { segments: 28 });
  cyl(lamp, 0.02, 0.02, 1.45, mats.darkMetal, 0, 0.76, 0, { segments: 12 });
  const shade = cyl(lamp, 0.23, 0.32, 0.38, mats.lampShade, 0, 1.58, 0, { segments: 36 });
  shade.material.side = THREE.DoubleSide;
  addMesh(lamp, new THREE.SphereGeometry(0.055, 16, 12), mats.bulb, 0, 1.52, 0, { cast: false, receive: false });

  buildExterior(mats);
  buildDust();
}

function buildExterior(mats) {
  const exterior = new THREE.Group();
  scene.add(exterior);

  const snowGeo = new THREE.PlaneGeometry(10, 5.4, 72, 36);
  snowGeo.rotateX(-Math.PI / 2);
  const pos = snowGeo.attributes.position;
  const rand = mulberry32(5150);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.sqrt(x * x + (z + 0.4) * (z + 0.4));
    pos.setY(i, Math.max(0, (rand() - 0.35) * 0.055) * clamp(d / 1.4, 0, 1));
  }
  snowGeo.computeVertexNormals();
  const snow = addMesh(exterior, snowGeo, mats.snow, 0, -0.008, -5.25, { cast: false });
  snow.receiveShadow = true;

  box(exterior, 1.9, 0.07, 0.78, mats.stone, 0, 0.03, -2.78);
  const backdrop = addMesh(exterior, new THREE.PlaneGeometry(13, 6.5), mats.backdrop, 0, 3.0, -8.1, { cast: false, receive: false });
  backdrop.material.fog = false;

  // Porch posts, just framing the doorway view.
  for (const x of [-1.85, 1.85]) box(exterior, 0.13, 3.1, 0.13, mats.darkWood, x, 1.55, -3.72);
  box(exterior, 4.1, 0.14, 0.16, mats.darkWood, 0, 3.08, -3.72);

  // Hanging porch lantern.
  const lantern = new THREE.Group();
  lantern.position.set(1.28, 2.48, -3.55);
  exterior.add(lantern);
  cyl(lantern, 0.008, 0.008, 0.42, mats.darkMetal, 0, 0.24, 0, { segments: 8 });
  cyl(lantern, 0.085, 0.11, 0.05, mats.darkMetal, 0, 0.02, 0, { segments: 16 });
  cyl(lantern, 0.065, 0.065, 0.16, mats.lanternGlass, 0, -0.1, 0, { segments: 16, cast: false });
  cyl(lantern, 0.09, 0.07, 0.035, mats.darkMetal, 0, -0.2, 0, { segments: 16 });

  buildSnow();
}

function buildSnow() {
  const count = 520;
  const positions = new Float32Array(count * 3);
  snowData = [];
  const rand = mulberry32(125);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 7.5;
    positions[i * 3 + 1] = rand() * 4.2;
    positions[i * 3 + 2] = -2.8 - rand() * 4.6;
    snowData.push({ speed: 0.16 + rand() * 0.28, drift: rand() * Math.PI * 2, phase: rand() * 100 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xeef4ee, size: 0.028, transparent: true, opacity: 0.72, depthWrite: false, sizeAttenuation: true });
  snowPoints = new THREE.Points(geo, mat);
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);
}

function buildDust() {
  const count = 130;
  const positions = new Float32Array(count * 3);
  const rand = mulberry32(808);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 6.8;
    positions[i * 3 + 1] = 0.25 + rand() * 2.7;
    positions[i * 3 + 2] = -2.2 + rand() * 6.8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8d3a3, size: 0.012, transparent: true, opacity: 0.28, depthWrite: false }));
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);
}

function buildDoor(mats) {
  doorPivot = new THREE.Group();
  doorPivot.position.set(-0.68, 0, -2.56);
  scene.add(doorPivot);

  const panel = box(doorPivot, 1.36, 2.45, 0.07, mats.door, 0.68, 1.225, 0);
  panel.castShadow = true;
  // Raised inner panels on both faces.
  for (const side of [1, -1]) {
    const z = side * 0.043;
    box(doorPivot, 0.92, 1.08, 0.018, mats.doorDark, 0.68, 1.68, z, { cast: false });
    box(doorPivot, 0.92, 0.72, 0.018, mats.doorDark, 0.68, 0.55, z, { cast: false });
    box(doorPivot, 0.98, 0.035, 0.012, mats.doorTrim, 0.68, 2.24, z + side * 0.008, { cast: false });
    box(doorPivot, 0.98, 0.035, 0.012, mats.doorTrim, 0.68, 1.12, z + side * 0.008, { cast: false });
    box(doorPivot, 0.98, 0.035, 0.012, mats.doorTrim, 0.68, 0.18, z + side * 0.008, { cast: false });
  }
  // Knob, stem, peephole and hinges.
  cyl(doorPivot, 0.014, 0.014, 0.07, mats.brass, 1.2, 1.04, 0.07, { rotation: [Math.PI / 2, 0, 0], segments: 12 });
  addMesh(doorPivot, new THREE.SphereGeometry(0.045, 24, 18), mats.brass, 1.2, 1.04, 0.115);
  cyl(doorPivot, 0.016, 0.016, 0.018, mats.brass, 0.68, 1.82, 0.052, { rotation: [Math.PI / 2, 0, 0], segments: 16 });
  cyl(doorPivot, 0.007, 0.007, 0.02, mats.darkMetal, 0.68, 1.82, 0.055, { rotation: [Math.PI / 2, 0, 0], segments: 10 });
  for (const y of [0.42, 2.02]) box(doorPivot, 0.055, 0.16, 0.018, mats.darkMetal, 0.025, y, 0.047, { cast: false });

  doorPivot.traverse((obj) => { obj.userData.storyAction = 'door'; });
}

function jitterCone(geometry, seed, amount = 0.028) {
  const rand = mulberry32(seed);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    if (r < 0.001) continue;
    const ang = Math.atan2(z, x);
    const n = Math.sin(ang * 7 + y * 9 + seed) * 0.55 + Math.sin(ang * 13 - y * 5) * 0.3 + (rand() - 0.5) * 0.35;
    const nr = r * (1 + n * amount);
    pos.setX(i, Math.cos(ang) * nr);
    pos.setZ(i, Math.sin(ang) * nr);
    pos.setY(i, y + (rand() - 0.5) * 0.014);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function treeRadiusAt(y) {
  const tiers = [[0.58, 0.8], [0.98, 0.7], [1.34, 0.57], [1.66, 0.43], [1.96, 0.3], [2.3, 0.07]];
  for (let i = 0; i < tiers.length - 1; i++) {
    const [y0, r0] = tiers[i];
    const [y1, r1] = tiers[i + 1];
    if (y >= y0 && y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0));
  }
  return 0.08;
}

function makeStarMesh(radius, inner, depth, material) {
  const shape = makeStarShape(radius, inner, 5);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.22,
    bevelSize: radius * 0.035,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 8,
  });
  geo.computeBoundingBox();
  const c = new THREE.Vector3();
  geo.boundingBox.getCenter(c);
  geo.translate(-c.x, -c.y, -c.z);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildTree(mats) {
  treeGroup = new THREE.Group();
  treeGroup.position.set(0, 3.3, -3.18);
  treeGroup.scale.setScalar(0.92);
  treeGroup.visible = false;
  scene.add(treeGroup);

  cyl(treeGroup, 0.27, 0.34, 0.13, mats.darkMetal, 0, 0.065, 0, { segments: 36 });
  cyl(treeGroup, 0.065, 0.09, 0.58, mats.trunk, 0, 0.36, 0, { segments: 14 });

  const tierData = [
    [0.62, 0.84, 0.66],
    [1.0, 0.72, 0.62],
    [1.34, 0.58, 0.56],
    [1.66, 0.44, 0.52],
    [1.96, 0.3, 0.46],
  ];
  const greens = [0x4a6050, 0x506550, 0x465b4a, 0x536a52, 0x485f4b];
  tierData.forEach(([base, radius, height], i) => {
    const geo = jitterCone(new THREE.ConeGeometry(radius, height, 72, 9), 100 + i * 17, 0.11);
    const mat = new THREE.MeshStandardMaterial({ color: greens[i], roughness: 1, metalness: 0, flatShading: true });
    addMesh(treeGroup, geo, mat, 0, base + height / 2 - 0.04, 0);
  });

  // Needle clusters as one instanced mesh.
  const needleGeo = new THREE.ConeGeometry(0.008, 0.12, 5);
  needleGeo.translate(0, 0.055, 0);
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x4b644d, roughness: 1 });
  const needles = new THREE.InstancedMesh(needleGeo, needleMat, 820);
  const dummy = new THREE.Object3D();
  const rand = mulberry32(60606);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 820; i++) {
    const tier = tierData[Math.floor(rand() * tierData.length)];
    const [base, radius, height] = tier;
    const t = rand();
    const y = base - 0.04 + t * height;
    const r = radius * (1 - t) * 0.94;
    const a = rand() * Math.PI * 2;
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const dir = new THREE.Vector3(Math.cos(a) * 0.62, -0.38 + rand() * 0.25, Math.sin(a) * 0.62);
    dir.x += (rand() - 0.5) * 0.28;
    dir.z += (rand() - 0.5) * 0.28;
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.setScalar(0.8 + rand() * 0.8);
    dummy.updateMatrix();
    needles.setMatrixAt(i, dummy.matrix);
  }
  needles.castShadow = false;
  needles.receiveShadow = true;
  treeGroup.add(needles);

  // Muted glass ornaments.
  const ornamentMats = [0xa44a3f, 0xc8a45f, 0xddd2bd, 0x7d8b74].map((col) => new THREE.MeshPhysicalMaterial({
    color: col, metalness: 0.25, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25,
  }));
  const ornamentGeo = new THREE.SphereGeometry(0.027, 16, 12);
  const rand2 = mulberry32(1212);
  for (let i = 0; i < 26; i++) {
    const y = 0.68 + rand2() * 1.5;
    const a = Math.PI / 2 + (rand2() - 0.5) * 4.1;
    const r = treeRadiusAt(y) * (0.7 + rand2() * 0.18) + 0.008;
    const m = addMesh(treeGroup, ornamentGeo, ornamentMats[i % ornamentMats.length], Math.cos(a) * r, y, Math.sin(a) * r);
    m.scale.set(1, 1.08, 1);
  }

  // Warm string lights following a gentle spiral.
  const lightMats = [0xffd9a0, 0xe7b98a, 0xf3e6c8].map((col) => new THREE.MeshBasicMaterial({ color: col }));
  const bulbGeo = new THREE.SphereGeometry(0.0105, 10, 8);
  for (let i = 0; i < 36; i++) {
    const t = i / 35;
    const y = lerp(2.16, 0.74, t);
    const a = Math.PI / 2 + t * Math.PI * 7.5 + Math.sin(t * 9) * 0.25;
    const r = treeRadiusAt(y) + 0.025;
    addMesh(treeGroup, bulbGeo, lightMats[i % lightMats.length], Math.cos(a) * r, y, Math.sin(a) * r, { cast: false, receive: false });
  }

  treeStar = makeStarMesh(0.175, 0.082, 0.035, mats.starGold);
  treeStar.position.set(0, 2.47, 0);
  treeGroup.add(treeStar);
  addMesh(treeGroup, new THREE.SphereGeometry(0.032, 18, 12), mats.creamGem, 0, 2.47, 0.035, { cast: false });

  treeLight = new THREE.PointLight(0xffc98a, 1.55, 4.2, 1.8);
  treeLight.position.set(0, 1.5, 1.25);
  treeGroup.add(treeLight);

  buildLandingPuff();
}

function buildLandingPuff() {
  const count = 90;
  const positions = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  puffPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xeef3ee, size: 0.045, transparent: true, opacity: 0, depthWrite: false }));
  puffPoints.visible = false;
  puffPoints.frustumCulled = false;
  scene.add(puffPoints);
  puffData = Array.from({ length: count }, () => ({ vel: new THREE.Vector3(), spin: 0 }));
}

function spawnSnowPuff(center) {
  const posAttr = puffPoints.geometry.attributes.position;
  const rand = mulberry32(Math.floor(Math.random() * 100000));
  for (let i = 0; i < puffData.length; i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.12 + rand() * 0.5;
    posAttr.setXYZ(i, center.x + Math.cos(a) * r * 0.45, center.y + 0.05 + rand() * 0.16, center.z + Math.sin(a) * r * 0.45);
    puffData[i].vel.set(Math.cos(a) * (0.35 + rand() * 0.85), 0.35 + rand() * 0.8, Math.sin(a) * (0.35 + rand() * 0.85));
  }
  posAttr.needsUpdate = true;
  puffPoints.visible = true;
  puffPoints.material.opacity = 0.78;
  puffLife = 1;
}

function makeGift(mats, bodyColor, ribbonColor, scale, rotY) {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const lidGroup = new THREE.Group();
  group.add(bodyGroup, lidGroup);

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, map: paperTexture, roughness: 0.68, metalness: 0.02 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.52, metalness: 0.08 });
  for (const z of [-0.17, 0.17]) box(bodyGroup, 0.46, 0.3, 0.02, bodyMat, 0, 0.15, z);
  for (const x of [-0.22, 0.22]) box(bodyGroup, 0.02, 0.3, 0.32, bodyMat, x, 0.15, 0);
  box(bodyGroup, 0.42, 0.22, 0.32, new THREE.MeshStandardMaterial({ color: 0x6d3f45, roughness: 1 }), 0, 0.11, 0, { cast: false });
  box(bodyGroup, 0.472, 0.026, 0.372, ribbonMat, 0, 0.016, 0, { cast: false });
  // Ribbon around the body.
  box(bodyGroup, 0.072, 0.304, 0.006, ribbonMat, 0, 0.15, 0.183, { cast: false });
  box(bodyGroup, 0.072, 0.304, 0.006, ribbonMat, 0, 0.15, -0.183, { cast: false });
  box(bodyGroup, 0.006, 0.304, 0.072, ribbonMat, 0.233, 0.15, 0, { cast: false });
  box(bodyGroup, 0.006, 0.304, 0.072, ribbonMat, -0.233, 0.15, 0, { cast: false });

  lidGroup.position.set(0, 0.345, 0);
  box(lidGroup, 0.5, 0.09, 0.4, bodyMat, 0, 0, 0);
  box(lidGroup, 0.512, 0.02, 0.412, ribbonMat, 0, -0.04, 0, { cast: false });
  box(lidGroup, 0.074, 0.014, 0.406, ribbonMat, 0, 0.052, 0, { cast: false });
  box(lidGroup, 0.506, 0.014, 0.074, ribbonMat, 0, 0.052, 0, { cast: false });
  const bowMat = ribbonMat;
  for (const side of [-1, 1]) {
    const loop = addMesh(lidGroup, new THREE.TorusGeometry(0.056, 0.015, 8, 22), bowMat, side * 0.058, 0.082, 0);
    loop.scale.set(1, 0.58, 0.72);
    loop.rotation.set(Math.PI * 0.42, side * 0.3, side * 0.18);
  }
  addMesh(lidGroup, new THREE.SphereGeometry(0.026, 14, 10), bowMat, 0, 0.078, 0);

  group.scale.setScalar(scale);
  group.rotation.y = rotY;
  group.userData.bodyGroup = bodyGroup;
  group.userData.lidGroup = lidGroup;
  group.userData.baseScale = scale;
  group.userData.baseRotationY = rotY;
  setActionRecursive(group, 'gift', { giftGroup: group });
  return group;
}

function buildGiftsAndTable(mats) {
  const defs = [
    { c: 0x9aa88f, r: 0xd8c7a3, s: 0.94, p: [-0.54, -2.82], rot: 0.3 },
    { c: 0x8fa0a4, r: 0xe3d7bd, s: 0.8, p: [-0.2, -2.64], rot: -0.2 },
    { c: 0xd3c3a5, r: 0xa45a4a, s: 1.0, p: [0.24, -2.64], rot: 0.15 },
    { c: 0xa96a58, r: 0xe8dcbf, s: 0.86, p: [0.56, -2.86], rot: -0.4 },
    { c: 0xe0d6c2, r: 0x71806d, s: 0.72, p: [-0.42, -3.12], rot: 0.5 },
    { c: 0x66726b, r: 0xcbb27f, s: 0.88, p: [0.44, -3.16], rot: 0.05 },
    { c: 0xb9a17e, r: 0x74504a, s: 0.76, p: [0, -2.94], rot: -0.12 },
  ];
  defs.forEach((d, i) => {
    const gift = makeGift(mats, d.c, d.r, d.s, d.rot);
    gift.position.set(d.p[0], 0.045, d.p[1]);
    gift.visible = false;
    scene.add(gift);
    gifts.push(gift);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe9d8a8, transparent: true, opacity: 0, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.007, 8, 64), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(d.p[0], 0.075, d.p[1]);
    ring.scale.set(d.s, d.s, 1);
    ring.visible = false;
    ring.userData.phase = i * 0.65;
    scene.add(ring);
    giftRings.push(ring);
  });

  // Low round table that becomes the close-up stage.
  const table = new THREE.Group();
  table.position.set(tableCenter.x, 0, tableCenter.z);
  scene.add(table);
  const top = cyl(table, 0.86, 0.82, 0.055, mats.tableWood, 0, TABLE_TOP - 0.028, 0, { segments: 64 });
  top.receiveShadow = true;
  const edge = addMesh(table, new THREE.TorusGeometry(0.855, 0.012, 10, 72), mats.darkWood, 0, TABLE_TOP - 0.004, 0);
  edge.rotation.x = Math.PI / 2;
  cyl(table, 0.09, 0.12, 0.56, mats.darkWood, 0, 0.34, 0, { segments: 24 });
  cyl(table, 0.34, 0.38, 0.045, mats.darkWood, 0, 0.025, 0, { segments: 40 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const leg = box(table, 0.055, 0.58, 0.055, mats.darkWood, Math.cos(a) * 0.36, 0.3, Math.sin(a) * 0.36);
    leg.rotation.z = Math.cos(a) * 0.16;
    leg.rotation.x = -Math.sin(a) * 0.16;
  }
}

/* ---------- Apple with shader bites ---------- */
function makeAppleGeometry() {
  const geo = new THREE.SphereGeometry(0.315, 96, 64);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const horizontal = Math.sqrt(v.x * v.x + v.z * v.z);
    const ang = Math.atan2(v.z, v.x);
    let rScale = 1 + Math.cos(ang * 5) * 0.004;
    v.x *= rScale;
    v.z *= rScale;
    v.y *= 0.92;
    const topDimple = Math.exp(-Math.pow(horizontal / 0.115, 2)) * THREE.MathUtils.smoothstep(v.y, 0.1, 0.29);
    v.y -= topDimple * 0.082;
    const bottom = THREE.MathUtils.smoothstep(-v.y, 0.19, 0.29);
    v.y += bottom * 0.026 * Math.exp(-Math.pow(horizontal / 0.18, 2));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildApple(mats) {
  appleGroup = new THREE.Group();
  appleGroup.position.set(0, TABLE_TOP + 0.18, tableCenter.z);
  appleGroup.rotation.y = appleBaseYaw;
  appleGroup.scale.setScalar(0.001);
  appleGroup.visible = false;
  scene.add(appleGroup);

  const appleMat = new THREE.MeshPhysicalMaterial({
    map: appleTexture,
    color: 0xf0d8cc,
    roughness: 0.14,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.5,
    emissive: 0x3a0508,
  });
  appleMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBites = appleBiteUniforms.uBites;
    shader.uniforms.uBiteCount = appleBiteUniforms.uBiteCount;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAppleLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAppleLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAppleLocal;\nuniform vec4 uBites[36];\nuniform int uBiteCount;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        for (int i = 0; i < 36; i++) {
          if (i >= uBiteCount) break;
          vec4 b = uBites[i];
          if (b.w > 0.0001 && distance(vAppleLocal, b.xyz) < b.w) discard;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
        totalEmissiveRadiance += vec3(0.95, 0.32, 0.26) * rim * 0.55;`);
  };
  appleMat.customProgramCacheKey = () => 'apple-crystal-v2';

  const body = new THREE.Group();
  body.scale.setScalar(0.72);
  appleGroup.add(body);

  appleMesh = new THREE.Mesh(makeAppleGeometry(), appleMat);
  appleMesh.castShadow = true;
  appleMesh.receiveShadow = true;
  appleMesh.userData.storyAction = 'apple';
  body.add(appleMesh);

  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0xf3dfae,
    emissive: 0x2a1d08,
    roughness: 0.32,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  cavityMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBites = appleBiteUniforms.uBites;
    shader.uniforms.uBiteCount = appleBiteUniforms.uBiteCount;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAppleLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAppleLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAppleLocal;\nuniform vec4 uBites[36];\nuniform int uBiteCount;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 ar = vec3(0.318, 0.294, 0.318);
        vec3 aq = vAppleLocal / ar;
        if (dot(aq, aq) > 1.0) discard;
        if (length(vAppleLocal) < 0.13) discard;
        float h = length(vAppleLocal.xz);
        if (vAppleLocal.y > 0.29 - 0.082 * exp(-pow(h / 0.115, 2.0))) discard;
        for (int i = 0; i < 36; i++) {
          if (i >= uBiteCount) break;
          vec4 b = uBites[i];
          if (b.w > 0.0001 && distance(vAppleLocal, b.xyz) < b.w * 0.985) discard;
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.5, 1.02, length(vAppleLocal / vec3(0.318, 0.294, 0.318))));`);
  };
  cavityMat.customProgramCacheKey = () => 'apple-cavity-v4';
  biteCuttersGroup = new THREE.Group();
  biteCuttersGroup.userData.cavityMaterial = cavityMat;
  body.add(biteCuttersGroup);

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.19, 0),
    new THREE.Vector3(0.01, 0.28, 0.003),
    new THREE.Vector3(0.035, 0.345, 0.008),
    new THREE.Vector3(0.07, 0.38, 0.012),
  ]);
  addMesh(body, new THREE.TubeGeometry(stemCurve, 16, 0.0115, 8), mats.stem, 0, 0, 0);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.07, 0.055, 0.16, 0.008);
  leafShape.quadraticCurveTo(0.075, -0.04, 0, 0);
  const leaf = addMesh(body, new THREE.ShapeGeometry(leafShape, 16), mats.leaf, 0.045, 0.365, 0.01);
  leaf.rotation.set(-0.15, 0.35, 0.2);
  leaf.scale.setScalar(0.82);
  leaf.material.side = THREE.DoubleSide;

  // Pale crumbs, pooled and reused.
  const crumbGeo = new THREE.TetrahedronGeometry(0.013);
  const crumbMat = new THREE.MeshStandardMaterial({ color: 0xefdcba, roughness: 0.9 });
  for (let i = 0; i < 80; i++) {
    const m = new THREE.Mesh(crumbGeo, crumbMat);
    m.visible = false;
    m.castShadow = false;
    scene.add(m);
    crumbs.push({ mesh: m, vel: new THREE.Vector3(), rot: new THREE.Vector3(), life: 0, maxLife: 1 });
  }
}

function addBiteCutter(center, radius) {
  if (biteCountUniform.value >= MAX_BITES) return;
  biteUniformValues[biteCountUniform.value].set(center.x, center.y, center.z, radius);
  biteCountUniform.value += 1;
  biteData.push({ center: center.clone(), radius });
  const cavityGeometry = new THREE.SphereGeometry(radius, 36, 24);
  cavityGeometry.translate(center.x, center.y, center.z);
  const mesh = new THREE.Mesh(cavityGeometry, biteCuttersGroup.userData.cavityMaterial);
  mesh.position.set(0, 0, 0);
  mesh.scale.setScalar(1);
  mesh.renderOrder = 2;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  biteCuttersGroup.add(mesh);
}

function placeHiddenBox() {
  innerBoxGroup.position.copy(appleGroup.position).add(new THREE.Vector3(0, -0.055, 0));
  innerBoxGroup.rotation.set(0, Math.atan2(camera.position.x - appleGroup.position.x, camera.position.z - appleGroup.position.z), 0);
  innerBoxGroup.scale.setScalar(0.56);
  innerBoxGroup.visible = true;
}

// 返回这一处已经咬过几口：同一处越咬越深
function addBite(localPoint, progress) {
  const again = Math.floor(biteData.filter((b) => b.center.distanceTo(localPoint) < 0.14).length / 2);
  const radii = new THREE.Vector3(0.315, 0.292, 0.315);
  const normal = new THREE.Vector3(
    localPoint.x / (radii.x * radii.x),
    localPoint.y / (radii.y * radii.y),
    localPoint.z / (radii.z * radii.z),
  ).normalize();
  const helper = Math.abs(normal.y) < 0.86 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const tangent1 = new THREE.Vector3().crossVectors(normal, helper).normalize();
  const tangent2 = new THREE.Vector3().crossVectors(normal, tangent1).normalize();
  const depth = lerp(0.06, 0.045, clamp(progress, 0, 1));
  // 中间一大口，两侧两个小圆弧，形成牙印边缘
  for (const [side, up, r] of [[-0.085, -0.008, 0.095], [0, 0.012, 0.135], [0.085, -0.008, 0.095]]) {
    const center = localPoint.clone()
      .addScaledVector(normal, depth)
      .addScaledVector(tangent1, side)
      .addScaledVector(tangent2, up);
    addBiteCutter(center, r + Math.min(again, 3) * 0.035);
  }
  return again;
}

function spawnCrumbs(worldPoint, normalWorld) {
  let spawned = 0;
  for (const crumb of crumbs) {
    if (crumb.life > 0) continue;
    crumb.life = crumb.maxLife = 0.55 + Math.random() * 0.5;
    crumb.mesh.visible = true;
    crumb.mesh.position.copy(worldPoint);
    crumb.mesh.scale.setScalar(0.55 + Math.random() * 0.9);
    const tangent = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    crumb.vel.copy(normalWorld).multiplyScalar(0.35 + Math.random() * 0.55)
      .addScaledVector(tangent, 0.35);
    crumb.vel.y += 0.25 + Math.random() * 0.35;
    crumb.rot.set(Math.random() * 5, Math.random() * 5, Math.random() * 5);
    spawned++;
    if (spawned >= 15) break;
  }
}

/* ---------- Inner box and star medallion ---------- */
function buildInnerBoxAndMedallion(mats) {
  innerBoxGroup = new THREE.Group();
  innerBoxGroup.visible = false;
  scene.add(innerBoxGroup);

  const boxOuter = new THREE.MeshStandardMaterial({ color: 0xd6c6aa, map: paperTexture, roughness: 0.62, metalness: 0.04 });
  const velvet = new THREE.MeshStandardMaterial({ color: 0x6d3f45, roughness: 1 });
  const trim = mats.brass;

  box(innerBoxGroup, 0.38, 0.028, 0.3, boxOuter, 0, 0.014, 0);
  box(innerBoxGroup, 0.35, 0.012, 0.27, velvet, 0, 0.034, 0, { cast: false });
  // Walls.
  box(innerBoxGroup, 0.38, 0.16, 0.026, boxOuter, 0, 0.09, 0.137);
  box(innerBoxGroup, 0.38, 0.16, 0.026, boxOuter, 0, 0.09, -0.137);
  box(innerBoxGroup, 0.026, 0.16, 0.248, boxOuter, -0.177, 0.09, 0);
  box(innerBoxGroup, 0.026, 0.16, 0.248, boxOuter, 0.177, 0.09, 0);
  // Inner velvet faces.
  box(innerBoxGroup, 0.335, 0.13, 0.008, velvet, 0, 0.09, 0.121, { cast: false });
  box(innerBoxGroup, 0.335, 0.13, 0.008, velvet, 0, 0.09, -0.121, { cast: false });
  box(innerBoxGroup, 0.008, 0.13, 0.22, velvet, -0.161, 0.09, 0, { cast: false });
  box(innerBoxGroup, 0.008, 0.13, 0.22, velvet, 0.161, 0.09, 0, { cast: false });
  // Gold rim.
  box(innerBoxGroup, 0.392, 0.012, 0.018, trim, 0, 0.172, 0.149, { cast: false });
  box(innerBoxGroup, 0.392, 0.012, 0.018, trim, 0, 0.172, -0.149, { cast: false });
  box(innerBoxGroup, 0.018, 0.012, 0.288, trim, -0.187, 0.172, 0, { cast: false });
  box(innerBoxGroup, 0.018, 0.012, 0.288, trim, 0.187, 0.172, 0, { cast: false });

  innerLidPivot = new THREE.Group();
  innerLidPivot.position.set(0, 0.17, -0.15);
  innerBoxGroup.add(innerLidPivot);
  box(innerLidPivot, 0.41, 0.032, 0.33, boxOuter, 0, 0.018, 0.165);
  box(innerLidPivot, 0.35, 0.008, 0.27, velvet, 0, 0.002, 0.165, { cast: false });
  box(innerLidPivot, 0.422, 0.01, 0.02, trim, 0, 0.02, 0.332, { cast: false });
  const knob = addMesh(innerLidPivot, new THREE.TorusGeometry(0.028, 0.008, 8, 22), mats.brass, 0, 0.052, 0.31);
  knob.rotation.x = 0.35;
  const lidStar = makeStarMesh(0.055, 0.026, 0.008, mats.brass);
  lidStar.position.set(0, 0.045, 0.165);
  lidStar.rotation.x = -Math.PI / 2;
  innerLidPivot.add(lidStar);

  medallionGroup = buildMedallion(mats);
  medallionGroup.position.set(0, 0.07, 0.005);
  medallionGroup.rotation.set(-Math.PI / 2, 0, 0);
  medallionGroup.scale.setScalar(0.22);
  innerBoxGroup.add(medallionGroup);

  innerBoxGroup.traverse((obj) => {
    let insideMedallion = false;
    let p = obj;
    while (p) {
      if (p === medallionGroup) insideMedallion = true;
      p = p.parent;
    }
    if (!insideMedallion) obj.userData.storyAction = 'innerBox';
  });
}

function buildMedallion(mats) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const group = new THREE.Group();
  group.position.y = 0.045;
  root.add(group);
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xdcc08a, metalness: 0.9, roughness: 0.26, clearcoat: 0.6, envMapIntensity: 1.3, flatShading: true });
  const gem = new THREE.MeshPhysicalMaterial({ color: 0xeef4ff, metalness: 0.3, roughness: 0.04, clearcoat: 1, envMapIntensity: 2, flatShading: true });
  const ribbon = new THREE.MeshStandardMaterial({ map: createRibbonTexture(), roughness: 0.55, side: THREE.DoubleSide });

  const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const slab = (shape, depth, mat, x, y, z) => addMesh(group, new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2,
  }), mat, x, y, z);
  const star = (R, x, y, z) => {
    const o = makeStarShape(R, R * 0.45, 5).getPoints().slice(0, 10);
    const v = [];
    for (let i = 0; i < 10; i++) {
      const a = o[i], b = o[(i + 1) % 10];
      v.push(0, 0, R * 0.34, a.x, a.y, 0, b.x, b.y, 0, 0, 0, -R * 0.2, b.x, b.y, 0, a.x, a.y, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.computeVertexNormals();
    addMesh(group, geo, gold, x, y, z);
  };
  const ring = (y, r, z = 0) => addMesh(group, new THREE.TorusGeometry(r, 0.007, 10, 32), gold, 0, y, z);
  const hex = (k) => [[0, 1.08], [0.5, 0.5], [1, 0.52], [0.66, 0], [0.98, -0.52], [0.48, -0.52], [0, -1.02],
    [-0.48, -0.52], [-0.98, -0.52], [-0.66, 0], [-1, 0.52], [-0.5, 0.5]].map(([x, y]) => [x * k, y * k]);

  // 蝴蝶结：两个环、两条飘带
  for (const s of [-1, 1]) {
    const m = (pts) => poly(pts.map(([x, y]) => [x * s, y]));
    const loop = m([[0.02, 0.02], [0.2, 0.13], [0.34, 0.11], [0.32, -0.07], [0.15, -0.08]]);
    loop.holes.push(new THREE.Path(m([[0.08, 0.02], [0.2, 0.065], [0.27, 0.05], [0.24, -0.02]]).getPoints()));
    slab(loop, 0.018, ribbon, 0, 0.4, -0.02);
    slab(m([[0.04, -0.01], [0.22, -0.05], [0.38, -0.24], [0.27, -0.23], [0.25, -0.32], [0.07, -0.14]]), 0.012, ribbon, 0, 0.4, -0.055);
  }
  star(0.095, 0, 0.405, 0.025);
  ring(0.305, 0.024);

  // 六芒星框与星空画面
  const c = 0.06;
  slab(poly(hex(0.25)), 0.012, gold, 0, c, -0.03);
  const face = new THREE.ShapeGeometry(poly(hex(0.215)));
  const uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.45 + 0.5, uv.getY(i) / 0.47 + 0.5);
  addMesh(group, face, new THREE.MeshStandardMaterial({ map: createSceneTexture(), roughness: 0.3 }), 0, c, -0.008);
  const frame = poly(hex(0.25));
  frame.holes.push(new THREE.Path(poly(hex(0.213)).getPoints()));
  slab(frame, 0.02, gold, 0, c, -0.008);
  for (const s of [-1, 1]) {
    addMesh(group, new THREE.TorusGeometry(0.032, 0.009, 10, 28), gold, s * 0.2, c, 0.022);
    addMesh(group, new THREE.OctahedronGeometry(0.028, 1), gem, s * 0.2, c, 0.022).scale.z = 0.55;
  }
  star(0.042, 0, c - 0.2, 0.03);

  // 吊饰与刻字小牌
  ring(-0.205, 0.018);
  star(0.055, 0, -0.262, 0);
  for (const x of [-0.17, 0.17]) {
    const link = cyl(group, 0.004, 0.004, 0.09, gold, x / 2, -0.3, -0.008);
    link.rotation.z = x < 0 ? -1.22 : 1.22;
  }
  const w = 0.28, h = 0.125;
  slab(poly([[-w + 0.035, h], [w - 0.035, h], [w, h - 0.035], [w, -h + 0.035], [w - 0.035, -h],
    [-w + 0.035, -h], [-w, -h + 0.035], [-w, h - 0.035]]), 0.022, mats.medallionFront, 0, -0.45, -0.012);
  const decal = (map, z, ry) => {
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false });
    const d = addMesh(group, new THREE.PlaneGeometry(0.54, 0.2425), mat, 0, -0.45, z);
    d.rotation.y = ry;
    d.renderOrder = 3;
  };
  decal(createMedallionFrontTexture(), 0.0175, 0);
  decal(createMedallionBackTexture(), -0.019, Math.PI);
  addMesh(group, new THREE.OctahedronGeometry(0.035), gem, 0, -0.615, 0).scale.set(0.7, 1.35, 0.5);

  // 背面别针
  for (const x of [-0.11, 0.11]) box(group, 0.03, 0.045, 0.02, mats.brassDark, x, 0.4, -0.066);
  cyl(group, 0.007, 0.007, 0.27, mats.steel, 0, 0.4, -0.078, { rotation: [0, 0, Math.PI / 2], segments: 12 });
  return root;
}

function makeMaterials() {
  const floor = new THREE.MeshStandardMaterial({ map: woodTexture, roughness: 0.82, metalness: 0.02 });
  const wall = new THREE.MeshStandardMaterial({ map: wallTexture, color: 0xffffff, roughness: 0.96, metalness: 0 });
  const ceiling = new THREE.MeshStandardMaterial({ map: wallTexture, color: 0xd8d2c4, roughness: 1 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xd8cfbc, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ map: doorTexture, color: 0xc0a58d, roughness: 0.76 });
  const door = new THREE.MeshStandardMaterial({ map: doorTexture, color: 0xdbbda3, roughness: 0.74, metalness: 0.02 });
  const doorDark = new THREE.MeshStandardMaterial({ map: doorTexture, color: 0xae8668, roughness: 0.8 });
  const doorTrim = new THREE.MeshStandardMaterial({ color: 0x8f6d52, roughness: 0.72 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a45c, metalness: 0.92, roughness: 0.28, clearcoat: 0.25 });
  const brassDark = new THREE.MeshPhysicalMaterial({ color: 0x9a7a43, metalness: 0.88, roughness: 0.38 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc0, metalness: 0.9, roughness: 0.32 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x343a38, metalness: 0.72, roughness: 0.48 });
  const tableWood = new THREE.MeshStandardMaterial({ map: woodTexture, color: 0xd6bd9f, roughness: 0.62 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0xbfb09a, roughness: 1 });
  const rug = new THREE.MeshStandardMaterial({ map: rugTexture, color: 0xc8b4a0, roughness: 1 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xc9d4ce, roughness: 1 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x777d78, roughness: 0.95 });
  const backdrop = new THREE.MeshBasicMaterial({ map: backdropTexture });
  const windowMat = new THREE.MeshStandardMaterial({ map: windowTexture, roughness: 0.65, emissive: 0x5f716f, emissiveIntensity: 0.18, emissiveMap: windowTexture });
  const art = new THREE.MeshStandardMaterial({ map: artTexture, roughness: 0.9 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xb7b3a4, roughness: 0.5 });
  const lampShade = new THREE.MeshStandardMaterial({ color: 0xe8d7ba, roughness: 0.9, emissive: 0xffb46b, emissiveIntensity: 0.28, side: THREE.DoubleSide });
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffd9a3 });
  const lanternGlass = new THREE.MeshStandardMaterial({ color: 0xffcf8e, emissive: 0xffb45e, emissiveIntensity: 1.25, roughness: 0.4, transparent: true, opacity: 0.88 });
  const trunk = new THREE.MeshStandardMaterial({ color: 0x5d4632, roughness: 1 });
  const starGold = new THREE.MeshPhysicalMaterial({ color: 0xd2af69, metalness: 0.55, roughness: 0.34, emissive: 0x664411, emissiveIntensity: 0.22, clearcoat: 0.5 });
  const creamGem = new THREE.MeshPhysicalMaterial({ color: 0xfff0c8, metalness: 0.08, roughness: 0.1, transparent: true, opacity: 0.96, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x6b4d16, emissiveIntensity: 0.14 });
  const stem = new THREE.MeshStandardMaterial({ color: 0x5a4130, roughness: 0.95 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x67795a, roughness: 0.82, side: THREE.DoubleSide });
  const chairFabric = new THREE.MeshStandardMaterial({ color: 0x778173, roughness: 1 });
  const chairCushion = new THREE.MeshStandardMaterial({ color: 0x87907c, roughness: 1 });
  const medallionGold = new THREE.MeshPhysicalMaterial({
    color: 0xd8b36a, metalness: 0.62, roughness: 0.34, clearcoat: 0.28, clearcoatRoughness: 0.24, envMapIntensity: 1.15,
  });
  const medallionFront = new THREE.MeshPhysicalMaterial({
    color: 0xe6c98c, metalness: 0.42, roughness: 0.46, envMapIntensity: 1.1,
  });

  return {
    floor, wall, ceiling, trim, darkWood, door, doorDark, doorTrim, brass, brassDark, steel,
    darkMetal, tableWood, cloth, rug, snow, stone, backdrop, window: windowMat, art, ceramic,
    lampShade, bulb, lanternGlass, trunk, starGold, creamGem, stem, leaf, chairFabric,
    chairCushion, medallionGold, medallionFront,
  };
}

function buildLights() {
  const shadowSize = window.innerWidth < 700 ? 1024 : 1536;
  const hemi = new THREE.HemisphereLight(0xdfe6dd, 0x6b5744, 1.02);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xbccdd9, 1.25);
  moon.position.set(-4.5, 6.5, -6.5);
  moon.target.position.set(0.5, 0.8, 1.2);
  scene.add(moon, moon.target);

  const warmSpot = new THREE.SpotLight(0xffd2a0, 42, 13, 0.82, 1, 1.85);
  warmSpot.position.set(2.2, 3.15, 2.9);
  warmSpot.target.position.set(0, 0.75, 0.65);
  warmSpot.castShadow = true;
  warmSpot.shadow.mapSize.set(shadowSize, shadowSize);
  warmSpot.shadow.bias = -0.00035;
  scene.add(warmSpot, warmSpot.target);

  lampLight = new THREE.PointLight(0xffbe78, 5.4, 5.5, 1.9);
  lampLight.position.set(2.52, 1.55, -0.82);
  scene.add(lampLight);

  doorwayLight = new THREE.PointLight(0xffd6a0, 0.8, 6, 1.8);
  doorwayLight.position.set(0, 2.15, -3.35);
  scene.add(doorwayLight);

  const fill = new THREE.PointLight(0xfff1d4, 4.2, 8, 2);
  fill.position.set(-1.8, 2.3, 3.4);
  scene.add(fill);
}

/* ---------- Story sequence ---------- */
function startExperience() {
  if (started) return;
  started = true;
  if (soundOn) ensureAudio();
  else ensureAudio();
  intro.classList.add('hidden');
  storyState = 'knocking';
  busy = false;
  setChapter('CHAPTER 01', '有人敲门…', '门外，是谁呢？安静听一听。');
  showPrompt('轻触门，看看门外', () => new THREE.Vector3(0, 1.34, -2.38));
  nextKnockAt = elapsedTime + 0.65;
  moveCamera(new THREE.Vector3(0, 1.64, 5.02), new THREE.Vector3(0, 1.28, -2.45), 2.3);
}

function onDoorClicked() {
  if (storyState !== 'knocking' || busy) return;
  busy = true;
  storyState = 'doorOpening';
  hidePrompt();
  knockBubble.classList.remove('show');
  setChapter('CHAPTER 01', '门开了…', '让我看看，门外有什么。');
  playDoorSound();
  setWindLevel(0.016, 1.2);
  tween(1.75, (e) => {
    doorPivot.rotation.y = lerp(0, 1.86, e);
  }, {
    ease: easeInOut,
    onComplete: () => {
      tween(0.55, (e) => { doorPivot.rotation.y = lerp(1.86, 1.74, e); }, { ease: easeOut });
    },
  });
  moveCamera(new THREE.Vector3(0, 1.82, 4.0), new THREE.Vector3(0, 1.02, -3.1), 2.6);
  tween(0.65, () => {}, { onComplete: startTreeFall });
  if (doorwayLight) {
    const start = doorwayLight.intensity;
    tween(1.6, (e) => { doorwayLight.intensity = lerp(start, 5.2, e); });
  }
}

function startTreeFall() {
  if (!treeGroup) return;
  treeGroup.visible = true;
  treeGroup.position.set(0, 3.3, -3.18);
  treeGroup.rotation.set(0, 0, 0.018);
  noiseBurst({ dur: 0.95, gain: 0.045, freq: 620, freq2: 210, type: 'bandpass', q: 0.7 });
  tween(1.18, (e, raw) => {
    treeGroup.position.y = lerp(3.3, 0, e);
    treeGroup.rotation.z = lerp(0.018, 0.002, raw);
  }, { ease: easeIn, onComplete: landTree });
}

function landTree() {
  playThud();
  treeShake = 1;
  spawnSnowPuff(new THREE.Vector3(0, 0.05, -3.18));
  tween(0.62, (e) => {
    treeGroup.scale.set(lerp(0.955, 0.92, e), lerp(0.865, 0.92, e), lerp(0.955, 0.92, e));
  }, { ease: easeOutBack });
  gifts.forEach((gift, i) => {
    gift.visible = true;
    gift.scale.setScalar(0.001);
    gift.position.y = 0.045;
    const ring = giftRings[i];
    if (ring) ring.visible = true;
    after(0.08 + i * 0.1, () => {
      const targetScale = gift.userData.baseScale;
      tween(0.55, (e, raw) => {
        gift.scale.setScalar(Math.max(0.001, targetScale * easeOutBack(raw)));
      }, { ease: easeOut, onComplete: () => gift.scale.setScalar(targetScale) });
    });
  });
  setChapter('CHAPTER 02', '礼物从天上掉下来了', '它们都在树下等你。挑一个吧。');
  moveCamera(new THREE.Vector3(0, 1.78, 3.85), new THREE.Vector3(0, 0.98, -3.12), 1.8);
  after(0.65, () => {
    if (storyState !== 'doorOpening') return;
    storyState = 'chooseGift';
    busy = false;
    showPrompt('挑选一个礼物', () => new THREE.Vector3(0, 0.82, -3.05));
  });
}

function onGiftClicked(gift) {
  if (storyState !== 'chooseGift' || busy || !gift) return;
  busy = true;
  storyState = 'giftMoving';
  selectedGift = gift;
  hidePrompt();
  hideChapter();
  playPaper();
  giftRings.forEach((ring) => {
    const startOpacity = ring.material.opacity;
    tween(0.45, (e) => { ring.material.opacity = lerp(startOpacity, 0, e); }, { onComplete: () => { ring.visible = false; } });
  });

  const startPos = gift.position.clone();
  const startQuat = gift.quaternion.clone();
  const endPos = new THREE.Vector3(tableCenter.x, TABLE_TOP + 0.004, tableCenter.z);
  const endQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.18, 0));
  const control = new THREE.Vector3(0, 1.72, -1.05);
  const tmp = new THREE.Vector3();

  setChapter('CHAPTER 03', '这一个，是你的', '把它带到身边，轻轻打开。');
  moveCamera(new THREE.Vector3(0.24, 1.5, 3.02), new THREE.Vector3(0, 0.94, 0.62), 2.2);

  tween(2.15, (e) => {
    const a = tmp.copy(startPos).lerp(control, e);
    const b = new THREE.Vector3().copy(control).lerp(endPos, e);
    gift.position.copy(a.lerp(b, e));
    gift.position.y += Math.sin(e * Math.PI) * 0.12;
    gift.quaternion.slerpQuaternions(startQuat, endQuat, e);
  }, {
    ease: easeInOut,
    onComplete: () => {
      gift.position.copy(endPos);
      gift.quaternion.copy(endQuat);
      after(0.45, openSelectedGift);
    },
  });
}

function openSelectedGift() {
  if (!selectedGift) return;
  storyState = 'openingGift';
  busy = true;
  hideChapter();
  playPaper();

  const bodyGroup = selectedGift.userData.bodyGroup;
  const lidGroup = selectedGift.userData.lidGroup;
  const lidStart = lidGroup.position.clone();
  const lidEnd = new THREE.Vector3(-0.64, 0.052, 0.14);
  const bodyStart = bodyGroup.position.clone();
  const bodyEnd = new THREE.Vector3(0.54, 0, 0.02);

  tween(1.7, (e) => {
    lidGroup.position.lerpVectors(lidStart, lidEnd, e);
    lidGroup.rotation.y = lerp(0, -0.48, e);
    lidGroup.rotation.z = lerp(0, 0.055, e);
    bodyGroup.position.lerpVectors(bodyStart, bodyEnd, e);
    bodyGroup.rotation.y = lerp(0, 0.32, e);
  }, { ease: easeInOut });

  appleGroup.visible = true;
  appleGroup.position.set(tableCenter.x, TABLE_TOP + 0.17, tableCenter.z);
  appleGroup.rotation.set(0, -0.42, 0);
  appleGroup.scale.setScalar(0.001);
  tween(1.45, (e, raw) => {
    appleGroup.position.y = lerp(TABLE_TOP + 0.17, TABLE_TOP + 0.27, e);
    appleGroup.rotation.y = lerp(-0.42, appleBaseYaw, e);
    appleGroup.scale.setScalar(Math.max(0.001, easeOutBack(raw) * 0.94));
  }, { delay: 0.32, ease: easeOut, onComplete: playSoftPop });

  moveCamera(new THREE.Vector3(0.42, 1.58, 3.08), new THREE.Vector3(0, 1.02, 0.78), 1.9);
  after(1.95, () => {
    storyState = 'biting';
    busy = false;
    biteCounter.classList.add('show');
    biteCounterNumber.textContent = '0';
    setChapter('CHAPTER 04', '咬一口，试试看', '点哪里，苹果就会从哪里少一点。');
    showPrompt('轻触苹果，咬一口', (out) => appleGroup.position.clone(out).add(new THREE.Vector3(0, 0.3, 0)));
    showToast('里面好像藏着什么…先慢慢咬几口吧。', 3000);
  });
}

function handleAppleBite(worldPoint) {
  if (storyState !== 'biting' || busy || !appleGroup.visible) return;
  busy = true;
  const local = appleMesh.worldToLocal(worldPoint.clone());
  biteNumber += 1;
  const progress = clamp(biteNumber / 6, 0, 1);
  if (biteNumber === 1) placeHiddenBox();
  const again = addBite(local, progress);
  appleMesh.updateMatrixWorld(true);
  const localWorld = appleMesh.localToWorld(local.clone());
  const outward = local.clone().sub(new THREE.Vector3(0, 0, 0)).transformDirection(appleMesh.matrixWorld);
  spawnCrumbs(localWorld, outward);
  playCrunch();
  biteCounterNumber.textContent = String(biteNumber);

  const baseScale = appleGroup.scale.x || 0.94;
  const baseRotZ = appleGroup.rotation.z;
  tween(0.3, (e, raw) => {
    const pulse = Math.sin(raw * Math.PI);
    appleGroup.scale.setScalar(baseScale - pulse * 0.035);
    appleGroup.rotation.z = baseRotZ + pulse * 0.018;
  }, {
    ease: easeOut,
    onComplete: () => {
      appleGroup.scale.setScalar(baseScale);
      appleGroup.rotation.z = baseRotZ;
      if (again >= 3 || biteNumber >= 7) {
        storyState = 'boxReveal';
        hidePrompt();
        after(0.55, revealInnerBox);
      } else {
        busy = false;
      }
    },
  });

  if (biteNumber === 2) showToast('嗯，脆脆的。', 1800);
  if (biteNumber === 4) showToast('好像咬到了什么硬硬的东西…', 2400);
  if (biteNumber === 3) showToast('对着同一处，再咬深一点。', 2400);
}

function revealInnerBox() {
  if (!appleGroup || !innerBoxGroup) return;
  appleMesh.updateMatrixWorld(true);
  // 最后一大口朝向镜头，保证盒子一定露出来
  const eye = appleMesh.worldToLocal(camera.position.clone()).normalize();
  addBiteCutter(eye.clone().multiplyScalar(0.31), 0.25);
  spawnCrumbs(appleMesh.localToWorld(eye.clone().multiplyScalar(0.3)), eye.clone().transformDirection(appleMesh.matrixWorld));
  playCrunch();
  const start = innerBoxGroup.position.clone();
  const out = camera.position.clone().sub(start).setY(0).normalize();
  const end = start.clone().addScaledVector(out, 0.13);
  after(0.9, () => {
    playChime(false);
    tween(0.9, (e) => innerBoxGroup.position.lerpVectors(start, end, e), {
      ease: easeInOut,
      onComplete: () => {
        storyState = 'boxReady';
        busy = false;
        appleBaseYaw = appleGroup.rotation.y;
        setChapter('CHAPTER 05', '苹果里面，藏着一个盒子', '原来，一整份礼物藏在这里。');
        showPrompt('点一点小盒子', (v) => innerBoxGroup.position.clone(v).add(new THREE.Vector3(0, 0.2, 0)));
      },
    });
  });
}

function onInnerBoxClicked() {
  if (storyState !== 'boxReady' || busy || !innerBoxGroup) return;
  busy = true;
  storyState = 'boxTaking';
  hidePrompt();
  hideChapter();
  playClick();
  playPaper();

  const startPos = innerBoxGroup.position.clone();
  const startQuat = innerBoxGroup.quaternion.clone();
  const endPos = new THREE.Vector3(0.42, TABLE_TOP + 0.004, 1.24);
  const endQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.2, 0));
  const control = startPos.clone().lerp(endPos, 0.5).add(new THREE.Vector3(0, 0.4, 0.3));

  tween(1.55, (e) => {
    const a = startPos.clone().lerp(control, e);
    const b = control.clone().lerp(endPos, e);
    innerBoxGroup.position.copy(a.lerp(b, e));
    innerBoxGroup.quaternion.slerpQuaternions(startQuat, endQuat, e);
  }, {
    ease: easeInOut,
    onComplete: () => {
      innerBoxGroup.position.copy(endPos);
      innerBoxGroup.quaternion.copy(endQuat);
      after(0.3, () => {
        storyState = 'medallionReveal';
        revealMedallion();
      });
    },
  });

  tween(1.05, (e, raw) => {
    innerLidPivot.rotation.x = lerp(0, -1.92, easeOutBack(clamp(raw * 1.08, 0, 1)));
  }, { delay: 0.92, ease: easeOut });

  const appleStart = appleGroup.position.clone();
  const appleStartScale = appleGroup.scale.x || 0.94;
  const appleEnd = new THREE.Vector3(-0.58, TABLE_TOP + 0.25, 0.48);
  tween(1.25, (e) => {
    appleGroup.position.lerpVectors(appleStart, appleEnd, e);
    appleGroup.position.y += Math.sin(e * Math.PI) * 0.06;
    appleGroup.scale.setScalar(lerp(appleStartScale, 0.72, e));
  }, { ease: easeInOut });

  moveCamera(new THREE.Vector3(0.18, 1.46, 2.82), new THREE.Vector3(0.02, 1.04, 0.86), 1.8);
}

function revealMedallion() {
  if (!medallionGroup || !innerBoxGroup) return;
  playChime(true);
  scene.updateMatrixWorld(true);
  scene.attach(medallionGroup);
  const startPos = medallionGroup.position.clone();
  const startQuat = medallionGroup.quaternion.clone();
  const startScale = medallionGroup.scale.x || 0.48;
  const endPos = new THREE.Vector3(0, TABLE_TOP + 0.555, 0.94);
  const endQuat = new THREE.Quaternion();
  const endScale = 0.58;

  tween(1.65, (e) => {
    medallionGroup.position.lerpVectors(startPos, endPos, e);
    medallionGroup.position.y += Math.sin(e * Math.PI) * 0.17;
    medallionGroup.quaternion.slerpQuaternions(startQuat, endQuat, e);
    medallionGroup.scale.setScalar(lerp(startScale, endScale, e));
  }, {
    ease: easeInOut,
    onComplete: () => {
      medallionGroup.position.copy(endPos);
      medallionGroup.quaternion.copy(endQuat);
      medallionGroup.scale.setScalar(endScale);
      medallionGroup.rotation.order = 'YXZ';
      storyState = 'inspect';
      busy = false;
      inspectYaw = inspectPitch = 0;
      inspectYawTarget = inspectPitchTarget = 0;
      inspectDistance = inspectDistanceTarget = 1.65;
      medallionFocused = false;
      focusButton.textContent = '聚焦细节';
      lastInspectInteract = elapsedTime;
      hideChapter();
      biteCounter.classList.remove('show');
      finalUI.classList.add('show');
      showToast('我们的第一个圣诞节 ✦', 3400);
    },
  });
  moveCamera(new THREE.Vector3(0, endPos.y + 0.18, endPos.z + 1.65), endPos.clone(), 1.9);
}

/* ---------- Interaction ---------- */
function setRayFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
  raycaster.setFromCamera(pointerNdc, camera);
}

function isVisibleObject(obj) {
  let p = obj;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}

function validStoryAction(action) {
  if (action === 'door') return storyState === 'knocking';
  if (action === 'gift') return storyState === 'chooseGift';
  if (action === 'apple') return storyState === 'biting';
  if (action === 'innerBox') return storyState === 'boxReady';
  return false;
}

function pickStoryHit(event) {
  setRayFromEvent(event);
  const roots = [];
  if (doorPivot) roots.push(doorPivot);
  roots.push(...gifts);
  if (appleMesh) roots.push(appleMesh);
  if (innerBoxGroup) roots.push(innerBoxGroup);
  const hits = raycaster.intersectObjects(roots, true);
  for (const hit of hits) {
    if (!isVisibleObject(hit.object)) continue;
    let obj = hit.object;
    while (obj) {
      const action = obj.userData.storyAction;
      if (action && validStoryAction(action)) {
        return { action, point: hit.point.clone(), object: obj, gift: obj.userData.giftGroup || null };
      }
      if (action) break;
      obj = obj.parent;
    }
  }
  return null;
}

function handleStoryTap(event) {
  const picked = pickStoryHit(event);
  if (!picked) return;
  if (picked.action === 'door') onDoorClicked();
  else if (picked.action === 'gift') onGiftClicked(picked.gift);
  else if (picked.action === 'apple') handleAppleBite(picked.point);
  else if (picked.action === 'innerBox') onInnerBoxClicked();
}

function pickMedallion(event) {
  if (!medallionGroup) return false;
  setRayFromEvent(event);
  const hits = raycaster.intersectObject(medallionGroup, true);
  return hits.some((hit) => isVisibleObject(hit.object));
}

function hoverCursor(event) {
  if (event.pointerType && event.pointerType !== 'mouse') return;
  if (storyState === 'inspect') {
    canvas.style.cursor = pickMedallion(event) ? 'grab' : 'default';
    return;
  }
  const picked = pickStoryHit(event);
  canvas.style.cursor = picked ? 'pointer' : 'default';
}

function onPointerDown(event) {
  try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 2 && storyState === 'inspect') {
    const pts = Array.from(pointers.values());
    pinchStartDistance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    pinchStartInspectDistance = inspectDistanceTarget;
    draggingMedallion = false;
    canvas.style.cursor = 'default';
    return;
  }
  if (pointers.size !== 1) return;
  downInfo = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
  if (storyState === 'inspect' && pickMedallion(event)) {
    draggingMedallion = true;
    dragMoved = false;
    dragLast = { x: event.clientX, y: event.clientY };
    canvas.style.cursor = 'grabbing';
    lastInspectInteract = elapsedTime;
  }
}

function onPointerMove(event) {
  if (pointers.has(event.pointerId)) pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (storyState === 'inspect' && pointers.size === 2) {
    const pts = Array.from(pointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchStartDistance > 0 && dist > 0) {
      inspectDistanceTarget = clamp(pinchStartInspectDistance * (pinchStartDistance / dist), 0.95, 3.2);
      lastInspectInteract = elapsedTime;
    }
    return;
  }

  if (draggingMedallion && storyState === 'inspect' && pointers.size === 1) {
    const dx = event.clientX - dragLast.x;
    const dy = event.clientY - dragLast.y;
    dragLast = { x: event.clientX, y: event.clientY };
    if (Math.abs(dx) + Math.abs(dy) > 1) {
      dragMoved = true;
      lastInspectInteract = elapsedTime;
    }
    inspectYawTarget += dx * 0.012;
    inspectPitchTarget = clamp(inspectPitchTarget + dy * 0.007, -1.15, 1.15);
    return;
  }

  if (pointers.size === 0) hoverCursor(event);
}

function onPointerUp(event) {
  const wasDraggingMedallion = draggingMedallion;
  pointers.delete(event.pointerId);
  if (draggingMedallion) {
    draggingMedallion = false;
    canvas.style.cursor = 'default';
    lastInspectInteract = elapsedTime;
  }
  if (!downInfo || downInfo.id !== event.pointerId) return;
  const dx = event.clientX - downInfo.x;
  const dy = event.clientY - downInfo.y;
  const dist = Math.hypot(dx, dy);
  const duration = performance.now() - downInfo.time;
  downInfo = null;
  if (wasDraggingMedallion || dragMoved) return;
  if (dist < 10 && duration < 650 && storyState !== 'inspect') handleStoryTap(event);
}

function onPointerCancel(event) {
  pointers.delete(event.pointerId);
  if (downInfo && downInfo.id === event.pointerId) downInfo = null;
  draggingMedallion = false;
  canvas.style.cursor = 'default';
}

function onWheel(event) {
  if (storyState !== 'inspect') return;
  event.preventDefault();
  inspectDistanceTarget = clamp(inspectDistanceTarget * Math.exp(event.deltaY * 0.0011), 0.95, 3.2);
  lastInspectInteract = elapsedTime;
}

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.72 ? 62 : camera.aspect < 1.05 ? 52 : 42;
  camera.updateProjectionMatrix();
}

/* ---------- Per-frame updates ---------- */
function updateKnockSchedule() {
  if (storyState !== 'knocking' || !started) return;
  if (elapsedTime >= nextKnockAt) {
    playKnock();
    knockBubble.classList.remove('show');
    void knockBubble.offsetWidth;
    knockBubble.classList.add('show');
    if (doorPivot) {
      const base = doorPivot.rotation.y;
      tween(0.22, (e, raw) => {
        doorPivot.rotation.y = base + Math.sin(raw * Math.PI) * 0.006;
      }, { ease: easeOut });
    }
    nextKnockAt = elapsedTime + 1.55 + Math.random() * 0.35;
  }
}

function updateSnow(dt) {
  if (!snowPoints) return;
  const attr = snowPoints.geometry.attributes.position;
  for (let i = 0; i < snowData.length; i++) {
    const d = snowData[i];
    let y = attr.getY(i) - d.speed * dt;
    let x = attr.getX(i) + Math.sin(elapsedTime * 0.7 + d.drift) * dt * 0.07;
    let z = attr.getZ(i);
    if (y < -0.05) {
      y = 3.8 + Math.random() * 0.5;
      x = (Math.random() - 0.5) * 7.5;
      z = -2.8 - Math.random() * 4.6;
    }
    if (x > 4) x = -4;
    if (x < -4) x = 4;
    attr.setXYZ(i, x, y, z);
  }
  attr.needsUpdate = true;
}

function updateDust(dt) {
  if (!dustPoints) return;
  dustPoints.rotation.y = Math.sin(elapsedTime * 0.03) * 0.025;
  dustPoints.position.y = Math.sin(elapsedTime * 0.16) * 0.035;
  void dt;
}

function updatePuff(dt) {
  if (!puffPoints || puffLife <= 0) return;
  puffLife = Math.max(0, puffLife - dt * 0.72);
  const attr = puffPoints.geometry.attributes.position;
  for (let i = 0; i < puffData.length; i++) {
    const p = puffData[i];
    const x = attr.getX(i) + p.vel.x * dt;
    const y = attr.getY(i) + p.vel.y * dt;
    const z = attr.getZ(i) + p.vel.z * dt;
    p.vel.y -= dt * 0.55;
    p.vel.multiplyScalar(1 - dt * 0.7);
    attr.setXYZ(i, x, Math.max(0.03, y), z);
  }
  attr.needsUpdate = true;
  puffPoints.material.opacity = 0.78 * puffLife;
  if (puffLife <= 0) puffPoints.visible = false;
}

function updateCrumbs(dt) {
  for (const crumb of crumbs) {
    if (crumb.life <= 0) continue;
    crumb.life -= dt;
    if (crumb.life <= 0) {
      crumb.mesh.visible = false;
      continue;
    }
    crumb.vel.y -= 2.4 * dt;
    crumb.mesh.position.addScaledVector(crumb.vel, dt);
    if (crumb.mesh.position.y < TABLE_TOP + 0.018 && Math.abs(crumb.mesh.position.x) < 1.2 && Math.abs(crumb.mesh.position.z - tableCenter.z) < 1.2) {
      crumb.mesh.position.y = TABLE_TOP + 0.018;
      crumb.vel.set(0, 0, 0);
      crumb.rot.multiplyScalar(0.7);
    }
    crumb.mesh.rotation.x += crumb.rot.x * dt;
    crumb.mesh.rotation.y += crumb.rot.y * dt;
    crumb.mesh.rotation.z += crumb.rot.z * dt;
    const s = clamp(crumb.life / crumb.maxLife, 0, 1);
    crumb.mesh.scale.setScalar(Math.max(0.08, s));
  }
}

function updateGiftRings() {
  if (storyState !== 'chooseGift') return;
  for (const ring of giftRings) {
    if (!ring.visible) continue;
    const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 2.3 + ring.userData.phase);
    ring.material.opacity = 0.24 + pulse * 0.28;
    const s = ring.scale.x;
    const base = 0.72 + (ring.userData.phase % 0.35);
    ring.scale.setScalar(base * (1 + pulse * 0.045));
    void s;
  }
}

function updateAppleIdle() {
  if (!appleGroup || !appleGroup.visible) return;
  if (storyState === 'biting') {
    appleGroup.rotation.y = appleBaseYaw + Math.sin(elapsedTime * 0.55) * 0.045;
  }
  if (appleMesh) {
    appleMesh.updateMatrixWorld(true);
    appleInverseUniform.value.copy(appleMesh.matrixWorld).invert();
  }
}

function normalizedYaw(yaw) {
  return Math.atan2(Math.sin(yaw), Math.cos(yaw));
}

function updateInspect(dt) {
  if (storyState !== 'inspect' || !medallionGroup) return;
  const yawBlend = 1 - Math.exp(-dt * 7.5);
  const pitchBlend = 1 - Math.exp(-dt * 7.5);
  inspectYaw += (inspectYawTarget - inspectYaw) * yawBlend;
  inspectPitch += (inspectPitchTarget - inspectPitch) * pitchBlend;
  inspectDistance += (inspectDistanceTarget - inspectDistance) * (1 - Math.exp(-dt * 5.5));

  const idleAmount = elapsedTime - lastInspectInteract > 4 && !draggingMedallion ? 1 : 0;
  const idleYaw = Math.sin(elapsedTime * 0.45) * 0.045 * idleAmount;
  const idlePitch = Math.sin(elapsedTime * 0.34 + 1.2) * 0.022 * idleAmount;
  medallionGroup.rotation.set(
    inspectPitch + idlePitch,
    inspectYaw + idleYaw,
    Math.sin(elapsedTime * 0.4) * 0.012,
  );

  if (!cameraTween) {
    const focusPoint = medallionGroup.position.clone();
    if (medallionFocused && Math.cos(inspectYaw) > 0) focusPoint.y -= 0.23;
    const desired = new THREE.Vector3(focusPoint.x, focusPoint.y + 0.17, focusPoint.z + inspectDistance);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 5));
    currentTarget.lerp(focusPoint, 1 - Math.exp(-dt * 6));
    camera.lookAt(currentTarget);
  }

  const frontFacing = Math.cos(normalizedYaw(inspectYaw)) > 0;
  const label = frontFacing ? '看看背面' : '回到正面';
  if (flipButton.textContent !== label) flipButton.textContent = label;
}

function updateTreeMotion(dt) {
  if (!treeGroup || !treeGroup.visible) return;
  if (treeShake > 0) {
    treeShake = Math.max(0, treeShake - dt * 1.15);
    treeGroup.rotation.z = Math.sin(elapsedTime * 30) * 0.01 * treeShake + 0.002;
  }
  if (treeLight) treeLight.intensity = 1.5 + Math.sin(elapsedTime * 2.1) * 0.12 + Math.sin(elapsedTime * 5.7) * 0.04;
  if (treeStar) treeStar.rotation.z = Math.sin(elapsedTime * 0.7) * 0.025;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsedTime = clock.elapsedTime;
  updateTweens(dt);
  updateKnockSchedule();
  updateSnow(dt);
  updateDust(dt);
  updatePuff(dt);
  updateCrumbs(dt);
  updateGiftRings();
  updateAppleIdle();
  updateTreeMotion(dt);
  updateInspect(dt);
  if (storyState !== 'inspect') camera.lookAt(currentTarget);
  updatePromptPosition();
  if (lampLight) lampLight.intensity = 5.35 + Math.sin(elapsedTime * 1.7) * 0.12;
  renderer.render(scene, camera);
}

/* ---------- Init ---------- */
function acceptMedal() {
  if (storyState !== 'inspect') return;
  storyState = 'accepted';
  finalUI.classList.remove('show');
  playClick();
  const from = medallionGroup.position.clone();
  const to = new THREE.Vector3(-0.3, TABLE_TOP + 0.03, 1.2);
  const q0 = medallionGroup.quaternion.clone();
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.2));
  tween(1.3, (e) => {
    medallionGroup.position.lerpVectors(from, to, e);
    medallionGroup.quaternion.slerpQuaternions(q0, q1, e);
    medallionGroup.scale.setScalar(lerp(0.58, 0.3, e));
  }, { ease: easeInOut });
  moveCamera(new THREE.Vector3(0, 1.9, 2.6), new THREE.Vector3(0, TABLE_TOP, 1.1), 1.4);
  unpack();
}

// 六件礼物提前做好、提前编译，收下徽章时就不用临时赶工
let readyItems = null;
function prepareItems() {
  readyItems = makeItems(THREE, { envelope, stampURL: './stamp.webp' });
  const warm = new THREE.Group();
  readyItems.forEach(({ mesh }) => warm.add(mesh));
  scene.add(warm);
  renderer.compile(scene, camera);
  warm.traverse((o) => { if (o.material?.map?.image?.width) renderer.initTexture(o.material.map); });
  scene.remove(warm);
}

function unpack() {
  const bigBox = selectedGift.userData.bodyGroup;
  scene.attach(bigBox);
  const p0 = bigBox.position.clone(), q0 = bigBox.quaternion.clone(), b0 = innerBoxGroup.position.clone();
  const p1 = new THREE.Vector3(0, TABLE_TOP, 0.9), b1 = new THREE.Vector3(0.64, TABLE_TOP, 1.1);
  if (!readyItems) prepareItems();
  const items = readyItems;
  items.forEach(({ mesh }, i) => {
    mesh.position.set((i % 3 - 1) * 0.137, 0.235 + i * 0.001, i < 3 ? -0.075 : 0.08);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(0.55);
    bigBox.add(mesh);
  });
  tween(1.4, (e) => {
    bigBox.position.lerpVectors(p0, p1, e);
    bigBox.quaternion.slerpQuaternions(q0, new THREE.Quaternion(), e);
    innerBoxGroup.position.lerpVectors(b0, b1, e);
  }, { ease: easeInOut });
  moveCamera(new THREE.Vector3(0, TABLE_TOP + 1.15, 1.75), new THREE.Vector3(0, TABLE_TOP + 0.2, 0.9), 1.6);

  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:40;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:12px;padding:24px 24px max(32px,env(safe-area-inset-bottom));text-align:center;color:#fff3dc;text-shadow:0 2px 10px #000;font:21px/1.6 "Ma Shan Zheng","Kaiti SC",KaiTi,serif';
  const label = document.createElement('div');
  const btn = document.createElement('button');
  btn.style.cssText = 'font:inherit;padding:8px 28px;border-radius:99px;border:1px solid #d9bd7e;background:#8f2f37;color:#fff3dc';
  el.append(label, btn);
  document.body.append(el);
  let index = 0, held = null, moving = false, last = null, dist = 0;
  const idle = () => { label.textContent = '盒子里还躺着几件东西，点一下拿出来'; btn.style.display = 'none'; };
  const fly = (mesh, pos, quat, size, end) => {
    const a = mesh.position.clone(), qa = mesh.quaternion.clone(), sa = mesh.scale.x;
    moving = true;
    tween(0.8, (e) => {
      mesh.position.lerpVectors(a, pos, e);
      mesh.quaternion.slerpQuaternions(qa, quat, e);
      mesh.scale.setScalar(lerp(sa, size, e));
    }, { ease: easeInOut, onComplete: () => { moving = false; end?.(); } });
  };
  const take = () => {
    held = items[index];
    scene.attach(held.mesh);
    const pos = camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(0.95));
    label.textContent = '';
    playSoftPop();
    fly(held.mesh, pos, camera.quaternion.clone(), 1.1, () => {
      label.innerHTML = `<b>${held.name}</b><br>${held.text}<br><small>拖动可以转着看</small>`;
      btn.textContent = '放到桌上'; btn.style.display = '';
    });
  };
  el.onpointerdown = (e) => { if (e.target === btn) return; last = [e.clientX, e.clientY]; dist = 0; el.setPointerCapture(e.pointerId); };
  el.onpointermove = (e) => {
    if (!last) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    last = [e.clientX, e.clientY]; dist += Math.abs(dx) + Math.abs(dy);
    if (held && !moving) {
      held.mesh.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), dx * 0.012);
      held.mesh.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), dy * 0.012);
    }
  };
  el.onpointerup = () => { if (last && dist < 10 && !held && !moving && index < items.length) take(); last = null; };
  btn.onclick = () => {
    if (moving) return;
    playClick();
    if (!held) {
      el.remove();
      items.forEach(({ mesh }) => { mesh.visible = false; });
      startLetter({
        sound: (k) => ({ click: playClick, pop: playSoftPop, paper: playPaper, thud: playThud, chime: () => playChime(true) })[k](),
        done: () => sealTable(items),
      });
      return;
    }
    const x = index % 2 ? 0.4 : -0.45;
    const spot = new THREE.Vector3(x * (index < 4 ? 1 : 0.8), TABLE_TOP + 0.02 + index * 0.002, 0.65 + Math.floor(index / 2) * 0.22);
    btn.style.display = 'none';
    fly(held.mesh, spot, new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), 0.6, () => {
      held = null; index += 1; idle();
      if (index === items.length) { label.textContent = '都拿齐啦'; btn.textContent = '开始写信'; btn.style.display = ''; }
    });
  };
  idle();
}

let keepsake = null;

function sealTable(items) {
  const [paper, env, stamp, wax, seal, button] = items.map((i) => i.mesh);
  const bigBox = selectedGift.userData.bodyGroup;
  bigBox.visible = false;
  keepsake = { env, stamp, button };
  const Y = TABLE_TOP;
  const flatQ = (ry = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, ry, 0));
  const put = (mesh, x, y, z, size, q = flatQ()) => { scene.add(mesh); mesh.visible = true; mesh.position.set(x, y, z); mesh.quaternion.copy(q); mesh.scale.setScalar(size); };
  medallionGroup.position.set(-0.33, Y + 0.03, 1.29);
  put(button, 0.31, Y + 0.012, 1.29, 0.75);
  put(env, 0, Y + 0.012, 1.02, 1.8, flatQ(Math.PI));
  put(wax, -0.3, Y + 0.03, 0.82, 0.8, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 1.4)));
  put(seal, 0.3, Y + 0.085, 0.82, 0.85, new THREE.Quaternion());
  moveCamera(new THREE.Vector3(0, Y + 1.4, 1.75), new THREE.Vector3(0, Y, 1.02), 1.4);

  const flapShape = new THREE.Shape([[-0.12, 0], [0.12, 0], [0, -0.092]].map(([x, y]) => new THREE.Vector2(x, y)));
  const flap = new THREE.Mesh(new THREE.ShapeGeometry(flapShape), new THREE.MeshStandardMaterial({ color: 0xf0e0bd, side: THREE.DoubleSide }));
  flap.position.set(0, 0.08, -0.0057);
  flap.rotation.x = Math.PI;
  env.add(flap);

  // 三折信纸
  const letter = new THREE.Group();
  const sheet = new THREE.MeshStandardMaterial({ color: 0xfbf4e4, side: THREE.DoubleSide });
  const panel = (parent, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), sheet); p.rotation.x = -Math.PI / 2; p.position.z = z; parent.add(p); };
  panel(letter, 0);
  const folds = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.z = s * 0.065; letter.add(g); panel(g, s * 0.065); return g; });
  letter.position.set(0, Y + 0.3, 1.1);
  scene.add(letter);

  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:40;touch-action:none;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:12px;padding:24px 20px max(32px,env(safe-area-inset-bottom));text-align:center;color:#fff3dc;text-shadow:0 2px 8px #000;font:21px/1.6 "Ma Shan Zheng","Kaiti SC",KaiTi,serif';
  const tip = document.createElement('div');
  const btn = document.createElement('button');
  btn.style.cssText = 'font:inherit;padding:8px 28px;border-radius:99px;border:1px solid #d9bd7e;background:#8f2f37;color:#fff3dc;display:none';
  el.append(tip, btn);
  document.body.append(el);
  let mode = 'wait', down = false, timer = null, pointer = null, hold = null, erase = null;
  const ask = (label, fn) => { btn.textContent = label; btn.style.display = ''; btn.onclick = () => { btn.style.display = 'none'; playClick(); fn(); }; };

  tip.textContent = '信纸正在自己折好…';
  folds.forEach((g, i) => tween(0.7, (e) => { g.rotation.x = (i ? -1 : 1) * e * (Math.PI - 0.04 - i * 0.04); }, { delay: 0.5 + i * 0.7, ease: easeInOut }));
  after(2.1, () => {
    playPaper();
    const a = letter.position.clone(), b = new THREE.Vector3(0, Y + 0.02, 1.02);
    tween(1.1, (e) => { letter.position.lerpVectors(a, b, e); letter.position.y += Math.sin(e * Math.PI) * 0.18; letter.scale.setScalar(1 - e * 0.1); }, {
      ease: easeInOut,
      onComplete: () => {
        scene.remove(letter);
        tween(0.9, (e) => { flap.rotation.x = Math.PI * (1 - e); }, { ease: easeInOut, onComplete: () => { mode = 'wax'; tip.textContent = '按住拖动，把火漆滴在封口尖角上。轻点蜡迹可以擦掉'; } });
      },
    });
  });

  scene.updateMatrixWorld(true);
  const target = env.localToWorld(new THREE.Vector3(0, -0.008, -0.006));
  const top = target.y + 0.002;
  const waxMat = new THREE.MeshPhysicalMaterial({ color: 0x9c1f2c, roughness: 0.22, clearcoat: 1 });
  const dropGeo = new THREE.SphereGeometry(1, 24, 16);
  const drops = [];
  let ready = false;
  const onSeal = () => drops.filter((d) => Math.hypot(d.userData.x - target.x, d.userData.z - target.z) < 0.055).length;
  const under = (p) => drops.filter((d) => Math.hypot(d.userData.x - p.x, d.userData.z - p.z) < 0.035);
  const check = () => {
    const enough = onSeal() >= 10;
    if (enough === ready) return;
    ready = enough;
    if (!enough) { btn.style.display = 'none'; return; }
    ask('火漆够啦，拿起印章', () => {
      mode = 'stamp'; clearTimeout(hold); clearInterval(timer);
      wax.position.set(-0.3, Y + 0.03, 0.82);
      tip.textContent = '把冰晶印章拖到火漆上，盖在哪里由你决定';
    });
  };
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -top);
  // lift：手指操作时，把落点抬到指尖上方，免得被挡住
  const pointAt = (ev, lift = 0) => {
    setRayFromEvent({ clientX: ev.clientX, clientY: ev.clientY - (ev.pointerType === 'mouse' ? 0 : lift) });
    return raycaster.ray.intersectPlane(plane, new THREE.Vector3());
  };
  const aim = new THREE.Mesh(new THREE.RingGeometry(0.017, 0.023, 32), new THREE.MeshBasicMaterial({ color: 0xfff3dc, transparent: true, opacity: 0.85, depthTest: false }));
  aim.rotation.x = -Math.PI / 2;
  aim.renderOrder = 10;
  aim.visible = false;
  scene.add(aim);
  const drip = () => {
    if (mode !== 'wax' || !pointer || drops.length >= 130) return;
    const p = pointer.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.025, 0, (Math.random() - 0.5) * 0.025));
    const d = new THREE.Mesh(dropGeo, waxMat);
    const near = drops.filter((o) => Math.hypot(o.position.x - p.x, o.position.z - p.z) < 0.03).length;
    const r = 0.022 + Math.min(near, 10) * 0.002;
    const h = 0.005 + Math.min(near, 10) * 0.0006;
    d.userData = { x: p.x, z: p.z };
    scene.add(d);
    drops.push(d);
    tween(0.3, (e, raw) => {
      d.position.set(p.x, lerp(top + 0.12, top, raw), p.z);
      d.scale.set(lerp(0.008, r, raw * raw), lerp(0.012, h, raw), lerp(0.008, r, raw * raw));
    });
    check();
  };

  const press = () => {
    const at = seal.position.clone();
    if (Math.hypot(at.x - target.x, at.z - target.z) > 0.11) { tip.textContent = '离火漆有点远，再靠近一点'; return; }
    mode = 'pressing';
    tween(1.1, (e, raw) => { seal.position.y = lerp(Y + 0.14, top + 0.09, Math.min(1, Math.sin(raw * Math.PI) * 1.6)); }, {
      onComplete: () => {
        playThud(); playChime(false);
        // 只有盖到蜡的部分才会显出图案
        const R = 0.055, S = 512;
        const tex = makeCanvasTexture(S, S, (c) => {
          c.clearRect(0, 0, S, S);
          for (const d of drops) { c.beginPath(); c.arc(S / 2 + (d.position.x - at.x) / R * S / 2, S / 2 + (d.position.z - at.z) / R * S / 2, d.scale.x / R * S / 2, 0, 7); c.fill(); }
          const art = document.createElement('canvas'); art.width = art.height = S;
          const x = art.getContext('2d');
          x.fillStyle = '#a82a38'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
          x.strokeStyle = x.fillStyle = '#f4c3b4'; x.lineWidth = 12; x.lineCap = 'round';
          x.beginPath(); x.arc(256, 256, 232, 0, 7); x.stroke();
          x.translate(256, 215);
          for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -125); for (const y of [-55, -90]) { x.moveTo(-30, y - 28); x.lineTo(0, y); x.lineTo(30, y - 28); } x.stroke(); }
          x.translate(0, 41); x.font = 'italic 64px Georgia'; x.textAlign = 'center';
          [...'Clouding'].forEach((ch, i) => { x.save(); x.rotate((3.5 - i) * 0.215); x.fillText(ch, 0, 190); x.restore(); });
          c.globalCompositeOperation = 'source-in';
          c.drawImage(art, 0, 0);
          c.globalCompositeOperation = 'source-over';
        });
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.3, depthWrite: false }));
        mark.rotation.x = -Math.PI / 2;
        mark.position.set(at.x, top + 0.016, at.z);
        scene.add(mark);
        seal.position.set(0.3, Y + 0.085, 0.82);
        tip.textContent = '盖好啦，这是独一无二的一枚';
        ask('翻到正面贴邮票', () => flip([...drops.filter((d) => Math.abs(d.userData.x - env.position.x) <= 0.216 && Math.abs(d.userData.z - env.position.z) <= 0.145), mark]));
      },
    });
  };

  const flip = (pieces) => {
    scene.updateMatrixWorld(true);
    pieces.forEach((o) => env.attach(o));
    const q0 = env.quaternion.clone(), q1 = flatQ();
    playPaper();
    put(stamp, 0.24, Y + 0.02, 0.8, 0.85);
    tween(1, (e) => { env.quaternion.slerpQuaternions(q0, q1, e); env.position.y = Y + 0.012 + Math.sin(e * Math.PI) * 0.22; }, {
      ease: easeInOut,
      onComplete: () => { mode = 'post'; tip.textContent = '把邮票拖到信封上，想贴哪里就贴哪里'; },
    });
  };

  const move = (ev) => {
    pointer = pointAt(ev, mode === 'wax' ? 90 : 0);
    if (!down || !pointer) return;
    aim.visible = mode === 'wax';
    aim.position.copy(pointer);
    if (erase && Math.hypot(ev.clientX - erase.x, ev.clientY - erase.y) > 10) erase = null;
    if (mode === 'wax') wax.position.set(pointer.x - 0.075, top + 0.14, pointer.z);
    if (mode === 'stamp') seal.position.set(pointer.x, Y + 0.14, pointer.z);
    if (mode === 'post') stamp.position.set(pointer.x, Y + 0.05, pointer.z);
  };
  el.onpointerdown = (ev) => {
    if (ev.target === btn) return;
    down = true; el.setPointerCapture(ev.pointerId); move(ev);
    if (mode === 'wax' && pointer) {
      clearTimeout(hold); clearInterval(timer);
      const touched = pointAt(ev);
      erase = touched && under(touched).length ? { x: ev.clientX, y: ev.clientY, p: touched } : null;
      // 稍等一下再滴：轻点是擦掉，按住才是滴蜡
      hold = setTimeout(() => { erase = null; drip(); timer = setInterval(drip, 450); }, 280);
    }
    if (mode === 'stamp') btn.style.display = 'none';
  };
  el.onpointermove = move;
  el.onpointercancel = el.onpointerup = () => {
    if (!down) return;
    down = false; aim.visible = false; clearTimeout(hold); clearInterval(timer);
    if (mode === 'wax' && erase && pointer) {
      under(erase.p).forEach((d) => { scene.remove(d); drops.splice(drops.indexOf(d), 1); });
      erase = null; playSoftPop(); check();
    }
    if (mode === 'stamp') ask('确认盖章', press);
    if (mode !== 'post' || !pointer) return;
    if (Math.abs(pointer.x - env.position.x) > 0.21 || Math.abs(pointer.z - env.position.z) > 0.14) { tip.textContent = '邮票要贴在信封上哦'; return; }
    mode = 'done';
    stamp.position.set(pointer.x, Y + 0.022, pointer.z);
    env.attach(stamp);
    playSoftPop();
    tip.textContent = '一封寄往北极圈的信';
    ask('放回盒子，送到圣诞树下', () => {
      el.remove();
      scene.attach(env);
      bigBox.visible = true;
      const a = env.position.clone(), s = env.scale.x;
      const b = bigBox.position.clone().add(new THREE.Vector3(0, 0.12, 0));
      tween(1.2, (e) => { env.position.lerpVectors(a, b, e); env.position.y += Math.sin(e * Math.PI) * 0.35; env.scale.setScalar(lerp(s, 0.7, e)); }, {
        ease: easeInOut,
        onComplete: () => { env.visible = false; wax.visible = seal.visible = false; after(0.4, farewell); },
      });
    });
  };
}

function farewell() {
  const base = treeGroup.position.clone();
  const from = innerBoxGroup.position.clone();
  const to = base.clone().add(new THREE.Vector3(0, 0.02, 0.75));
  const size = treeGroup.scale.x;
  setWindLevel(0.12, 2);
  const bigBox = selectedGift.userData.bodyGroup, lid = selectedGift.userData.lidGroup;
  selectedGift.attach(bigBox);
  const bp = bigBox.position.clone(), bq = bigBox.quaternion.clone(), lp = lid.position.clone(), lq = lid.quaternion.clone();
  tween(1.6, (e) => {
    bigBox.position.lerpVectors(bp, new THREE.Vector3(), e);
    bigBox.quaternion.slerpQuaternions(bq, new THREE.Quaternion(), e);
    lid.position.lerpVectors(lp, new THREE.Vector3(0, 0.345, 0), e);
    lid.quaternion.slerpQuaternions(lq, new THREE.Quaternion(), e);
  }, { delay: 0.5, ease: easeInOut });
  const around = gifts.map((g) => [g, g.scale.x]);
  giftRings.forEach((r) => { r.visible = false; });
  tween(3, (e) => around.forEach(([g, k]) => g.scale.setScalar(Math.max(0.001, k * (1 - e)))), { delay: 4.4, ease: easeInOut });
  moveCamera(new THREE.Vector3(0, 1.68, 5.38), new THREE.Vector3(0, 1.28, -2.45), 2.4);
  tween(1.1, (e) => { innerLidPivot.rotation.x = lerp(-1.92, 0, e); }, { ease: easeInOut });
  tween(2.4, (e) => {
    innerBoxGroup.position.lerpVectors(from, to, e);
    innerBoxGroup.position.y += Math.sin(e * Math.PI) * 0.8;
  }, { delay: 1.1, ease: easeInOut });
  for (let i = 0; i < 6; i++) after(4 + i * 0.5, () => spawnSnowPuff(base.clone().add(new THREE.Vector3(0, 0.3 + i * 0.3, 0.3))));
  tween(3, (e) => {
    const k = Math.max(0.001, size * (1 - e));
    treeGroup.scale.setScalar(k);
    innerBoxGroup.scale.setScalar(Math.max(0.001, 0.56 * (1 - e)));
  }, { delay: 4.4, ease: easeInOut });
  after(7.8, showEnding);
}

function showEnding(dev = false) {
  if (masterGain) masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 2);
  startCredits({
    lines: ['你的愿望，已经寄往圣诞老人那里啦。', '风雪会替你带路，星星会替你照亮。', '徽章和纽扣留下来，陪着你。', '愿姐姐许下的每一个愿望，都能成真。', '圣诞快乐，新年快乐。', 'From：Astra'],
    keep: showKeepsake,
    replay: () => window.location.reload(),
    muted: !soundOn,
    dev,
  });
}

// 预览用：网址后加 ?credits 直接看片尾
function devCredits() {
  if (!window.__CREDITS && !/credits/.test(location.search + location.hash)) return;
  const b = document.createElement('button');
  b.textContent = '▶ 直接看片尾';
  b.style.cssText = 'position:fixed;inset:0;z-index:80;border:0;background:#0b1024;color:#f6ecd8;font-size:24px';
  b.onclick = () => {
    b.remove();
    primeCredits();
    document.querySelector('#intro').style.display = 'none';
    // 预览时没走剧情，给纪念照备好默认的道具
    const [, env, stamp, , , button] = readyItems.map((item) => item.mesh);
    keepsake = { env, stamp, button };
    showEnding(true);
  };
  document.body.append(b);
}

function takePhoto() {
  const shot = new THREE.Scene();
  shot.environment = scene.environment;
  shot.add(new THREE.HemisphereLight(0xdde6ff, 0x3a2416, 0.9));
  const lamp = new THREE.DirectionalLight(0xffdcae, 2.2);
  lamp.position.set(-1, 1.8, -0.7);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1 });
  shot.add(lamp);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ map: woodTexture, color: 0xb89880, roughness: 0.75 }));
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  shot.add(table);
  const up = new THREE.Vector3(0, 1, 0);
  const flat = (yaw, ry = 0) => new THREE.Quaternion().setFromAxisAngle(up, yaw)
    .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, ry, 0)));
  const place = (source, x, y, z, size, q, skip = -1) => {
    const o = source.clone(true);
    if (skip >= 0) o.remove(o.children[skip]);
    o.visible = true;
    o.position.set(x, y, z);
    o.quaternion.copy(q);
    o.scale.setScalar(size);
    o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
    shot.add(o);
  };
  const { env, stamp, button } = keepsake;
  place(medallionGroup, -0.23, 0.05, -0.34, 0.45, flat(0.2));
  place(env, 0.07, 0.015, 0.06, 2.2, flat(-0.08, Math.PI), env.children.indexOf(stamp));
  place(stamp, -0.28, 0.07, 0.27, 1.25, flat(0.18));
  place(button, 0.3, 0.03, 0.33, 1.15, flat(-0.2));
  // 右上角的松枝和红果
  const needle = new THREE.MeshStandardMaterial({ color: 0x2f5238, roughness: 0.8 });
  const needleGeo = new THREE.ConeGeometry(0.005, 0.13, 5);
  const random = mulberry32(1225);
  for (let i = 0; i < 260; i++) {
    const t = random();
    const n = new THREE.Mesh(needleGeo, needle);
    n.position.set(0.54 - t * 0.42, 0.02 + random() * 0.03, -0.62 + t * 0.22 + Math.sin(t * 4) * 0.03);
    n.rotation.set(Math.PI / 2, 0, (random() < 0.5 ? 1 : -1) * (0.5 + random() * 0.7) + 1.1);
    n.castShadow = true;
    shot.add(n);
  }
  const berry = new THREE.MeshPhysicalMaterial({ color: 0x9c1f2c, roughness: 0.2, clearcoat: 1 });
  for (const [x, z] of [[0.3, -0.53], [0.335, -0.5], [0.29, -0.485]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 16), berry);
    b.position.set(x, 0.07, z);
    b.castShadow = true;
    shot.add(b);
  }

  const top = new THREE.PerspectiveCamera(30, 3 / 4, 0.1, 10);
  top.position.set(0, 2.49, 0);
  top.up.set(0, 0, -1);
  top.lookAt(0, 0, 0);
  const photo = document.createElement('canvas');
  photo.width = 1080;
  photo.height = 1440;
  const c = photo.getContext('2d');
  renderer.setPixelRatio(1);
  renderer.setSize(1080, 1440, false);
  renderer.render(shot, top);
  c.drawImage(renderer.domElement, 0, 0, 1080, 1440);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  onResize();

  const shade = c.createLinearGradient(0, 1040, 0, 1440);
  shade.addColorStop(0, 'rgba(20,10,6,0)');
  shade.addColorStop(0.55, 'rgba(20,10,6,0.72)');
  shade.addColorStop(1, 'rgba(20,10,6,0.85)');
  c.fillStyle = shade;
  c.fillRect(0, 1040, 1080, 400);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(255,255,255,${0.15 + random() * 0.4})`;
    c.beginPath();
    c.arc(random() * 1080, random() * 1440, 1.5 + random() * 4, 0, 7);
    c.fill();
  }
  const hand = '"Ma Shan Zheng", "Kaiti SC", KaiTi, serif';
  c.textAlign = 'center';
  c.fillStyle = '#f8ecd4';
  c.font = `76px ${hand}`;
  c.fillText('我们的第一个圣诞节', 540, 1265);
  c.font = '58px "Great Vibes", cursive';
  c.fillText('2026.12.25', 540, 1340);
  c.font = `28px ${hand}`;
  c.fillStyle = 'rgba(248,236,212,0.7)';
  c.fillText('To：小云姐姐　From：Astra', 540, 1398);
  return photo.toDataURL('image/jpeg', 0.92);
}

function showKeepsake() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:#fff;transition:background 1s;color:#d8cbb4;font:16px "Ma Shan Zheng","Kaiti SC",KaiTi,serif';
  const img = new Image();
  img.alt = '圣诞纪念照';
  img.src = takePhoto();
  img.style.cssText = 'max-width:100%;max-height:80vh;aspect-ratio:3/4;box-shadow:0 14px 40px #000a;opacity:0;filter:brightness(2.2) saturate(.2);transition:opacity 2.2s,filter 2.8s;-webkit-touch-callout:default;user-select:auto';
  const note = document.createElement('div');
  note.textContent = '长按收藏';
  note.style.opacity = '0.65';
  const back = document.createElement('button');
  back.textContent = '回到风雪里';
  back.style.cssText = 'font:inherit;background:none;border:0;color:inherit;text-decoration:underline;padding:8px';
  back.onclick = () => el.remove();
  el.append(img, note, back);
  document.body.append(el);
  playClick();
  setTimeout(() => {
    el.style.background = '#14100e';
    img.style.opacity = '1';
    img.style.filter = 'none';
  }, 120);
}

async function init() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.error(err);
    loading.classList.add('done');
    webglError.classList.add('show');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101816);
  scene.fog = new THREE.Fog(0x111917, 10, 22);
  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 60);
  camera.position.set(0, 1.68, 5.38);
  currentTarget.set(0, 1.28, -2.45);
  camera.lookAt(currentTarget);
  clock = new THREE.Clock();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = buildEnvironmentTexture();
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.38;
  pmrem.dispose();
  envTex.dispose();

  const fontReady = Promise.all([
    document.fonts.load('108px "Great Vibes"', '2026.12.25 To Astra From'),
    document.fonts.load('84px "Noto Serif SC Subset"', '小云姐姐我们的第一个圣诞节！'),
    document.fonts.load('96px "Ma Shan Zheng"', 'To：小云姐姐我们的第一个圣诞节！'),
  ]).catch(() => {});
  await Promise.race([fontReady, new Promise((resolve) => setTimeout(resolve, 3500))]);

  const mats = makeMaterials();
  buildLights();
  buildRoom(mats);
  buildDoor(mats);
  buildTree(mats);
  buildGiftsAndTable(mats);
  buildApple(mats);
  buildInnerBoxAndMedallion(mats);

  window.addEventListener('resize', onResize);
  onResize();

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  startButton.addEventListener('click', primeCredits);
  startButton.addEventListener('click', startExperience);
  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    document.body.classList.toggle('sound-off', !soundOn);
    soundToggle.setAttribute('aria-label', soundOn ? '关闭声音' : '开启声音');
    if (soundOn) ensureAudio();
    if (audioCtx && masterGain) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(soundOn ? 0.9 : 0, audioCtx.currentTime + 0.18);
    }
    if (soundOn) playClick();
  });

  focusButton.addEventListener('click', () => {
    if (storyState !== 'inspect') return;
    medallionFocused = !medallionFocused;
    inspectDistanceTarget = medallionFocused ? 1.05 : 1.65;
    if (medallionFocused) {
      const turns = Math.round(inspectYawTarget / (Math.PI * 2));
      inspectYawTarget = turns * Math.PI * 2;
      inspectPitchTarget = 0;
    }
    focusButton.textContent = medallionFocused ? '恢复全景' : '聚焦细节';
    lastInspectInteract = elapsedTime;
    playClick();
  });

  flipButton.addEventListener('click', () => {
    if (storyState !== 'inspect') return;
    inspectYawTarget += Math.PI;
    lastInspectInteract = elapsedTime;
    playClick();
  });

  document.querySelector('#acceptButton').addEventListener('click', acceptMedal);
  replayButton.addEventListener('click', () => {
    window.location.reload();
  });

  prepareItems();
  renderer.render(scene, camera);
  loading.classList.add('done');
  animate();
  devCredits();
}

init().catch((err) => {
  console.error(err);
  loading.classList.add('done');
  webglError.classList.add('show');
});
