import { hands } from './src/hands.js';
import { player } from './src/music.js';
import * as THREE from './vendor/three.module.min.js';
import { constellation, vertex } from './src/particles.js';
import { dust, atmosphere, glassBall, jewelry } from './src/light.js';
import { studio } from './src/studio.js';
import { effects } from './src/effects.js';
import {
  Spring,
  TAU,
  clamp,
  lerp,
  smoothstep,
  smootherstep,
  easeOutQuint,
  easeOutExpo,
  easeInOutPower,
} from './src/math.js';
import {
  config,
  THEMES,
  TRACKS,
  DEFAULT_CONFIG,
  DEFAULT_CUSTOM_COLORS,
  normalizeHex,
  getActiveTheme,
  persistConfig,
  buildShareUrl,
  SHAPE_TO_CODE,
} from './src/config.js';
import {
  PARTICLE_VERT,
  PARTICLE_FRAG,
  PLANET_VERT,
  PLANET_FRAG,
  RING_VERT,
  RING_FRAG,
} from './src/shaders.js';
// ==================== DOM 引用 ====================
const canvas = document.getElementById('scene');
const bgmHint = document.getElementById('bgm-hint');
const codePanel = document.getElementById('code-panel');
const codeLinesEl = document.getElementById('code-lines');
const greetingTitleEl = document.getElementById('greeting-title');
const greetingToEl = document.getElementById('greeting-to');
const greetingBodyEl = document.getElementById('greeting-body');

const btnReplay = document.getElementById('btn-replay');
const btnCamera = document.getElementById('btn-camera');
const cameraLabel = document.getElementById('camera-label');
const btnMusic = document.getElementById('btn-music');
const musicLabel = document.getElementById('music-label');
const btnSettings = document.getElementById('btn-settings');

const cameraPip = document.getElementById('camera-pip');
const camVideo = document.getElementById('cam-video');
const camOverlay = document.getElementById('cam-overlay');
const camOverlayCtx = camOverlay.getContext('2d');
const gestureStatusEl = document.getElementById('gesture-status');

const settingsBackdrop = document.getElementById('settings-backdrop');
const settingsSheet = document.getElementById('settings-sheet');
const btnCloseSheet = document.getElementById('btn-close-sheet');
const themeSegment = document.getElementById('theme-segment');
const themeThumb = document.getElementById('theme-thumb');
const colorPrimary = document.getElementById('color-primary');
const colorSecondary = document.getElementById('color-secondary');
const colorHighlight = document.getElementById('color-highlight');
const wellPrimary = document.getElementById('well-primary');
const wellSecondary = document.getElementById('well-secondary');
const wellHighlight = document.getElementById('well-highlight');
const hexPrimary = document.getElementById('hex-primary');
const hexSecondary = document.getElementById('hex-secondary');
const hexHighlight = document.getElementById('hex-highlight');
const musicSegment = document.getElementById('music-segment');
const musicThumb = document.getElementById('music-thumb');
const topperSegment = document.getElementById('topper-segment');
const topperThumb = document.getElementById('topper-thumb');
const inputBloom = document.getElementById('input-bloom');
const bloomValueEl = document.getElementById('bloom-value');
const toggleAutoplayBtn = document.getElementById('toggle-autoplay');
const toggleCodeBtn = document.getElementById('toggle-code');
const inputTitle = document.getElementById('input-title');
const inputTo = document.getElementById('input-to');
const inputBody = document.getElementById('input-body');
const btnCopyLink = document.getElementById('btn-copy-link');
const btnApply = document.getElementById('btn-apply');
const toastEl = document.getElementById('toast');
const bgmAudio = document.getElementById('bgm-audio');

function syncPaletteUI() {
  const th = getActiveTheme(config.theme);
  const c0 =
    config.theme === 'custom'
      ? normalizeHex(config.colors && config.colors[0], DEFAULT_CUSTOM_COLORS[0])
      : th.mid;
  const c1 =
    config.theme === 'custom'
      ? normalizeHex(config.colors && config.colors[1], DEFAULT_CUSTOM_COLORS[1])
      : th.deep;
  const c2 =
    config.theme === 'custom'
      ? normalizeHex(config.colors && config.colors[2], DEFAULT_CUSTOM_COLORS[2])
      : th.ornB;

  if (colorPrimary) colorPrimary.value = c0;
  if (colorSecondary) colorSecondary.value = c1;
  if (colorHighlight) colorHighlight.value = c2;
  if (wellPrimary) wellPrimary.style.background = c0;
  if (wellSecondary) wellSecondary.style.background = c1;
  if (wellHighlight) wellHighlight.style.background = c2;
  if (hexPrimary) hexPrimary.textContent = c0.toUpperCase();
  if (hexSecondary) hexSecondary.textContent = c1.toUpperCase();
  if (hexHighlight) hexHighlight.textContent = c2.toUpperCase();
}

// 液态玻璃动态高光跟随
document.querySelectorAll('.liquid-glass').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
  });
});

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

// ==================== Three.js 场景、相机与 GPU 双通道辉光管线 ====================
// 根据帧间隔和视口选择画质
const $ = (id) => document.getElementById(id);
const levels = [12000, 30000, 60000, 100000];
let quality = innerWidth < 720 ? 0 : 1,
  autoQuality = true,
  slow = 0,
  fast = 0;
let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, [1, 1.4, 1.75, 2][quality]);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.setPixelRatio(dpr);
renderer.setSize(width, height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, width / height, 1, 6500);
camera.position.set(0, 95, 2100);

function makeRT(w, h) {
  return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });
}

let sceneRT = makeRT(Math.floor(width * dpr), Math.floor(height * dpr));
let bloomRT1 = makeRT(
  Math.floor(width * (quality ? 0.28 : 0.18)),
  Math.floor(height * (quality ? 0.28 : 0.18)),
);
let bloomRT2 = makeRT(
  Math.floor(width * (quality ? 0.28 : 0.18)),
  Math.floor(height * (quality ? 0.28 : 0.18)),
);

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postQuadGeo = new THREE.PlaneGeometry(2, 2);

const thresholdMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uThreshold: { value: 0.34 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uThreshold;
    varying vec2 vUv;
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      float lum = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
      float soft = smoothstep(uThreshold, uThreshold + 0.34, lum);
      gl_FragColor = vec4(col.rgb * soft, 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
});

const blurMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uDirection: { value: new THREE.Vector2(1, 0) },
    uResolution: { value: new THREE.Vector2(bloomRT1.width, bloomRT1.height) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uDirection;
    uniform vec2 uResolution;
    varying vec2 vUv;
    void main() {
      vec2 off1 = vec2(1.3846153846) * uDirection / uResolution;
      vec2 off2 = vec2(3.2307692308) * uDirection / uResolution;
      vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
      c += texture2D(tDiffuse, vUv + off1).rgb * 0.3162162162;
      c += texture2D(tDiffuse, vUv - off1).rgb * 0.3162162162;
      c += texture2D(tDiffuse, vUv + off2).rgb * 0.0702702703;
      c += texture2D(tDiffuse, vUv - off2).rgb * 0.0702702703;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
});

const compositeMat = new THREE.ShaderMaterial({
  uniforms: {
    tScene: { value: null },
    tBloom: { value: null },
    uBloomStrength: { value: 0.56 },
    uExposure: { value: 1.24 },
    uGamma: { value: 1.18 },
    uDust: { value: dust() },
    uSkyTint: { value: new THREE.Color() },
    uSkyTime: { value: 0 },
    uFloor: { value: 0 },
    uBgCenter: { value: new THREE.Color('#1b0718') },
    uBgEdge: { value: new THREE.Color('#040107') },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tScene;
    uniform sampler2D tBloom;
    uniform float uBloomStrength;
    uniform float uExposure;
    uniform float uGamma;
    uniform sampler2D uDust;
    uniform float uSkyTime,uFloor;
    uniform vec3 uSkyTint;
    uniform vec3 uBgCenter;
    uniform vec3 uBgEdge;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - vec2(0.5, 0.48);
      float rad = clamp(length(d) * 1.42, 0.0, 1.0);
      vec3 bg = mix(uBgCenter, uBgEdge, pow(rad, 1.22)) * 1.12;
      ${atmosphere}
      vec3 base = texture2D(tScene, vUv).rgb;
      vec3 bloom = texture2D(tBloom, vUv).rgb;
      vec3 col = bg + base * uExposure + bloom * uBloomStrength;
      // 柔和曝光肩部映射 + 感知伽马提亮，避免电脑端偏暗且不损失深空对比度
      col = vec3(1.0) - exp(-col * 1.16);
      col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / uGamma));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
});

const postQuad = new THREE.Mesh(postQuadGeo, compositeMat);
postScene.add(postQuad);

// ==================== 弹簧相机、全端触控、PC 沉浸式锁定鼠标视差、手机陀螺仪与马达震动 ====================
const yawSpring = new Spring(0, 96, 18, 1);
const pitchSpring = new Spring(0.11, 125, 20, 1);
const zoomSpring = new Spring(1, 135, 21, 1);
const topperMorphSpring = new Spring(config.topper === 'star' ? 1 : 0, 86, 16, 1);
const heartShapeSpring = new Spring(config.shape === 'heart' ? 1 : 0, 54, 13, 1);
const starShapeSpring = new Spring(config.shape === 'star' ? 1 : 0, 54, 13, 1);
const bloomSpring = new Spring(config.bloom / 100, 160, 24, 1);
const gesturePulseSpring = new Spring(0, 120, 15, 1);
const parallaxXSpring = new Spring(0, 92, 18, 1);
const parallaxYSpring = new Spring(0, 92, 18, 1);

const isDesktopFinePointer = Boolean(
  window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches,
);
let immersiveIntroActive = false;
let isUsingGyro = false;
let isPointerLocked = false;
let lockedParallaxX = 0;
let lockedParallaxY = 0;

function tryRequestPointerLock() {
  if (!immersiveIntroActive || !isDesktopFinePointer || sheetOpen) return;
  if (!canvas.requestPointerLock || document.pointerLockElement === canvas) return;
  try {
    const res = canvas.requestPointerLock();
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch (_) {}
}

function releasePointerLock() {
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    try {
      const res = document.exitPointerLock();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch (_) {}
  }
}

document.addEventListener('pointerlockchange', () => {
  isPointerLocked = document.pointerLockElement === canvas;
  if (!isPointerLocked && immersiveIntroActive) {
    lockedParallaxX = parallaxXSpring.value;
    lockedParallaxY = parallaxYSpring.value;
  }
});

function setImmersiveIntro(active) {
  const next = Boolean(active && isDesktopFinePointer && document.fullscreenElement);
  if (immersiveIntroActive === next) return;
  immersiveIntroActive = next;
  document.body.classList.toggle('immersive-intro', next);
  if (next) {
    lockedParallaxX = 0;
    lockedParallaxY = 0;
    tryRequestPointerLock();
  } else {
    releasePointerLock();
  }
}

// PC 端开场锁定鼠标后用相对增量驱动视差，未锁定时平滑兼容绝对光标坐标（无任何额外界面提示）
window.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse') return;
    isUsingGyro = false;
    if (isPointerLocked) {
      lockedParallaxX = clamp(lockedParallaxX + (e.movementX || 0) * 0.0026, -1, 1);
      lockedParallaxY = clamp(lockedParallaxY - (e.movementY || 0) * 0.0026, -1, 1);
      parallaxXSpring.set(lockedParallaxX);
      parallaxYSpring.set(lockedParallaxY);
    } else {
      const nx = clamp((e.clientX / Math.max(1, width)) * 2 - 1, -1, 1);
      const ny = clamp((e.clientY / Math.max(1, height)) * 2 - 1, -1, 1);
      parallaxXSpring.set(nx);
      parallaxYSpring.set(-ny);
    }
  },
  { passive: true },
);

window.addEventListener('mouseleave', () => {
  if (!isDesktopFinePointer) return;
  parallaxXSpring.set(0);
  parallaxYSpring.set(0);
});

// 手机端增强陀螺仪视差（支持横竖屏方向，自动锁定当前握持姿态为零点，保持可控且清晰的空间位移）
let gyroListening = false;
let gyroBaseX = null;
let gyroBaseY = null;

function handleDeviceOrientation(e) {
  if (e.gamma === null || e.beta === null) return;
  isUsingGyro = true;

  const orientAngle =
    window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number'
      ? window.screen.orientation.angle
      : typeof window.orientation === 'number'
        ? window.orientation
        : 0;

  let rawX = e.gamma;
  let rawY = e.beta;
  if (orientAngle === 90) {
    rawX = e.beta;
    rawY = -e.gamma;
  } else if (orientAngle === -90 || orientAngle === 270) {
    rawX = -e.beta;
    rawY = e.gamma;
  } else if (orientAngle === 180) {
    rawX = -e.gamma;
    rawY = -e.beta;
  }

  if (gyroBaseX === null || gyroBaseY === null) {
    gyroBaseX = rawX;
    gyroBaseY = rawY;
  }

  const diffX = rawX - gyroBaseX;
  const diffY = rawY - gyroBaseY;
  // 仅在微幅静止范围内极慢校准零点，倾斜观看时不自动回弹归中
  if (Math.abs(diffX) < 6) gyroBaseX = lerp(gyroBaseX, rawX, 0.0012);
  if (Math.abs(diffY) < 6) gyroBaseY = lerp(gyroBaseY, rawY, 0.0012);

  const nx = clamp(diffX / 16, -1, 1);
  const ny = clamp(diffY / 15, -1, 1);
  parallaxXSpring.set(nx);
  parallaxYSpring.set(-ny);
}

function initMobileGyroscope() {
  if (isDesktopFinePointer || typeof window.DeviceOrientationEvent === 'undefined') return;
  const bindGyro = () => {
    if (gyroListening) return;
    gyroListening = true;
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
  };
  if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
    const unlockGyro = () => {
      window.removeEventListener('touchstart', unlockGyro, true);
      window.removeEventListener('pointerdown', unlockGyro, true);
      window.removeEventListener('click', unlockGyro, true);
      window.DeviceOrientationEvent.requestPermission()
        .then((res) => {
          if (res === 'granted') bindGyro();
        })
        .catch(() => {});
    };
    window.addEventListener('touchstart', unlockGyro, { capture: true, passive: true });
    window.addEventListener('pointerdown', unlockGyro, { capture: true, passive: true });
    window.addEventListener('click', unlockGyro, { capture: true, passive: true });
  } else {
    bindGyro();
  }
}
initMobileGyroscope();

// 安卓/移动端马达震动引擎：首次轻触即激活权限管线，适配真实马达起振时长；无音乐时成树期绝不震动
const supportsVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
let hapticUnlocked = false;
let lastFlightHapticTime = -1;
let shatterHapticFired = false;
let lastBeatHapticTime = -1;
let prevBassForHaptic = 0;
let rollingBassAvg = 0.22;

function unlockHapticOnGesture() {
  if (!supportsVibrate || hapticUnlocked) return;
  hapticUnlocked = true;
  try {
    navigator.vibrate(14);
  } catch (_) {}
  window.removeEventListener('touchstart', unlockHapticOnGesture, true);
  window.removeEventListener('pointerdown', unlockHapticOnGesture, true);
  window.removeEventListener('click', unlockHapticOnGesture, true);
}

if (supportsVibrate) {
  window.addEventListener('touchstart', unlockHapticOnGesture, { capture: true, passive: true });
  window.addEventListener('pointerdown', unlockHapticOnGesture, { capture: true, passive: true });
  window.addEventListener('click', unlockHapticOnGesture, { capture: true, passive: true });
}

function triggerHaptic(pattern) {
  if (!supportsVibrate || document.hidden) return;
  if (!hapticUnlocked && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate(pattern);
  } catch (_) {}
}

function stopHaptic() {
  if (!supportsVibrate) return;
  try {
    navigator.vibrate(0);
  } catch (_) {}
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopHaptic();
  } else {
    lastFrameTime = performance.now();
  }
});

const activePointers = new Map();
let prevPinchDist = null;
let lastPointerX = 0;
let lastPointerY = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (immersiveIntroActive && e.pointerType === 'mouse') {
    tryRequestPointerLock();
    return;
  }
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  if (activePointers.size === 1) {
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    prevPinchDist = null;
  } else if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    yawSpring.target += dx * 0.008;
    pitchSpring.target = clamp(pitchSpring.target + dy * 0.0045, -0.22, 0.52);
  } else if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (prevPinchDist) {
      const delta = (dist - prevPinchDist) * 0.0032;
      zoomSpring.target = clamp(zoomSpring.target + delta, 0.65, 1.65);
    }
    prevPinchDist = dist;
  }
});

function releasePointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) prevPinchDist = null;
  if (activePointers.size === 1) {
    const remaining = [...activePointers.values()][0];
    lastPointerX = remaining.x;
    lastPointerY = remaining.y;
  }
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoomSpring.target = clamp(zoomSpring.target - e.deltaY * 0.00075, 0.65, 1.65);
  },
  { passive: false },
);

// 统一跨端取景比例：确保手机竖屏与电脑横屏看到完全一致的构图比例与粒子观感
let aspectDistScale = 1.0;
let pointSizeCompensation = 1.0;

function updateViewportMetrics() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, [1, 1.4, 1.75, 2][quality]);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  const aspect = width / Math.max(1, height);
  aspectDistScale =
    aspect < 1.0 ? clamp(0.86 / Math.max(aspect, 0.36), 1.15, 2.38) : clamp(1.48 / aspect, 1, 1.48);
  // 按视口高度与距离比例做粒子尺寸补偿，保证手机端与电脑端粒子同样饱满密实
  pointSizeCompensation = clamp((height / 860) * Math.pow(aspectDistScale, 0.78), 0.92, 1.48);

  sceneRT.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
  const bw = Math.max(128, Math.floor(width * (quality ? 0.28 : 0.18)));
  const bh = Math.max(128, Math.floor(height * (quality ? 0.28 : 0.18)));
  bloomRT1.setSize(bw, bh);
  bloomRT2.setSize(bw, bh);
  blurMat.uniforms.uResolution.value.set(bw, bh);
}

function createRadialTexture(innerHex, outerHex, size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const h = size / 2;
  const grad = g.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.32, outerHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const softHaloTex = createRadialTexture('rgba(255,255,255,0.95)', 'rgba(255,255,255,0.24)', 128);
const nebulaTex = createRadialTexture('rgba(255,255,255,0.36)', 'rgba(255,255,255,0.09)', 128);

// ==================== 1. 宇宙银河背景层 + 6 颗主题同色系星环星球 ====================
const cosmicGroup = new THREE.Group();
scene.add(cosmicGroup);

const GALAXY_BG_COUNT = 4800;
const galBgPositions = new Float32Array(GALAXY_BG_COUNT * 3);
const galBgColors = new Float32Array(GALAXY_BG_COUNT * 3);
const galBgSizes = new Float32Array(GALAXY_BG_COUNT);
const galBgPhases = new Float32Array(GALAXY_BG_COUNT);
const galBgAlphas = new Float32Array(GALAXY_BG_COUNT);
const galBgKinds = new Float32Array(GALAXY_BG_COUNT);
const galBgRoles = new Uint8Array(GALAXY_BG_COUNT);

for (let i = 0; i < GALAXY_BG_COUNT; i++) {
  if (i < GALAXY_BG_COUNT * 0.68) {
    const arm = i % 3;
    const u = Math.random();
    const z = lerp(-750, 2350, u);
    const radius = 110 + Math.pow(Math.random(), 0.64) * 980;
    const ang = (arm * TAU) / 3 + u * 6.4 + (Math.random() - 0.5) * 1.1;
    galBgPositions[i * 3] = Math.cos(ang) * radius;
    galBgPositions[i * 3 + 1] = Math.sin(ang) * radius * 0.62 + (Math.random() - 0.5) * 140;
    galBgPositions[i * 3 + 2] = z;
    galBgRoles[i] = Math.random() < 0.35 ? 0 : Math.random() < 0.72 ? 1 : 2;
    galBgSizes[i] = 2.6 + Math.random() * 5.2;
    galBgAlphas[i] = 0.26 + Math.random() * 0.56;
    galBgKinds[i] = Math.random() < 0.08 ? 2 : Math.random() < 0.25 ? 1 : 0;
  } else {
    const theta = Math.random() * TAU;
    const phi = Math.acos(2 * Math.random() - 1);
    const rad = 1350 + Math.random() * 1900;
    galBgPositions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    galBgPositions[i * 3 + 1] = rad * Math.cos(phi);
    galBgPositions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta) + 450;
    galBgRoles[i] = Math.random() < 0.65 ? 0 : 1;
    galBgSizes[i] = 1.9 + Math.random() * 3.6;
    galBgAlphas[i] = 0.24 + Math.random() * 0.54;
    galBgKinds[i] = Math.random() < 0.06 ? 2 : 0;
  }
  galBgPhases[i] = Math.random() * TAU;
}

const galBgGeo = new THREE.BufferGeometry();
galBgGeo.setAttribute('position', new THREE.BufferAttribute(galBgPositions, 3));
galBgGeo.setAttribute('color', new THREE.BufferAttribute(galBgColors, 3));
galBgGeo.setAttribute('aSize', new THREE.BufferAttribute(galBgSizes, 1));
galBgGeo.setAttribute('aPhase', new THREE.BufferAttribute(galBgPhases, 1));
galBgGeo.setAttribute('aAlpha', new THREE.BufferAttribute(galBgAlphas, 1));
galBgGeo.setAttribute('aKind', new THREE.BufferAttribute(galBgKinds, 1));

const galBgMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: 1.0 },
    uBeat: { value: 0 },
    uOpacity: { value: 0.94 },
  },
  vertexShader: PARTICLE_VERT,
  fragmentShader: PARTICLE_FRAG,
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const galBgPoints = new THREE.Points(galBgGeo, galBgMat);
cosmicGroup.add(galBgPoints);

const nebulaSprites = [];
const NEBULA_SPECS = [
  [-340, 150, 1580, 740, 0],
  [360, -110, 1220, 780, 1],
  [-290, -130, 820, 680, 0],
  [320, 160, 480, 720, 1],
  [0, 30, -320, 920, 0],
  [-420, 100, -240, 760, 1],
  [440, -80, -260, 740, 0],
  [0, -210, 640, 660, 1],
];
for (const [nx, ny, nz, sc, idx] of NEBULA_SPECS) {
  const mat = new THREE.SpriteMaterial({
    map: nebulaTex,
    color: new THREE.Color('#c42d82'),
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(nx, ny, nz);
  sp.scale.set(sc, sc * 0.74, 1);
  sp.userData.nebulaIdx = idx;
  cosmicGroup.add(sp);
  nebulaSprites.push(sp);
}

// 广角超空间跃迁光痕（520 条放射状高速星轨）
const WARP_COUNT = 520;
const warpPositions = new Float32Array(WARP_COUNT * 6);
const warpSeeds = Array.from({ length: WARP_COUNT }, () => {
  const ang = Math.random() * TAU;
  const rad = 105 + Math.pow(Math.random(), 0.72) * 680;
  return {
    x: Math.cos(ang) * rad,
    y: Math.sin(ang) * rad * 0.78,
    z: Math.random() * 2200 - 250,
    len: 48 + Math.random() * 140,
    spd: 0.8 + Math.random() * 0.9,
  };
});
const warpGeo = new THREE.BufferGeometry();
warpGeo.setAttribute('position', new THREE.BufferAttribute(warpPositions, 3));
const warpMat = new THREE.LineBasicMaterial({
  color: new THREE.Color('#ffd8ee'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const warpLines = new THREE.LineSegments(warpGeo, warpMat);
cosmicGroup.add(warpLines);

// 3 颗广角掠过配角星球（制造高速穿越纵深）+ 1 颗居中唯一主星环星球（缓停特写 -> 化粉展开成银河）
const planetRecords = [];
const PLANET_SPECS = [
  { pos: [-320, 125, 1620], r: 64, ring: [86, 146], tilt: [1.14, 0.36], seed: 1.4, isHero: false },
  { pos: [330, -92, 1120], r: 72, ring: [96, 162], tilt: [1.34, -0.44], seed: 3.7, isHero: false },
  { pos: [-265, -135, 650], r: 54, ring: [72, 122], tilt: [1.08, 0.52], seed: 5.9, isHero: false },
  { pos: [0, 12, 0], r: 86, ring: [114, 212], tilt: [1.2, 0.24], seed: 10.2, isHero: true },
];

for (const spec of PLANET_SPECS) {
  const grp = new THREE.Group();
  grp.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

  const pMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color('#ffa3d5') },
      uColorB: { value: new THREE.Color('#53123f') },
      uRimColor: { value: new THREE.Color('#ffd9f0') },
      uTime: { value: 0 },
      uSeed: { value: spec.seed },
      uDissolve: { value: 0 },
      uOpacity: { value: 1 },
      uBeat: { value: 0 },
    },
    vertexShader: PLANET_VERT,
    fragmentShader: PLANET_FRAG,
    transparent: true,
  });

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(spec.r, 48, 48), pMat);
  grp.add(sphere);

  const haloMat = new THREE.SpriteMaterial({
    map: softHaloTex,
    color: new THREE.Color('#ffd9f0'),
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(spec.r * 3.8, spec.r * 3.8, 1);
  grp.add(halo);

  const rMat = new THREE.ShaderMaterial({
    uniforms: {
      uInner: { value: new THREE.Color('#ffd4ec') },
      uOuter: { value: new THREE.Color('#ff64b4') },
      uInnerR: { value: spec.ring[0] },
      uOuterR: { value: spec.ring[1] },
      uTime: { value: 0 },
      uOpacity: { value: 0.92 },
      uDissolve: { value: 0 },
    },
    vertexShader: RING_VERT,
    fragmentShader: RING_FRAG,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(spec.ring[0], spec.ring[1], 96), rMat);
  ringMesh.rotation.x = spec.tilt[0];
  ringMesh.rotation.y = spec.tilt[1];
  grp.add(ringMesh);

  cosmicGroup.add(grp);
  planetRecords.push({ grp, sphere, pMat, halo, haloMat, ringMesh, rMat, spec });
}

// ==================== 2. 圣诞树主舞台（多档超密粒子直接由 6 颗星球粉末汇聚而成） ====================
const stageGroup = new THREE.Group();
scene.add(stageGroup);

const TREE_BOTTOM = -175;
const TREE_TOP = 195;
const TREE_HEIGHT = TREE_TOP - TREE_BOTTOM;
const TREE_BASE_RADIUS = 160;
const TIERS = 10;

function getTreeRadius(h, theta) {
  const linear = Math.pow(1 - h, 0.9) * TREE_BASE_RADIUS;
  const tierPos = (h * TIERS) % 1;
  const tierSkirt = 0.65 + 0.42 * Math.pow(1 - tierPos, 0.72);
  const tierIdx = Math.floor(h * TIERS);
  const lobeCount = 7 + (tierIdx % 3);
  const lobe = 0.93 + 0.105 * Math.cos(theta * lobeCount + tierIdx * 1.35);
  const topBlend = smoothstep(0.86, 1.0, h);
  return Math.max(2.5, linear * lerp(tierSkirt * lobe, 1.0, topBlend));
}

// 3D 透明光晶礼盒
const giftGroup = new THREE.Group();
giftGroup.position.set(0, TREE_BOTTOM - 4, 0);
stageGroup.add(giftGroup);

const boxBodyMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#ff78be'),
  transparent: true,
  opacity: 0.28,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const boxEdgeMat = new THREE.LineBasicMaterial({
  color: new THREE.Color('#ffd8ee'),
  transparent: true,
  opacity: 0.78,
  blending: THREE.AdditiveBlending,
});
const boxRibMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#fff2f8'),
  transparent: true,
  opacity: 0.86,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});

const BOX_S = 34;
const boxBodyMesh = new THREE.Mesh(new THREE.BoxGeometry(BOX_S, BOX_S * 0.82, BOX_S), boxBodyMat);
boxBodyMesh.position.y = BOX_S * 0.41;
giftGroup.add(boxBodyMesh);
const boxEdges = new THREE.LineSegments(new THREE.EdgesGeometry(boxBodyMesh.geometry), boxEdgeMat);
boxEdges.position.copy(boxBodyMesh.position);
giftGroup.add(boxEdges);

const rib1 = new THREE.Mesh(new THREE.BoxGeometry(BOX_S + 0.8, BOX_S * 0.82 + 0.4, 5.2), boxRibMat);
rib1.position.copy(boxBodyMesh.position);
giftGroup.add(rib1);
const rib2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, BOX_S * 0.82 + 0.4, BOX_S + 0.8), boxRibMat);
rib2.position.copy(boxBodyMesh.position);
giftGroup.add(rib2);

const lidPivot = new THREE.Group();
lidPivot.position.set(0, BOX_S * 0.82, -BOX_S * 0.54);
giftGroup.add(lidPivot);

const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(BOX_S * 1.08, 7.5, BOX_S * 1.08), boxBodyMat);
lidMesh.position.set(0, 3.8, BOX_S * 0.54);
lidPivot.add(lidMesh);
const lidEdges = new THREE.LineSegments(new THREE.EdgesGeometry(lidMesh.geometry), boxEdgeMat);
lidEdges.position.copy(lidMesh.position);
lidPivot.add(lidEdges);

const bowGeo = new THREE.TorusGeometry(6.8, 1.5, 10, 24);
const bowL = new THREE.Mesh(bowGeo, boxRibMat);
bowL.position.set(-5.8, 10.5, BOX_S * 0.54);
bowL.rotation.set(0.3, 0.4, -0.45);
lidPivot.add(bowL);
const bowR = new THREE.Mesh(bowGeo, boxRibMat);
bowR.position.set(5.8, 10.5, BOX_S * 0.54);
bowR.rotation.set(0.3, -0.4, 0.45);
lidPivot.add(bowR);

const giftHaloMat = new THREE.SpriteMaterial({
  map: softHaloTex,
  color: new THREE.Color('#ff8ec9'),
  transparent: true,
  opacity: 0.5,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const giftHalo = new THREE.Sprite(giftHaloMat);
giftHalo.position.set(0, 16, 0);
giftHalo.scale.set(148, 148, 1);
giftGroup.add(giftHalo);

const shockRingMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#ffd8ee'),
  transparent: true,
  opacity: 0,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 64), shockRingMat);
shockRing.rotation.x = -Math.PI / 2;
shockRing.position.set(0, TREE_BOTTOM - 4, 0);
stageGroup.add(shockRing);

// 树底圆形可视化音频频谱环（音乐播放时随真实频谱实时跳动，静音时平滑隐去）
const VIS_BAR_COUNT = 96;
const VIS_BASE_RADIUS = 148;
const audioVisGroup = new THREE.Group();
audioVisGroup.position.set(0, TREE_BOTTOM - 4, 0);
audioVisGroup.visible = false;
stageGroup.add(audioVisGroup);

const visInnerRingMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#ffd8ee'),
  transparent: true,
  opacity: 0,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const visInnerRing = new THREE.Mesh(
  new THREE.RingGeometry(VIS_BASE_RADIUS - 4.5, VIS_BASE_RADIUS - 1.2, 96),
  visInnerRingMat,
);
visInnerRing.rotation.x = -Math.PI / 2;
audioVisGroup.add(visInnerRing);

const visBarGeo = new THREE.BoxGeometry(2.8, 1.0, 1.0);
const visBarMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const visBarsMesh = new THREE.InstancedMesh(visBarGeo, visBarMat, VIS_BAR_COUNT);
audioVisGroup.add(visBarsMesh);

const visWavePositions = new Float32Array(VIS_BAR_COUNT * 3);
const visWaveGeo = new THREE.BufferGeometry();
visWaveGeo.setAttribute('position', new THREE.BufferAttribute(visWavePositions, 3));
const visWaveMat = new THREE.LineBasicMaterial({
  color: new THREE.Color('#fff5fb'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const visWaveLoop = new THREE.LineLoop(visWaveGeo, visWaveMat);
audioVisGroup.add(visWaveLoop);

const visBins = new Float32Array(VIS_BAR_COUNT);
const visDummy = new THREE.Object3D();
let visFade = 0;

// 双螺旋光丝（宽轨盘旋缓升）
function getSpiralPos(p, phaseOffset = 0, radScale = 1) {
  const turns = 4.6;
  const angleProg = 0.3 * p + 0.7 * Math.pow(p, 1.38);
  const angle = angleProg * turns * TAU - 0.65 + phaseOffset;
  const enterOrbit = smootherstep(0, 0.16, p);
  const tighten = smootherstep(0.28, 1.0, p);
  const radius = lerp(200, 4, tighten) * enterOrbit * radScale;
  const heightCurve = smootherstep(0, 1, Math.pow(p, 1.72));
  const y = lerp(TREE_BOTTOM + 18, TREE_TOP + 16, heightCurve);
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
}

const SPIRAL_SEGMENTS = 190;
const spiralLinePos1 = new Float32Array((SPIRAL_SEGMENTS + 1) * 3);
const spiralLinePos2 = new Float32Array((SPIRAL_SEGMENTS + 1) * 3);
const spiralGeo1 = new THREE.BufferGeometry();
const spiralGeo2 = new THREE.BufferGeometry();
spiralGeo1.setAttribute('position', new THREE.BufferAttribute(spiralLinePos1, 3));
spiralGeo2.setAttribute('position', new THREE.BufferAttribute(spiralLinePos2, 3));
const spiralMat1 = new THREE.LineBasicMaterial({
  color: new THREE.Color('#fff5fb'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const spiralMat2 = new THREE.LineBasicMaterial({
  color: new THREE.Color('#ff8ec9'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const spiralLine1 = new THREE.Line(spiralGeo1, spiralMat1);
const spiralLine2 = new THREE.Line(spiralGeo2, spiralMat2);
stageGroup.add(spiralLine1);
stageGroup.add(spiralLine2);

const orbHeadMat = new THREE.SpriteMaterial({
  map: softHaloTex,
  color: new THREE.Color('#ffffff'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const orbHeadSprite = new THREE.Sprite(orbHeadMat);
orbHeadSprite.scale.set(82, 82, 1);
stageGroup.add(orbHeadSprite);

// ==================== 多档超密粒子（唯一主星球崩解 -> 3D 旋臂银河 -> 贝塞尔曲线聚树） ====================
const TREE_COUNT = levels.at(-1);

const treeColors = new Float32Array(TREE_COUNT * 3);
const treeSizes = new Float32Array(TREE_COUNT);
const treePhases = new Float32Array(TREE_COUNT);

const treeKinds = new Float32Array(TREE_COUNT);

// 扁平 TypedArray 存储 多档粒子的单星球源点、切线发射控制点、3D 旋臂银河与圣诞树坐标
const ptOriginX = new Float32Array(TREE_COUNT);
const ptOriginY = new Float32Array(TREE_COUNT);
const ptOriginZ = new Float32Array(TREE_COUNT);
const ptTangentX = new Float32Array(TREE_COUNT);
const ptTangentY = new Float32Array(TREE_COUNT);
const ptTangentZ = new Float32Array(TREE_COUNT);
const ptGalAngle = new Float32Array(TREE_COUNT);
const ptGalR = new Float32Array(TREE_COUNT);
const ptGalY = new Float32Array(TREE_COUNT);
const ptGalSpeed = new Float32Array(TREE_COUNT);
const ptTargetX = new Float32Array(TREE_COUNT);
const ptTargetY = new Float32Array(TREE_COUNT);
const ptTargetZ = new Float32Array(TREE_COUNT);
const ptHeartX = new Float32Array(TREE_COUNT);
const ptHeartY = new Float32Array(TREE_COUNT);
const ptHeartZ = new Float32Array(TREE_COUNT);
const ptStarX = new Float32Array(TREE_COUNT);
const ptStarY = new Float32Array(TREE_COUNT);
const ptStarZ = new Float32Array(TREE_COUNT);
const ptHeightNorm = new Float32Array(TREE_COUNT);
const ptBaseAlpha = new Float32Array(TREE_COUNT);
const ptGrowDelay = new Float32Array(TREE_COUNT);
const ptPeelDelay = new Float32Array(TREE_COUNT);
const ptSwirlDir = new Float32Array(TREE_COUNT);
const ptRole = new Uint8Array(TREE_COUNT);

// 整树重组用 3D 巨型五角星外/内顶点
const BIG_STAR_OUTER = 196;
const BIG_STAR_INNER = 78;
const bigStarVerts = [];
for (let k = 0; k < 10; k++) {
  const a = (k * Math.PI) / 5 + Math.PI / 2;
  const rad = k % 2 === 0 ? BIG_STAR_OUTER : BIG_STAR_INNER;
  bigStarVerts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
}

const heroSpec = PLANET_SPECS.find((sp) => sp.isHero) || PLANET_SPECS[PLANET_SPECS.length - 1];
const tmpVec = new THREE.Vector3();
const tmpEuler = new THREE.Euler(heroSpec.tilt[0], heroSpec.tilt[1], 0);

for (let i = 0; i < TREE_COUNT; i++) {
  // 1) 全部 多档粒子精准诞生于唯一主星球表面、内核与星环
  const fromRing = Math.random() < 0.36;
  let ox, oy, oz;
  let nx, ny, nz;
  let peelDelay;

  if (fromRing) {
    const ang = Math.random() * TAU;
    const ringFrac = Math.random();
    const rad = lerp(heroSpec.ring[0], heroSpec.ring[1], ringFrac);
    tmpVec.set(Math.cos(ang) * rad, Math.sin(ang) * rad, (Math.random() - 0.5) * 5.0);
    tmpVec.applyEuler(tmpEuler);
    ox = heroSpec.pos[0] + tmpVec.x;
    oy = heroSpec.pos[1] + tmpVec.y;
    oz = heroSpec.pos[2] + tmpVec.z;
    const len = Math.max(1, tmpVec.length());
    nx = tmpVec.x / len;
    ny = tmpVec.y / len;
    nz = tmpVec.z / len;
    // 星环外沿最先化粉飘散
    peelDelay = (1 - ringFrac) * 0.28 + Math.random() * 0.08;
  } else {
    const cosPhi = 2 * Math.random() - 1;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const theta = Math.random() * TAU;
    const isCore = Math.random() < 0.24;
    const rad = isCore
      ? heroSpec.r * (0.28 + Math.random() * 0.56)
      : heroSpec.r * (0.9 + Math.random() * 0.13);
    nx = sinPhi * Math.cos(theta);
    ny = cosPhi;
    nz = sinPhi * Math.sin(theta);
    ox = heroSpec.pos[0] + nx * rad;
    oy = heroSpec.pos[1] + ny * rad;
    oz = heroSpec.pos[2] + nz * rad;
    // 地表与赤道先剥离，高亮内核最后迸发
    peelDelay = isCore ? 0.52 + Math.random() * 0.32 : 0.2 + (1 - Math.abs(ny)) * 0.24 + Math.random() * 0.18;
  }

  ptOriginX[i] = ox;
  ptOriginY[i] = oy;
  ptOriginZ[i] = oz;
  ptPeelDelay[i] = peelDelay;

  // 切线惯性甩出控制点（绕 Y 轴切向 + 法向微扬，形成丝滑弧线而非直线爆开）
  const burstDist = 75 + Math.random() * 145;
  const tanX = -nz;
  const tanZ = nx;
  ptTangentX[i] = ox + (nx * 0.55 + tanX * 0.85) * burstDist;
  ptTangentY[i] = oy + ny * burstDist * 0.65 + (Math.random() - 0.5) * 44;
  ptTangentZ[i] = oz + (nz * 0.55 + tanZ * 0.85) * burstDist;

  // 2) 壮观 3D 三旋臂对数银河（银心致密核球 + 三条舒展星尘旋臂）
  const isBulge = Math.random() < 0.18;
  const arm = i % 3;
  const vNorm = isBulge ? Math.pow(Math.random(), 1.8) * 0.26 : 0.12 + Math.pow(Math.random(), 0.72) * 0.88;
  ptGalR[i] = 14 + vNorm * 355;
  const armSpread = isBulge ? Math.random() * TAU : (Math.random() - 0.5) * (0.48 + vNorm * 0.62);
  ptGalAngle[i] = (arm * TAU) / 3 + vNorm * 5.2 + armSpread;
  ptGalY[i] = (Math.random() - 0.5) * (isBulge ? 46 * (1 - vNorm * 2.0) : 14 + (1 - vNorm) * 24);
  // 开普勒差速旋转：内圈略快，外臂舒缓
  ptGalSpeed[i] = lerp(1.38, 0.72, vNorm);

  // 3) 最终超密圣诞树目标坐标（饱满 13 层松针轮廓 + 璀璨体积内核）
  const u = Math.random();
  const h = 1 - Math.pow(u, 0.58);
  const theta = Math.random() * TAU;
  const maxR = getTreeRadius(h, theta);
  const shellBias = Math.random() < 0.82 ? 0.72 + 0.3 * Math.random() : Math.pow(Math.random(), 0.65) * 0.76;
  const r = maxR * shellBias;

  const droop = -11 * (r / TREE_BASE_RADIUS) * (1 - h * 0.52);
  ptTargetX[i] = Math.cos(theta) * r;
  ptTargetZ[i] = Math.sin(theta) * r;
  ptTargetY[i] = TREE_BOTTOM + h * TREE_HEIGHT + droop + (Math.random() - 0.5) * 5.0;
  ptHeightNorm[i] = h;
  // 银河外臂先汇入树底，银心随后螺旋攀升至树尖
  ptGrowDelay[i] = h * 0.54 + (1 - vNorm) * 0.22 + Math.random() * 0.14;
  ptSwirlDir[i] = Math.random() < 0.78 ? 1 : -1;

  const isOuter = shellBias > 0.84;
  const roll = Math.random();
  let role = 1;
  let kind = 0;
  if (isOuter && roll < 0.34) {
    role = 0;
    kind = 0;
  } else if (isOuter && roll < 0.42) {
    role = 0;
    kind = 2;
  } else if (!isOuter && roll < 0.54) {
    role = 2;
    kind = 0;
  } else if (roll < 0.06) {
    role = 1;
    kind = 1;
  }

  // 4) 整树重组目标 A：3D 立体饱满巨型爱心（外壳高亮轮廓 + 体积星核厚度）
  const ht = Math.random() * TAU;
  const hx0 = 16 * Math.pow(Math.sin(ht), 3);
  const hy0 = 13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht);
  const hShell = Math.random() < 0.78 ? 0.85 + Math.random() * 0.16 : Math.pow(Math.random(), 0.58) * 0.85;
  const hScale = 10.6;
  const hDepth = Math.sqrt(Math.max(0.05, 1 - hShell * hShell * 0.72)) * 62;
  const hzSign = Math.random() < 0.5 ? 1 : -1;
  const hzLayer = Math.random() < 0.74 ? 0.72 + Math.random() * 0.28 : Math.random() * 0.72;
  ptHeartX[i] = hx0 * hShell * hScale;
  ptHeartY[i] = 22 + hy0 * hShell * hScale;
  ptHeartZ[i] = hzSign * hzLayer * hDepth * (0.45 + 0.55 * Math.sin(clamp((hy0 + 17) / 30, 0, 1) * Math.PI));

  // 5) 整树重组目标 B：3D 立体切面巨型五角星（前后 20 棱面 + 锐利脊线 + 星尘体积）
  const seg = i % 10;
  const vA = bigStarVerts[seg];
  const vB = bigStarVerts[(seg + 1) % 10];
  const faceSide = Math.random() < 0.5 ? 1 : -1;
  let r1 = Math.random();
  let r2 = Math.random();
  if (r1 + r2 > 1) {
    r1 = 1 - r1;
    r2 = 1 - r2;
  }
  const edgeBias = Math.random() < 0.34 ? 0.1 : 1.0;
  const wApex = (1 - r1 - r2) * edgeBias;
  const rem = 1 - wApex;
  const wA = (r1 / Math.max(0.0001, r1 + r2)) * rem;
  const wB = rem - wA;
  const volFill = Math.random() < 0.84 ? 0.94 + Math.random() * 0.07 : 0.34 + Math.random() * 0.6;
  ptStarX[i] = (wA * vA[0] + wB * vB[0]) * volFill;
  ptStarY[i] = 16 + (wA * vA[1] + wB * vB[1]) * volFill;
  ptStarZ[i] = faceSide * wApex * 68 * volFill + (Math.random() - 0.5) * 4.5;

  ptRole[i] = role;
  treeSizes[i] =
    kind === 1
      ? 9.5 + Math.random() * 9.5
      : kind === 2
        ? 8.5 + Math.random() * 8.5
        : role === 0
          ? 3.1 + Math.random() * 3.6
          : 3.4 + Math.random() * 4.4;
  ptBaseAlpha[i] = kind === 1 ? 0.16 + Math.random() * 0.13 : 0.45 + Math.random() * 0.45;
  treePhases[i] = Math.random() * TAU;

  treeKinds[i] = kind;
}

const treeGeo = new THREE.BufferGeometry();

treeGeo.setAttribute('color', new THREE.BufferAttribute(treeColors, 3));
treeGeo.setAttribute('aSize', new THREE.BufferAttribute(treeSizes, 1));
treeGeo.setAttribute('aPhase', new THREE.BufferAttribute(treePhases, 1));

treeGeo.setAttribute('aKind', new THREE.BufferAttribute(treeKinds, 1));

const cloud = constellation(
  treeGeo,
  {
    origin: [ptOriginX, ptOriginY, ptOriginZ],
    tangent: [ptTangentX, ptTangentY, ptTangentZ],
    orbit: [ptGalAngle, ptGalR, ptGalY, ptGalSpeed],
    timing: [ptPeelDelay, ptGrowDelay, ptSwirlDir, ptHeightNorm],
    alpha: ptBaseAlpha,
    tree: [ptTargetX, ptTargetY, ptTargetZ],
    star: [ptStarX, ptStarY, ptStarZ],
    heart: [ptHeartX, ptHeartY, ptHeartZ],
  },
  TREE_COUNT,
  config,
);
const jewels = jewelry(stageGroup);
const treeMat = new THREE.ShaderMaterial({
  uniforms: {
    ...cloud.uniforms,
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: 1.0 },
    uBeat: { value: 0 },
    uOpacity: { value: 1.0 },
    uTintColor: { value: new THREE.Color('#ffffff') },
    uTintMix: { value: 0.0 },
  },
  vertexShader: vertex,
  fragmentShader: PARTICLE_FRAG,
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const treePoints = new THREE.Points(treeGeo, treeMat);
treePoints.frustumCulled = false;
stageGroup.add(treePoints);

// 132 颗 3D 立体晶莹彩球装饰
const ORNAMENT_COUNT = 132;
const ornGeo = new THREE.IcosahedronGeometry(3.8, 2);
const ornMat = glassBall;
const ornMesh = new THREE.InstancedMesh(ornGeo, ornMat, ORNAMENT_COUNT);
const ornData = [];
const dummyObj = new THREE.Object3D();

for (let i = 0; i < ORNAMENT_COUNT; i++) {
  const h = 0.05 + Math.pow(Math.random(), 0.78) * 0.86;
  const theta = ((i * 2.3999632) % TAU) + (Math.random() - 0.5) * 0.25;
  const r = getTreeRadius(h, theta) * (0.96 + Math.random() * 0.08);
  const droop = -9 * (r / TREE_BASE_RADIUS) * (1 - h * 0.5);
  ornData.push({
    x: Math.cos(theta) * r,
    y: TREE_BOTTOM + h * TREE_HEIGHT + droop,
    z: Math.sin(theta) * r,
    scale: 0.65 + Math.random() * 0.78,
    phase: Math.random() * TAU,
    delay: h * 0.7 + Math.random() * 0.28,
    isA: i % 2 === 0,
  });
  dummyObj.scale.set(0, 0, 0);
  dummyObj.updateMatrix();
  ornMesh.setMatrixAt(i, dummyObj.matrix);
}
stageGroup.add(ornMesh);

// 2,400 颗超密流光螺旋灯带
const RIBBON_COUNT = 2400;
const RIBBON_TURNS = 4.85;
const ribPositions = new Float32Array(RIBBON_COUNT * 3);
const ribColors = new Float32Array(RIBBON_COUNT * 3);
const ribSizes = new Float32Array(RIBBON_COUNT);
const ribPhases = new Float32Array(RIBBON_COUNT);
const ribAlphas = new Float32Array(RIBBON_COUNT);
const ribKinds = new Float32Array(RIBBON_COUNT);
const ribData = [];

for (let i = 0; i < RIBBON_COUNT; i++) {
  const p = i / (RIBBON_COUNT - 1);
  const h = 0.016 + p * 0.97;
  const angle = p * 22 + 0.35;
  const baseR = 165 * Math.pow(1 - p, 0.91) + 5;
  const spreadY = (Math.random() - 0.5) * (5 + (1 - h) * 3);
  const r = baseR + (Math.random() - 0.5) * 6.5;
  const x = Math.cos(angle) * r;
  const y = TREE_BOTTOM + h * TREE_HEIGHT + spreadY;
  const z = Math.sin(angle) * r;

  ribPositions[i * 3] = x;
  ribPositions[i * 3 + 1] = y;
  ribPositions[i * 3 + 2] = z;
  const isCore = Math.abs(spreadY) < 3.0;
  ribSizes[i] = isCore ? 4.2 + Math.random() * 4.0 : 2.9 + Math.random() * 3.2;
  ribPhases[i] = Math.random() * TAU;
  ribAlphas[i] = 0;
  ribKinds[i] = Math.random() < 0.16 ? 2 : 0;
  ribData.push({ p, baseAlpha: isCore ? 0.7 + Math.random() * 0.24 : 0.38 + Math.random() * 0.34, isCore });
}

const ribGeo = new THREE.BufferGeometry();
ribGeo.setAttribute('position', new THREE.BufferAttribute(ribPositions, 3));
ribGeo.setAttribute('color', new THREE.BufferAttribute(ribColors, 3));
ribGeo.setAttribute('aSize', new THREE.BufferAttribute(ribSizes, 1));
ribGeo.setAttribute('aPhase', new THREE.BufferAttribute(ribPhases, 1));
ribGeo.setAttribute('aAlpha', new THREE.BufferAttribute(ribAlphas, 1));
ribGeo.setAttribute('aKind', new THREE.BufferAttribute(ribKinds, 1));

const ribMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: 1.0 },
    uBeat: { value: 0 },
    uOpacity: { value: 1.0 },
  },
  vertexShader: PARTICLE_VERT,
  fragmentShader: PARTICLE_FRAG,
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const ribbonPoints = new THREE.Points(ribGeo, ribMat);
stageGroup.add(ribbonPoints);

// 960 颗超密 3D 树顶粒子（支持手势实时弹簧变形：3D 爱心 <-> 立体五角星）
const TOPPER_COUNT = 960;
const topPositions = new Float32Array(TOPPER_COUNT * 3);
const topColors = new Float32Array(TOPPER_COUNT * 3);
const topSizes = new Float32Array(TOPPER_COUNT);
const topPhases = new Float32Array(TOPPER_COUNT);
const topAlphas = new Float32Array(TOPPER_COUNT);
const topKinds = new Float32Array(TOPPER_COUNT);
const topperData = [];

const STAR_OUTER = 30;
const STAR_INNER = 12.2;
const starVerts = [];
for (let k = 0; k < 10; k++) {
  const a = (k * Math.PI) / 5 + Math.PI / 2;
  const rad = k % 2 === 0 ? STAR_OUTER : STAR_INNER;
  starVerts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
}

for (let i = 0; i < TOPPER_COUNT; i++) {
  const t = Math.random() * TAU;
  const hx = 16 * Math.pow(Math.sin(t), 3);
  const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  const hFill = Math.random() < 0.76 ? 0.88 + Math.random() * 0.15 : Math.pow(Math.random(), 0.55) * 0.88;
  const heartX = hx * hFill * 1.44;
  const heartY = TREE_TOP + 28 + hy * hFill * 1.44;
  const heartZ = (Math.random() - 0.5) * (1 - Math.abs(hFill - 0.5)) * 13;

  const edgeIdx = i % 10;
  const v0 = starVerts[edgeIdx];
  const v1 = starVerts[(edgeIdx + 1) % 10];
  const uEdge = Math.random();
  const sFill = Math.random() < 0.72 ? 0.86 + Math.random() * 0.16 : Math.pow(Math.random(), 0.6) * 0.86;
  const starX = lerp(v0[0], v1[0], uEdge) * sFill;
  const starY = TREE_TOP + 32 + lerp(v0[1], v1[1], uEdge) * sFill;
  const starZ = (Math.random() - 0.5) * (1 - sFill * 0.65) * 16;

  const sa = Math.random() * TAU;
  const sr = 42 + Math.random() * 72;

  topperData.push({
    heartX,
    heartY,
    heartZ,
    starX,
    starY,
    starZ,
    sx: Math.cos(sa) * sr,
    sy: TREE_TOP + 30 + (Math.random() - 0.5) * 62,
    sz: Math.sin(sa) * sr,
    baseAlpha: 0.58 + Math.random() * 0.36,
    isCore: Math.random() < 0.56,
  });

  topSizes[i] = Math.random() < 0.16 ? 9.8 + Math.random() * 7.5 : 3.6 + Math.random() * 4.0;
  topPhases[i] = Math.random() * TAU;
  topAlphas[i] = 0;
  topKinds[i] = Math.random() < 0.18 ? 2 : 0;
}

const topGeo = new THREE.BufferGeometry();
topGeo.setAttribute('position', new THREE.BufferAttribute(topPositions, 3));
topGeo.setAttribute('color', new THREE.BufferAttribute(topColors, 3));
topGeo.setAttribute('aSize', new THREE.BufferAttribute(topSizes, 1));
topGeo.setAttribute('aPhase', new THREE.BufferAttribute(topPhases, 1));
topGeo.setAttribute('aAlpha', new THREE.BufferAttribute(topAlphas, 1));
topGeo.setAttribute('aKind', new THREE.BufferAttribute(topKinds, 1));

const topMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: 1.0 },
    uBeat: { value: 0 },
    uOpacity: { value: 1.0 },
  },
  vertexShader: PARTICLE_VERT,
  fragmentShader: PARTICLE_FRAG,
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const topperPoints = new THREE.Points(topGeo, topMat);
stageGroup.add(topperPoints);

const topperHaloMat = new THREE.SpriteMaterial({
  map: softHaloTex,
  color: new THREE.Color('#ffd8ee'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const topperHalo = new THREE.Sprite(topperHaloMat);
topperHalo.position.set(0, TREE_TOP + 30, 0);
topperHalo.scale.set(116, 116, 1);
stageGroup.add(topperHalo);

// 飘落星雪
const SNOW_COUNT = 260;
const snowPos = new Float32Array(SNOW_COUNT * 3);
const snowCol = new Float32Array(SNOW_COUNT * 3);
const snowSize = new Float32Array(SNOW_COUNT);
const snowPhase = new Float32Array(SNOW_COUNT);
const snowAlpha = new Float32Array(SNOW_COUNT);
const snowKind = new Float32Array(SNOW_COUNT);
const snowData = [];

for (let i = 0; i < SNOW_COUNT; i++) {
  const x = (Math.random() - 0.5) * 960;
  const y = (Math.random() - 0.5) * 720;
  const z = (Math.random() - 0.5) * 620;
  snowPos[i * 3] = x;
  snowPos[i * 3 + 1] = y;
  snowPos[i * 3 + 2] = z;
  snowCol[i * 3] = 1;
  snowCol[i * 3 + 1] = 0.96;
  snowCol[i * 3 + 2] = 0.99;
  snowSize[i] = 2.6 + Math.random() * 4.2;
  snowPhase[i] = Math.random() * TAU;
  snowAlpha[i] = 0.25 + Math.random() * 0.45;
  snowKind[i] = 0;
  snowData.push({
    baseX: x,
    y,
    z,
    vy: -14 - Math.random() * 24,
    drift: 10 + Math.random() * 20,
    spd: 0.4 + Math.random() * 0.7,
  });
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
snowGeo.setAttribute('color', new THREE.BufferAttribute(snowCol, 3));
snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSize, 1));
snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snowPhase, 1));
snowGeo.setAttribute('aAlpha', new THREE.BufferAttribute(snowAlpha, 1));
snowGeo.setAttribute('aKind', new THREE.BufferAttribute(snowKind, 1));
const snowMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uScale: { value: 1.0 },
    uBeat: { value: 0 },
    uOpacity: { value: 0 },
  },
  vertexShader: PARTICLE_VERT,
  fragmentShader: PARTICLE_FRAG,
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const snowPoints = new THREE.Points(snowGeo, snowMat);
scene.add(snowPoints);

// 同步窗口尺寸与粒子补偿系数
function handleResize() {
  updateViewportMetrics();
  galBgMat.uniforms.uPixelRatio.value = dpr;
  treeMat.uniforms.uPixelRatio.value = dpr;
  ribMat.uniforms.uPixelRatio.value = dpr;
  topMat.uniforms.uPixelRatio.value = dpr;
  snowMat.uniforms.uPixelRatio.value = dpr;

  galBgMat.uniforms.uScale.value = pointSizeCompensation;
  treeGeo.setDrawRange(0, levels[quality]);
  treeMat.uniforms.uOpacity.value = [1, 0.95, 0.82, 0.66][quality] * clamp(height / 650, 0.58, 1);
  treeMat.uniforms.uScale.value = pointSizeCompensation * [1.19, 0.94, 0.73, 0.6][quality];
  ribMat.uniforms.uScale.value = pointSizeCompensation;
  topMat.uniforms.uScale.value = pointSizeCompensation;
  snowMat.uniforms.uScale.value = pointSizeCompensation;
}
window.addEventListener('resize', handleResize);
handleResize();

// ==================== 主题着色同步器 ====================
function applyThemeColorsToScene(themeKey) {
  const th = getActiveTheme(themeKey);
  const cCore = new THREE.Color(th.core);
  const cMid = new THREE.Color(th.mid);
  const cDeep = new THREE.Color(th.deep);
  const cOrnA = new THREE.Color(th.ornA);
  const cOrnB = new THREE.Color(th.ornB);
  const cRib = new THREE.Color(th.ribbon);
  const cNebA = new THREE.Color(th.nebulaA);
  const cNebB = new THREE.Color(th.nebulaB);

  compositeMat.uniforms.uSkyTint.value.set(th.mid);
  compositeMat.uniforms.uBgCenter.value.set(th.bgCenter);
  compositeMat.uniforms.uBgEdge.value.set(th.bgEdge);

  planetRecords.forEach((p) => {
    p.pMat.uniforms.uColorA.value.set(th.planetA);
    p.pMat.uniforms.uColorB.value.set(th.planetB);
    p.pMat.uniforms.uRimColor.value.set(th.planetRim);
    p.haloMat.color.set(th.planetRim);
    p.rMat.uniforms.uInner.value.set(th.ringInner);
    p.rMat.uniforms.uOuter.value.set(th.ringOuter);
  });

  nebulaSprites.forEach((sp) => {
    sp.material.color.copy(sp.userData.nebulaIdx === 0 ? cNebA : cNebB);
  });

  warpMat.color.set(th.ribbon);
  boxBodyMat.color.set(th.boxFace);
  boxEdgeMat.color.set(th.ribbon);
  boxRibMat.color.set(th.boxRibbon);
  giftHaloMat.color.set(th.mid);
  shockRingMat.color.set(th.ribbon);
  visInnerRingMat.color.set(th.ribbon);
  visWaveMat.color.set(th.core);
  for (let i = 0; i < VIS_BAR_COUNT; i++) {
    const tMix = 0.5 + 0.5 * Math.sin((i / VIS_BAR_COUNT) * TAU * 2);
    visBarsMesh.setColorAt(i, cMid.clone().lerp(cRib, tMix));
  }
  if (visBarsMesh.instanceColor) visBarsMesh.instanceColor.needsUpdate = true;
  spiralMat1.color.set(th.core);
  spiralMat2.color.set(th.mid);
  topperHaloMat.color.set(th.ribbon);

  for (let i = 0; i < GALAXY_BG_COUNT; i++) {
    const r = galBgRoles[i];
    const col = r === 0 ? cCore : r === 1 ? cMid : cDeep;
    galBgColors[i * 3] = col.r;
    galBgColors[i * 3 + 1] = col.g;
    galBgColors[i * 3 + 2] = col.b;
  }
  galBgGeo.attributes.color.needsUpdate = true;

  for (let i = 0; i < TREE_COUNT; i++) {
    const r = ptRole[i];
    const col = r === 0 ? cCore : r === 1 ? cMid : cDeep;
    treeColors[i * 3] = col.r;
    treeColors[i * 3 + 1] = col.g;
    treeColors[i * 3 + 2] = col.b;
  }
  treeGeo.attributes.color.needsUpdate = true;

  for (let i = 0; i < ORNAMENT_COUNT; i++) {
    ornMesh.setColorAt(i, ornData[i].isA ? cOrnA : cOrnB);
  }
  if (ornMesh.instanceColor) ornMesh.instanceColor.needsUpdate = true;

  for (let i = 0; i < RIBBON_COUNT; i++) {
    const col = ribData[i].isCore ? cRib : cOrnB;
    ribColors[i * 3] = col.r;
    ribColors[i * 3 + 1] = col.g;
    ribColors[i * 3 + 2] = col.b;
  }
  ribGeo.attributes.color.needsUpdate = true;

  for (let i = 0; i < TOPPER_COUNT; i++) {
    const col = topperData[i].isCore ? cCore : cOrnB;
    topColors[i * 3] = col.r;
    topColors[i * 3 + 1] = col.g;
    topColors[i * 3 + 2] = col.b;
  }
  topGeo.attributes.color.needsUpdate = true;
}

// ==================== 广角星际穿越样条（掠过外围星球 -> 丝滑缓停在唯一主星球正前方） ====================
const introCamCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 128, 2240),
  new THREE.Vector3(-195, 84, 1540),
  new THREE.Vector3(185, -36, 980),
  new THREE.Vector3(-68, 42, 580),
  new THREE.Vector3(0, 22, 355),
]);

const introLookCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-120, 52, 920),
  new THREE.Vector3(110, -24, 420),
  new THREE.Vector3(-28, 18, 120),
  new THREE.Vector3(0, 12, 0),
  new THREE.Vector3(0, 12, 0),
]);

const audio = player({ $, bgmAudio, btnMusic, musicLabel, bgmHint, showToast, stopHaptic });
const {
  sampleMusicEnergy,
  toggleMusic,
  startAutoplayBgm,
  updateMusicButtonUI,
  clearAutoplayUnlock,
  loadTrack,
  fadeAudioVolume,
} = audio;

// ==================== 左侧动态代码脚本（自动对齐当前 BGM 时间轴） ====================
function getCodeScript() {
  const c = (TRACKS[config.track] || TRACKS.star).cues;
  const safeTitle = config.title.replace(/"/g, '\\"');
  const topperFn = config.topper === 'star' ? 'star(galaxy)' : 'heart(galaxy)';
  return [
    { num: 1, text: '// Cosmic Christmas Eve', start: 0.3, end: 1.1 },
    { num: 2, text: `await cosmos.wideWarp("${config.theme}");`, start: 1.2, end: 2.6 },
    { num: 3, text: 'await camera.glideTo(heroPlanet);', start: c.arrive - 1.2, end: c.arrive + 0.2 },
    { num: 4, text: 'const galaxy = heroPlanet.shatter();', start: c.shatter, end: c.shatter + 1.4 },
    { num: 5, text: '', start: c.shatter + 1.5, end: c.shatter + 1.6 },
    { num: 6, text: 'await galaxy.spinSpiralArms();', start: c.shatter + 2.0, end: c.galaxyPeak - 0.3 },
    { num: 7, text: 'await galaxy.bezierWeave(tree);', start: c.treeStart, end: c.treeStart + 1.5 },
    { num: 8, text: 'await gift.open().spiral();', start: c.treeStart + 1.8, end: c.treeStart + 3.1 },
    { num: 9, text: 'await dust.trace(ribbon);', start: c.ribbonStart, end: c.ribbonStart + 1.2 },
    { num: 10, text: `tree.tip = ${topperFn};`, start: c.topperStart, end: c.topperStart + 1.0 },
    { num: 11, text: `write("${safeTitle}");`, start: c.greetingStart, end: c.greetingStart + 1.1 },
  ];
}

function highlightJS(str) {
  const escaped = str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (escaped.trim().startsWith('//')) return `<span class="tok-comment">${escaped}</span>`;
  return escaped
    .replace(/(".*?")/g, '<span class="tok-str">$1</span>')
    .replace(/\b(const|new|await)\b/g, '<span class="tok-kw">$1</span>')
    .replace(
      /\b(wideWarp|glideTo|shatter|spinSpiralArms|bezierWeave|open|spiral|trace|heart|star|write)\b/g,
      '<span class="tok-fn">$1</span>',
    );
}

let lastCodeHtml = '';
function updateCodeOverlay(t) {
  codePanel.classList.toggle('user-hidden', !config.showCode);
  if (!config.showCode) return;

  if (t > 0.3) codePanel.classList.add('visible');
  else codePanel.classList.remove('visible');

  if (
    t > TRACKS[config.track].cues.greetingStart + 4.4 &&
    lastCodeHtml &&
    !lastCodeHtml.includes('code-cursor') &&
    lastCodeHtml.includes('write')
  )
    return;
  const script = getCodeScript();
  const c = (TRACKS[config.track] || TRACKS.star).cues;
  let html = '';
  let activeIdx = -1;
  for (let i = 0; i < script.length; i++) {
    if (t >= script[i].start) activeIdx = i;
  }

  for (let i = 0; i <= activeIdx; i++) {
    const line = script[i];
    let visibleText = '';
    if (line.text.length > 0) {
      const frac = clamp((t - line.start) / Math.max(0.01, line.end - line.start), 0, 1);
      visibleText = line.text.slice(0, Math.floor(frac * line.text.length));
    }
    const showCursor = i === activeIdx && t < c.greetingStart + 4.2;
    html +=
      `<div class="code-line">` +
      `<span class="line-num">${line.text === '' && i < activeIdx ? '' : line.num}</span>` +
      `<span class="line-text">${highlightJS(visibleText)}${showCursor ? '<span class="code-cursor"></span>' : ''}</span>` +
      `</div>`;
  }

  if (html !== lastCodeHtml) {
    codeLinesEl.innerHTML = html;
    lastCodeHtml = html;
  }
}

// ==================== 右侧祝福文案（对齐当前 BGM 乐句浮现） ====================
function buildGreetingDOM() {
  greetingTitleEl.textContent = config.title;
  greetingTitleEl.classList.toggle(
    'compact',
    Array.from(config.title).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 2 : 1), 0) > 17,
  );
  greetingToEl.textContent = config.to;
  greetingBodyEl.replaceChildren(
    ...config.lines.map((line) => {
      const el = document.createElement('div');
      el.className = 'greeting-line';
      el.textContent = line;
      return el;
    }),
  );
  greetingState = -1;
  greetingTitleEl.classList.remove('reveal');
  greetingToEl.classList.remove('reveal');
}

let greetingState = -1;
function updateGreetingOverlay(t) {
  const c = (TRACKS[config.track] || TRACKS.star).cues;
  if (t < c.greetingStart) {
    if (greetingState !== 0) {
      greetingTitleEl.classList.remove('reveal');
      greetingToEl.classList.remove('reveal');
      greetingBodyEl.querySelectorAll('.greeting-line').forEach((el) => el.classList.remove('reveal'));
      greetingState = 0;
    }
    return;
  }
  if (t >= c.greetingStart && greetingState < 1) {
    greetingTitleEl.classList.add('reveal');
    greetingState = 1;
  }
  if (t >= c.greetingStart + 0.85 && greetingState < 2) {
    greetingToEl.classList.add('reveal');
    greetingState = 2;
  }
  if (greetingState === 3) return;
  const lineEls = greetingBodyEl.querySelectorAll('.greeting-line');
  if (t > c.greetingStart + 1.5 + lineEls.length * 0.44) greetingState = 3;
  lineEls.forEach((el, idx) => {
    if (t >= c.greetingStart + 1.45 + idx * 0.44) el.classList.add('reveal');
  });
}

// ==================== 摄像头实时手势识别（比心 -> 3D 爱心，伸掌 -> 五角星） ====================
function setShapeWithEffect(newShape, sourceLabel) {
  const validShape = Object.hasOwn(SHAPE_TO_CODE, newShape) ? newShape : 'tree';
  if (config.shape === validShape) {
    if (timelineTime < TRACKS[config.track].cues.greetingStart) skipIntro();
    return;
  }
  config.shape = validShape;
  cloud.target(validShape, config.name, wallTime);
  if (timelineTime < TRACKS[config.track].cues.greetingStart) skipIntro();
  heartShapeSpring.set(validShape === 'heart' ? 1 : 0);
  starShapeSpring.set(validShape === 'star' ? 1 : 0);
  gesturePulseSpring.velocity += 5.5;
  lastCodeHtml = '';
  persistConfig(true);
  if (sheetOpen) {
    syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'shape', validShape);
  }
  if (sourceLabel) showToast(sourceLabel);
}

const toggleCamera = hands({
  getQuality: () => quality,
  zoomSpring,
  yawSpring,
  camVideo,
  camOverlay,
  camOverlayCtx,
  gestureStatusEl,
  cameraLabel,
  cameraPip,
  btnCamera,
  showToast,
  setShapeWithEffect,
});
// ==================== 设置面板 iOS 弹簧控制 ====================
let sheetOpen = false;
const sheetSpring = new Spring(0, 290, 26, 1);
const themeThumbX = new Spring(0, 340, 28, 1);
const themeThumbW = new Spring(0, 340, 28, 1);
const musicThumbX = new Spring(0, 340, 28, 1);
const musicThumbW = new Spring(0, 340, 28, 1);
const topperThumbX = new Spring(0, 340, 28, 1);
const topperThumbW = new Spring(0, 340, 28, 1);

function syncSegmentedControl(container, thumbX, thumbW, attr, value, immediate = false) {
  const btns = container.querySelectorAll('.segment-btn');
  let activeBtn = null;
  btns.forEach((b) => {
    const match = b.dataset[attr] === value;
    b.classList.toggle('active', match);
    if (match) activeBtn = b;
  });
  if (activeBtn) {
    thumbX.set(activeBtn.offsetLeft - 3, immediate);
    thumbW.set(activeBtn.offsetWidth, immediate);
  }
}

function syncBloomSliderUI(val) {
  inputBloom.value = String(val);
  inputBloom.style.setProperty('--slider-pct', `${val}%`);
  bloomValueEl.textContent = `${val}%`;
}

function applyThemeToPage(themeKey) {
  const validKey = themeKey === 'custom' || THEMES[themeKey] ? themeKey : DEFAULT_CONFIG.theme;
  config.theme = validKey;
  document.body.dataset.theme = validKey;

  if (validKey === 'custom' || ['wine', 'aurora', 'snow', 'lilac'].includes(validKey)) {
    const th = getActiveTheme(validKey);
    const cMid = new THREE.Color(th.mid);
    const r = Math.round(cMid.r * 255);
    const g = Math.round(cMid.g * 255);
    const b = Math.round(cMid.b * 255);
    document.body.style.setProperty('--accent', th.mid);
    document.body.style.setProperty('--accent-soft', th.ribbon);
    document.body.style.setProperty('--accent-glow', `rgba(${r}, ${g}, ${b}, 0.44)`);
    document.body.style.setProperty('--title-glow', `rgba(${r}, ${g}, ${b}, 0.56)`);
  } else {
    document.body.style.removeProperty('--accent');
    document.body.style.removeProperty('--accent-soft');
    document.body.style.removeProperty('--accent-glow');
    document.body.style.removeProperty('--title-glow');
  }

  themeCache = getActiveTheme(validKey);
  applyThemeColorsToScene(validKey);
  syncPaletteUI();
  lastCodeHtml = '';
}

function openSettings() {
  sheetOpen = true;
  $('particle-name').value = config.name;
  settingsBackdrop.inert = false;
  settingsSheet.scrollTop = 0;
  setTimeout(() => {
    if (sheetOpen) btnCloseSheet.focus({ preventScroll: true });
  }, 0);
  releasePointerLock();
  settingsBackdrop.classList.add('open');
  settingsBackdrop.setAttribute('aria-hidden', 'false');
  inputTitle.value = config.title;
  inputTo.value = config.to;
  inputBody.value = config.lines.join('\n');
  syncBloomSliderUI(config.bloom);
  syncPaletteUI();
  if (toggleAutoplayBtn) {
    toggleAutoplayBtn.classList.toggle('on', config.autoplay);
    toggleAutoplayBtn.setAttribute('aria-checked', String(config.autoplay));
  }
  toggleCodeBtn.classList.toggle('on', config.showCode);
  toggleCodeBtn.setAttribute('aria-checked', String(config.showCode));

  requestAnimationFrame(() => {
    syncSegmentedControl(themeSegment, themeThumbX, themeThumbW, 'theme', config.theme, true);
    syncSegmentedControl(musicSegment, musicThumbX, musicThumbW, 'track', config.track, true);
    syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'shape', config.shape || 'tree', true);
  });
  sheetSpring.set(1);
}

function closeSettings() {
  sheetOpen = false;
  btnSettings.focus({ preventScroll: true });
  settingsBackdrop.inert = true;
  settingsBackdrop.classList.remove('open');
  settingsBackdrop.setAttribute('aria-hidden', 'true');
  sheetSpring.set(0);
}

function readFormIntoConfig() {
  const ti = inputTitle.value.trim();
  const to = inputTo.value.trim();
  const ln = inputBody.value
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  config.title = ti || DEFAULT_CONFIG.title;
  config.to = to || DEFAULT_CONFIG.to;
  config.lines = ln.length ? ln : [...DEFAULT_CONFIG.lines];
}

// ==================== 主渲染循环 ====================
let timelineTime = 0;
let wallTime = 0;
let treeOrbitAngle = 0;
let galBgAngle = 0;
let shimmerWavePhase = 0;
let lastFrameTime = performance.now();

function resetAnimation() {
  timelineTime = 0;
  if (audio.enabled) bgmAudio.currentTime = 0;
  yawSpring.set(0);
  zoomSpring.set(1);
  pitchSpring.set(0.11);
  treeOrbitAngle = 0;
  galBgAngle = 0;
  shimmerWavePhase = 0;
  lastCodeHtml = '';
  greetingState = -1;
  lastFlightHapticTime = -1;
  shatterHapticFired = false;
  lastBeatHapticTime = -1;
  prevBassForHaptic = 0;
  rollingBassAvg = 0.22;
  setImmersiveIntro(true);
  buildGreetingDOM();
}

const camPosVec = new THREE.Vector3();
const camLookVec = new THREE.Vector3();
const finalCamPos = new THREE.Vector3();
const finalLookPos = new THREE.Vector3();

let renderFrame = 0;
function render(now) {
  cancelAnimationFrame(renderFrame);

  if (document.hidden) return;
  renderFrame = requestAnimationFrame(render);
  const elapsed = (now - lastFrameTime) / 1000;
  if (autoQuality && elapsed > 0 && elapsed < 1) {
    slow = elapsed > 0.032 ? slow + 1 : Math.max(0, slow - 1);
    fast = elapsed < 0.018 ? fast + 1 : 0;
    if (slow > 25 && quality > 0) {
      quality--;
      slow = fast = 0;
      handleResize();
    }
    if (fast > 360 && quality < 2) {
      quality++;
      fast = slow = 0;
      handleResize();
    }
  }

  const rawDt = clamp(elapsed, 0, 0.05);
  lastFrameTime = now;
  wallTime += rawDt;

  const trackMeta = TRACKS[config.track] || TRACKS.star;
  const c = trackMeta.cues;
  const easeP = trackMeta.easePower || 2.2;

  // 严格按真实时间推进乐句时间轴，避免画面抽搐；无音乐时圣诞树自然匀速旋转
  timelineTime += Math.min(0.25, Math.max(0, elapsed));
  const t = timelineTime;
  const isMusicActuallyPlaying = audio.enabled && !bgmAudio.paused;
  const { bass, mid, treble, beatPulse } = sampleMusicEnergy(wallTime, t >= c.treeStart);

  yawSpring.step(rawDt);
  pitchSpring.step(rawDt);
  zoomSpring.step(rawDt);
  const topperMorph = topperMorphSpring.step(rawDt);
  const wHeartRaw = clamp(heartShapeSpring.step(rawDt), 0, 1);
  const wStarRaw = clamp(starShapeSpring.step(rawDt), 0, 1);
  const shapeSum = wHeartRaw + wStarRaw;
  const wHeart = shapeSum > 1 ? wHeartRaw / shapeSum : wHeartRaw;
  const wStar = shapeSum > 1 ? wStarRaw / shapeSum : wStarRaw;
  const wTree = config.shape === 'tree' ? cloud.uniforms.uBlend.value : 1 - cloud.uniforms.uBlend.value;

  const treeAddonVis = smoothstep(0.28, 0.96, wTree);
  const bloomLevel = clamp(bloomSpring.step(rawDt), 0, 1);
  const gesturePulse = gesturePulseSpring.step(rawDt);

  // 整树重组为爱心/五角星时叠加柔和形态色晕
  const tintMix = clamp(wHeart * 0.36 + wStar * 0.38, 0, 0.42);
  if (tintMix > 0.002) {
    const heartShare = wHeart / Math.max(0.0001, wHeart + wStar);
    treeMat.uniforms.uTintColor.value.setRGB(1.0, lerp(0.88, 0.48, heartShare), lerp(0.49, 0.76, heartShare));
  }
  treeMat.uniforms.uTintMix.value = tintMix;

  const sv = sheetSpring.step(rawDt);
  if (sv > 0.002 || sheetOpen) {
    settingsBackdrop.style.opacity = clamp(sv, 0, 1).toFixed(3);
    const isBottomSheet = window.innerWidth <= 900;
    if (isBottomSheet) {
      const ty = lerp(120, 0, sv);
      settingsSheet.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
    } else {
      const sc = lerp(0.9, 1, sv);
      const ty = lerp(26, 0, sv);
      settingsSheet.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
    }
    settingsSheet.style.opacity = clamp(sv * 1.15, 0, 1).toFixed(3);

    themeThumb.style.transform = `translate3d(${themeThumbX.step(rawDt).toFixed(2)}px, 0, 0)`;
    themeThumb.style.width = `${Math.max(10, themeThumbW.step(rawDt)).toFixed(2)}px`;
    musicThumb.style.transform = `translate3d(${musicThumbX.step(rawDt).toFixed(2)}px, 0, 0)`;
    musicThumb.style.width = `${Math.max(10, musicThumbW.step(rawDt)).toFixed(2)}px`;
    topperThumb.style.transform = `translate3d(${topperThumbX.step(rawDt).toFixed(2)}px, 0, 0)`;
    topperThumb.style.width = `${Math.max(10, topperThumbW.step(rawDt)).toFixed(2)}px`;
  } else {
    settingsBackdrop.style.opacity = '0';
  }

  // ---- 1. 四幕电影级相机运镜（广角穿越 -> 指数阻尼刹停单星球 -> 拉远摇高俯瞰银河 -> 平滑落回平视圣诞树） ----
  const rawFly = clamp(t / c.arrive, 0, 1);
  // 融合曲目专属 S 曲线与指数衰减阻尼，实现高速穿越后丝滑停在唯一主星球面前
  const flightU = lerp(easeInOutPower(rawFly, easeP), easeOutExpo(rawFly), 0.42);
  const flyVelocity = Math.sin(rawFly * Math.PI) * (1 - smoothstep(0.66, 1.0, rawFly));

  introCamCurve.getPoint(flightU, camPosVec);
  introLookCurve.getPoint(flightU, camLookVec);

  // 接近主星球时按宽高比补偿距离，确保手机与电脑同比例框住主星球与星环
  const stopDistBoost = smootherstep(0.55, 1.0, rawFly);
  camPosVec.z *= lerp(1.0, aspectDistScale, stopDistBoost);

  // 第二幕：主星球面前随 BGM 节拍轻柔呼吸悬停
  const hoverMask =
    smootherstep(c.arrive - 0.7, c.arrive + 0.45, t) * (1 - smootherstep(c.shatter, c.shatter + 1.3, t));
  const beatPhase = wallTime * (trackMeta.bpm / 60) * Math.PI * 0.5;
  const hoverX = Math.sin(beatPhase) * 14 * hoverMask;
  const hoverY = Math.cos(beatPhase * 0.85) * 7 * hoverMask;
  const hoverZ = -beatPulse * 12 * hoverMask;
  const heroCamX = camPosVec.x + hoverX + yawSpring.value * 36;
  const heroCamY = camPosVec.y + hoverY;
  const heroCamZ = camPosVec.z + hoverZ;

  // 第三幕：单星球崩解为 3D 旋臂银河，镜头同步 Dolly-Out + Crane-Up 俯瞰星海
  const galaxyCamU = easeInOutPower(
    clamp((t - c.shatter) / Math.max(0.1, c.galaxyPeak - c.shatter), 0, 1),
    easeP,
  );
  const galCamAngle = (t > c.shatter ? (t - c.shatter) * 0.12 : 0) + yawSpring.value * 0.45;
  const galDist = 690 * aspectDistScale;
  const galCamX = Math.sin(galCamAngle) * galDist;
  const galCamY = 210 * lerp(1.0, 1.08, clamp(aspectDistScale - 1, 0, 1));
  const galCamZ = Math.cos(galCamAngle) * galDist;

  // 第四幕：银河通过三次贝塞尔曲线汇聚成树，镜头从高空优雅俯降回平视环绕
  const treeCamU = easeInOutPower(
    clamp((t - c.treeStart) / Math.max(0.1, c.ribbonStart - c.treeStart), 0, 1),
    easeP,
  );
  const baseTreeCamDist = ((width < height ? 645 : 705) * aspectDistScale) / zoomSpring.value;
  if (t > c.treeStart) {
    // 采用增量角速度累加：无音乐时纯匀速自然旋转，有音乐时丝滑随节拍微调流速，绝不顿挫或回跳
    const orbitSpeed = isMusicActuallyPlaying ? 0.2 + mid * 0.08 : 0.2;
    if (!['text', 'heart', 'star', 'rings', 'flake'].includes(config.shape))
      treeOrbitAngle += rawDt * orbitSpeed * 0.67;
  }
  const front = ['text', 'heart', 'star', 'rings', 'flake'].includes(config.shape);
  facing.set(front ? 1 : 0);
  facing.step(rawDt);
  const orbitYaw = treeOrbitAngle - Math.round(treeOrbitAngle / TAU) * TAU;
  const viewYaw = orbitYaw * (1 - facing.value) + yawSpring.value;
  const orbitPitch = pitchSpring.value;
  const treeCamX = Math.sin(viewYaw) * Math.cos(orbitPitch) * baseTreeCamDist;
  const treeCamY = 18 + Math.sin(orbitPitch) * baseTreeCamDist * 0.72;
  const treeCamZ = Math.cos(viewYaw) * Math.cos(orbitPitch) * baseTreeCamDist;

  const midCamX = lerp(heroCamX, galCamX, galaxyCamU);
  const midCamY = lerp(heroCamY, galCamY, galaxyCamU);
  const midCamZ = lerp(heroCamZ, galCamZ, galaxyCamU);

  // PC 端成树时自动释放沉浸式鼠标；开场穿越、主星球与银河阶段保持沉浸式隐藏指针
  setImmersiveIntro(t < c.ribbonStart - 0.6);

  // 叠加 PC 端鼠标 / 手机端增强陀螺仪视差（手机端可左右、上下平滑移动一小段距离且不越界；拖拽时自动衰减保持跟手）
  const px = parallaxXSpring.step(rawDt);
  const py = parallaxYSpring.step(rawDt);
  const dragDamp = activePointers.size > 0 ? 0.25 : 1.0;
  const ampX = isUsingGyro ? lerp(74, 58, treeCamU) : lerp(32, 22, treeCamU);
  const ampY = isUsingGyro ? lerp(52, 40, treeCamU) : lerp(20, 14, treeCamU);
  const lookAmpX = isUsingGyro ? lerp(18, 12, treeCamU) : lerp(10, 5, treeCamU);
  const lookAmpY = isUsingGyro ? lerp(12, 8, treeCamU) : lerp(6, 4, treeCamU);
  const parallaxPosX = px * ampX * dragDamp;
  const parallaxPosY = py * ampY * dragDamp;
  const parallaxLookX = px * lookAmpX * dragDamp;
  const parallaxLookY = py * lookAmpY * dragDamp;

  finalCamPos.set(
    lerp(midCamX, treeCamX, treeCamU) + parallaxPosX,
    lerp(midCamY, treeCamY, treeCamU) + parallaxPosY,
    lerp(midCamZ, treeCamZ, treeCamU),
  );
  finalLookPos.set(
    lerp(lerp(camLookVec.x, 0, galaxyCamU), 0, treeCamU) + parallaxLookX,
    lerp(lerp(camLookVec.y, 4, galaxyCamU), width < height ? -28 : 6, treeCamU) + parallaxLookY,
    lerp(lerp(camLookVec.z, 0, galaxyCamU), 0, treeCamU),
  );

  // 动态广角镜头：高速穿行时冲至曲目定制超广角 FOV（96°~104°），停驻主星球收至 56°，俯瞰银河微扩至 60°，成树后落回 50°
  const warpBoost = Math.pow(flyVelocity, 0.85) * (c.warpFov - 56 + bass * 4.5);
  const targetFov = lerp(lerp(56 + warpBoost, 60 + beatPulse * 1.5, galaxyCamU), 50, treeCamU);
  if (Math.abs(camera.fov - targetFov) > 0.04) {
    camera.fov = lerp(camera.fov, targetFov, 0.14);
    camera.updateProjectionMatrix();
  }

  camera.position.copy(finalCamPos);
  camera.lookAt(finalLookPos);
  // 广角穿行时的电影级机翼侧倾（bank roll）
  camera.rotation.z += Math.sin(flightU * Math.PI * 2.5) * 0.15 * flyVelocity * (1 - galaxyCamU);

  // 马达震动反馈（针对安卓马达起振时长优化）：飞行阶段脉冲震动；主星球碎裂双段震动；成树后仅在音乐实际播放时随节拍震动，无音乐不震
  rollingBassAvg = lerp(rollingBassAvg, bass, 0.04);
  if (t > 0.25 && t < c.arrive - 0.15) {
    if (flyVelocity > 0.22) {
      const flightInterval = lerp(0.3, 0.18, flyVelocity);
      if (wallTime - lastFlightHapticTime >= flightInterval) {
        const dur = Math.round(lerp(22, 42, flyVelocity));
        triggerHaptic(dur);
        lastFlightHapticTime = wallTime;
      }
    }
  } else if (t >= c.shatter && !shatterHapticFired && t < c.shatter + 0.5) {
    shatterHapticFired = true;
    triggerHaptic([36, 48, 28]);
  } else if (t >= c.treeStart) {
    if (isMusicActuallyPlaying) {
      const beatPeriod = 60 / trackMeta.bpm;
      const minBeatGap = Math.max(0.28, beatPeriod * 0.55);
      const bassRise = bass - prevBassForHaptic;
      const bassHit = (bass > Math.max(0.16, rollingBassAvg * 1.16) && bassRise > 0.018) || bass > 0.42;
      const bpmFallbackHit = wallTime - lastBeatHapticTime >= beatPeriod * 0.98;
      if (wallTime - lastBeatHapticTime >= minBeatGap && (bassHit || bpmFallbackHit)) {
        const intensity = clamp(Math.max(bass, beatPulse), 0.2, 1.0);
        const dur = Math.round(lerp(24, 46, intensity));
        triggerHaptic(dur);
        lastBeatHapticTime = wallTime;
      }
    }
  }
  prevBassForHaptic = bass;

  // ---- 2. 银河背景与超广角星际跃迁光痕 ----
  galBgMat.uniforms.uTime.value = wallTime;
  galBgMat.uniforms.uBeat.value = beatPulse;
  galBgAngle += rawDt * (0.01 + (isMusicActuallyPlaying ? mid * 0.006 : 0));
  galBgPoints.rotation.z = galBgAngle;

  const warpStrength = flyVelocity * (1 - galaxyCamU);
  warpMat.opacity = clamp(warpStrength * 0.8 * (0.72 + bass * 0.55), 0, 0.92);
  if (warpMat.opacity > 0.01) {
    const stretch = 1.4 + warpStrength * 4.6 + bass * 1.1;
    for (let i = 0; i < WARP_COUNT; i++) {
      const ws = warpSeeds[i];
      ws.z += rawDt * (660 + warpStrength * 1480) * ws.spd;
      if (ws.z > camera.position.z + 240) ws.z = camera.position.z - 2100;
      const l = ws.len * stretch;
      warpPositions[i * 6] = ws.x;
      warpPositions[i * 6 + 1] = ws.y;
      warpPositions[i * 6 + 2] = ws.z;
      warpPositions[i * 6 + 3] = ws.x;
      warpPositions[i * 6 + 4] = ws.y;
      warpPositions[i * 6 + 5] = ws.z - l;
    }
    warpGeo.attributes.position.needsUpdate = true;
  }

  // ---- 3. 3 颗掠过配角星球自然退隐 + 唯一居中主星球随节拍蓄能并分层崩解 ----
  const passingFade = 1 - smootherstep(c.arrive * 0.72, c.arrive + 0.5, t);
  const heroDissolve = easeInOutPower(clamp((t - c.shatter) / 2.15, 0, 1), easeP);
  const heroRingDissolve = easeInOutPower(clamp((t - (c.shatter - 0.18)) / 1.75, 0, 1), easeP);
  const heroVis = 1 - smootherstep(c.shatter + 1.75, c.shatter + 2.45, t);

  for (let idx = 0; idx < planetRecords.length; idx++) {
    const p = planetRecords[idx];
    p.pMat.uniforms.uTime.value = wallTime;
    p.pMat.uniforms.uBeat.value = beatPulse;
    p.rMat.uniforms.uTime.value = wallTime;
    p.sphere.rotation.y = wallTime * (p.spec.isHero ? 0.16 : 0.12 + idx * 0.03);
    p.ringMesh.rotation.z = wallTime * (p.spec.isHero ? 0.09 + beatPulse * 0.04 : 0.07 + idx * 0.02);

    if (p.spec.isHero) {
      // 主星球在停驻期随 BGM 轻微脉动呼吸
      const breatheScale = 1 + (beatPulse * 0.028 + bass * 0.018) * (1 - heroDissolve);
      p.grp.scale.setScalar(breatheScale);
      p.pMat.uniforms.uDissolve.value = heroDissolve;
      p.rMat.uniforms.uDissolve.value = heroRingDissolve;
      p.grp.visible = heroVis > 0.004;
      p.pMat.uniforms.uOpacity.value = heroVis;
      p.rMat.uniforms.uOpacity.value = heroVis * 0.94;
      p.haloMat.opacity = (0.5 + beatPulse * 0.24 + heroDissolve * 0.42) * heroVis;
    } else {
      p.pMat.uniforms.uDissolve.value = 0;
      p.rMat.uniforms.uDissolve.value = 0;
      p.grp.visible = passingFade > 0.004;
      p.pMat.uniforms.uOpacity.value = passingFade;
      p.rMat.uniforms.uOpacity.value = passingFade * 0.88;
      p.haloMat.opacity = (0.42 + bass * 0.14) * passingFade;
    }
  }

  // ---- 4. 多档超密粒子：唯一主星球分层化粉 -> 三次贝塞尔曲线铺展 3D 旋臂银河 -> 螺旋贝塞尔聚合成树 ----
  if (t >= c.shatter - 0.15) {
    treePoints.visible = true;
    treeMat.uniforms.uTime.value = wallTime;
    treeMat.uniforms.uBeat.value = beatPulse;

    const shatterSpan = Math.max(1.8, (c.galaxyPeak - c.shatter) * 0.72);
    const peelStagger = Math.min(1.55, (c.galaxyPeak - c.shatter) * 0.34);
    const galSpinPhase = Math.max(0, t - c.shatter) * c.galaxySpin * (1 + bass * 0.06);

    const treeWindow = Math.max(2.6, c.ribbonStart - c.treeStart);
    const treeDur = treeWindow * 0.62;
    const treeStagger = treeWindow * 0.46;
    if (t > c.topperStart - 0.5) {
      shimmerWavePhase =
        (shimmerWavePhase + rawDt * (0.24 + (isMusicActuallyPlaying ? mid * 0.14 : 0))) % 1.55;
    }
    const shimmerWaveH = t > c.topperStart - 0.5 ? 1.25 - shimmerWavePhase : -2;

    cloud.step(wallTime);
    cloud.uniforms.uClock.value.set(t - c.shatter, shatterSpan, peelStagger, galSpinPhase);
    cloud.uniforms.uGrowth.value.set(t - c.treeStart, treeDur, treeStagger, shimmerWaveH);
    cloud.uniforms.uPulse.value.set(gesturePulse, treble, wHeart, 0);
  } else {
    treePoints.visible = false;
  }

  // ---- 5. 3D 礼盒浮现开盒、能量波纹与树底圆形音乐频谱可视化环 ----
  const boxIntroStart = c.treeStart - 0.9;
  const introBoxVis =
    smootherstep(boxIntroStart, boxIntroStart + 0.9, t) *
    (1 - smootherstep(c.treeStart + 1.8, c.treeStart + 3.0, t));
  const permanentBoxVis = smootherstep(c.ribbonStart - 1.4, c.ribbonStart + 0.4, t);
  const boxAlpha = Math.max(introBoxVis, permanentBoxVis * 0.92 * treeAddonVis);

  giftGroup.visible = boxAlpha > 0.01;
  if (giftGroup.visible) {
    const openP = t < c.treeStart + 3.2 ? smootherstep(c.treeStart - 0.1, c.treeStart + 1.1, t) : 0;
    const sc =
      t < c.treeStart + 3.2
        ? lerp(0.45, 1.12, smootherstep(boxIntroStart, boxIntroStart + 1.0, t))
        : 0.88 * lerp(0.65, 1.0, treeAddonVis);
    giftGroup.scale.setScalar(sc);
    giftGroup.rotation.y = wallTime * 0.25;
    lidPivot.rotation.x = -openP * 0.62;
    lidPivot.position.y = BOX_S * 0.82 + openP * 8;

    boxBodyMat.opacity = boxAlpha * 0.28;
    boxEdgeMat.opacity = boxAlpha * 0.78;
    boxRibMat.opacity = boxAlpha * 0.88;
    giftHaloMat.opacity = boxAlpha * (0.36 + openP * 0.38 + beatPulse * 0.16);
  }

  // 树底圆形音频频谱环：音乐实际播放时按真实频谱实时跳动，暂停或静音时平滑淡出
  const visTarget =
    isMusicActuallyPlaying && t > c.ribbonStart - 1.2
      ? smootherstep(c.ribbonStart - 1.2, c.ribbonStart + 0.6, t)
      : 0;
  visFade = lerp(visFade, visTarget, visTarget > visFade ? 0.1 : 0.08);
  if (visFade > 0.008) {
    audioVisGroup.visible = true;
    audioVisGroup.rotation.y += rawDt * (0.16 + mid * 0.12);
    visInnerRing.scale.setScalar(1 + bass * 0.065);
    visInnerRingMat.opacity = visFade * (0.46 + bass * 0.36);

    const halfCount = VIS_BAR_COUNT >> 1;
    const freqData = audio.spectrum;
    const maxBin = freqData ? Math.min(52, freqData.length - 1) : 48;
    for (let i = 0; i < VIS_BAR_COUNT; i++) {
      const sym = i < halfCount ? i : VIS_BAR_COUNT - 1 - i;
      const binRatio = sym / Math.max(1, halfCount - 1);
      const binIdx = 1 + Math.floor(Math.pow(binRatio, 1.15) * (maxBin - 1));
      const rawAmp =
        freqData && freqData.length > binIdx
          ? freqData[binIdx] / 255
          : beatPulse * (0.4 + 0.4 * Math.sin(wallTime * 5 + i * 0.3));
      visBins[i] = lerp(visBins[i], rawAmp, 0.34);

      const amp = visBins[i];
      const radialLen = 5 + Math.pow(amp, 1.22) * 28 + bass * 4;
      const barH = 1.7 + amp * 16;
      const ang = (i / VIS_BAR_COUNT) * TAU;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const midR = VIS_BASE_RADIUS + radialLen * 0.5;

      visDummy.position.set(ca * midR, barH * 0.35, sa * midR);
      visDummy.rotation.set(0, -ang + Math.PI / 2, 0);
      visDummy.scale.set(1, barH, radialLen);
      visDummy.updateMatrix();
      visBarsMesh.setMatrixAt(i, visDummy.matrix);

      const waveR = VIS_BASE_RADIUS + radialLen + 7;
      visWavePositions[i * 3] = ca * waveR;
      visWavePositions[i * 3 + 1] = barH * 0.65 + 2.5;
      visWavePositions[i * 3 + 2] = sa * waveR;
    }
    visBarsMesh.instanceMatrix.needsUpdate = true;
    visWaveGeo.attributes.position.needsUpdate = true;
    visBarMat.opacity = visFade * (0.34 + beatPulse * 0.12);
    visWaveMat.opacity = visFade * (0.62 + treble * 0.32);
  } else {
    audioVisGroup.visible = false;
  }

  if (t >= c.shatter + 0.1 && t <= c.shatter + 2.3) {
    const wp = easeOutQuint((t - (c.shatter + 0.1)) / 2.2);
    const rScale = 36 + wp * 380;
    shockRing.position.set(0, 12, 0);
    shockRing.scale.set(rScale, rScale, 1);
    shockRingMat.opacity = (1 - wp) * 0.62;
    shockRing.visible = true;
  } else if (t >= c.treeStart + 0.2 && t <= c.treeStart + 2.0) {
    const wp = easeOutQuint((t - (c.treeStart + 0.2)) / 1.8);
    const rScale = 16 + wp * 215;
    shockRing.position.set(0, TREE_BOTTOM - 4, 0);
    shockRing.scale.set(rScale, rScale, 1);
    shockRingMat.opacity = (1 - wp) * 0.66;
    shockRing.visible = true;
  } else if (t > c.ribbonStart - 1.0) {
    const rip = (wallTime * 0.28) % 1;
    const rScale = 52 + rip * 185;
    shockRing.position.set(0, TREE_BOTTOM - 4, 0);
    shockRing.scale.set(rScale, rScale, 1);
    const quietScale = lerp(1.0, 0.35, visFade);
    shockRingMat.opacity =
      smootherstep(c.ribbonStart - 1.0, c.ribbonStart + 1.0, t) *
      (1 - rip) *
      (0.24 + beatPulse * 0.14) *
      quietScale;
    shockRing.visible = shockRingMat.opacity > 0.008;
  } else {
    shockRing.visible = false;
  }

  // ---- 6. 宽轨双螺旋光丝盘旋升空 ----
  const spiralStart = c.treeStart + 0.35;
  const spiralEnd = c.ribbonStart + 0.3;
  if (t >= spiralStart && t <= spiralEnd) {
    const p = clamp((t - spiralStart) / Math.max(0.1, spiralEnd - spiralStart - 0.55), 0, 1);
    const fade = 1 - smootherstep(spiralEnd - 0.75, spiralEnd, t);
    const maxIdx = Math.max(1, Math.floor(p * SPIRAL_SEGMENTS));

    for (let i = 0; i <= SPIRAL_SEGMENTS; i++) {
      const f = Math.min(i, maxIdx) / SPIRAL_SEGMENTS;
      const a = getSpiralPos(f, 0, 1.0);
      const b = getSpiralPos(f, Math.PI, 0.86);
      spiralLinePos1[i * 3] = a.x;
      spiralLinePos1[i * 3 + 1] = a.y;
      spiralLinePos1[i * 3 + 2] = a.z;
      spiralLinePos2[i * 3] = b.x;
      spiralLinePos2[i * 3 + 1] = b.y;
      spiralLinePos2[i * 3 + 2] = b.z;
    }
    spiralGeo1.attributes.position.needsUpdate = true;
    spiralGeo2.attributes.position.needsUpdate = true;
    spiralGeo1.setDrawRange(0, maxIdx + 1);
    spiralGeo2.setDrawRange(0, maxIdx + 1);
    spiralMat1.opacity = 0.88 * fade;
    spiralMat2.opacity = 0.44 * fade;
    spiralLine1.visible = true;
    spiralLine2.visible = true;

    const head = getSpiralPos(p, 0, 1.0);
    orbHeadSprite.position.set(head.x, head.y, head.z);
    const headScale = (70 + smootherstep(0.84, 1.0, p) * 34) * (1 + beatPulse * 0.22);
    orbHeadSprite.scale.set(headScale, headScale, 1);
    orbHeadMat.opacity = 0.96 * fade;
    orbHeadSprite.visible = true;
  } else {
    spiralLine1.visible = false;
    spiralLine2.visible = false;
    orbHeadSprite.visible = false;
  }

  // ---- 7. 132 颗立体彩球装饰 ----
  const ornStart = c.ribbonStart - 1.8;
  if (t > ornStart && treeAddonVis > 0.01) {
    ornMesh.visible = true;
    for (let i = 0; i < ORNAMENT_COUNT; i++) {
      const o = ornData[i];
      const op = easeOutQuint(clamp((t - ornStart - o.delay * 1.45) / 1.35, 0, 1));
      const sc =
        o.scale * op * treeAddonVis * (0.92 + 0.08 * Math.sin(wallTime * 2.6 + o.phase) + beatPulse * 0.14);
      dummyObj.position.set(o.x, o.y, o.z);
      dummyObj.scale.setScalar(sc);
      dummyObj.updateMatrix();
      ornMesh.setMatrixAt(i, dummyObj.matrix);
    }
    ornMesh.instanceMatrix.needsUpdate = true;
  } else {
    ornMesh.visible = false;
  }

  // ---- 8. 2,400 颗绕树螺旋流光带 ----
  if (t >= c.ribbonStart && treeAddonVis > 0.01) {
    ribbonPoints.visible = true;
    ribMat.uniforms.uTime.value = wallTime;
    ribMat.uniforms.uBeat.value = beatPulse;
    const ribProg = easeInOutPower(clamp((t - c.ribbonStart) / 2.8, 0, 1), easeP);
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const rd = ribData[i];
      if (rd.p > ribProg) {
        ribAlphas[i] = 0;
      } else {
        const headGlow = rd.p > ribProg - 0.055 && ribProg < 1 ? 1.55 : 1.0;
        ribAlphas[i] = clamp(rd.baseAlpha * headGlow * treeAddonVis * (0.9 + beatPulse * 0.22), 0, 1);
      }
    }
    ribGeo.attributes.aAlpha.needsUpdate = true;
  } else {
    ribbonPoints.visible = false;
  }

  // ---- 9. 960 颗 3D 树顶粒子（圣诞树形态时显示，整树重组时平滑隐去） ----
  if (t >= c.topperStart && treeAddonVis > 0.01) {
    topperPoints.visible = true;
    topMat.uniforms.uTime.value = wallTime;
    topMat.uniforms.uBeat.value = beatPulse;
    const topP = easeOutQuint(clamp((t - c.topperStart) / 2.2, 0, 1));
    if (topperMorph < 0.96) {
      const pulse = 1 + 0.042 * Math.sin((t - c.topperStart) * 2.8) + beatPulse * 0.065 + gesturePulse * 0.08;
      const centerTopY = TREE_TOP + 30;
      const topSwirl = Math.pow(1 - topP, 2.2) * 2.2;
      const cts = Math.cos(topSwirl);
      const sts = Math.sin(topSwirl);

      for (let i = 0; i < TOPPER_COUNT; i++) {
        const tp = topperData[i];
        const tx = lerp(tp.heartX, tp.starX, topperMorph) * pulse;
        const ty = centerTopY + (lerp(tp.heartY, tp.starY, topperMorph) - centerTopY) * pulse;
        const tz = lerp(tp.heartZ, tp.starZ, topperMorph) * pulse;
        const bx = lerp(tp.sx, tx, topP);
        const bz = lerp(tp.sz, tz, topP);

        topPositions[i * 3] = bx * cts - bz * sts;
        topPositions[i * 3 + 1] = lerp(tp.sy, ty, topP);
        topPositions[i * 3 + 2] = bx * sts + bz * cts;
        topAlphas[i] = tp.baseAlpha * topP * treeAddonVis;
      }
      topGeo.attributes.position.needsUpdate = true;
      topGeo.attributes.aAlpha.needsUpdate = true;
    }
    topperHalo.visible = true;
    const hs = (96 + beatPulse * 24 + gesturePulse * 26) * topP;
    topperHalo.scale.set(hs, hs, 1);
    topperHaloMat.opacity = 0.44 * topP * treeAddonVis;
  } else {
    topperPoints.visible = false;
    topperHalo.visible = false;
  }

  // ---- 10. 飘落星雪 ----
  const snowFade = smootherstep(c.treeStart - 1.2, c.ribbonStart, t);
  snowMat.uniforms.uOpacity.value = snowFade;
  snowMat.uniforms.uTime.value = wallTime;
  if (snowFade > 0.01) {
    snowPoints.visible = true;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const sn = snowData[i];
      sn.y += sn.vy * rawDt;
      if (sn.y < -360) sn.y = 360;
      snowPos[i * 3] = sn.baseX + Math.sin(wallTime * sn.spd + snowPhase[i]) * sn.drift;
      snowPos[i * 3 + 1] = sn.y;
    }
    snowGeo.attributes.position.needsUpdate = true;
  } else {
    snowPoints.visible = false;
  }

  const lit = smoothstep(c.ribbonStart, c.topperStart + 0.6, t) * treeAddonVis;
  jewels(
    camera,
    wallTime,
    lit,
    treeAddonVis * topperMorph * smoothstep(c.topperStart, c.topperStart + 1, t),
    beatPulse,
    themeCache,
  );
  compositeMat.uniforms.uSkyTime.value = wallTime;
  compositeMat.uniforms.uFloor.value = lit > 0.01 ? 0.5 - (0.355 * zoomSpring.value) / aspectDistScale : 0;
  if (topperMorph > 0.96) topperPoints.visible = false;
  fx.frame(wallTime, t, c, themeCache, rawDt);
  gallery.frame(t > c.greetingStart, wallTime);

  // ---- 11. GPU 双通道 HDR 辉光合成 ----
  renderer.setRenderTarget(sceneRT);
  renderer.clear();
  renderer.render(scene, camera);

  const bloomStrength = lerp(0.0, 1.58, bloomLevel) * (0.93 + beatPulse * 0.2);
  if (bloomStrength > 0.008) {
    postQuad.material = thresholdMat;
    thresholdMat.uniforms.tDiffuse.value = sceneRT.texture;
    renderer.setRenderTarget(bloomRT1);
    renderer.render(postScene, postCam);

    postQuad.material = blurMat;
    for (let iter = 0; iter < (quality ? 2 : 1); iter++) {
      blurMat.uniforms.tDiffuse.value = bloomRT1.texture;
      blurMat.uniforms.uDirection.value.set(1.35 + iter * 0.65, 0);
      renderer.setRenderTarget(bloomRT2);
      renderer.render(postScene, postCam);

      blurMat.uniforms.tDiffuse.value = bloomRT2.texture;
      blurMat.uniforms.uDirection.value.set(0, 1.35 + iter * 0.65);
      renderer.setRenderTarget(bloomRT1);
      renderer.render(postScene, postCam);
    }
  }

  postQuad.material = compositeMat;
  compositeMat.uniforms.tScene.value = sceneRT.texture;
  compositeMat.uniforms.tBloom.value = bloomRT1.texture;
  compositeMat.uniforms.uBloomStrength.value = bloomStrength;
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);

  updateCodeOverlay(t);
  updateGreetingOverlay(t);
  $('loader').hidden = true;
}

// ==================== 交互与设置面板事件绑定 ====================
bgmHint.addEventListener('click', () => {
  loadTrack(config.track, true);
});

btnReplay.addEventListener('click', () => {
  resetAnimation();
  showToast('已重播广角星河穿越与圣诞树动效');
});

btnCamera.addEventListener('click', toggleCamera);
btnMusic.addEventListener('click', toggleMusic);
btnSettings.addEventListener('click', openSettings);
btnCloseSheet.addEventListener('click', closeSettings);

settingsBackdrop.addEventListener('click', (e) => {
  if (e.target === settingsBackdrop) closeSettings();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetOpen) closeSettings();
});

inputBloom.addEventListener('input', () => {
  const val = Number(inputBloom.value);
  config.bloom = val;
  syncBloomSliderUI(val);
  bloomSpring.set(val / 100);
  persistConfig(true);
});

themeSegment.addEventListener('click', (e) => {
  const btn = e.target.closest('.segment-btn');
  if (!btn) return;
  const themeKey = btn.dataset.theme;
  if (themeKey !== 'custom' && !THEMES[themeKey]) return;
  applyThemeToPage(themeKey);
  syncSegmentedControl(themeSegment, themeThumbX, themeThumbW, 'theme', themeKey);

  if (themeKey !== 'custom') {
    const recTopper = THEMES[themeKey].defaultTopper;
    config.topper = recTopper;
    topperMorphSpring.set(recTopper === 'star' ? 1 : 0);
  }
  persistConfig(true);
});

[
  [colorPrimary, 0],
  [colorSecondary, 1],
  [colorHighlight, 2],
].forEach(([inputEl, idx]) => {
  if (!inputEl) return;
  inputEl.addEventListener('input', () => {
    if (!Array.isArray(config.colors) || config.colors.length < 3) {
      config.colors = [...DEFAULT_CUSTOM_COLORS];
    }
    config.colors[idx] = normalizeHex(inputEl.value, DEFAULT_CUSTOM_COLORS[idx]);
    applyThemeToPage('custom');
    syncSegmentedControl(themeSegment, themeThumbX, themeThumbW, 'theme', 'custom');
    persistConfig(true);
  });
});

musicSegment.addEventListener('click', (e) => {
  const btn = e.target.closest('.segment-btn');
  if (!btn) return;
  const trackKey = btn.dataset.track;
  if (!TRACKS[trackKey]) return;
  syncSegmentedControl(musicSegment, musicThumbX, musicThumbW, 'track', trackKey);
  clearAutoplayUnlock();
  switchMusic(trackKey);
  persistConfig(true);
});

topperSegment.addEventListener('click', (e) => {
  const btn = e.target.closest('.segment-btn');
  if (!btn) return;
  const nextShape = btn.dataset.shape;
  if (!nextShape) return;
  const labels = {
    tree: '粒子已恢复为圣诞树',
    heart: '整树粒子已重组为 3D 爱心',
    star: '整树粒子已重组为立体五角星',
  };
  setShapeWithEffect(nextShape, labels[nextShape]);
  syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'shape', nextShape);
});

if (toggleAutoplayBtn) {
  toggleAutoplayBtn.addEventListener('click', () => {
    config.autoplay = !config.autoplay;
    toggleAutoplayBtn.classList.toggle('on', config.autoplay);
    toggleAutoplayBtn.setAttribute('aria-checked', String(config.autoplay));
    persistConfig(true);
    showToast(
      config.autoplay ? '分享链接打开时将自动渐入播放 BGM' : '分享链接打开时默认静音，由好友手动开启',
    );
  });
}

toggleCodeBtn.addEventListener('click', () => {
  config.showCode = !config.showCode;
  toggleCodeBtn.classList.toggle('on', config.showCode);
  toggleCodeBtn.setAttribute('aria-checked', String(config.showCode));
  codePanel.classList.toggle('user-hidden', !config.showCode);
  persistConfig(true);
});

btnCopyLink.addEventListener('click', async () => {
  if (sheetOpen) {
    readFormIntoConfig();
    persistConfig(true);
    buildGreetingDOM();
  }
  const shareUrl = buildShareUrl();
  const bgmNote =
    config.track === 'local' || $('album').childElementCount
      ? '不含本地音乐与照片'
      : config.autoplay
        ? '自动播放视浏览器设置而定'
        : '默认静音';
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast(`已复制链接（${bgmNote}）`);
  } catch (_) {
    window.prompt('复制以下专属链接分享给好友：', shareUrl);
  }
});

btnApply.addEventListener('click', () => {
  readFormIntoConfig();
  persistConfig(true);
  closeSettings();
  resetAnimation();
  showToast('已保存定制内容并同步到链接');
});

let themeCache = getActiveTheme(),
  facing = new Spring(['text', 'heart', 'star', 'rings', 'flake'].includes(config.shape) ? 1 : 0, 22, 10);
function skipIntro() {
  timelineTime = TRACKS[config.track].cues.greetingStart + 6;
  lastFrameTime = performance.now();
}
function switchMusic(key) {
  const prior = TRACKS[config.track].cues.greetingStart;
  const start = () => {
    const next = TRACKS[key].cues.greetingStart;
    timelineTime = timelineTime >= prior ? next + timelineTime - prior : (timelineTime * next) / prior;
    loadTrack(key, true, 900, false);
    persistConfig();
  };
  if (audio.enabled) fadeAudioVolume(0, 310, start);
  else start();
}
const fx = effects(canvas, cloud.uniforms.uFinger.value, skipIntro);
const gallery = studio({
  config,
  TRACKS,
  $,
  showToast,
  buildShareUrl,
  persistConfig,
  switchMusic,
  readFormIntoConfig,
  cloud,
  clock: () => wallTime,
  skipIntro,
  closeSettings,
  setQuality(value) {
    autoQuality = value === 'auto';
    quality = autoQuality ? (width < 720 ? 0 : 1) : Number(value);
    handleResize();
  },
  capture() {
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    return canvas;
  },
  volume: audio.volume,
});
if (matchMedia('(prefers-reduced-motion: reduce)').matches) skipIntro();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) requestAnimationFrame(render);
});
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  window.noelError();
});

setImmersiveIntro(true);
applyThemeToPage(config.theme);

topperMorphSpring.set(config.topper === 'star' ? 1 : 0, true);
heartShapeSpring.set(config.shape === 'heart' ? 1 : 0, true);
starShapeSpring.set(config.shape === 'star' ? 1 : 0, true);
bloomSpring.set(config.bloom / 100, true);
syncBloomSliderUI(config.bloom);
buildGreetingDOM();
if (config.autoplay) {
  startAutoplayBgm();
} else {
  updateMusicButtonUI();
}
renderFrame = requestAnimationFrame(render);
