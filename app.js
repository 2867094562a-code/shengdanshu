import * as THREE from './vendor/three.module.min.js';

// ==================== iOS 弹簧物理引擎 ====================
class Spring {
  constructor(value, stiffness = 240, damping = 24, mass = 1) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
    this.mass = mass;
  }

  set(target, immediate = false) {
    this.target = target;
    if (immediate) {
      this.value = target;
      this.velocity = 0;
    }
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.033);
    const force = -this.stiffness * (this.value - this.target);
    const damper = -this.damping * this.velocity;
    const accel = (force + damper) / this.mass;
    this.velocity += accel * clampedDt;
    this.value += this.velocity * clampedDt;
    if (Math.abs(this.value - this.target) < 0.0004 && Math.abs(this.velocity) < 0.0004) {
      this.value = this.target;
      this.velocity = 0;
    }
    return this.value;
  }
}

// ==================== 数学与 C2 连续非线性缓动 ====================
const TAU = Math.PI * 2;
const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const smootherstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const easeOutQuint = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 5);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * clamp(t, 0, 1)));

const isMobileDevice =
  /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 820;

// ==================== 四大主题（宇宙星球、银河、星云、圣诞树全链路同色系） ====================
const THEMES = {
  rose: {
    name: '浪漫粉金',
    defaultTopper: 'heart',
    bgCenter: '#1b0718',
    bgEdge: '#040107',
    core: '#fff4fa',
    mid: '#ff8ec9',
    deep: '#b52878',
    ornA: '#ff6fb7',
    ornB: '#ffd49b',
    ribbon: '#ffd6eb',
    wire: '#ff86ca',
    planetA: '#ff9ad0',
    planetB: '#53123f',
    planetRim: '#ffd4ee',
    ringInner: '#ffcce8',
    ringOuter: '#ff6bb8',
    nebulaA: '#c42d82',
    nebulaB: '#5e1a58',
    boxFace: '#ff78be',
    boxRibbon: '#fff2f8',
  },
  classic: {
    name: '红绿金',
    defaultTopper: 'star',
    bgCenter: '#081b12',
    bgEdge: '#020604',
    core: '#fff8e2',
    mid: '#3ed87d',
    deep: '#0e6b38',
    ornA: '#ff3b4e',
    ornB: '#ffd052',
    ribbon: '#ffe28c',
    wire: '#5ae08c',
    planetA: '#f5b841',
    planetB: '#0f4c2c',
    planetRim: '#ffe599',
    ringInner: '#ffe085',
    ringOuter: '#e83b4e',
    nebulaA: '#136e3b',
    nebulaB: '#8c1b29',
    boxFace: '#d92638',
    boxRibbon: '#ffda78',
  },
  frost: {
    name: '极光冰蓝',
    defaultTopper: 'star',
    bgCenter: '#06182c',
    bgEdge: '#01040a',
    core: '#f2fbff',
    mid: '#6ad0ff',
    deep: '#2957d6',
    ornA: '#8de4ff',
    ornB: '#c99eff',
    ribbon: '#d4f4ff',
    wire: '#76d4ff',
    planetA: '#7cd8ff',
    planetB: '#16286b',
    planetRim: '#d9f6ff',
    ringInner: '#c8f0ff',
    ringOuter: '#8478ff',
    nebulaA: '#1f6fd4',
    nebulaB: '#48289c',
    boxFace: '#48a4f5',
    boxRibbon: '#eaf8ff',
  },
  gold: {
    name: '鎏金黑曜',
    defaultTopper: 'star',
    bgCenter: '#1c1205',
    bgEdge: '#050301',
    core: '#fffbef',
    mid: '#f7c45e',
    deep: '#9e5912',
    ornA: '#ffe294',
    ornB: '#f29530',
    ribbon: '#fff0c4',
    wire: '#faca66',
    planetA: '#ffd278',
    planetB: '#4a2908',
    planetRim: '#fff0c2',
    ringInner: '#ffe6a3',
    ringOuter: '#e38d24',
    nebulaA: '#b56e18',
    nebulaB: '#592e08',
    boxFace: '#cc8c2e',
    boxRibbon: '#fff4d6',
  },
};

// ==================== 圣诞背景音乐曲库（含 BPM 节奏曲线参数） ====================
const TRACKS = {
  star: { title: '圣诞星 - 周杰伦', src: 'music/圣诞星-周杰伦.m4a', bpm: 78, tempoScale: 0.93 },
  last: { title: 'Last Christmas', src: 'music/Last Christmas.m4a', bpm: 108, tempoScale: 1.02 },
  all: { title: 'All I Want for Christmas Is You', src: 'music/All I Want for Christmas Is You.m4a', bpm: 150, tempoScale: 1.14 },
};

// ==================== 默认配置与 URL 专属链接编解码 ====================
const DEFAULT_CONFIG = {
  theme: 'rose',
  topper: 'heart',
  track: 'star',
  bloom: 32,
  showCode: !isMobileDevice,
  title: 'Merry Christmas',
  to: 'TO: 亲爱的你',
  lines: [
    '圣诞快乐！',
    '但愿这个冬天，爱与好运同在，',
    '在无法预料的未来里，',
    '我们平安就好。',
    '祝眉目舒展，顺问冬安。',
  ],
};

function encodeConfigToUrlParam(cfg) {
  const payload = {
    t: cfg.theme,
    p: cfg.topper,
    m: cfg.track,
    b: Math.round(cfg.bloom),
    c: cfg.showCode ? 1 : 0,
    ti: cfg.title,
    to: cfg.to,
    ln: cfg.lines,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeConfigFromUrlParam(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return {
      theme: THEMES[parsed.t] ? parsed.t : DEFAULT_CONFIG.theme,
      topper: parsed.p === 'star' || parsed.p === 'heart' ? parsed.p : DEFAULT_CONFIG.topper,
      track: TRACKS[parsed.m] ? parsed.m : DEFAULT_CONFIG.track,
      bloom: typeof parsed.b === 'number' ? clamp(parsed.b, 0, 100) : DEFAULT_CONFIG.bloom,
      showCode: parsed.c !== 0,
      title: typeof parsed.ti === 'string' && parsed.ti.trim() ? parsed.ti.trim() : DEFAULT_CONFIG.title,
      to: typeof parsed.to === 'string' && parsed.to.trim() ? parsed.to.trim() : DEFAULT_CONFIG.to,
      lines:
        Array.isArray(parsed.ln) && parsed.ln.length > 0
          ? parsed.ln.map((s) => String(s)).filter(Boolean)
          : [...DEFAULT_CONFIG.lines],
    };
  } catch (_) {
    return null;
  }
}

function loadInitialConfig() {
  const params = new URLSearchParams(window.location.search);
  const cfgParam = params.get('cfg');
  if (cfgParam) {
    const fromUrl = decodeConfigFromUrlParam(cfgParam);
    if (fromUrl) return fromUrl;
  }
  try {
    const saved = localStorage.getItem('noel_config_v4');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && THEMES[parsed.theme]) {
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          track: TRACKS[parsed.track] ? parsed.track : DEFAULT_CONFIG.track,
          bloom: typeof parsed.bloom === 'number' ? clamp(parsed.bloom, 0, 100) : DEFAULT_CONFIG.bloom,
          lines: Array.isArray(parsed.lines) && parsed.lines.length ? parsed.lines : [...DEFAULT_CONFIG.lines],
        };
      }
    }
  } catch (_) {}
  return { ...DEFAULT_CONFIG, lines: [...DEFAULT_CONFIG.lines] };
}

let config = loadInitialConfig();

function persistConfig(updateUrl = true) {
  try {
    localStorage.setItem('noel_config_v4', JSON.stringify(config));
  } catch (_) {}
  if (updateUrl) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('cfg', encodeConfigToUrlParam(config));
      window.history.replaceState(null, '', url.toString());
    } catch (_) {}
  }
}

function buildShareUrl() {
  const url = new URL(window.location.href);
  url.searchParams.set('cfg', encodeConfigToUrlParam(config));
  return url.toString();
}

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
const musicSegment = document.getElementById('music-segment');
const musicThumb = document.getElementById('music-thumb');
const topperSegment = document.getElementById('topper-segment');
const topperThumb = document.getElementById('topper-thumb');
const inputBloom = document.getElementById('input-bloom');
const bloomValueEl = document.getElementById('bloom-value');
const toggleCodeBtn = document.getElementById('toggle-code');
const inputTitle = document.getElementById('input-title');
const inputTo = document.getElementById('input-to');
const inputBody = document.getElementById('input-body');
const btnCopyLink = document.getElementById('btn-copy-link');
const btnApply = document.getElementById('btn-apply');
const toastEl = document.getElementById('toast');
const bgmAudio = document.getElementById('bgm-audio');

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
let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.75 : 2);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobileDevice,
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.setPixelRatio(dpr);
renderer.setSize(width, height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, width / height, 1, 4500);
camera.position.set(0, 55, 1180);

// 离屏双通道 GPU Bloom RenderTargets
function makeRT(w, h) {
  return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });
}

let sceneRT = makeRT(Math.floor(width * dpr), Math.floor(height * dpr));
let bloomRT1 = makeRT(Math.floor(width * 0.25), Math.floor(height * 0.25));
let bloomRT2 = makeRT(Math.floor(width * 0.25), Math.floor(height * 0.25));

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postQuadGeo = new THREE.PlaneGeometry(2, 2);

const thresholdMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uThreshold: { value: 0.36 },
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
      float soft = smoothstep(uThreshold, uThreshold + 0.35, lum);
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
    uBloomStrength: { value: 0.45 },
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
    uniform vec3 uBgCenter;
    uniform vec3 uBgEdge;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - vec2(0.5, 0.48);
      float rad = clamp(length(d) * 1.42, 0.0, 1.0);
      vec3 bg = mix(uBgCenter, uBgEdge, pow(rad, 1.25));
      vec3 base = texture2D(tScene, vUv).rgb;
      vec3 bloom = texture2D(tBloom, vUv).rgb;
      vec3 col = bg + base + bloom * uBloomStrength;
      col = col / (col + vec3(0.95));
      col = pow(col, vec3(0.96));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
});

const postQuad = new THREE.Mesh(postQuadGeo, compositeMat);
postScene.add(postQuad);

// ==================== 弹簧相机与手机端多点触控 ====================
const yawSpring = new Spring(0, 96, 18, 1);
const pitchSpring = new Spring(0.12, 125, 20, 1);
const zoomSpring = new Spring(1, 135, 21, 1);
const topperMorphSpring = new Spring(config.topper === 'star' ? 1 : 0, 86, 16, 1);
const bloomSpring = new Spring(config.bloom / 100, 160, 24, 1);
const gesturePulseSpring = new Spring(0, 120, 15, 1);

const activePointers = new Map();
let prevPinchDist = null;
let lastPointerX = 0;
let lastPointerY = 0;

canvas.addEventListener('pointerdown', (e) => {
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
      zoomSpring.target = clamp(zoomSpring.target + delta, 0.68, 1.55);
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
    zoomSpring.target = clamp(zoomSpring.target - e.deltaY * 0.00075, 0.68, 1.55);
  },
  { passive: false }
);

function handleResize() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.75 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = width / height < 0.78 ? 56 : 48;
  camera.updateProjectionMatrix();

  sceneRT.setSize(Math.floor(width * dpr), Math.floor(height * dpr));
  const bw = Math.max(128, Math.floor(width * 0.25));
  const bh = Math.max(128, Math.floor(height * 0.25));
  bloomRT1.setSize(bw, bh);
  bloomRT2.setSize(bw, bh);
  blurMat.uniforms.uResolution.value.set(bw, bh);
}
window.addEventListener('resize', handleResize);
handleResize();

// ==================== 共享 GLSL GPU 粒子着色器 ====================
const PARTICLE_VERT = `
  attribute float aSize;
  attribute float aPhase;
  attribute float aAlpha;
  attribute float aKind;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uBeat;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    vColor = color;
    vKind = aKind;
    float tw = 0.68 + 0.32 * sin(uTime * (2.2 + mod(aPhase, 2.1)) + aPhase);
    vAlpha = aAlpha * tw;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(35.0, -mvPos.z);
    float beatBoost = 1.0 + uBeat * 0.14;
    gl_PointSize = clamp(aSize * uScale * beatBoost * uPixelRatio * (520.0 / dist), 1.0, 96.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAG = `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float glow = 0.0;
    if (vKind > 1.5) {
      float core = exp(-r * r * 7.5);
      float rayH = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 3.8);
      float rayV = exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 3.8);
      vec2 d = vec2(p.x + p.y, p.x - p.y) * 0.7071;
      float diag = (exp(-abs(d.y) * 28.0) * exp(-abs(d.x) * 5.2) + exp(-abs(d.x) * 28.0) * exp(-abs(d.y) * 5.2)) * 0.55;
      glow = core + (rayH + rayV) * 0.72 + diag;
    } else if (vKind > 0.5) {
      glow = smoothstep(1.0, 0.05, r) * 0.55 + exp(-r * r * 5.0) * 0.45;
    } else {
      glow = exp(-r * r * 4.2) * 0.92 + smoothstep(1.0, 0.15, r) * 0.18;
    }

    float a = clamp(glow * vAlpha * uOpacity, 0.0, 1.0);
    if (a < 0.008) discard;
    vec3 finalCol = mix(vColor, vec3(1.0), smoothstep(0.65, 1.25, glow) * 0.45);
    gl_FragColor = vec4(finalCol * a, a);
  }
`;

// ==================== 史诗级宇宙银河与主题星球着色器 ====================
const PLANET_VERT = `
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewDir;
  void main() {
    vPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PLANET_FRAG = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uRimColor;
  uniform float uTime;
  uniform float uSeed;
  uniform float uDissolve;
  uniform float uOpacity;
  uniform float uBeat;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(1.7, 3.1, 2.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 nPos = normalize(vPos);
    float swirl = fbm(nPos * 2.8 + vec3(uTime * 0.07 + uSeed, uSeed * 2.1, -uTime * 0.05));
    float bands = sin(nPos.y * 8.5 + swirl * 5.2 + uSeed) * 0.5 + 0.5;
    float cloud = fbm(nPos * 5.2 + vec3(swirl * 1.8, uTime * 0.09, uSeed));

    if (uDissolve > 0.001) {
      float dNoise = fbm(nPos * 4.4 + vec3(uSeed, uTime * 0.22, -uSeed));
      float edge = dNoise - uDissolve * 1.18;
      if (edge < 0.0) discard;
      float glowEdge = smoothstep(0.18, 0.0, edge);
      vec3 baseCol = mix(uColorB, uColorA, mix(bands, cloud, 0.45));
      float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.5);
      vec3 col = baseCol * 0.92 + uRimColor * (fresnel * 1.35 + glowEdge * 2.4);
      gl_FragColor = vec4(col, uOpacity * (1.0 - smoothstep(0.86, 1.0, uDissolve)));
      return;
    }

    vec3 lightDir = normalize(vec3(0.65, 0.55, 0.72));
    float diff = clamp(dot(vNormal, lightDir) * 0.65 + 0.42, 0.12, 1.1);
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.6);

    vec3 surface = mix(uColorB, uColorA, mix(bands, cloud, 0.48));
    surface += uRimColor * pow(cloud, 3.0) * 0.32;
    vec3 col = surface * diff + uRimColor * fresnel * (1.28 + uBeat * 0.35);
    gl_FragColor = vec4(col, uOpacity);
  }
`;

const RING_VERT = `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RING_FRAG = `
  uniform vec3 uInner;
  uniform vec3 uOuter;
  uniform float uInnerR;
  uniform float uOuterR;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vPos;
  void main() {
    float r = length(vPos);
    float t = clamp((r - uInnerR) / max(0.001, uOuterR - uInnerR), 0.0, 1.0);
    float ang = atan(vPos.y, vPos.x);
    float bands = 0.55 + 0.45 * sin(t * 28.0 + sin(ang * 3.0 + uTime * 0.4) * 0.6);
    float gap = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.78, t);
    float sparkle = 0.8 + 0.2 * sin(ang * 14.0 - uTime * 1.4 + t * 18.0);
    vec3 col = mix(uInner, uOuter, t) * bands * sparkle;
    float alpha = gap * (0.34 + 0.32 * bands) * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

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

const softHaloTex = createRadialTexture('rgba(255,255,255,0.95)', 'rgba(255,255,255,0.22)', 128);
const nebulaTex = createRadialTexture('rgba(255,255,255,0.34)', 'rgba(255,255,255,0.08)', 128);

// ==================== 1. 宇宙银河背景层 + 主题同色系星球群 ====================
const cosmicGroup = new THREE.Group();
scene.add(cosmicGroup);

const GALAXY_BG_COUNT = isMobileDevice ? 2800 : 4400;
const galBgPositions = new Float32Array(GALAXY_BG_COUNT * 3);
const galBgColors = new Float32Array(GALAXY_BG_COUNT * 3);
const galBgSizes = new Float32Array(GALAXY_BG_COUNT);
const galBgPhases = new Float32Array(GALAXY_BG_COUNT);
const galBgAlphas = new Float32Array(GALAXY_BG_COUNT);
const galBgKinds = new Float32Array(GALAXY_BG_COUNT);
const galBgRoles = new Uint8Array(GALAXY_BG_COUNT);

for (let i = 0; i < GALAXY_BG_COUNT; i++) {
  if (i < GALAXY_BG_COUNT * 0.65) {
    const arm = i % 3;
    const u = Math.random();
    const z = lerp(-550, 1550, u);
    const radius = 90 + Math.pow(Math.random(), 0.68) * 760;
    const ang = (arm * TAU) / 3 + u * 5.2 + (Math.random() - 0.5) * 1.15;
    galBgPositions[i * 3] = Math.cos(ang) * radius;
    galBgPositions[i * 3 + 1] = Math.sin(ang) * radius * 0.58 + (Math.random() - 0.5) * 120;
    galBgPositions[i * 3 + 2] = z;
    galBgRoles[i] = Math.random() < 0.35 ? 0 : Math.random() < 0.72 ? 1 : 2;
    galBgSizes[i] = 2.6 + Math.random() * 5.2;
    galBgAlphas[i] = 0.25 + Math.random() * 0.55;
    galBgKinds[i] = Math.random() < 0.08 ? 2 : Math.random() < 0.25 ? 1 : 0;
  } else {
    const theta = Math.random() * TAU;
    const phi = Math.acos(2 * Math.random() - 1);
    const rad = 1150 + Math.random() * 1450;
    galBgPositions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    galBgPositions[i * 3 + 1] = rad * Math.cos(phi);
    galBgPositions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta) + 320;
    galBgRoles[i] = Math.random() < 0.65 ? 0 : 1;
    galBgSizes[i] = 1.8 + Math.random() * 3.4;
    galBgAlphas[i] = 0.22 + Math.random() * 0.52;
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
    uOpacity: { value: 0.92 },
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
  [-280, 120, 980, 560, 0], [310, -90, 740, 620, 1],
  [-210, -140, 440, 520, 0], [260, 150, 220, 580, 1],
  [0, 20, -260, 760, 0], [-360, 80, -180, 640, 1],
  [380, -60, -220, 620, 0], [0, -180, 520, 540, 1],
];
for (const [nx, ny, nz, sc, idx] of NEBULA_SPECS) {
  const mat = new THREE.SpriteMaterial({
    map: nebulaTex,
    color: new THREE.Color('#c42d82'),
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(nx, ny, nz);
  sp.scale.set(sc, sc * 0.72, 1);
  sp.userData.nebulaIdx = idx;
  cosmicGroup.add(sp);
  nebulaSprites.push(sp);
}

const WARP_COUNT = isMobileDevice ? 160 : 280;
const warpPositions = new Float32Array(WARP_COUNT * 6);
const warpSeeds = Array.from({ length: WARP_COUNT }, () => ({
  x: (Math.random() - 0.5) * 920,
  y: (Math.random() - 0.5) * 620,
  z: Math.random() * 1400 - 150,
  len: 28 + Math.random() * 75,
  spd: 0.75 + Math.random() * 0.65,
}));
const warpGeo = new THREE.BufferGeometry();
warpGeo.setAttribute('position', new THREE.BufferAttribute(warpPositions, 3));
const warpMat = new THREE.LineBasicMaterial({
  color: new THREE.Color('#ffd6eb'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const warpLines = new THREE.LineSegments(warpGeo, warpMat);
cosmicGroup.add(warpLines);

const planetRecords = [];
const PLANET_SPECS = [
  { pos: [-155, 76, 860], r: 66, ring: [92, 152], tilt: [1.18, 0.35], seed: 1.4, isCore: false },
  { pos: [172, -48, 545], r: 84, ring: [112, 198], tilt: [1.34, -0.44], seed: 3.7, isCore: false },
  { pos: [-112, 36, 275], r: 44, ring: [60, 96], tilt: [1.05, 0.52], seed: 6.2, isCore: false },
  { pos: [0, -14, 0], r: 62, ring: [84, 146], tilt: [1.26, 0.24], seed: 9.1, isCore: true },
];

for (const spec of PLANET_SPECS) {
  const grp = new THREE.Group();
  grp.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

  const pMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color('#ff9ad0') },
      uColorB: { value: new THREE.Color('#53123f') },
      uRimColor: { value: new THREE.Color('#ffd4ee') },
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
    color: new THREE.Color('#ffd4ee'),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(spec.r * 3.6, spec.r * 3.6, 1);
  grp.add(halo);

  const rMat = new THREE.ShaderMaterial({
    uniforms: {
      uInner: { value: new THREE.Color('#ffcce8') },
      uOuter: { value: new THREE.Color('#ff6bb8') },
      uInnerR: { value: spec.ring[0] },
      uOuterR: { value: spec.ring[1] },
      uTime: { value: 0 },
      uOpacity: { value: 0.9 },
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

const DISSOLVE_COUNT = isMobileDevice ? 1500 : 2200;
const disPos = new Float32Array(DISSOLVE_COUNT * 3);
const disCol = new Float32Array(DISSOLVE_COUNT * 3);
const disSize = new Float32Array(DISSOLVE_COUNT);
const disPhase = new Float32Array(DISSOLVE_COUNT);
const disAlpha = new Float32Array(DISSOLVE_COUNT);
const disKind = new Float32Array(DISSOLVE_COUNT);
const disData = [];

for (let i = 0; i < DISSOLVE_COUNT; i++) {
  const fromRing = i > DISSOLVE_COUNT * 0.68;
  let sx, sy, sz;
  if (!fromRing) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / (DISSOLVE_COUNT * 0.68));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 62 * (0.94 + Math.random() * 0.1);
    sx = rad * Math.sin(phi) * Math.cos(theta);
    sy = -14 + rad * Math.cos(phi);
    sz = rad * Math.sin(phi) * Math.sin(theta);
  } else {
    const ang = Math.random() * TAU;
    const rad = lerp(84, 146, Math.random());
    const v = new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, (Math.random() - 0.5) * 4);
    v.applyEuler(new THREE.Euler(1.26, 0.24, 0));
    sx = v.x;
    sy = -14 + v.y;
    sz = v.z;
  }

  disData.push({
    sx, sy, sz,
    swirlDir: Math.random() < 0.5 ? 1 : -1,
    delay: Math.random() * 0.35,
    burstR: 25 + Math.random() * 85,
    role: Math.random() < 0.35 ? 0 : Math.random() < 0.75 ? 1 : 2,
  });
  disSize[i] = Math.random() < 0.12 ? 9.5 + Math.random() * 6 : 3.0 + Math.random() * 4.5;
  disPhase[i] = Math.random() * TAU;
  disAlpha[i] = 0.55 + Math.random() * 0.4;
  disKind[i] = Math.random() < 0.12 ? 2 : Math.random() < 0.25 ? 1 : 0;
}

const disGeo = new THREE.BufferGeometry();
disGeo.setAttribute('position', new THREE.BufferAttribute(disPos, 3));
disGeo.setAttribute('color', new THREE.BufferAttribute(disCol, 3));
disGeo.setAttribute('aSize', new THREE.BufferAttribute(disSize, 1));
disGeo.setAttribute('aPhase', new THREE.BufferAttribute(disPhase, 1));
disGeo.setAttribute('aAlpha', new THREE.BufferAttribute(disAlpha, 1));
disGeo.setAttribute('aKind', new THREE.BufferAttribute(disKind, 1));

const disMat = new THREE.ShaderMaterial({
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
const dissolvePoints = new THREE.Points(disGeo, disMat);
scene.add(dissolvePoints);

// ==================== 2. 圣诞树主舞台 ====================
const stageGroup = new THREE.Group();
scene.add(stageGroup);

const TREE_BOTTOM = -175;
const TREE_TOP = 195;
const TREE_HEIGHT = TREE_TOP - TREE_BOTTOM;
const TREE_BASE_RADIUS = 158;
const TIERS = 12;

function getTreeRadius(h, theta) {
  const linear = Math.pow(1 - h, 0.91) * TREE_BASE_RADIUS;
  const tierPos = (h * TIERS) % 1;
  const tierSkirt = 0.7 + 0.36 * Math.pow(1 - tierPos, 0.72);
  const tierIdx = Math.floor(h * TIERS);
  const lobeCount = 7 + (tierIdx % 3);
  const lobe = 0.87 + 0.17 * Math.cos(theta * lobeCount + tierIdx * 1.35);
  const topBlend = smoothstep(0.86, 1.0, h);
  return Math.max(2.5, linear * lerp(tierSkirt * lobe, 1.0, topBlend));
}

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
  color: new THREE.Color('#ffd6eb'),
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
giftHalo.scale.set(145, 145, 1);
giftGroup.add(giftHalo);

const shockRingMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#ffd6eb'),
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

function getSpiralPos(p, phaseOffset = 0, radScale = 1) {
  const turns = 4.6;
  const angleProg = 0.32 * p + 0.68 * Math.pow(p, 1.36);
  const angle = angleProg * turns * TAU - 0.65 + phaseOffset;
  const enterOrbit = smootherstep(0, 0.16, p);
  const tighten = smootherstep(0.28, 1.0, p);
  const radius = lerp(196, 4, tighten) * enterOrbit * radScale;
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
  color: new THREE.Color('#fff2f8'),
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
orbHeadSprite.scale.set(78, 78, 1);
stageGroup.add(orbHeadSprite);

const TREE_COUNT = isMobileDevice ? 6000 : 9000;
const treePositions = new Float32Array(TREE_COUNT * 3);
const treeColors = new Float32Array(TREE_COUNT * 3);
const treeSizes = new Float32Array(TREE_COUNT);
const treePhases = new Float32Array(TREE_COUNT);
const treeAlphas = new Float32Array(TREE_COUNT);
const treeKinds = new Float32Array(TREE_COUNT);
const treeData = [];

for (let i = 0; i < TREE_COUNT; i++) {
  const u = Math.random();
  const h = 1 - Math.pow(u, 0.57);
  const theta = Math.random() * TAU;

  const maxR = getTreeRadius(h, theta);
  const shellBias = Math.random() < 0.78 ? 0.68 + 0.34 * Math.random() : Math.pow(Math.random(), 0.7) * 0.75;
  const r = maxR * shellBias;

  const droop = -11 * (r / TREE_BASE_RADIUS) * (1 - h * 0.52);
  const tx = Math.cos(theta) * r;
  const tz = Math.sin(theta) * r;
  const ty = TREE_BOTTOM + h * TREE_HEIGHT + droop + (Math.random() - 0.5) * 5.5;

  const arm = i % 3;
  const galNorm = Math.pow(Math.random(), 0.6);
  const galR = 22 + galNorm * 320;
  const galAngle = (arm * TAU) / 3 + galNorm * 4.5 + (Math.random() - 0.5) * (0.9 + galNorm * 0.68);
  const gy = TREE_BOTTOM - 6 + (Math.random() - 0.5) * (18 + (1 - galNorm) * 24);

  const clNorm = Math.pow(Math.random(), 0.74);
  const clR = clNorm * 124;
  const clAngle = Math.random() * TAU;
  const cx = Math.cos(clAngle) * clR;
  const cz = Math.sin(clAngle) * clR * 0.72;
  const cy = TREE_BOTTOM + 20 + (Math.random() - 0.5) * 40 * (1 - clNorm * 0.55);

  const isOuter = shellBias > 0.83;
  const roll = Math.random();
  let role = 1;
  let kind = 0;
  if (isOuter && roll < 0.32) { role = 0; kind = 0; }
  else if (isOuter && roll < 0.42) { role = 0; kind = 2; }
  else if (!isOuter && roll < 0.56) { role = 2; kind = 0; }
  else if (roll < 0.08) { role = 1; kind = 1; }

  const baseSize =
    kind === 1
      ? 11 + Math.random() * 11
      : kind === 2
      ? 9.5 + Math.random() * 9.5
      : role === 0
      ? 3.2 + Math.random() * 3.8
      : 3.6 + Math.random() * 4.8;

  treeData.push({
    tx, ty, tz, h, theta,
    galAngle, galR, gy,
    cx, cy, cz,
    role,
    baseAlpha: kind === 1 ? 0.16 + Math.random() * 0.14 : 0.42 + Math.random() * 0.44,
    growDelay: h * 0.46 + (theta / TAU) * 0.14 + Math.random() * 0.12,
    swirlDir: Math.random() < 0.5 ? 1 : -1,
  });

  treeSizes[i] = baseSize;
  treePhases[i] = Math.random() * TAU;
  treeAlphas[i] = 0;
  treeKinds[i] = kind;
}

const treeGeo = new THREE.BufferGeometry();
treeGeo.setAttribute('position', new THREE.BufferAttribute(treePositions, 3));
treeGeo.setAttribute('color', new THREE.BufferAttribute(treeColors, 3));
treeGeo.setAttribute('aSize', new THREE.BufferAttribute(treeSizes, 1));
treeGeo.setAttribute('aPhase', new THREE.BufferAttribute(treePhases, 1));
treeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(treeAlphas, 1));
treeGeo.setAttribute('aKind', new THREE.BufferAttribute(treeKinds, 1));

const treeMat = new THREE.ShaderMaterial({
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
const treePoints = new THREE.Points(treeGeo, treeMat);
stageGroup.add(treePoints);

const ORNAMENT_COUNT = isMobileDevice ? 120 : 180;
const ornGeo = new THREE.IcosahedronGeometry(3.8, 2);
const ornMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.92,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const ornMesh = new THREE.InstancedMesh(ornGeo, ornMat, ORNAMENT_COUNT);
const ornData = [];
const dummyObj = new THREE.Object3D();

for (let i = 0; i < ORNAMENT_COUNT; i++) {
  const h = 0.06 + Math.pow(Math.random(), 0.78) * 0.84;
  const theta = (i * 2.3999632) % TAU + (Math.random() - 0.5) * 0.25;
  const r = getTreeRadius(h, theta) * (0.96 + Math.random() * 0.08);
  const droop = -9 * (r / TREE_BASE_RADIUS) * (1 - h * 0.5);
  ornData.push({
    x: Math.cos(theta) * r,
    y: TREE_BOTTOM + h * TREE_HEIGHT + droop,
    z: Math.sin(theta) * r,
    scale: 0.65 + Math.random() * 0.75,
    phase: Math.random() * TAU,
    delay: h * 0.72 + Math.random() * 0.3,
    isA: i % 2 === 0,
  });
  dummyObj.scale.set(0, 0, 0);
  dummyObj.updateMatrix();
  ornMesh.setMatrixAt(i, dummyObj.matrix);
}
stageGroup.add(ornMesh);

const RIBBON_COUNT = isMobileDevice ? 750 : 1100;
const RIBBON_TURNS = 4.75;
const ribPositions = new Float32Array(RIBBON_COUNT * 3);
const ribColors = new Float32Array(RIBBON_COUNT * 3);
const ribSizes = new Float32Array(RIBBON_COUNT);
const ribPhases = new Float32Array(RIBBON_COUNT);
const ribAlphas = new Float32Array(RIBBON_COUNT);
const ribKinds = new Float32Array(RIBBON_COUNT);
const ribData = [];

for (let i = 0; i < RIBBON_COUNT; i++) {
  const p = i / (RIBBON_COUNT - 1);
  const h = 0.025 + p * 0.94;
  const angle = p * RIBBON_TURNS * TAU + 0.35;
  const baseR = getTreeRadius(h, angle) * 1.07 + 6;
  const spreadY = (Math.random() - 0.5) * (9 + (1 - h) * 5);
  const r = baseR + (Math.random() - 0.5) * 6.5;
  const x = Math.cos(angle) * r;
  const y = TREE_BOTTOM + h * TREE_HEIGHT + spreadY;
  const z = Math.sin(angle) * r;

  ribPositions[i * 3] = x;
  ribPositions[i * 3 + 1] = y;
  ribPositions[i * 3 + 2] = z;
  const isCore = Math.abs(spreadY) < 3.0;
  ribSizes[i] = isCore ? 4.4 + Math.random() * 4.2 : 3.0 + Math.random() * 3.4;
  ribPhases[i] = Math.random() * TAU;
  ribAlphas[i] = 0;
  ribKinds[i] = Math.random() < 0.16 ? 2 : 0;
  ribData.push({ p, baseAlpha: isCore ? 0.68 + Math.random() * 0.24 : 0.36 + Math.random() * 0.34, isCore });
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

const TOPPER_COUNT = isMobileDevice ? 400 : 540;
const topPositions = new Float32Array(TOPPER_COUNT * 3);
const topColors = new Float32Array(TOPPER_COUNT * 3);
const topSizes = new Float32Array(TOPPER_COUNT);
const topPhases = new Float32Array(TOPPER_COUNT);
const topAlphas = new Float32Array(TOPPER_COUNT);
const topKinds = new Float32Array(TOPPER_COUNT);
const topperData = [];

const STAR_OUTER = 29;
const STAR_INNER = 11.8;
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
  const heartX = hx * hFill * 1.4;
  const heartY = TREE_TOP + 28 + hy * hFill * 1.4;
  const heartZ = (Math.random() - 0.5) * (1 - Math.abs(hFill - 0.5)) * 12;

  const edgeIdx = i % 10;
  const v0 = starVerts[edgeIdx];
  const v1 = starVerts[(edgeIdx + 1) % 10];
  const uEdge = Math.random();
  const sFill = Math.random() < 0.72 ? 0.86 + Math.random() * 0.16 : Math.pow(Math.random(), 0.6) * 0.86;
  const starX = lerp(v0[0], v1[0], uEdge) * sFill;
  const starY = TREE_TOP + 32 + lerp(v0[1], v1[1], uEdge) * sFill;
  const starZ = (Math.random() - 0.5) * (1 - sFill * 0.65) * 16;

  const sa = Math.random() * TAU;
  const sr = 42 + Math.random() * 68;

  topperData.push({
    heartX, heartY, heartZ,
    starX, starY, starZ,
    sx: Math.cos(sa) * sr,
    sy: TREE_TOP + 30 + (Math.random() - 0.5) * 60,
    sz: Math.sin(sa) * sr,
    baseAlpha: 0.58 + Math.random() * 0.36,
    isCore: Math.random() < 0.55,
  });

  topSizes[i] = Math.random() < 0.16 ? 10.5 + Math.random() * 8 : 3.8 + Math.random() * 4.2;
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
  color: new THREE.Color('#ffd6eb'),
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const topperHalo = new THREE.Sprite(topperHaloMat);
topperHalo.position.set(0, TREE_TOP + 30, 0);
topperHalo.scale.set(110, 110, 1);
stageGroup.add(topperHalo);

const SNOW_COUNT = isMobileDevice ? 140 : 240;
const snowPos = new Float32Array(SNOW_COUNT * 3);
const snowCol = new Float32Array(SNOW_COUNT * 3);
const snowSize = new Float32Array(SNOW_COUNT);
const snowPhase = new Float32Array(SNOW_COUNT);
const snowAlpha = new Float32Array(SNOW_COUNT);
const snowKind = new Float32Array(SNOW_COUNT);
const snowData = [];

for (let i = 0; i < SNOW_COUNT; i++) {
  const x = (Math.random() - 0.5) * 920;
  const y = (Math.random() - 0.5) * 680;
  const z = (Math.random() - 0.5) * 580;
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
  snowData.push({ baseX: x, y, z, vy: -14 - Math.random() * 24, drift: 10 + Math.random() * 20, spd: 0.4 + Math.random() * 0.7 });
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

// ==================== 主题着色同步器 ====================
function applyThemeColorsToScene(themeKey) {
  const th = THEMES[themeKey] || THEMES.rose;
  const cCore = new THREE.Color(th.core);
  const cMid = new THREE.Color(th.mid);
  const cDeep = new THREE.Color(th.deep);
  const cOrnA = new THREE.Color(th.ornA);
  const cOrnB = new THREE.Color(th.ornB);
  const cRib = new THREE.Color(th.ribbon);
  const cNebA = new THREE.Color(th.nebulaA);
  const cNebB = new THREE.Color(th.nebulaB);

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

  for (let i = 0; i < DISSOLVE_COUNT; i++) {
    const r = disData[i].role;
    const col = r === 0 ? cCore : r === 1 ? cMid : cOrnB;
    disCol[i * 3] = col.r;
    disCol[i * 3 + 1] = col.g;
    disCol[i * 3 + 2] = col.b;
  }
  disGeo.attributes.color.needsUpdate = true;

  for (let i = 0; i < TREE_COUNT; i++) {
    const r = treeData[i].role;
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

// ==================== 史诗级宇宙穿行曲线（Catmull-Rom 3D 样条路径） ====================
const introCamCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 58, 1260),
  new THREE.Vector3(-42, 62, 980),
  new THREE.Vector3(68, -18, 690),
  new THREE.Vector3(-34, 24, 390),
  new THREE.Vector3(14, 14, 250),
  new THREE.Vector3(0, 12, 235),
]);

const introLookCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-35, 36, 820),
  new THREE.Vector3(48, -16, 520),
  new THREE.Vector3(-36, 18, 250),
  new THREE.Vector3(0, -10, 0),
  new THREE.Vector3(0, -12, 0),
  new THREE.Vector3(0, -12, 0),
]);

// ==================== 实时 BGM 频谱分析与节奏变速同步 ====================
let musicEnabled = false;
let audioFadeRaf = null;
let loadedTrackKey = null;
let audioCtx = null;
let analyser = null;
let freqData = null;
let mediaSourceBound = false;
let smoothedBass = 0;
let smoothedMid = 0;

function ensureAudioAnalyser() {
  if (mediaSourceBound) {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    const src = audioCtx.createMediaElementSource(bgmAudio);
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    mediaSourceBound = true;
  } catch (_) {
    analyser = null;
  }
}

function sampleMusicEnergy(wallTimeSec) {
  const trackMeta = TRACKS[config.track] || TRACKS.star;
  if (musicEnabled && analyser && freqData && !bgmAudio.paused) {
    analyser.getByteFrequencyData(freqData);
    let bass = 0;
    for (let i = 0; i < 8; i++) bass += freqData[i];
    bass = bass / (8 * 255);
    let mid = 0;
    for (let i = 8; i < 28; i++) mid += freqData[i];
    mid = mid / (20 * 255);
    smoothedBass = lerp(smoothedBass, bass, 0.18);
    smoothedMid = lerp(smoothedMid, mid, 0.16);
  } else {
    const beatHz = trackMeta.bpm / 60;
    const wave = 0.5 + 0.5 * Math.sin(wallTimeSec * beatHz * TAU);
    const synthBass = Math.pow(wave, 2.4) * 0.42;
    const synthMid = (0.5 + 0.5 * Math.sin(wallTimeSec * beatHz * Math.PI + 0.8)) * 0.32;
    smoothedBass = lerp(smoothedBass, synthBass, 0.12);
    smoothedMid = lerp(smoothedMid, synthMid, 0.12);
  }
  return { bass: smoothedBass, mid: smoothedMid, tempoScale: trackMeta.tempoScale };
}

function fadeAudioVolume(targetVol, durationMs = 680, onDone = null) {
  if (audioFadeRaf) cancelAnimationFrame(audioFadeRaf);
  const startVol = bgmAudio.volume;
  const t0 = performance.now();
  function step(now) {
    const p = clamp((now - t0) / durationMs, 0, 1);
    const eased = smootherstep(0, 1, p);
    bgmAudio.volume = clamp(lerp(startVol, targetVol, eased), 0, 1);
    if (p < 1) {
      audioFadeRaf = requestAnimationFrame(step);
    } else {
      audioFadeRaf = null;
      if (onDone) onDone();
    }
  }
  audioFadeRaf = requestAnimationFrame(step);
}

function updateMusicButtonUI() {
  btnMusic.classList.toggle('active', musicEnabled);
  musicLabel.textContent = musicEnabled ? '音乐 开' : '音乐';
  bgmHint.classList.toggle('hidden', musicEnabled);
}

function loadTrack(trackKey, autoPlay = false) {
  const key = TRACKS[trackKey] ? trackKey : DEFAULT_CONFIG.track;
  const item = TRACKS[key];
  config.track = key;

  if (loadedTrackKey !== key) {
    loadedTrackKey = key;
    bgmAudio.src = encodeURI(item.src);
    bgmAudio.load();
  }

  if (autoPlay) {
    ensureAudioAnalyser();
    bgmAudio.volume = 0;
    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          musicEnabled = true;
          updateMusicButtonUI();
          fadeAudioVolume(0.75, 850);
          showToast(`正在播放：${item.title}`);
        })
        .catch(() => {
          musicEnabled = false;
          updateMusicButtonUI();
          showToast('请点击「音乐」按钮开启播放');
        });
    } else {
      musicEnabled = true;
      updateMusicButtonUI();
      fadeAudioVolume(0.75, 850);
      showToast(`正在播放：${item.title}`);
    }
  }
}

function toggleMusic() {
  if (!musicEnabled) {
    loadTrack(config.track, true);
  } else {
    musicEnabled = false;
    updateMusicButtonUI();
    fadeAudioVolume(0, 420, () => {
      if (!musicEnabled) bgmAudio.pause();
    });
    showToast('已暂停背景音乐');
  }
}

// ==================== 左侧动态代码脚本 ====================
function getCodeScript() {
  const safeTitle = config.title.replace(/"/g, '\\"');
  const topperFn = config.topper === 'star' ? 'star(dust)' : 'heart(dust)';
  return [
    { num: 1, text: '// Cosmic Christmas Eve', start: 0.4, end: 1.2 },
    { num: 2, text: `await galaxy.warp("${config.theme}");`, start: 1.4, end: 2.8 },
    { num: 3, text: 'await planet.dissolve();', start: 9.8, end: 11.2 },
    { num: 4, text: '', start: 11.2, end: 11.3 },
    { num: 5, text: 'const light = gift.open();', start: 12.6, end: 13.5 },
    { num: 6, text: 'await light.spiral();', start: 14.0, end: 15.0 },
    { num: 7, text: 'const dust = light.scatter();', start: 18.5, end: 19.4 },
    { num: 8, text: 'await dust.gather();', start: 20.6, end: 21.5 },
    { num: 9, text: 'tree.formFrom(dust);', start: 22.6, end: 23.8 },
    { num: 10, text: 'await dust.trace(ribbon);', start: 26.2, end: 27.3 },
    { num: 11, text: `tree.tip = ${topperFn};`, start: 28.6, end: 29.5 },
    { num: 12, text: `write("${safeTitle}");`, start: 30.0, end: 31.0 },
  ];
}

function highlightJS(str) {
  const escaped = str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (escaped.trim().startsWith('//')) return `<span class="tok-comment">${escaped}</span>`;
  return escaped
    .replace(/(".*?")/g, '<span class="tok-str">$1</span>')
    .replace(/\b(const|new|await)\b/g, '<span class="tok-kw">$1</span>')
    .replace(/\b(warp|dissolve|open|spiral|scatter|gather|formFrom|trace|heart|star|write)\b/g, '<span class="tok-fn">$1</span>');
}

let lastCodeHtml = '';
function updateCodeOverlay(t) {
  codePanel.classList.toggle('user-hidden', !config.showCode);
  if (!config.showCode) return;

  if (t > 0.3) codePanel.classList.add('visible');
  else codePanel.classList.remove('visible');

  const script = getCodeScript();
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
    const showCursor = i === activeIdx && t < 34.0;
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

// ==================== 右侧祝福文案 ====================
function buildGreetingDOM() {
  greetingTitleEl.textContent = config.title;
  greetingToEl.textContent = config.to;
  greetingBodyEl.innerHTML = config.lines
    .map((line) => `<div class="greeting-line">${line.replace(/</g, '&lt;')}</div>`)
    .join('');
  greetingTitleEl.classList.remove('reveal');
  greetingToEl.classList.remove('reveal');
}

let greetingState = -1;
function updateGreetingOverlay(t) {
  if (t < 30.0) {
    if (greetingState !== 0) {
      greetingTitleEl.classList.remove('reveal');
      greetingToEl.classList.remove('reveal');
      greetingBodyEl.querySelectorAll('.greeting-line').forEach((el) => el.classList.remove('reveal'));
      greetingState = 0;
    }
    return;
  }
  if (t >= 30.0 && greetingState < 1) {
    greetingTitleEl.classList.add('reveal');
    greetingState = 1;
  }
  if (t >= 31.0 && greetingState < 2) {
    greetingToEl.classList.add('reveal');
    greetingState = 2;
  }
  const lineEls = greetingBodyEl.querySelectorAll('.greeting-line');
  lineEls.forEach((el, idx) => {
    if (t >= 31.6 + idx * 0.48) el.classList.add('reveal');
  });
}

// ==================== 摄像头实时手势识别（比心 -> 3D 爱心，伸掌 -> 五角星） ====================
let cameraActive = false;
let cameraStream = null;
let handLandmarker = null;
let handLoading = false;
let gestureRaf = null;
let lastVideoTime = -1;
let gestureStableCandidate = null;
let gestureStableFrames = 0;

function setTopperWithEffect(newTopper, sourceLabel) {
  if (config.topper === newTopper) return;
  config.topper = newTopper;
  topperMorphSpring.set(newTopper === 'star' ? 1 : 0);
  gesturePulseSpring.velocity += 5.5;
  lastCodeHtml = '';
  persistConfig(true);
  if (sheetOpen) {
    syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'topper', newTopper);
  }
  if (sourceLabel) showToast(sourceLabel);
}

const dist2D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function classifyHands(hands) {
  if (!hands || hands.length === 0) return null;
  if (hands.length >= 2) {
    const h1 = hands[0];
    const h2 = hands[1];
    if (dist2D(h1[8], h2[8]) < 0.16 && dist2D(h1[4], h2[4]) < 0.18 && h1[8].y < h1[4].y + 0.06 && h2[8].y < h2[4].y + 0.06) {
      return 'heart';
    }
  }
  for (const lm of hands) {
    const wrist = lm[0];
    const palmSize = Math.max(0.08, dist2D(wrist, lm[9]));
    const indexExt = dist2D(lm[8], wrist) > dist2D(lm[6], wrist) * 1.12;
    const middleExt = dist2D(lm[12], wrist) > dist2D(lm[10], wrist) * 1.12;
    const ringExt = dist2D(lm[16], wrist) > dist2D(lm[14], wrist) * 1.12;
    const pinkyExt = dist2D(lm[20], wrist) > dist2D(lm[18], wrist) * 1.12;
    const thumbExt = dist2D(lm[4], lm[17]) > palmSize * 0.95;

    const extendedCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;
    if (extendedCount === 4 && thumbExt && dist2D(lm[8], lm[20]) / palmSize > 0.72) {
      return 'star';
    }

    const pinchRatio = dist2D(lm[4], lm[8]) / palmSize;
    const middleCurled = dist2D(lm[12], wrist) < dist2D(lm[10], wrist) * 1.08;
    const ringCurled = dist2D(lm[16], wrist) < dist2D(lm[14], wrist) * 1.08;
    const pinkyCurled = dist2D(lm[20], wrist) < dist2D(lm[18], wrist) * 1.08;
    if (pinchRatio < 0.42 && middleCurled && ringCurled && pinkyCurled) {
      return 'heart';
    }
  }
  return null;
}

function drawHandSkeleton(hands, detected) {
  const w = camOverlay.width;
  const h = camOverlay.height;
  camOverlayCtx.clearRect(0, 0, w, h);
  if (!hands || hands.length === 0) return;
  const color = detected === 'heart' ? '#ff85c0' : detected === 'star' ? '#ffd36b' : 'rgba(255,255,255,0.75)';
  const connections = [
    [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],
    [5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],
    [13,17],[17,18],[18,19],[19,20],[0,17],
  ];
  camOverlayCtx.strokeStyle = color;
  camOverlayCtx.lineWidth = 1.6;
  camOverlayCtx.fillStyle = '#ffffff';
  for (const lm of hands) {
    for (const [a, b] of connections) {
      camOverlayCtx.beginPath();
      camOverlayCtx.moveTo(lm[a].x * w, lm[a].y * h);
      camOverlayCtx.lineTo(lm[b].x * w, lm[b].y * h);
      camOverlayCtx.stroke();
    }
    for (let i = 0; i < lm.length; i++) {
      camOverlayCtx.beginPath();
      camOverlayCtx.arc(lm[i].x * w, lm[i].y * h, i === 4 || i === 8 ? 3 : 1.8, 0, TAU);
      camOverlayCtx.fill();
    }
  }
}

async function ensureHandLandmarker() {
  if (handLandmarker) return handLandmarker;
  if (handLoading) return null;
  handLoading = true;
  gestureStatusEl.textContent = '正在加载手势模型...';
  try {
    const visionMod = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
    const fileset = await visionMod.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );
    handLandmarker = await visionMod.HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
    gestureStatusEl.textContent = '比心变爱心 · 伸掌变五星';
    handLoading = false;
    return handLandmarker;
  } catch (_) {
    handLoading = false;
    gestureStatusEl.textContent = '模型加载失败';
    showToast('手势识别模型需要联网加载');
    return null;
  }
}

function runGestureLoop() {
  if (!cameraActive) return;
  gestureRaf = requestAnimationFrame(runGestureLoop);
  if (!handLandmarker || camVideo.readyState < 2) return;
  if (camVideo.currentTime === lastVideoTime) return;
  lastVideoTime = camVideo.currentTime;
  if (camOverlay.width !== camVideo.videoWidth || camOverlay.height !== camVideo.videoHeight) {
    camOverlay.width = camVideo.videoWidth || 320;
    camOverlay.height = camVideo.videoHeight || 240;
  }
  const res = handLandmarker.detectForVideo(camVideo, performance.now());
  const hands = res && res.landmarks ? res.landmarks : [];
  const detected = classifyHands(hands);
  drawHandSkeleton(hands, detected);

  if (detected && detected === gestureStableCandidate) {
    gestureStableFrames++;
    if (gestureStableFrames === 6) {
      if (detected === 'heart') {
        gestureStatusEl.textContent = '比心 -> 3D 爱心';
        setTopperWithEffect('heart', '识别到比心，树顶已切换为 3D 爱心');
      } else if (detected === 'star') {
        gestureStatusEl.textContent = '伸掌 -> 五角星';
        setTopperWithEffect('star', '识别到伸出手掌，树顶已切换为五角星');
      }
    }
  } else {
    gestureStableCandidate = detected;
    gestureStableFrames = detected ? 1 : 0;
    if (!detected && hands.length === 0) gestureStatusEl.textContent = '比心变爱心 · 伸掌变五星';
  }
}

async function toggleCamera() {
  if (cameraActive) {
    cameraActive = false;
    if (gestureRaf) cancelAnimationFrame(gestureRaf);
    if (cameraStream) {
      cameraStream.getTracks().forEach((tr) => tr.stop());
      cameraStream = null;
    }
    camVideo.srcObject = null;
    cameraPip.classList.remove('visible');
    cameraPip.setAttribute('aria-hidden', 'true');
    btnCamera.classList.remove('active');
    cameraLabel.textContent = '手势';
    showToast('已关闭摄像头手势控制');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('当前浏览器不支持摄像头访问');
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: 'user' },
      audio: false,
    });
    camVideo.srcObject = cameraStream;
    await camVideo.play();
    cameraActive = true;
    cameraPip.classList.add('visible');
    cameraPip.setAttribute('aria-hidden', 'false');
    btnCamera.classList.add('active');
    cameraLabel.textContent = '手势 开';
    await ensureHandLandmarker();
    runGestureLoop();
  } catch (_) {
    showToast('未获得摄像头权限，请在浏览器中允许访问');
  }
}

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
  config.theme = themeKey;
  document.body.dataset.theme = themeKey;
  applyThemeColorsToScene(themeKey);
  lastCodeHtml = '';
}

function openSettings() {
  sheetOpen = true;
  settingsBackdrop.classList.add('open');
  settingsBackdrop.setAttribute('aria-hidden', 'false');
  inputTitle.value = config.title;
  inputTo.value = config.to;
  inputBody.value = config.lines.join('\n');
  syncBloomSliderUI(config.bloom);
  toggleCodeBtn.classList.toggle('on', config.showCode);
  toggleCodeBtn.setAttribute('aria-checked', String(config.showCode));

  requestAnimationFrame(() => {
    syncSegmentedControl(themeSegment, themeThumbX, themeThumbW, 'theme', config.theme, true);
    syncSegmentedControl(musicSegment, musicThumbX, musicThumbW, 'track', config.track, true);
    syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'topper', config.topper, true);
  });
  sheetSpring.set(1);
}

function closeSettings() {
  sheetOpen = false;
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
let lastFrameTime = performance.now();

function resetAnimation() {
  timelineTime = 0;
  lastCodeHtml = '';
  greetingState = -1;
  buildGreetingDOM();
}

const camPosVec = new THREE.Vector3();
const camLookVec = new THREE.Vector3();
const finalCamPos = new THREE.Vector3();
const finalLookPos = new THREE.Vector3();

function render(now) {
  requestAnimationFrame(render);

  const rawDt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  wallTime += rawDt;

  const { bass, mid, tempoScale } = sampleMusicEnergy(wallTime);
  const beatSurge = timelineTime < 10.6 ? bass * 0.24 : bass * 0.12;
  timelineTime += rawDt * tempoScale * (1.0 + beatSurge);
  const t = timelineTime;

  yawSpring.step(rawDt);
  pitchSpring.step(rawDt);
  zoomSpring.step(rawDt);
  const topperMorph = topperMorphSpring.step(rawDt);
  const bloomLevel = clamp(bloomSpring.step(rawDt), 0, 1);
  const gesturePulse = gesturePulseSpring.step(rawDt);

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

  const isPortrait = width / height < 0.82;
  const baseTreeCamDist = (isPortrait ? 840 : 655) / zoomSpring.value;
  const treeCenterY = isPortrait ? 38 : 12;

  const rawIntro = clamp(t / 10.6, 0, 1);
  const flightU = smootherstep(0, 1, Math.pow(rawIntro, 0.86));
  const flyVelocity = Math.sin(rawIntro * Math.PI) * (1 - smoothstep(0.76, 1.0, rawIntro));

  introCamCurve.getPoint(flightU, camPosVec);
  introLookCurve.getPoint(flightU, camLookVec);

  const pullBack = smootherstep(10.6, 13.8, t);
  const orbitYaw = (t > 12.0 ? (t - 12.0) * 0.22 : 0) + yawSpring.value;
  const orbitPitch = pitchSpring.value;

  const treeCamX = Math.sin(orbitYaw) * Math.cos(orbitPitch) * baseTreeCamDist;
  const treeCamY = treeCenterY + Math.sin(orbitPitch) * baseTreeCamDist * 0.72;
  const treeCamZ = Math.cos(orbitYaw) * Math.cos(orbitPitch) * baseTreeCamDist;

  finalCamPos.set(
    lerp(camPosVec.x + yawSpring.value * 45, treeCamX, pullBack),
    lerp(camPosVec.y, treeCamY, pullBack),
    lerp(camPosVec.z, treeCamZ, pullBack)
  );
  finalLookPos.set(
    lerp(camLookVec.x, 0, pullBack),
    lerp(camLookVec.y, isPortrait ? -18 : 6, pullBack),
    lerp(camLookVec.z, 0, pullBack)
  );

  camera.position.copy(finalCamPos);
  camera.lookAt(finalLookPos);
  camera.rotation.z += Math.sin(flightU * Math.PI * 2.5) * 0.085 * flyVelocity * (1 - pullBack);

  galBgMat.uniforms.uTime.value = wallTime;
  galBgMat.uniforms.uBeat.value = bass;
  galBgPoints.rotation.z = wallTime * 0.012;

  const warpStrength = flyVelocity * (1 - pullBack);
  warpMat.opacity = clamp(warpStrength * 0.52 * (0.7 + bass * 0.6), 0, 0.72);
  if (warpMat.opacity > 0.01) {
    const stretch = 1 + warpStrength * 2.8 + bass * 0.8;
    for (let i = 0; i < WARP_COUNT; i++) {
      const ws = warpSeeds[i];
      ws.z += rawDt * (340 + warpStrength * 720) * ws.spd;
      if (ws.z > camera.position.z + 180) ws.z = camera.position.z - 1250;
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

  const coreDissolve = smootherstep(9.8, 11.75, t);
  const outerPlanetsFade = 1 - smootherstep(10.8, 13.0, t);

  for (const p of planetRecords) {
    p.pMat.uniforms.uTime.value = wallTime;
    p.pMat.uniforms.uBeat.value = bass;
    p.rMat.uniforms.uTime.value = wallTime;
    p.sphere.rotation.y = wallTime * (p.spec.isCore ? 0.14 : 0.18);
    p.ringMesh.rotation.z = wallTime * 0.09;

    if (p.spec.isCore) {
      p.pMat.uniforms.uDissolve.value = coreDissolve;
      const coreVis = 1 - smootherstep(11.3, 11.95, t);
      p.grp.visible = coreVis > 0.005;
      p.pMat.uniforms.uOpacity.value = coreVis;
      p.rMat.uniforms.uOpacity.value = (1 - smootherstep(9.9, 11.4, t)) * 0.92;
      p.haloMat.opacity = (0.44 + bass * 0.16) * (1 - smootherstep(10.5, 12.2, t));
    } else {
      p.grp.visible = outerPlanetsFade > 0.005;
      p.pMat.uniforms.uOpacity.value = outerPlanetsFade;
      p.rMat.uniforms.uOpacity.value = outerPlanetsFade * 0.88;
      p.haloMat.opacity = outerPlanetsFade * (0.38 + bass * 0.14);
    }
  }

  if (t >= 9.6 && t <= 13.2) {
    const disIn = smootherstep(9.7, 10.6, t);
    const disOut = 1 - smootherstep(12.2, 13.0, t);
    disMat.uniforms.uOpacity.value = disIn * disOut;
    disMat.uniforms.uTime.value = wallTime;
    disMat.uniforms.uBeat.value = bass;

    const vortexP = smootherstep(10.2, 12.6, t);
    const boxTargetY = TREE_BOTTOM + 14;

    for (let i = 0; i < DISSOLVE_COUNT; i++) {
      const d = disData[i];
      const lp = smootherstep(0, 1, clamp((vortexP - d.delay * 0.45) / 0.72, 0, 1));
      const expand = Math.sin(lp * Math.PI) * d.burstR;
      const swirlAng = lp * 4.4 * d.swirlDir;
      const ca = Math.cos(swirlAng);
      const sa = Math.sin(swirlAng);

      const rx = lerp(d.sx, 0, lp);
      const rz = lerp(d.sz, 0, lp);
      const nx = rx * ca - rz * sa + Math.cos(swirlAng) * expand * 0.35;
      const nz = rx * sa + rz * ca + Math.sin(swirlAng) * expand * 0.35;
      const ny = lerp(d.sy, boxTargetY, lp) + Math.sin(lp * Math.PI) * 28;

      disPos[i * 3] = nx;
      disPos[i * 3 + 1] = ny;
      disPos[i * 3 + 2] = nz;
    }
    disGeo.attributes.position.needsUpdate = true;
    dissolvePoints.visible = true;
  } else {
    dissolvePoints.visible = false;
  }

  const introBoxVis = smootherstep(12.0, 12.9, t) * (1 - smootherstep(14.8, 16.0, t));
  const permanentBoxVis = smootherstep(23.6, 25.8, t);
  const boxAlpha = Math.max(introBoxVis, permanentBoxVis * 0.9);

  giftGroup.visible = boxAlpha > 0.01;
  if (giftGroup.visible) {
    const openP = t < 16.5 ? smootherstep(12.8, 14.0, t) : 0;
    const sc = t < 16.5 ? lerp(0.45, 1.12, smootherstep(12.0, 13.0, t)) : 0.85;
    giftGroup.scale.setScalar(sc);
    giftGroup.rotation.y = wallTime * 0.25;
    lidPivot.rotation.x = -openP * 0.62;
    lidPivot.position.y = BOX_S * 0.82 + openP * 8;

    boxBodyMat.opacity = boxAlpha * 0.28;
    boxEdgeMat.opacity = boxAlpha * 0.78;
    boxRibMat.opacity = boxAlpha * 0.88;
    giftHaloMat.opacity = boxAlpha * (0.36 + openP * 0.38 + bass * 0.14);
  }

  if (t >= 13.1 && t <= 14.8) {
    const wp = easeOutQuint((t - 13.1) / 1.7);
    const rScale = 12 + wp * 195;
    shockRing.scale.set(rScale, rScale, 1);
    shockRingMat.opacity = (1 - wp) * 0.68;
    shockRing.visible = true;
  } else if (t > 23.6) {
    const rip = (wallTime * 0.28) % 1;
    const rScale = 52 + rip * 175;
    shockRing.scale.set(rScale, rScale, 1);
    shockRingMat.opacity = smootherstep(23.6, 25.8, t) * (1 - rip) * (0.24 + bass * 0.12);
    shockRing.visible = true;
  } else {
    shockRing.visible = false;
  }

  if (t >= 13.6 && t <= 19.0) {
    const p = clamp((t - 13.6) / 4.8, 0, 1);
    const fade = 1 - smootherstep(18.3, 19.0, t);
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
    spiralMat1.opacity = 0.86 * fade;
    spiralMat2.opacity = 0.42 * fade;
    spiralLine1.visible = true;
    spiralLine2.visible = true;

    const head = getSpiralPos(p, 0, 1.0);
    orbHeadSprite.position.set(head.x, head.y, head.z);
    const headScale = (68 + smootherstep(0.84, 1.0, p) * 32) * (1 + bass * 0.2);
    orbHeadSprite.scale.set(headScale, headScale, 1);
    orbHeadMat.opacity = 0.95 * fade;
    orbHeadSprite.visible = true;
  } else {
    spiralLine1.visible = false;
    spiralLine2.visible = false;
    orbHeadSprite.visible = false;
  }

  if (t >= 18.2) {
    treePoints.visible = true;
    treeMat.uniforms.uTime.value = wallTime;
    treeMat.uniforms.uBeat.value = bass;

    const wScatter = easeOutQuint(clamp((t - 18.2) / 2.1, 0, 1));
    const wGather = smootherstep(20.2, 22.6, t);
    const shimmerWaveH = t > 26.8 ? 1.25 - (((t - 26.8) * (0.22 + mid * 0.14)) % 1.55) : -2;
    const galSpin = (t - 18.2) * 0.72;
    const cloudSwirl = (t - 20.2) * 0.28;
    const cosSw = Math.cos(cloudSwirl);
    const sinSw = Math.sin(cloudSwirl);

    for (let i = 0; i < TREE_COUNT; i++) {
      const pt = treeData[i];

      const curAng = pt.galAngle + galSpin;
      const gx = Math.cos(curAng) * pt.galR;
      const gz = Math.sin(curAng) * pt.galR;
      const sx = lerp(0, gx, wScatter);
      const sy = lerp(TREE_TOP + 16, pt.gy, easeOutExpo(wScatter));
      const sz = lerp(0, gz, wScatter);

      const clX = pt.cx * cosSw - pt.cz * sinSw;
      const clZ = pt.cx * sinSw + pt.cz * cosSw;

      let x = lerp(sx, clX, wGather);
      let y = lerp(sy, pt.cy, wGather);
      let z = lerp(sz, clZ, wGather);

      const localP = smootherstep(0, 1, clamp((t - 22.5 - pt.growDelay * 2.5) / 2.85, 0, 1));
      let aMult = lerp(0.76 * smoothstep(0, 0.25, wScatter), 0.72, wGather);

      if (localP > 0.0001) {
        const bx = lerp(x, pt.tx, localP);
        const bz = lerp(z, pt.tz, localP);
        const swirlArc = Math.pow(1 - localP, 2.2) * 1.9 * pt.swirlDir;
        const ca = Math.cos(swirlArc);
        const sa = Math.sin(swirlArc);
        x = bx * ca - bz * sa;
        z = bx * sa + bz * ca;
        y = lerp(y, pt.ty, localP) + Math.sin(localP * Math.PI) * 15;

        const waveDist = Math.abs(pt.h - shimmerWaveH);
        const waveBoost = waveDist < 0.09 ? Math.pow(1 - waveDist / 0.09, 1.5) * (0.48 + bass * 0.35) : 0;
        aMult = lerp(aMult, 1.0, localP) + Math.sin(localP * Math.PI) * 0.26 + waveBoost + gesturePulse * 0.22;
      }

      treePositions[i * 3] = x;
      treePositions[i * 3 + 1] = y;
      treePositions[i * 3 + 2] = z;
      treeAlphas[i] = clamp(pt.baseAlpha * aMult, 0, 0.98);
    }
    treeGeo.attributes.position.needsUpdate = true;
    treeGeo.attributes.aAlpha.needsUpdate = true;
  } else {
    treePoints.visible = false;
  }

  if (t > 24.0) {
    ornMesh.visible = true;
    for (let i = 0; i < ORNAMENT_COUNT; i++) {
      const o = ornData[i];
      const op = smootherstep(0, 1, clamp((t - 24.0 - o.delay * 1.6) / 1.4, 0, 1));
      const sc = o.scale * op * (0.92 + 0.08 * Math.sin(wallTime * 2.6 + o.phase) + bass * 0.14);
      dummyObj.position.set(o.x, o.y, o.z);
      dummyObj.scale.setScalar(sc);
      dummyObj.updateMatrix();
      ornMesh.setMatrixAt(i, dummyObj.matrix);
    }
    ornMesh.instanceMatrix.needsUpdate = true;
  } else {
    ornMesh.visible = false;
  }

  if (t >= 26.0) {
    ribbonPoints.visible = true;
    ribMat.uniforms.uTime.value = wallTime;
    ribMat.uniforms.uBeat.value = bass;
    const ribProg = smootherstep(26.0, 29.2, t);
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const rd = ribData[i];
      if (rd.p > ribProg) {
        ribAlphas[i] = 0;
      } else {
        const headGlow = rd.p > ribProg - 0.055 && ribProg < 1 ? 1.55 : 1.0;
        ribAlphas[i] = clamp(rd.baseAlpha * headGlow * (0.9 + bass * 0.22), 0, 1);
      }
    }
    ribGeo.attributes.aAlpha.needsUpdate = true;
  } else {
    ribbonPoints.visible = false;
  }

  if (t >= 28.5) {
    topperPoints.visible = true;
    topMat.uniforms.uTime.value = wallTime;
    topMat.uniforms.uBeat.value = bass;
    const topP = smootherstep(28.5, 30.8, t);
    const pulse = 1 + 0.045 * Math.sin((t - 28.5) * 2.8) + bass * 0.06 + gesturePulse * 0.08;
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
      topAlphas[i] = tp.baseAlpha * topP;
    }
    topGeo.attributes.position.needsUpdate = true;
    topGeo.attributes.aAlpha.needsUpdate = true;

    topperHalo.visible = true;
    const hs = (92 + bass * 22 + gesturePulse * 25) * topP;
    topperHalo.scale.set(hs, hs, 1);
    topperHaloMat.opacity = 0.42 * topP;
  } else {
    topperPoints.visible = false;
    topperHalo.visible = false;
  }

  const snowFade = smootherstep(16.0, 22.0, t);
  snowMat.uniforms.uOpacity.value = snowFade;
  snowMat.uniforms.uTime.value = wallTime;
  if (snowFade > 0.01) {
    snowPoints.visible = true;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const sn = snowData[i];
      sn.y += sn.vy * rawDt;
      if (sn.y < -340) sn.y = 340;
      snowPos[i * 3] = sn.baseX + Math.sin(wallTime * sn.spd + snowPhase[i]) * sn.drift;
      snowPos[i * 3 + 1] = sn.y;
    }
    snowGeo.attributes.position.needsUpdate = true;
  } else {
    snowPoints.visible = false;
  }

  renderer.setRenderTarget(sceneRT);
  renderer.clear();
  renderer.render(scene, camera);

  const bloomStrength = lerp(0.0, 1.55, bloomLevel) * (0.94 + bass * 0.18);
  if (bloomStrength > 0.008) {
    postQuad.material = thresholdMat;
    thresholdMat.uniforms.tDiffuse.value = sceneRT.texture;
    renderer.setRenderTarget(bloomRT1);
    renderer.render(postScene, postCam);

    postQuad.material = blurMat;
    for (let iter = 0; iter < 2; iter++) {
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
}

// ==================== 交互与设置面板事件绑定 ====================
bgmHint.addEventListener('click', () => {
  loadTrack(config.track, true);
});

btnReplay.addEventListener('click', () => {
  resetAnimation();
  showToast('已重播宇宙星河与圣诞树动效');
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
  if (!THEMES[themeKey]) return;
  applyThemeToPage(themeKey);
  syncSegmentedControl(themeSegment, themeThumbX, themeThumbW, 'theme', themeKey);

  const recTopper = THEMES[themeKey].defaultTopper;
  config.topper = recTopper;
  topperMorphSpring.set(recTopper === 'star' ? 1 : 0);
  syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'topper', recTopper);
  persistConfig(true);
});

musicSegment.addEventListener('click', (e) => {
  const btn = e.target.closest('.segment-btn');
  if (!btn) return;
  const trackKey = btn.dataset.track;
  if (!TRACKS[trackKey]) return;
  syncSegmentedControl(musicSegment, musicThumbX, musicThumbW, 'track', trackKey);
  loadTrack(trackKey, true);
  persistConfig(true);
});

topperSegment.addEventListener('click', (e) => {
  const btn = e.target.closest('.segment-btn');
  if (!btn) return;
  setTopperWithEffect(btn.dataset.topper);
  syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'topper', btn.dataset.topper);
});

toggleCodeBtn.addEventListener('click', () => {
  config.showCode = !config.showCode;
  toggleCodeBtn.classList.toggle('on', config.showCode);
  toggleCodeBtn.setAttribute('aria-checked', String(config.showCode));
  codePanel.classList.toggle('user-hidden', !config.showCode);
  persistConfig(true);
});

btnCopyLink.addEventListener('click', async () => {
  readFormIntoConfig();
  persistConfig(true);
  buildGreetingDOM();
  const shareUrl = buildShareUrl();
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast('已复制专属链接，发给好友即可呈现当前内容');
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

// ==================== 初始化 ====================
applyThemeToPage(config.theme);
loadTrack(config.track, false);
topperMorphSpring.set(config.topper === 'star' ? 1 : 0, true);
bloomSpring.set(config.bloom / 100, true);
syncBloomSliderUI(config.bloom);
buildGreetingDOM();
requestAnimationFrame(render);
