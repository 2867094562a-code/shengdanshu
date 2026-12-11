(() => {
  'use strict';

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

  // ==================== 四大主题色彩与材质配置（控制通透度，不过曝） ====================
  const THEMES = {
    rose: {
      name: '浪漫粉金',
      defaultTopper: 'heart',
      bg: ['#180615', '#09020b', '#020103'],
      core: ['rgba(255,255,255,0.92)', 'rgba(255,228,242,0.72)', 'rgba(255,142,200,0.22)', 'rgba(255,80,170,0)'],
      mid: ['rgba(255,235,246,0.88)', 'rgba(255,152,208,0.68)', 'rgba(245,74,162,0.22)', 'rgba(210,25,120,0)'],
      deep: ['rgba(255,192,226,0.82)', 'rgba(232,84,166,0.56)', 'rgba(170,24,108,0.2)', 'rgba(120,10,75,0)'],
      ornA: ['rgba(255,255,255,0.96)', 'rgba(255,216,238,0.86)', 'rgba(255,112,188,0.4)', 'rgba(255,48,145,0)'],
      ornB: ['rgba(255,255,248,0.96)', 'rgba(255,224,178,0.86)', 'rgba(255,168,112,0.38)', 'rgba(240,110,60,0)'],
      bokeh: ['rgba(255,210,235,0.44)', 'rgba(255,108,182,0.18)', 'rgba(215,38,136,0.06)', 'rgba(170,18,95,0)'],
      flare: ['rgba(255,255,255,0.9)', 'rgba(255,192,226,0.66)', 'rgba(255,88,170,0.2)', 'rgba(255,48,142,0)'],
      wireColor: '255, 134, 202',
      ribbonOuter: 'rgba(255, 126, 198, 0.28)',
      ribbonInner: 'rgba(255, 240, 248, 0.62)',
      trailColor: '255, 222, 240',
      boxFace: (idx) => `rgba(255, ${148 + idx * 14}, 210, `,
      boxLid: (idx) => `rgba(255, ${idx === 0 ? 216 : 176}, 232, `,
      boxRibbon: 'rgba(255, 245, 250, ',
      boxStroke: 'rgba(255, 224, 240, ',
    },
    classic: {
      name: '红绿金',
      defaultTopper: 'star',
      bg: ['#071810', '#030b07', '#010302'],
      core: ['rgba(255,252,238,0.92)', 'rgba(255,226,152,0.74)', 'rgba(250,178,54,0.24)', 'rgba(220,120,18,0)'],
      mid: ['rgba(210,252,224,0.86)', 'rgba(72,216,128,0.68)', 'rgba(20,148,74,0.24)', 'rgba(8,82,38,0)'],
      deep: ['rgba(136,232,172,0.8)', 'rgba(24,158,80,0.56)', 'rgba(10,94,46,0.22)', 'rgba(4,46,20,0)'],
      ornA: ['rgba(255,245,245,0.96)', 'rgba(255,84,102,0.88)', 'rgba(225,22,48,0.46)', 'rgba(170,8,24,0)'],
      ornB: ['rgba(255,254,242,0.96)', 'rgba(255,216,108,0.88)', 'rgba(242,166,28,0.44)', 'rgba(200,112,8,0)'],
      bokeh: ['rgba(255,226,156,0.42)', 'rgba(235,160,48,0.18)', 'rgba(30,158,82,0.08)', 'rgba(8,70,34,0)'],
      flare: ['rgba(255,254,242,0.9)', 'rgba(255,218,136,0.68)', 'rgba(250,162,42,0.22)', 'rgba(215,104,16,0)'],
      wireColor: '90, 224, 140',
      ribbonOuter: 'rgba(255, 182, 52, 0.34)',
      ribbonInner: 'rgba(255, 246, 208, 0.68)',
      trailColor: '255, 234, 174',
      boxFace: (idx) => `rgba(${205 + idx * 10}, 32, 48, `,
      boxLid: (idx) => `rgba(${idx === 0 ? 232 : 198}, 42, 58, `,
      boxRibbon: 'rgba(255, 220, 120, ',
      boxStroke: 'rgba(255, 210, 126, ',
    },
    frost: {
      name: '极光冰蓝',
      defaultTopper: 'star',
      bg: ['#051424', '#020812', '#010205'],
      core: ['rgba(255,255,255,0.92)', 'rgba(208,240,255,0.74)', 'rgba(98,208,255,0.24)', 'rgba(36,132,250,0)'],
      mid: ['rgba(228,248,255,0.88)', 'rgba(118,216,255,0.68)', 'rgba(48,154,250,0.24)', 'rgba(20,84,210,0)'],
      deep: ['rgba(186,208,255,0.82)', 'rgba(96,128,250,0.56)', 'rgba(66,64,202,0.22)', 'rgba(28,22,122,0)'],
      ornA: ['rgba(255,255,255,0.96)', 'rgba(174,238,255,0.86)', 'rgba(58,188,255,0.42)', 'rgba(18,112,245,0)'],
      ornB: ['rgba(255,248,255,0.96)', 'rgba(212,178,255,0.86)', 'rgba(148,96,250,0.4)', 'rgba(96,36,210,0)'],
      bokeh: ['rgba(196,238,255,0.42)', 'rgba(78,178,255,0.18)', 'rgba(108,88,248,0.07)', 'rgba(36,36,150,0)'],
      flare: ['rgba(255,255,255,0.9)', 'rgba(170,232,255,0.68)', 'rgba(66,178,250,0.22)', 'rgba(26,102,245,0)'],
      wireColor: '118, 212, 255',
      ribbonOuter: 'rgba(104, 202, 255, 0.3)',
      ribbonInner: 'rgba(236, 250, 255, 0.66)',
      trailColor: '210, 242, 255',
      boxFace: (idx) => `rgba(84, ${168 + idx * 14}, 250, `,
      boxLid: (idx) => `rgba(${idx === 0 ? 142 : 104}, 206, 250, `,
      boxRibbon: 'rgba(240, 250, 255, ',
      boxStroke: 'rgba(184, 234, 255, ',
    },
    gold: {
      name: '鎏金黑曜',
      defaultTopper: 'star',
      bg: ['#181005', '#090602', '#020201'],
      core: ['rgba(255,254,244,0.92)', 'rgba(255,232,174,0.74)', 'rgba(250,186,68,0.24)', 'rgba(210,122,16,0)'],
      mid: ['rgba(255,244,216,0.88)', 'rgba(250,206,108,0.68)', 'rgba(228,152,36,0.24)', 'rgba(170,92,10,0)'],
      deep: ['rgba(250,214,144,0.82)', 'rgba(210,134,34,0.56)', 'rgba(148,82,14,0.22)', 'rgba(84,42,5,0)'],
      ornA: ['rgba(255,255,250,0.96)', 'rgba(255,240,202,0.86)', 'rgba(250,196,88,0.42)', 'rgba(210,132,18,0)'],
      ornB: ['rgba(255,248,230,0.96)', 'rgba(255,188,96,0.86)', 'rgba(232,124,28,0.4)', 'rgba(170,70,8,0)'],
      bokeh: ['rgba(255,230,170,0.42)', 'rgba(238,168,54,0.18)', 'rgba(188,104,18,0.07)', 'rgba(110,54,6,0)'],
      flare: ['rgba(255,254,244,0.9)', 'rgba(255,222,142,0.68)', 'rgba(242,162,40,0.22)', 'rgba(190,102,14,0)'],
      wireColor: '250, 202, 102',
      ribbonOuter: 'rgba(250, 182, 60, 0.32)',
      ribbonInner: 'rgba(255, 248, 220, 0.68)',
      trailColor: '255, 236, 188',
      boxFace: (idx) => `rgba(${204 + idx * 10}, ${144 + idx * 8}, 48, `,
      boxLid: (idx) => `rgba(${idx === 0 ? 238 : 212}, 176, 68, `,
      boxRibbon: 'rgba(255, 246, 222, ',
      boxStroke: 'rgba(255, 222, 152, ',
    },
  };

  // ==================== 圣诞背景音乐曲库（精选氛围曲目，不含儿歌） ====================
  const TRACKS = {
    star: { title: '圣诞星 - 周杰伦', src: 'music/圣诞星-周杰伦.m4a' },
    last: { title: 'Last Christmas', src: 'music/Last Christmas.m4a' },
    all: { title: 'All I Want for Christmas Is You', src: 'music/All I Want for Christmas Is You.m4a' },
  };

  // ==================== 默认配置与 URL 专属链接编解码 ====================
  const DEFAULT_CONFIG = {
    theme: 'rose',
    topper: 'heart',
    track: 'star',
    bloom: 32, // 默认克制通透的 32% 辉光，可在设置里 0%-100% 自由调节
    showCode: true,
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

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

  function loadInitialConfig() {
    const params = new URLSearchParams(window.location.search);
    const cfgParam = params.get('cfg');
    if (cfgParam) {
      const fromUrl = decodeConfigFromUrlParam(cfgParam);
      if (fromUrl) return fromUrl;
    }
    try {
      const saved = localStorage.getItem('noel_config_v3');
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
      localStorage.setItem('noel_config_v3', JSON.stringify(config));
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
  const ctx = canvas.getContext('2d', { alpha: false });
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

  // ==================== C2 连续非线性缓动函数（无顿挫、苹果级变速） ====================
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  // Quintic Smootherstep: 起止速度与加速度均为 0，丝滑无生硬感
  const smootherstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const easeOutQuint = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 5);
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * clamp(t, 0, 1)));

  // ==================== 主题动态贴图生成器 ====================
  function createGlowSprite(size, stops) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const half = size / 2;
    const grad = g.createRadialGradient(half, half, 0, half, half, half);
    const offsets = [0, 0.22, 0.54, 1];
    stops.forEach((col, i) => grad.addColorStop(offsets[i], col));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function createSparkleSprite(size, coreColor, rayColor, arms = 4) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const h = size / 2;

    const rad = g.createRadialGradient(h, h, 0, h, h, h * 0.4);
    rad.addColorStop(0, coreColor);
    rad.addColorStop(0.4, rayColor);
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, size, size);

    g.save();
    g.translate(h, h);
    const count = arms / 2;
    for (let i = 0; i < count; i++) {
      g.save();
      g.rotate((i * Math.PI) / count);
      const len = i % 2 === 0 ? h : h * 0.66;
      const thick = i % 2 === 0 ? 1.3 : 0.85;
      const lg = g.createLinearGradient(-len, 0, len, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.42, rayColor);
      lg.addColorStop(0.5, coreColor);
      lg.addColorStop(0.58, rayColor);
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.fillRect(-len, -thick, len * 2, thick * 2);
      g.restore();
    }
    g.restore();
    return c;
  }

  function createFlareSprite(w, h, stops) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const cx = w / 2;
    const cy = h / 2;
    g.save();
    g.translate(cx, cy);
    g.scale(1, h / w);
    const rad = g.createRadialGradient(0, 0, 0, 0, 0, cx);
    const offsets = [0, 0.16, 0.48, 1];
    stops.forEach((col, i) => rad.addColorStop(offsets[i], col));
    g.fillStyle = rad;
    g.beginPath();
    g.arc(0, 0, cx, 0, TAU);
    g.fill();
    g.restore();
    return c;
  }

  const THEME_SPRITES = {};
  function getSprites(themeKey) {
    if (THEME_SPRITES[themeKey]) return THEME_SPRITES[themeKey];
    const th = THEMES[themeKey];
    const pack = {
      core: createGlowSprite(64, th.core),
      mid: createGlowSprite(64, th.mid),
      deep: createGlowSprite(64, th.deep),
      ornA: createGlowSprite(64, th.ornA),
      ornB: createGlowSprite(64, th.ornB),
      bokeh: createGlowSprite(96, th.bokeh),
      sparkle4: createSparkleSprite(64, 'rgba(255,255,255,0.96)', th.core[1], 4),
      sparkle8: createSparkleSprite(72, 'rgba(255,255,255,0.96)', th.core[1], 8),
      flare: createFlareSprite(320, 56, th.flare),
    };
    THEME_SPRITES[themeKey] = pack;
    return pack;
  }

  // ==================== 离屏双通道辉光画布 ====================
  const bloomCanvas = document.createElement('canvas');
  const bloomCtx = bloomCanvas.getContext('2d');
  const BLOOM_SCALE = 0.25;

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bloomCanvas.width = Math.max(160, Math.floor(width * BLOOM_SCALE));
    bloomCanvas.height = Math.max(120, Math.floor(height * BLOOM_SCALE));
  }
  window.addEventListener('resize', resize);
  resize();

  // ==================== 弹簧相机、辉光与树顶变形状态 ====================
  const yawSpring = new Spring(0, 100, 19, 1);
  const pitchSpring = new Spring(0.14, 130, 21, 1);
  const zoomSpring = new Spring(1, 140, 22, 1);
  const topperMorphSpring = new Spring(config.topper === 'star' ? 1 : 0, 88, 16, 1);
  const bloomSpring = new Spring(config.bloom / 100, 160, 24, 1);
  const gesturePulseSpring = new Spring(0, 120, 15, 1);

  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    yawSpring.target += dx * 0.0085;
    pitchSpring.target = clamp(pitchSpring.target + dy * 0.0045, -0.18, 0.5);
  });
  canvas.addEventListener('pointerup', () => { isDragging = false; });
  canvas.addEventListener('pointercancel', () => { isDragging = false; });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomSpring.target = clamp(zoomSpring.target - e.deltaY * 0.00075, 0.72, 1.42);
    },
    { passive: false }
  );

  function project(x, y, z, rotY) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const rx = x * cosY - z * sinY;
    const rz = x * sinY + z * cosY;

    const pitch = pitchSpring.value;
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const py = y * cosP - rz * sinP;
    const pz = y * sinP + rz * cosP;

    const baseScale = Math.min(width, height) / 670;
    const fov = 920;
    const cameraZ = 755 / zoomSpring.value;
    const depth = cameraZ + pz;
    if (depth < 40) return null;

    const scale = (fov / depth) * baseScale;
    return {
      x: width * 0.5 + rx * scale,
      y: height * 0.52 - py * scale,
      scale,
      z: pz,
    };
  }

  // ==================== 圣诞树 3D 几何 ====================
  const TREE_BOTTOM = -196;
  const TREE_TOP = 214;
  const TREE_HEIGHT = TREE_TOP - TREE_BOTTOM;
  const TREE_BASE_RADIUS = 176;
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

  // ==================== 粒子群初始化 ====================
  const TREE_COUNT = 6400;
  const ORNAMENT_COUNT = 170;
  const RIBBON_COUNT = 1020;
  const TOPPER_COUNT = 440;
  const SNOW_COUNT = 190;
  const BG_STAR_COUNT = 165;

  const bgStars = Array.from({ length: BG_STAR_COUNT }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: 0.7 + Math.random() * 1.6,
    phase: Math.random() * TAU,
    speed: 0.55 + Math.random() * 1.6,
    alpha: 0.14 + Math.random() * 0.44,
  }));

  const snowParticles = Array.from({ length: SNOW_COUNT }, () => ({
    x: (Math.random() - 0.5) * 1460,
    y: (Math.random() - 0.5) * 880,
    z: (Math.random() - 0.5) * 680,
    vy: -13 - Math.random() * 24,
    driftAmp: 12 + Math.random() * 22,
    driftSpeed: 0.35 + Math.random() * 0.8,
    phase: Math.random() * TAU,
    size: 1.3 + Math.random() * 2.8,
    alpha: 0.22 + Math.random() * 0.48,
  }));

  const treeParticles = [];
  for (let i = 0; i < TREE_COUNT; i++) {
    const u = Math.random();
    const h = 1 - Math.pow(u, 0.57);
    const theta = Math.random() * TAU;

    const maxR = getTreeRadius(h, theta);
    const shellBias = Math.random() < 0.78 ? 0.68 + 0.34 * Math.random() : Math.pow(Math.random(), 0.7) * 0.75;
    const r = maxR * shellBias;

    const droop = -13 * (r / TREE_BASE_RADIUS) * (1 - h * 0.52);
    const tx = Math.cos(theta) * r;
    const tz = Math.sin(theta) * r;
    const ty = TREE_BOTTOM + h * TREE_HEIGHT + droop + (Math.random() - 0.5) * 6;

    // 阶段 3：三旋臂星河圆盘
    const arm = i % 3;
    const galNorm = Math.pow(Math.random(), 0.6);
    const galR = 24 + galNorm * 355;
    const galAngle = (arm * TAU) / 3 + galNorm * 4.5 + (Math.random() - 0.5) * (0.9 + galNorm * 0.68);
    const gx = Math.cos(galAngle) * galR;
    const gz = Math.sin(galAngle) * galR;
    const gy = TREE_BOTTOM - 8 + (Math.random() - 0.5) * (20 + (1 - galNorm) * 26);

    // 阶段 4：汇聚光云
    const clNorm = Math.pow(Math.random(), 0.74);
    const clR = clNorm * 136;
    const clAngle = Math.random() * TAU;
    const cx = Math.cos(clAngle) * clR;
    const cz = Math.sin(clAngle) * clR * 0.72;
    const cy = TREE_BOTTOM + 22 + (Math.random() - 0.5) * 44 * (1 - clNorm * 0.55);

    const isOuter = shellBias > 0.83;
    const roll = Math.random();
    let kind = 'mid';
    if (isOuter && roll < 0.3) kind = 'core';
    else if (isOuter && roll < 0.38) kind = 'sparkle4';
    else if (isOuter && roll < 0.405) kind = 'sparkle8';
    else if (!isOuter && roll < 0.56) kind = 'deep';
    else if (roll < 0.07) kind = 'bokeh';

    const baseSize =
      kind === 'bokeh'
        ? 8.5 + Math.random() * 10
        : kind === 'sparkle8'
        ? 8.5 + Math.random() * 8
        : kind === 'sparkle4'
        ? 6.5 + Math.random() * 7
        : kind === 'core'
        ? 2.0 + Math.random() * 3.1
        : 2.5 + Math.random() * 4.2;

    treeParticles.push({
      tx, ty, tz, h, theta,
      gx, gy, gz, galAngle, galR,
      cx, cy, cz,
      kind,
      size: baseSize,
      phase: Math.random() * TAU,
      twinkleSpeed: 1.5 + Math.random() * 3.2,
      // 克制的粒子基础透明度，避免叠加发白过曝
      alpha: kind === 'bokeh' ? 0.12 + Math.random() * 0.14 : 0.36 + Math.random() * 0.42,
      // 自下而上螺旋交错生长延迟
      growDelay: h * 0.46 + ((theta / TAU) * 0.14) + Math.random() * 0.12,
      swirlDir: Math.random() < 0.5 ? 1 : -1,
    });
  }

  const ornaments = [];
  for (let i = 0; i < ORNAMENT_COUNT; i++) {
    const h = 0.06 + Math.pow(Math.random(), 0.78) * 0.84;
    const theta = (i * 2.3999632) % TAU + (Math.random() - 0.5) * 0.25;
    const r = getTreeRadius(h, theta) * (0.95 + Math.random() * 0.08);
    const droop = -10 * (r / TREE_BASE_RADIUS) * (1 - h * 0.5);
    ornaments.push({
      x: Math.cos(theta) * r,
      y: TREE_BOTTOM + h * TREE_HEIGHT + droop,
      z: Math.sin(theta) * r,
      h,
      kind: i % 2 === 0 ? 'ornA' : 'ornB',
      size: 6.0 + Math.random() * 5.2,
      phase: Math.random() * TAU,
      delay: h * 0.72 + Math.random() * 0.3,
    });
  }

  const ribbonParticles = [];
  const RIBBON_TURNS = 4.75;
  for (let i = 0; i < RIBBON_COUNT; i++) {
    const p = i / (RIBBON_COUNT - 1);
    const h = 0.025 + p * 0.94;
    const angle = p * RIBBON_TURNS * TAU + 0.35;
    const baseR = getTreeRadius(h, angle) * 1.07 + 6;
    const spreadY = (Math.random() - 0.5) * (10 + (1 - h) * 6);
    const spreadR = (Math.random() - 0.5) * 7.5;
    const r = baseR + spreadR;
    const y = TREE_BOTTOM + h * TREE_HEIGHT + spreadY;
    const isCore = Math.abs(spreadY) < 3.3;

    ribbonParticles.push({
      p, h, angle, r,
      x: Math.cos(angle) * r,
      y,
      z: Math.sin(angle) * r,
      size: isCore ? 3.0 + Math.random() * 3.4 : 2.0 + Math.random() * 2.8,
      kind: isCore ? (Math.random() < 0.65 ? 'core' : 'ornB') : Math.random() < 0.15 ? 'sparkle4' : 'core',
      phase: Math.random() * TAU,
      alpha: isCore ? 0.58 + Math.random() * 0.24 : 0.3 + Math.random() * 0.36,
    });
  }

  const topperParticles = [];
  const STAR_OUTER = 31;
  const STAR_INNER = 12.6;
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
    const heartX = hx * hFill * 1.52;
    const heartY = TREE_TOP + 30 + hy * hFill * 1.52;
    const heartZ = (Math.random() - 0.5) * (1 - Math.abs(hFill - 0.5)) * 13;

    const edgeIdx = i % 10;
    const v0 = starVerts[edgeIdx];
    const v1 = starVerts[(edgeIdx + 1) % 10];
    const uEdge = Math.random();
    const sFill = Math.random() < 0.72 ? 0.86 + Math.random() * 0.16 : Math.pow(Math.random(), 0.6) * 0.86;
    const starX = lerp(v0[0], v1[0], uEdge) * sFill;
    const starY = TREE_TOP + 34 + lerp(v0[1], v1[1], uEdge) * sFill;
    const starZ = (Math.random() - 0.5) * (1 - sFill * 0.65) * 18;

    const sa = Math.random() * TAU;
    const sr = 42 + Math.random() * 68;

    topperParticles.push({
      heartX, heartY, heartZ,
      starX, starY, starZ,
      sx: Math.cos(sa) * sr,
      sy: TREE_TOP + 32 + (Math.random() - 0.5) * 65,
      sz: Math.sin(sa) * sr,
      size: Math.random() < 0.14 ? 7.5 + Math.random() * 6.5 : 2.3 + Math.random() * 3.0,
      kind: Math.random() < 0.48 ? 'core' : Math.random() < 0.15 ? 'sparkle4' : 'ornB',
      phase: Math.random() * TAU,
      alpha: 0.52 + Math.random() * 0.36,
    });
  }

  let spiralTrail = [];
  let burstSparks = [];
  let burstTriggered = false;

  // ==================== 礼盒 3D 绘制 ====================
  function drawGiftBox(rotY, openProgress, alpha, scaleMult, th, sp, glowMult) {
    if (alpha <= 0.01) return;
    const s = 17.5 * scaleMult;
    const baseY = TREE_BOTTOM - 10;
    const topY = baseY + s * 1.55;

    const pts = [
      [-s, baseY, -s], [s, baseY, -s], [s, baseY, s], [-s, baseY, s],
      [-s, topY, -s], [s, topY, -s], [s, topY, s], [-s, topY, s],
    ].map(([x, y, z]) => project(x, y, z, rotY));

    if (pts.some((p) => !p)) return;
    const center = project(0, (baseY + topY) * 0.5, 0, rotY);
    if (!center) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const haloR = 78 * center.scale * scaleMult;
    ctx.globalAlpha = alpha * (0.35 + openProgress * 0.34) * glowMult;
    ctx.drawImage(sp.bokeh, center.x - haloR, center.y - haloR, haloR * 2, haloR * 2);

    const flareW = (180 + openProgress * 145) * center.scale * scaleMult;
    const flareH = (26 + openProgress * 18) * center.scale * scaleMult;
    ctx.globalAlpha = alpha * (0.36 + openProgress * 0.44) * glowMult;
    ctx.drawImage(sp.flare, center.x - flareW / 2, center.y - flareH / 2, flareW, flareH);

    bloomCtx.globalAlpha = alpha * (0.45 + openProgress * 0.38);
    const bx = center.x * BLOOM_SCALE;
    const by = center.y * BLOOM_SCALE;
    const br = haloR * BLOOM_SCALE * 1.15;
    bloomCtx.drawImage(sp.bokeh, bx - br, by - br, br * 2, br * 2);

    const faces = [
      [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
    ];
    faces.forEach((f, idx) => {
      ctx.beginPath();
      ctx.moveTo(pts[f[0]].x, pts[f[0]].y);
      ctx.lineTo(pts[f[1]].x, pts[f[1]].y);
      ctx.lineTo(pts[f[2]].x, pts[f[2]].y);
      ctx.lineTo(pts[f[3]].x, pts[f[3]].y);
      ctx.closePath();
      ctx.fillStyle = `${th.boxFace(idx)}${alpha * 0.25})`;
      ctx.fill();
      ctx.strokeStyle = `${th.boxStroke}${alpha * 0.65})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });

    const ribbonPairs = [
      [[0, baseY, -s], [0, topY, -s]],
      [[0, baseY, s], [0, topY, s]],
      [[-s, baseY, 0], [-s, topY, 0]],
      [[s, baseY, 0], [s, topY, 0]],
    ];
    ctx.strokeStyle = `${th.boxRibbon}${alpha * 0.86})`;
    ctx.lineWidth = Math.max(1.5, 3.0 * center.scale * scaleMult);
    for (const [a, b] of ribbonPairs) {
      const pa = project(a[0], a[1], a[2], rotY);
      const pb = project(b[0], b[1], b[2], rotY);
      if (pa && pb) {
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    }

    const lidLift = smootherstep(0, 1, openProgress) * 16 * scaleMult;
    const lidTilt = smootherstep(0, 1, openProgress) * 0.42;
    const ls = s * 1.08;
    const lidY0 = topY + lidLift;
    const lidY1 = lidY0 + s * 0.36;

    const transformLid = ([x, y, z]) => {
      const dy = y - lidY0;
      const dz = z + ls;
      const ny = lidY0 + dy * Math.cos(lidTilt) + dz * Math.sin(lidTilt);
      const nz = -ls - dy * Math.sin(lidTilt) + dz * Math.cos(lidTilt);
      return project(x, ny, nz, rotY);
    };

    const lidPts = [
      [-ls, lidY0, -ls], [ls, lidY0, -ls], [ls, lidY0, ls], [-ls, lidY0, ls],
      [-ls, lidY1, -ls], [ls, lidY1, -ls], [ls, lidY1, ls], [-ls, lidY1, ls],
    ].map(transformLid);

    if (lidPts.every(Boolean)) {
      const lidFaces = [
        [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
      ];
      lidFaces.forEach((f, idx) => {
        ctx.beginPath();
        ctx.moveTo(lidPts[f[0]].x, lidPts[f[0]].y);
        ctx.lineTo(lidPts[f[1]].x, lidPts[f[1]].y);
        ctx.lineTo(lidPts[f[2]].x, lidPts[f[2]].y);
        ctx.lineTo(lidPts[f[3]].x, lidPts[f[3]].y);
        ctx.closePath();
        ctx.fillStyle = `${th.boxLid(idx)}${alpha * (idx === 0 ? 0.42 : 0.28)})`;
        ctx.fill();
        ctx.strokeStyle = `${th.boxStroke}${alpha * 0.74})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      const bowCenter = transformLid([0, lidY1 + 2, 0]);
      if (bowCenter) {
        const bRad = 8.2 * bowCenter.scale * scaleMult;
        ctx.strokeStyle = `${th.boxRibbon}${alpha * 0.9})`;
        ctx.lineWidth = Math.max(1.4, 2.2 * bowCenter.scale * scaleMult);
        ctx.beginPath();
        ctx.ellipse(bowCenter.x - bRad * 0.8, bowCenter.y - bRad * 0.35, bRad * 0.85, bRad * 0.48, -0.35, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(bowCenter.x + bRad * 0.8, bowCenter.y - bRad * 0.35, bRad * 0.85, bRad * 0.48, 0.35, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ==================== 改良螺旋盘旋轨迹（先在底部优雅环绕盘旋，再非线性变速向上攀升） ====================
  function getSpiralPos(p, phaseOffset = 0, radScale = 1) {
    // 4.6 圈优雅盘旋：前期舒缓绕圈，中后期柔和加速收束
    const turns = 4.6;
    const angleProg = 0.32 * p + 0.68 * Math.pow(p, 1.36);
    const angle = angleProg * turns * TAU - 0.65 + phaseOffset;

    // 先从礼盒柔和滑出至宽轨道，绕底部盘旋 ~2 圈，再平滑收紧至树顶
    const enterOrbit = smootherstep(0, 0.16, p);
    const tighten = smootherstep(0.28, 1.0, p);
    const radius = lerp(218, 4, tighten) * enterOrbit * radScale;

    // 高度非线性变速上升：前半段低空盘旋，后半段丝滑曲线拉升
    const heightCurve = smootherstep(0, 1, Math.pow(p, 1.72));
    const y = lerp(TREE_BOTTOM + 22, TREE_TOP + 18, heightCurve);
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
  }

  // ==================== 左侧动态代码脚本（与新时间线精确同步） ====================
  function getCodeScript() {
    const safeTitle = config.title.replace(/"/g, '\\"');
    const topperFn = config.topper === 'star' ? 'star(dust)' : 'heart(dust)';
    return [
      { num: 1, text: '// Christmas Eve', start: 0.1, end: 0.6 },
      { num: 2, text: `const tree = new Pine("${config.theme}");`, start: 0.6, end: 1.25 },
      { num: 3, text: '', start: 1.25, end: 1.3 },
      { num: 4, text: 'const light = gift.open();', start: 1.3, end: 2.0 },
      { num: 5, text: 'await light.spiral();', start: 2.2, end: 3.1 },
      { num: 6, text: 'const dust = light.scatter();', start: 6.9, end: 7.75 },
      { num: 7, text: 'await dust.gather();', start: 8.95, end: 9.75 },
      { num: 8, text: '', start: 9.75, end: 9.8 },
      { num: 9, text: 'tree.formFrom(dust);', start: 11.1, end: 12.1 },
      { num: 10, text: '', start: 12.1, end: 12.15 },
      { num: 11, text: 'await dust.trace(ribbon);', start: 15.2, end: 16.2 },
      { num: 12, text: `tree.tip = ${topperFn};`, start: 17.8, end: 18.6 },
      { num: 13, text: `write("${safeTitle}");`, start: 19.2, end: 20.1 },
    ];
  }

  function highlightJS(str) {
    const escaped = str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (escaped.trim().startsWith('//')) return `<span class="tok-comment">${escaped}</span>`;
    return escaped
      .replace(/(".*?")/g, '<span class="tok-str">$1</span>')
      .replace(/\b(const|new|await)\b/g, '<span class="tok-kw">$1</span>')
      .replace(/\b(Pine|open|spiral|scatter|gather|formFrom|trace|heart|star|write)\b/g, '<span class="tok-fn">$1</span>');
  }

  let lastCodeHtml = '';
  function updateCodeOverlay(t) {
    codePanel.classList.toggle('user-hidden', !config.showCode);
    if (!config.showCode) return;

    if (t > 0.08) codePanel.classList.add('visible');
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
      const showCursor = i === activeIdx && t < 23.0;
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
    if (t < 19.25) {
      if (greetingState !== 0) {
        greetingTitleEl.classList.remove('reveal');
        greetingToEl.classList.remove('reveal');
        greetingBodyEl.querySelectorAll('.greeting-line').forEach((el) => el.classList.remove('reveal'));
        greetingState = 0;
      }
      return;
    }
    if (t >= 19.25 && greetingState < 1) {
      greetingTitleEl.classList.add('reveal');
      greetingState = 1;
    }
    if (t >= 20.25 && greetingState < 2) {
      greetingToEl.classList.add('reveal');
      greetingState = 2;
    }
    const lineEls = greetingBodyEl.querySelectorAll('.greeting-line');
    lineEls.forEach((el, idx) => {
      if (t >= 20.85 + idx * 0.48) el.classList.add('reveal');
    });
  }

  // ==================== 摄像头实时手势识别（比心 -> 爱心，伸掌 -> 五角星） ====================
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
    gesturePulseSpring.velocity += 5.5; // 触发树顶弹性微光脉冲
    lastCodeHtml = '';
    persistConfig(true);
    if (sheetOpen) {
      syncSegmentedControl(topperSegment, topperThumbX, topperThumbW, 'topper', newTopper);
    }
    if (sourceLabel) showToast(sourceLabel);
  }

  function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // 分析 MediaPipe 21 点手部关键点：支持「单手比心」「双手比心」「张开五指手掌」
  function classifyHands(hands) {
    if (!hands || hands.length === 0) return null;

    // 1) 双手比心：两只手的食指尖靠近，且大拇指尖靠近
    if (hands.length >= 2) {
      const h1 = hands[0];
      const h2 = hands[1];
      const idxDist = dist2D(h1[8], h2[8]);
      const thbDist = dist2D(h1[4], h2[4]);
      if (idxDist < 0.16 && thbDist < 0.18 && h1[8].y < h1[4].y + 0.06 && h2[8].y < h2[4].y + 0.06) {
        return 'heart';
      }
    }

    // 2) 单手识别：比心 vs 张开手掌
    for (const lm of hands) {
      const wrist = lm[0];
      const palmSize = Math.max(0.08, dist2D(wrist, lm[9]));

      // 判断四根手指是否伸直（指尖比第二关节更远离手腕）
      const indexExt = dist2D(lm[8], wrist) > dist2D(lm[6], wrist) * 1.12;
      const middleExt = dist2D(lm[12], wrist) > dist2D(lm[10], wrist) * 1.12;
      const ringExt = dist2D(lm[16], wrist) > dist2D(lm[14], wrist) * 1.12;
      const pinkyExt = dist2D(lm[20], wrist) > dist2D(lm[18], wrist) * 1.12;
      const thumbExt = dist2D(lm[4], lm[17]) > palmSize * 0.95;

      // 张开手掌：五指（或至少四指+拇指）自然张开
      const extendedCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;
      const spreadDist = dist2D(lm[8], lm[20]) / palmSize;
      if (extendedCount === 4 && thumbExt && spreadDist > 0.72) {
        return 'star';
      }

      // 单手比心（韩式比心）：大拇指尖(4) 与 食指尖(8) 捏合靠近，且中指/无名指/小指收拢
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
    gestureStatusEl.textContent = '正在加载手势识别模型...';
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
      gestureStatusEl.textContent = '模型加载失败，请检查网络';
      showToast('手势识别模型需要联网加载一次');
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

    // 防抖确认（连续 6 帧稳定识别再触发切换）
    if (detected && detected === gestureStableCandidate) {
      gestureStableFrames++;
      if (gestureStableFrames === 6) {
        if (detected === 'heart') {
          gestureStatusEl.textContent = '检测到比心 -> 3D 爱心';
          setTopperWithEffect('heart', '识别到比心，树顶已切换为 3D 爱心');
        } else if (detected === 'star') {
          gestureStatusEl.textContent = '检测到手掌 -> 五角星';
          setTopperWithEffect('star', '识别到伸出手掌，树顶已切换为五角星');
        }
      }
    } else {
      gestureStableCandidate = detected;
      gestureStableFrames = detected ? 1 : 0;
      if (!detected && hands.length === 0) {
        gestureStatusEl.textContent = '比心变爱心 · 伸掌变五星';
      }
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

  // ==================== 本地圣诞背景音乐播放器（非线性淡入淡出） ====================
  let musicEnabled = false;
  let audioFadeRaf = null;
  let loadedTrackKey = null;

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
      bgmAudio.volume = 0;
      const playPromise = bgmAudio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            musicEnabled = true;
            updateMusicButtonUI();
            fadeAudioVolume(0.72, 850);
            showToast(`正在播放：${item.title}`);
          })
          .catch(() => {
            musicEnabled = false;
            updateMusicButtonUI();
            showToast('请点击右下角「音乐」按钮开启播放');
          });
      } else {
        musicEnabled = true;
        updateMusicButtonUI();
        fadeAudioVolume(0.72, 850);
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

  // ==================== 主渲染循环（全程 C2 连续非线性过渡） ====================
  let startTime = performance.now();
  let lastFrameTime = startTime;

  function resetAnimation() {
    startTime = performance.now();
    lastFrameTime = startTime;
    spiralTrail = [];
    burstSparks = [];
    burstTriggered = false;
    lastCodeHtml = '';
    greetingState = -1;
    buildGreetingDOM();
  }

  function render(now) {
    requestAnimationFrame(render);

    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    const t = (now - startTime) / 1000;

    // 步进所有物理弹簧
    yawSpring.step(dt);
    pitchSpring.step(dt);
    zoomSpring.step(dt);
    const topperMorph = topperMorphSpring.step(dt);
    const bloomLevel = clamp(bloomSpring.step(dt), 0, 1); // 0.0 ~ 1.0
    const gesturePulse = gesturePulseSpring.step(dt);

    // 辉光联动系数：低辉光时粒子更清透、高辉光时氛围更梦幻
    const glowMult = lerp(0.45, 1.38, bloomLevel);
    const bloomCompositeAlpha = lerp(0.0, 0.92, bloomLevel);

    // 设置弹窗弹簧
    const sv = sheetSpring.step(dt);
    if (sv > 0.002 || sheetOpen) {
      settingsBackdrop.style.opacity = clamp(sv, 0, 1).toFixed(3);
      const scale = lerp(0.9, 1, sv);
      const ty = lerp(26, 0, sv);
      settingsSheet.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      settingsSheet.style.opacity = clamp(sv * 1.15, 0, 1).toFixed(3);

      themeThumb.style.transform = `translate3d(${themeThumbX.step(dt).toFixed(2)}px, 0, 0)`;
      themeThumb.style.width = `${Math.max(10, themeThumbW.step(dt)).toFixed(2)}px`;
      musicThumb.style.transform = `translate3d(${musicThumbX.step(dt).toFixed(2)}px, 0, 0)`;
      musicThumb.style.width = `${Math.max(10, musicThumbW.step(dt)).toFixed(2)}px`;
      topperThumb.style.transform = `translate3d(${topperThumbX.step(dt).toFixed(2)}px, 0, 0)`;
      topperThumb.style.width = `${Math.max(10, topperThumbW.step(dt)).toFixed(2)}px`;
    } else {
      settingsBackdrop.style.opacity = '0';
    }

    const th = THEMES[config.theme] || THEMES.rose;
    const sp = getSprites(config.theme);
    const rotY = t * 0.28 + yawSpring.value;

    // 1) 清屏与深邃夜空
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.54,
      12,
      width * 0.5,
      height * 0.54,
      Math.max(width, height) * 0.74
    );
    bgGrad.addColorStop(0, th.bg[0]);
    bgGrad.addColorStop(0.45, th.bg[1]);
    bgGrad.addColorStop(1, th.bg[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    bloomCtx.globalCompositeOperation = 'source-over';
    bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
    bloomCtx.globalCompositeOperation = 'lighter';

    // 2) 背景星辰
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      const tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      ctx.globalAlpha = s.alpha * (0.38 + 0.62 * tw);
      const px = s.x * width;
      const py = s.y * height;
      const r = s.size * 2.4;
      ctx.drawImage(sp.core, px - r, py - r, r * 2, r * 2);
    }

    // 3) 漫天飘雪
    const snowFade = smootherstep(7.5, 14.5, t);
    if (snowFade > 0.01) {
      for (let i = 0; i < snowParticles.length; i++) {
        const sn = snowParticles[i];
        sn.y += sn.vy * dt;
        if (sn.y < -430) sn.y = 430;
        const sx = sn.x + Math.sin(t * sn.driftSpeed + sn.phase) * sn.driftAmp;
        const pr = project(sx, sn.y, sn.z, yawSpring.value * 0.35);
        if (!pr) continue;
        const r = sn.size * pr.scale * 1.4;
        ctx.globalAlpha = sn.alpha * snowFade;
        ctx.drawImage(sp.core, pr.x - r, pr.y - r, r * 2, r * 2);
      }
    }

    // ==================== 阶段 1：礼盒丝滑开启 (0.0s - 3.6s) ====================
    // 礼盒在光球环绕底部盘旋期间柔和保留一小段再缓缓淡出，更有围绕它盘旋的画面感
    if (t < 4.2) {
      const boxIntro = smootherstep(0, 0.95, t);
      const boxOpen = smootherstep(1.0, 2.25, t);
      const boxFadeOut = 1 - smootherstep(3.0, 4.2, t);
      drawGiftBox(rotY * 0.4 + 0.48, boxOpen, boxIntro * boxFadeOut, 1.35, th, sp, glowMult);

      if (t >= 1.35 && !burstTriggered) {
        burstTriggered = true;
        for (let k = 0; k < 68; k++) {
          const ang = Math.random() * TAU;
          const spd = 22 + Math.random() * 88;
          burstSparks.push({
            x: (Math.random() - 0.5) * 14,
            y: TREE_BOTTOM + 16,
            z: (Math.random() - 0.5) * 14,
            vx: Math.cos(ang) * spd,
            vy: 60 + Math.random() * 130,
            vz: Math.sin(ang) * spd,
            life: 1,
            size: 2.8 + Math.random() * 4.0,
          });
        }
      }

      if (t > 1.3 && t < 2.5) {
        const waveP = easeOutQuint((t - 1.3) / 1.2);
        const pc = project(0, TREE_BOTTOM + 14, 0, rotY);
        if (pc) {
          ctx.save();
          ctx.strokeStyle = `rgba(${th.trailColor}, ${(1 - waveP) * 0.55 * glowMult})`;
          ctx.lineWidth = Math.max(0.8, 2.8 * (1 - waveP));
          ctx.beginPath();
          ctx.ellipse(pc.x, pc.y, (18 + waveP * 180) * pc.scale, (8 + waveP * 56) * pc.scale, 0, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (t > 1.35 && t < 2.4) {
        const orbRise = smootherstep(1.35, 2.1, t);
        const orbHandOff = 1 - smootherstep(2.0, 2.35, t);
        const orbY = lerp(TREE_BOTTOM + 8, TREE_BOTTOM + 24, orbRise);
        const pOrb = project(0, orbY, 0, rotY);
        if (pOrb && orbHandOff > 0.01) {
          const r = (22 + orbRise * 14) * pOrb.scale;
          ctx.globalAlpha = orbRise * orbHandOff * 0.9;
          ctx.drawImage(sp.mid, pOrb.x - r * 1.9, pOrb.y - r * 1.9, r * 3.8, r * 3.8);
          ctx.drawImage(sp.sparkle8, pOrb.x - r * 1.25, pOrb.y - r * 1.25, r * 2.5, r * 2.5);
        }
      }
    }

    if (burstSparks.length > 0) {
      for (let i = burstSparks.length - 1; i >= 0; i--) {
        const bs = burstSparks[i];
        bs.x += bs.vx * dt;
        bs.y += bs.vy * dt;
        bs.z += bs.vz * dt;
        bs.vy -= 115 * dt;
        bs.life -= dt * 0.95;
        if (bs.life <= 0) {
          burstSparks.splice(i, 1);
          continue;
        }
        const pr = project(bs.x, bs.y, bs.z, rotY * 0.3);
        if (!pr) continue;
        const r = bs.size * pr.scale * bs.life;
        ctx.globalAlpha = bs.life * 0.8;
        ctx.drawImage(sp.core, pr.x - r, pr.y - r, r * 2, r * 2);
      }
    }

    // ==================== 阶段 2：先环绕盘旋再非线性变速升空 (2.0s - 7.3s) ====================
    if (t >= 2.0 && t <= 7.4) {
      const p = clamp((t - 2.0) / 4.8, 0, 1);
      const trailFade = 1 - smootherstep(6.75, 7.4, t);
      const steps = 180;
      const maxIdx = Math.floor(p * steps);

      if (maxIdx > 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const strands = [
          { off: 0, rad: 1.0, width: 2.3, alpha: 0.88 },
          { off: Math.PI, rad: 0.86, width: 1.2, alpha: 0.4 },
        ];
        for (const st of strands) {
          for (let i = 1; i <= maxIdx; i++) {
            const f0 = (i - 1) / steps;
            const f1 = i / steps;
            const age = p - f1;
            if (age > 0.45) continue;
            const segAlpha = Math.pow(1 - age / 0.45, 1.4) * trailFade * st.alpha;
            const a = getSpiralPos(f0, st.off, st.rad);
            const b = getSpiralPos(f1, st.off, st.rad);
            const pa = project(a.x, a.y, a.z, rotY * 0.25);
            const pb = project(b.x, b.y, b.z, rotY * 0.25);
            if (!pa || !pb) continue;
            ctx.strokeStyle = `rgba(${th.trailColor}, ${segAlpha})`;
            ctx.lineWidth = Math.max(0.65, (0.85 + (1 - age) * st.width) * pb.scale);
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      if (p < 1) {
        const head = getSpiralPos(p, 0, 1);
        for (let k = 0; k < 4; k++) {
          spiralTrail.push({
            x: head.x + (Math.random() - 0.5) * 9,
            y: head.y + (Math.random() - 0.5) * 9,
            z: head.z + (Math.random() - 0.5) * 9,
            vx: (Math.random() - 0.5) * 16,
            vy: -10 - Math.random() * 20,
            vz: (Math.random() - 0.5) * 16,
            life: 1,
            size: 2.1 + Math.random() * 3.4,
          });
        }

        const ph = project(head.x, head.y, head.z, rotY * 0.25);
        if (ph) {
          const apexCharge = 1 + 0.35 * smootherstep(0.86, 1.0, p);
          const r = 28 * ph.scale * apexCharge;
          ctx.globalAlpha = 0.92 * trailFade;
          ctx.drawImage(sp.mid, ph.x - r * 1.9, ph.y - r * 1.9, r * 3.8, r * 3.8);
          ctx.drawImage(sp.sparkle8, ph.x - r * 1.3, ph.y - r * 1.3, r * 2.6, r * 2.6);
          const fw = 220 * ph.scale * apexCharge;
          const fh = 34 * ph.scale;
          ctx.globalAlpha = 0.78 * trailFade * glowMult;
          ctx.drawImage(sp.flare, ph.x - fw / 2, ph.y - fh / 2, fw, fh);

          bloomCtx.globalAlpha = 0.82 * trailFade;
          const br = r * 2.0 * BLOOM_SCALE;
          bloomCtx.drawImage(sp.core, ph.x * BLOOM_SCALE - br, ph.y * BLOOM_SCALE - br, br * 2, br * 2);
        }
      }
    }

    if (spiralTrail.length > 0) {
      for (let i = spiralTrail.length - 1; i >= 0; i--) {
        const stp = spiralTrail[i];
        stp.x += stp.vx * dt;
        stp.y += stp.vy * dt;
        stp.z += stp.vz * dt;
        stp.life -= dt * 0.95;
        if (stp.life <= 0) {
          spiralTrail.splice(i, 1);
          continue;
        }
        const pr = project(stp.x, stp.y, stp.z, rotY * 0.25);
        if (!pr) continue;
        const r = stp.size * pr.scale * stp.life;
        ctx.globalAlpha = stp.life * 0.78;
        ctx.drawImage(sp.mid, pr.x - r, pr.y - r, r * 2, r * 2);
      }
    }

    // ==================== 阶段 3-5：全连续无顿挫过渡（星河 -> 汇聚 -> 螺旋曲线生长成树） ====================
    if (t >= 6.8) {
      const wScatter = easeOutQuint(clamp((t - 6.8) / 2.0, 0, 1));
      const wGather = smootherstep(8.75, 11.2, t);
      const wireP = clamp((t - 10.4) / 2.2, 0, 1);

      const shimmerWaveH = t > 15.4 ? 1.25 - (((t - 15.4) * 0.22) % 1.55) : -2;

      // 阶段 5a：柔和层环轮廓（慢起慢停）
      if (wireP > 0 && t < 15.2) {
        const wireAlpha =
          smootherstep(0, 0.35, wireP) * (1 - smootherstep(12.2, 14.8, t));
        if (wireAlpha > 0.01) {
          const rings = 36;
          const visibleRings = Math.floor(smootherstep(0, 1, wireP) * rings);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let ri = 0; ri < visibleRings; ri++) {
            const h = ri / rings;
            const y = TREE_BOTTOM + h * TREE_HEIGHT;
            const segs = 36;
            ctx.beginPath();
            for (let si = 0; si <= segs; si++) {
              const ang = (si / segs) * TAU;
              const rad = getTreeRadius(h, ang);
              const pr = project(Math.cos(ang) * rad, y, Math.sin(ang) * rad, rotY);
              if (!pr) continue;
              if (si === 0) ctx.moveTo(pr.x, pr.y);
              else ctx.lineTo(pr.x, pr.y);
            }
            ctx.strokeStyle = `rgba(${th.wireColor}, ${wireAlpha * (0.24 + h * 0.24)})`;
            ctx.lineWidth = 1.0;
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      const galSpin = (t - 6.8) * 0.78;
      const cloudSwirl = (t - 8.75) * 0.28;
      const cosSw = Math.cos(cloudSwirl);
      const sinSw = Math.sin(cloudSwirl);

      for (let i = 0; i < treeParticles.length; i++) {
        const pt = treeParticles[i];

        // 1) 连续计算的星河盘坐标
        const curAng = pt.galAngle + galSpin;
        const gx = Math.cos(curAng) * pt.galR;
        const gz = Math.sin(curAng) * pt.galR;
        const sx = lerp(0, gx, wScatter);
        const sy = lerp(TREE_TOP + 18, pt.gy, easeOutExpo(wScatter));
        const sz = lerp(0, gz, wScatter);

        // 2) 连续计算的汇聚云团坐标
        const clX = pt.cx * cosSw - pt.cz * sinSw;
        const clZ = pt.cx * sinSw + pt.cz * cosSw;
        const clY = pt.cy;

        // 3) 连续插值：星河 -> 汇聚云团
        let x = lerp(sx, clX, wGather);
        let y = lerp(sy, clY, wGather);
        let z = lerp(sz, clZ, wGather);

        // 4) 连续非线性螺旋曲线生长：汇聚云团 -> 圣诞树枝桠（带柔和螺旋弧线，告别生硬直线！）
        const localP = smootherstep(0, 1, clamp((t - 11.15 - pt.growDelay * 2.55) / 2.85, 0, 1));
        let alphaMult = lerp(0.75 * smoothstep(0, 0.25, wScatter), 0.7, wGather);
        let sizeMult = lerp(0.86, 1.0, wGather);

        if (localP > 0.0001) {
          const bx = lerp(x, pt.tx, localP);
          const bz = lerp(z, pt.tz, localP);
          // 沿螺旋曲线优雅旋入最终位置，临近终点速度趋零
          const swirlArc = Math.pow(1 - localP, 2.2) * 1.9 * pt.swirlDir;
          const ca = Math.cos(swirlArc);
          const sa = Math.sin(swirlArc);
          x = bx * ca - bz * sa;
          z = bx * sa + bz * ca;
          // 高度走柔和弧线抬升
          const arcLift = Math.sin(localP * Math.PI) * 16;
          y = lerp(y, pt.ty, localP) + arcLift;

          const waveDist = Math.abs(pt.h - shimmerWaveH);
          const waveBoost = waveDist < 0.085 ? Math.pow(1 - waveDist / 0.085, 1.5) * 0.45 : 0;
          const pulseBoost = gesturePulse * 0.22;
          alphaMult = lerp(alphaMult, 1.0, localP) + Math.sin(localP * Math.PI) * 0.28 + waveBoost + pulseBoost;
          sizeMult = lerp(sizeMult, 1.0, localP) + waveBoost * 0.22;
        }

        const pr = project(x, y, z, rotY);
        if (!pr) continue;

        const twinkle = 0.64 + 0.36 * Math.sin(t * pt.twinkleSpeed + pt.phase);
        const depthFade = clamp(1.15 - pr.z / 760, 0.42, 1.12);
        const finalAlpha = clamp(pt.alpha * alphaMult * twinkle * depthFade * lerp(0.76, 1.18, bloomLevel), 0, 0.95);
        if (finalAlpha < 0.02) continue;

        const r = pt.size * pr.scale * sizeMult;
        ctx.globalAlpha = finalAlpha;
        ctx.drawImage(sp[pt.kind], pr.x - r, pr.y - r, r * 2, r * 2);

        if ((pt.kind === 'sparkle8' || pt.kind === 'bokeh') && i % 4 === 0 && bloomLevel > 0.02) {
          bloomCtx.globalAlpha = finalAlpha * 0.45;
          const br = r * 1.35 * BLOOM_SCALE;
          bloomCtx.drawImage(sp.bokeh, pr.x * BLOOM_SCALE - br, pr.y * BLOOM_SCALE - br, br * 2, br * 2);
        }

        if (t > 12.2 && i % 7 === 0 && pt.h < 0.44) {
          const reflY = TREE_BOTTOM - 22 - (y - TREE_BOTTOM) * 0.34;
          const rpr = project(x, reflY, z, rotY);
          if (rpr) {
            ctx.globalAlpha = finalAlpha * 0.17 * smootherstep(12.2, 15.0, t);
            ctx.drawImage(sp.mid, rpr.x - r * 1.12, rpr.y - r * 0.66, r * 2.24, r * 1.32);
          }
        }
      }

      // 3D 发光挂饰球丝滑浮现
      if (t > 12.8) {
        for (let i = 0; i < ornaments.length; i++) {
          const orn = ornaments[i];
          const op = smootherstep(0, 1, clamp((t - 12.8 - orn.delay * 1.6) / 1.4, 0, 1));
          if (op <= 0.01) continue;
          const pr = project(orn.x, orn.y, orn.z, rotY);
          if (!pr) continue;
          const pulse = 0.88 + 0.12 * Math.sin(t * 2.4 + orn.phase);
          const depthFade = clamp(1.16 - pr.z / 740, 0.45, 1.12);
          const r = orn.size * pr.scale * op * pulse;
          ctx.globalAlpha = clamp(0.84 * depthFade * op, 0, 1);
          ctx.drawImage(sp[orn.kind], pr.x - r, pr.y - r, r * 2, r * 2);

          if (bloomLevel > 0.02) {
            bloomCtx.globalAlpha = 0.52 * depthFade * op;
            const br = r * 1.55 * BLOOM_SCALE;
            bloomCtx.drawImage(sp[orn.kind], pr.x * BLOOM_SCALE - br, pr.y * BLOOM_SCALE - br, br * 2, br * 2);
          }
        }
      }

      // 树底光晕涟漪 + 常驻发光礼盒
      const treeReady = smootherstep(12.2, 14.8, t);
      if (treeReady > 0.01) {
        const floorP = project(0, TREE_BOTTOM - 16, 0, rotY);
        if (floorP) {
          const fw = 290 * floorP.scale;
          const fh = 68 * floorP.scale;
          ctx.globalAlpha = treeReady * 0.28 * glowMult;
          ctx.drawImage(sp.flare, floorP.x - fw / 2, floorP.y - fh / 2, fw, fh);

          const rip = (t * 0.25) % 1;
          ctx.save();
          ctx.strokeStyle = `rgba(${th.wireColor}, ${treeReady * (1 - rip) * 0.22})`;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(
            floorP.x,
            floorP.y + 8 * floorP.scale,
            (55 + rip * 175) * floorP.scale,
            (14 + rip * 44) * floorP.scale,
            0,
            0,
            TAU
          );
          ctx.stroke();
          ctx.restore();
        }
        drawGiftBox(rotY, 0, treeReady * 0.9, 0.88, th, sp, glowMult);
      }
    }

    // ==================== 阶段 6：丝滑曲线环绕光带 (15.2s - 18.4s) ====================
    if (t >= 15.2) {
      const ribProg = smootherstep(15.2, 18.4, t);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const curveSteps = 210;
      const maxCurve = Math.floor(ribProg * curveSteps);
      if (maxCurve > 1) {
        for (let pass = 0; pass < 2; pass++) {
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= maxCurve; i++) {
            const p = i / curveSteps;
            const h = 0.025 + p * 0.94;
            const ang = p * RIBBON_TURNS * TAU + 0.35;
            const rad = getTreeRadius(h, ang) * 1.07 + 6;
            const pr = project(Math.cos(ang) * rad, TREE_BOTTOM + h * TREE_HEIGHT, Math.sin(ang) * rad, rotY);
            if (!pr) continue;
            if (!started) { ctx.moveTo(pr.x, pr.y); started = true; }
            else ctx.lineTo(pr.x, pr.y);
          }
          ctx.strokeStyle = pass === 0 ? th.ribbonOuter : th.ribbonInner;
          ctx.lineWidth = pass === 0 ? 7.5 : 2.0;
          ctx.stroke();
        }
      }
      ctx.restore();

      for (let i = 0; i < ribbonParticles.length; i++) {
        const rp = ribbonParticles[i];
        if (rp.p > ribProg) continue;
        const headGlow = rp.p > ribProg - 0.055 && ribProg < 1 ? 1.5 : 1.0;
        const pr = project(rp.x, rp.y, rp.z, rotY);
        if (!pr) continue;
        const tw = 0.72 + 0.28 * Math.sin(t * 3.6 + rp.phase);
        const r = rp.size * pr.scale * headGlow;
        ctx.globalAlpha = clamp(rp.alpha * tw * headGlow, 0, 0.92);
        ctx.drawImage(sp[rp.kind], pr.x - r, pr.y - r, r * 2, r * 2);

        if (i % 6 === 0 && bloomLevel > 0.02) {
          bloomCtx.globalAlpha = 0.34 * tw;
          const br = r * 1.6 * BLOOM_SCALE;
          bloomCtx.drawImage(sp.core, pr.x * BLOOM_SCALE - br, pr.y * BLOOM_SCALE - br, br * 2, br * 2);
        }
      }

      if (ribProg < 1) {
        const h = 0.025 + ribProg * 0.94;
        const ang = ribProg * RIBBON_TURNS * TAU + 0.35;
        const rad = getTreeRadius(h, ang) * 1.07 + 6;
        const pr = project(Math.cos(ang) * rad, TREE_BOTTOM + h * TREE_HEIGHT, Math.sin(ang) * rad, rotY);
        if (pr) {
          const r = 24 * pr.scale;
          ctx.globalAlpha = 0.92;
          ctx.drawImage(sp.sparkle8, pr.x - r, pr.y - r, r * 2, r * 2);
        }
      }
    }

    // ==================== 阶段 7：树顶 3D 爱心 / 五角星 丝滑螺旋汇聚 (17.8s - 20.2s) ====================
    if (t >= 17.8) {
      const topP = smootherstep(17.8, 20.2, t);
      const pulse = 1 + 0.045 * Math.sin((t - 17.8) * 2.8) + gesturePulse * 0.08;

      const tc = project(0, TREE_TOP + 32, 0, rotY);
      if (tc) {
        const hr = 56 * tc.scale * topP * pulse;
        ctx.globalAlpha = 0.42 * topP * glowMult;
        ctx.drawImage(sp.bokeh, tc.x - hr, tc.y - hr, hr * 2, hr * 2);

        const fw = 195 * tc.scale * topP * (1 + gesturePulse * 0.25);
        const fh = 28 * tc.scale * topP;
        ctx.globalAlpha = 0.48 * topP * glowMult;
        ctx.drawImage(sp.flare, tc.x - fw / 2, tc.y - fh / 2, fw, fh);

        if (bloomLevel > 0.02) {
          bloomCtx.globalAlpha = 0.68 * topP;
          const br = hr * 1.4 * BLOOM_SCALE;
          bloomCtx.drawImage(sp.core, tc.x * BLOOM_SCALE - br, tc.y * BLOOM_SCALE - br, br * 2, br * 2);
        }
      }

      const centerTopY = TREE_TOP + 32;
      const topSwirl = Math.pow(1 - topP, 2.2) * 2.2;
      const cts = Math.cos(topSwirl);
      const sts = Math.sin(topSwirl);

      for (let i = 0; i < topperParticles.length; i++) {
        const tp = topperParticles[i];
        const targetX = lerp(tp.heartX, tp.starX, topperMorph) * pulse;
        const targetY = centerTopY + (lerp(tp.heartY, tp.starY, topperMorph) - centerTopY) * pulse;
        const targetZ = lerp(tp.heartZ, tp.starZ, topperMorph) * pulse;

        const bx = lerp(tp.sx, targetX, topP);
        const bz = lerp(tp.sz, targetZ, topP);
        const x = bx * cts - bz * sts;
        const z = bx * sts + bz * cts;
        const y = lerp(tp.sy, targetY, topP);

        const pr = project(x, y, z, rotY);
        if (!pr) continue;
        const tw = 0.72 + 0.28 * Math.sin(t * 3.4 + tp.phase);
        const r = tp.size * pr.scale;
        ctx.globalAlpha = clamp(tp.alpha * topP * tw, 0, 0.94);
        ctx.drawImage(sp[tp.kind], pr.x - r, pr.y - r, r * 2, r * 2);
      }
    }

    // ==================== 叠加可调辉光通道 (User-Controlled Dual-Pass Bloom) ====================
    if (bloomCompositeAlpha > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = bloomCompositeAlpha;
      ctx.filter = `blur(${(8 + bloomLevel * 10).toFixed(1)}px)`;
      ctx.drawImage(bloomCanvas, 0, 0, width, height);
      ctx.filter = 'none';
      ctx.restore();
    }

    updateCodeOverlay(t);
    updateGreetingOverlay(t);
  }

  // ==================== 交互与设置面板事件绑定 ====================
  btnReplay.addEventListener('click', () => {
    resetAnimation();
    showToast('已重新播放动效');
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

  // 辉光滑块实时预览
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

  // 初始化
  applyThemeToPage(config.theme);
  loadTrack(config.track, false);
  topperMorphSpring.set(config.topper === 'star' ? 1 : 0, true);
  bloomSpring.set(config.bloom / 100, true);
  syncBloomSliderUI(config.bloom);
  buildGreetingDOM();
  requestAnimationFrame(render);
})();
