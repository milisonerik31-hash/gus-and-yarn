// ── Scale scene ───────────────────────────────────────────────────
const scene = document.querySelector('.scene');
const SCENE_W = 2607;
const SCENE_H = 1733;

function scaleScene() {
  const scale = Math.max(window.innerWidth / SCENE_W, window.innerHeight / SCENE_H);
  scene.style.transform = `translateX(-50%) scale(${scale})`;
}
scaleScene();
window.addEventListener('resize', scaleScene);

// ── Layer selection ───────────────────────────────────────────────
const clouds         = document.querySelectorAll('.cloud');
const nonCloudLayers = [...document.querySelectorAll('.layer:not(.cloud)')];

const mountainLayers = nonCloudLayers.filter(el => el.getAttribute('src').includes('MOUNTAIN'));
const fogLayers      = nonCloudLayers.filter(el => el.getAttribute('src').includes('FOG'));
const gusLayer       = nonCloudLayers.find(el => el.getAttribute('src').includes('GUS'));
const landLayer      = nonCloudLayers.find(el => el.getAttribute('src').includes('24'));

// ── Gus frame animation ──────────────────────────────────────────
const GUS_FPS      = 24;
const GUS_FRAME_MS = 1000 / GUS_FPS;
const gusFrames    = [];
for (let i = 0; i <= 60; i++) {
  const img = new Image();
  img.src = `fimga/cheracter_animation_v1/cheracter_animation_v1_${String(i).padStart(5, '0')}.png`;
  gusFrames.push(img);
}
let gusFrameIndex    = 0;
let gusLastFrameTime = 0;

function updateGusFrame(time) {
  if (!gusLayer || gusFrames.length === 0) return;
  if (time - gusLastFrameTime >= GUS_FRAME_MS) {
    gusFrameIndex = (gusFrameIndex + 1) % gusFrames.length;
    gusLayer.src = gusFrames[gusFrameIndex].src;
    gusLastFrameTime = time;
  }
}

// ── Mouse tracking ────────────────────────────────────────────────
let mouseX = 0, mouseY = 0;

document.addEventListener('mousemove', (e) => {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  mouseX = (e.clientX - cx) / cx;
  mouseY = (e.clientY - cy) / cy;
});

// ── Easing ────────────────────────────────────────────────────────
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }

// ── Intro constants ───────────────────────────────────────────────
const CLOUD_INTRO_DURATION   = 2000;
const MOUNTAIN_INTRO_DELAY   = 800;
const MOUNTAIN_EACH_DURATION = 500;  // длительность появления одной горы
const MOUNTAIN_STAGGER_MS    = 280;  // задержка между горами

let pageStart     = null;
let introComplete = false;

// Прячем облака и горы до intro
clouds.forEach(c => { c.style.opacity = 0; });
mountainLayers.forEach(m => { m.style.opacity = 0; });

// ── Intro ─────────────────────────────────────────────────────────
function playIntro(time) {
  if (!pageStart) pageStart = time;
  const elapsed = time - pageStart;

  // Облака — летят с боков
  const cloudP = Math.min(elapsed / CLOUD_INTRO_DURATION, 1);
  const cloudE = easeOutCubic(cloudP);

  [...clouds].forEach((cloud, i) => {
    const dir = i % 2 === 0 ? -1 : 1;
    cloud.style.transform = `translateX(${(1 - cloudE) * 180 * dir}px)`;
    cloud.style.opacity = cloudE;
  });

  // Горы — одна за одной, от ближней к дальней
  mountainLayers.forEach((el, i) => {
    const delay = MOUNTAIN_INTRO_DELAY + (mountainLayers.length - 1 - i) * MOUNTAIN_STAGGER_MS;
    const p = Math.min(Math.max((elapsed - delay) / MOUNTAIN_EACH_DURATION, 0), 1);
    const e = easeOutQuart(p);
    const depth = i / (mountainLayers.length - 1);
    el.style.opacity   = e;
    el.style.transform = `translateY(${(1 - e) * (250 + depth * 200)}px)`;
  });

  updateGusFrame(time);

  const lastMountainEnd = MOUNTAIN_INTRO_DELAY + (mountainLayers.length - 1) * MOUNTAIN_STAGGER_MS + MOUNTAIN_EACH_DURATION;
  const introRunning = cloudP < 1 || elapsed < lastMountainEnd;

  if (introRunning) {
    requestAnimationFrame(playIntro);
  } else {
    mountainLayers.forEach(el => { el.style.transform = ''; el.style.opacity = ''; });
    introComplete = true;
    requestAnimationFrame(animate);
  }
}

// ── Main parallax loop ────────────────────────────────────────────
let animateStart = null;
const BLEND_DURATION = 1200; // плавное нарастание амплитуды после intro

function animate(time) {
  if (!animateStart) animateStart = time;
  const t      = time - animateStart;
  const blend  = easeOutCubic(Math.min(t / BLEND_DURATION, 1));

  // Облака — каждое плывёт независимо, амплитуда нарастает от 0
  [...clouds].forEach((cloud, i) => {
    const isNear = i % 2 !== 0;
    const speedX = 0.000065 + i * 0.000006;
    const speedY = speedX * 0.7 + i * 0.000003;
    const ampX   = (20 + (i % 3) * 10) * blend;
    const ampY   = (5  + (i % 2) * 4)  * blend;
    const mfX    = isNear ? 14 : 6;
    const mfY    = isNear ? 8  : 4;

    const autoX = Math.sin(t * speedX) * ampX;
    const autoY = Math.sin(t * speedY) * ampY;

    cloud.style.opacity   = 1;
    cloud.style.transform = `translate(${mouseX * mfX + autoX}px, ${mouseY * mfY + autoY}px)`;
  });

  updateGusFrame(time);

  requestAnimationFrame(animate);
}

// ── Scroll ────────────────────────────────────────────────────────

// ── Start ─────────────────────────────────────────────────────────
requestAnimationFrame(playIntro);
