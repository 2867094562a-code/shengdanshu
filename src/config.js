import * as THREE from '../vendor/three.module.min.js';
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
} from './math.js';
// ==================== 主题预设（宇宙星球、银河、星云、圣诞树全链路同色系） ====================
const THEMES = {
  rose: {
    name: '浪漫粉金',
    defaultTopper: 'star',
    bgCenter: '#2d112b',
    bgEdge: '#0c0920',
    core: '#fff5fb',
    mid: '#ff8ec9',
    deep: '#b52878',
    ornA: '#ff6fb7',
    ornB: '#ffd49b',
    ribbon: '#ffe6b9',
    wire: '#ff86ca',
    planetA: '#ffa3d5',
    planetB: '#53123f',
    planetRim: '#ffd9f0',
    ringInner: '#ffd4ec',
    ringOuter: '#ff64b4',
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
    core: '#fff9e6',
    mid: '#3ed87d',
    deep: '#0e6b38',
    ornA: '#ff3b4e',
    ornB: '#ffd052',
    ribbon: '#ffe494',
    wire: '#5ae08c',
    planetA: '#f5bc48',
    planetB: '#0f4c2c',
    planetRim: '#ffe8a3',
    ringInner: '#ffe28c',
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
    core: '#f4fcff',
    mid: '#6ad0ff',
    deep: '#2957d6',
    ornA: '#8de4ff',
    ornB: '#c99eff',
    ribbon: '#d8f6ff',
    wire: '#76d4ff',
    planetA: '#82dcff',
    planetB: '#16286b',
    planetRim: '#ddf7ff',
    ringInner: '#ccf2ff',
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
    core: '#fffcf2',
    mid: '#f7c45e',
    deep: '#9e5912',
    ornA: '#ffe294',
    ornB: '#f29530',
    ribbon: '#fff2ca',
    wire: '#faca66',
    planetA: '#ffd47e',
    planetB: '#4a2908',
    planetRim: '#fff2c9',
    ringInner: '#ffe8ab',
    ringOuter: '#e38d24',
    nebulaA: '#b56e18',
    nebulaB: '#592e08',
    boxFace: '#cc8c2e',
    boxRibbon: '#fff4d6',
  },
};

// ==================== 圣诞背景音乐曲库（三首 BGM 各自定制节拍时间轴与缓动曲线） ====================
const TRACKS = {
  star: {
    title: '圣诞星 - 周杰伦',
    src: 'music/圣诞星-周杰伦.m4a',
    bpm: 78,
    easePower: 1.85,
    // 78 BPM 抒情 R&B（每小节 ~3.08s）：悠然广角穿越 -> 静谧凝视主星球 -> 温柔化为银河 -> 丝滑聚树
    cues: {
      arrive: 6.1,
      shatter: 9.0,
      galaxyPeak: 13.8,
      treeStart: 14.2,
      ribbonStart: 19.6,
      topperStart: 21.4,
      greetingStart: 22.8,
      warpFov: 96,
      galaxySpin: 0.62,
    },
  },
  last: {
    title: 'Last Christmas',
    src: 'music/Last Christmas.m4a',
    bpm: 108,
    easePower: 2.2,
    // 108 BPM 80s 合成器流行（每小节 ~2.22s）：流畅穿行 -> 稳健刹停主星球 -> 踩拍展开银河 -> 律动聚树
    cues: {
      arrive: 5.2,
      shatter: 7.7,
      galaxyPeak: 11.9,
      treeStart: 12.2,
      ribbonStart: 17.2,
      topperStart: 18.8,
      greetingStart: 20.1,
      warpFov: 98,
      galaxySpin: 0.78,
    },
  },
  all: {
    title: 'All I Want for Christmas Is You',
    src: 'music/All I Want for Christmas Is You.m4a',
    bpm: 150,
    easePower: 2.6,
    // 150 BPM 欢快圣诞爆发曲：疾驰超广角跃迁 -> 紧致急停蓄力 -> 爆发式化为璀璨银河 -> 高能螺旋成树
    cues: {
      arrive: 4.4,
      shatter: 6.5,
      galaxyPeak: 10.3,
      treeStart: 10.6,
      ribbonStart: 15.2,
      topperStart: 16.6,
      greetingStart: 17.8,
      warpFov: 104,
      galaxySpin: 0.96,
    },
  },
};

// ==================== 默认配置、自定义三色调色盘与超短差分分享链接 ====================
const DEFAULT_CUSTOM_COLORS = ['#ff8ec9', '#b52878', '#ffd49b'];

function normalizeHex(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toLowerCase()}`;
  return fallback;
}

function hexOf(c) {
  return `#${c.getHexString()}`;
}

function buildCustomTheme(colors) {
  const [pHex, sHex, hHex] = [
    normalizeHex(colors && colors[0], DEFAULT_CUSTOM_COLORS[0]),
    normalizeHex(colors && colors[1], DEFAULT_CUSTOM_COLORS[1]),
    normalizeHex(colors && colors[2], DEFAULT_CUSTOM_COLORS[2]),
  ];
  const primary = new THREE.Color(pHex);
  const secondary = new THREE.Color(sHex);
  const highlight = new THREE.Color(hHex);
  const white = new THREE.Color('#ffffff');
  const black = new THREE.Color('#020105');

  const core = primary.clone().lerp(white, 0.84);
  const ribbon = primary.clone().lerp(white, 0.62);
  const planetRim = primary.clone().lerp(white, 0.68);
  const planetA = primary.clone().lerp(white, 0.16);
  const planetB = secondary.clone().lerp(black, 0.48);
  const bgCenter = secondary.clone().lerp(black, 0.8);
  const bgEdge = secondary.clone().lerp(black, 0.96);
  const nebulaA = secondary.clone().lerp(primary, 0.25);
  const nebulaB = secondary.clone().lerp(black, 0.38);
  const boxFace = primary.clone().lerp(secondary, 0.22);
  const boxRibbon = highlight.clone().lerp(white, 0.68);

  return {
    name: '自定义',
    defaultTopper: 'heart',
    bgCenter: hexOf(bgCenter),
    bgEdge: hexOf(bgEdge),
    core: hexOf(core),
    mid: pHex,
    deep: sHex,
    ornA: pHex,
    ornB: hHex,
    ribbon: hexOf(ribbon),
    wire: pHex,
    planetA: hexOf(planetA),
    planetB: hexOf(planetB),
    planetRim: hexOf(planetRim),
    ringInner: hexOf(ribbon),
    ringOuter: hHex,
    nebulaA: hexOf(nebulaA),
    nebulaB: hexOf(nebulaB),
    boxFace: hexOf(boxFace),
    boxRibbon: hexOf(boxRibbon),
  };
}

for (const [key, name, colors] of [
  ['lilac', '紫月星云', ['#c7a4ff', '#54218b', '#ffceee']],
  ['aurora', '极光之夜', ['#57ffd6', '#175295', '#b9adff']],
  ['wine', '玫瑰之约', ['#ff537f', '#8f1025', '#ffc58e']],
  ['snow', '纯白初雪', ['#e9f5ff', '#56687e', '#ffe6bb']],
])
  THEMES[key] = { ...buildCustomTheme(colors), name, defaultTopper: 'star' };
function getActiveTheme(themeKey = config.theme) {
  if (themeKey === 'custom') return buildCustomTheme(config.colors);
  return THEMES[themeKey] || THEMES.rose;
}

const DEFAULT_CONFIG = {
  theme: 'rose',
  colors: [...DEFAULT_CUSTOM_COLORS],
  topper: 'star',
  name: 'Noël',
  shape: 'tree',
  track: 'star',
  bloom: 42,
  showCode: true,
  autoplay: true,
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

const THEME_TO_CODE = {
  lilac: 'l',
  aurora: 'a',
  wine: 'w',
  snow: 'i',
  rose: 'r',
  classic: 'c',
  frost: 'f',
  gold: 'g',
  custom: 'x',
};
const CODE_TO_THEME = {
  l: 'lilac',
  a: 'aurora',
  w: 'wine',
  i: 'snow',
  r: 'rose',
  c: 'classic',
  f: 'frost',
  g: 'gold',
  x: 'custom',
};
const TRACK_TO_CODE = { star: '0', last: '1', all: '2' };
const CODE_TO_TRACK = { 0: 'star', 1: 'last', 2: 'all' };
const SHAPE_TO_CODE = {
  galaxy: 'g',
  planet: 'p',
  flake: 'f',
  rings: 'r',
  text: 'n',
  tree: 't',
  heart: 'h',
  star: 's',
};
const CODE_TO_SHAPE = {
  g: 'galaxy',
  p: 'planet',
  f: 'flake',
  r: 'rings',
  n: 'text',
  t: 'tree',
  h: 'heart',
  s: 'star',
};

function buildCompactParams(cfg) {
  const sp = new URLSearchParams({ v: '2' });
  if (cfg.name && cfg.name !== 'Noël') sp.set('n', cfg.name);
  const tCode = THEME_TO_CODE[cfg.theme] || 'r';
  if (tCode !== 'r') sp.set('t', tCode);

  if (cfg.theme === 'custom') {
    const c0 = normalizeHex(cfg.colors && cfg.colors[0], DEFAULT_CUSTOM_COLORS[0]).slice(1);
    const c1 = normalizeHex(cfg.colors && cfg.colors[1], DEFAULT_CUSTOM_COLORS[1]).slice(1);
    const c2 = normalizeHex(cfg.colors && cfg.colors[2], DEFAULT_CUSTOM_COLORS[2]).slice(1);
    sp.set('k', `${c0}${c1}${c2}`);
  }

  const defaultTop = getActiveTheme(cfg.theme).defaultTopper;
  if (cfg.topper !== defaultTop) sp.set('p', cfg.topper === 'star' ? 's' : 'h');
  if (cfg.shape && cfg.shape !== 'tree') sp.set('s', SHAPE_TO_CODE[cfg.shape] || 't');

  const mCode = TRACK_TO_CODE[cfg.track] || '0';
  if (mCode !== '0') sp.set('m', mCode);

  const bVal = Math.round(clamp(cfg.bloom, 0, 100));
  if (bVal !== DEFAULT_CONFIG.bloom) sp.set('b', String(bVal));

  if (!cfg.showCode) sp.set('d', '0');
  if (!cfg.autoplay) sp.set('a', '0');

  if (cfg.title && cfg.title !== DEFAULT_CONFIG.title) sp.set('ti', cfg.title);
  if (cfg.to && cfg.to !== DEFAULT_CONFIG.to) sp.set('to', cfg.to);

  const joinedLines = (cfg.lines || []).join('|');

  if (joinedLines && JSON.stringify(cfg.lines) !== JSON.stringify(DEFAULT_CONFIG.lines))
    cfg.lines.forEach((line) => sp.append('line', line));

  return sp;
}

function decodeShortParams(params) {
  const shortKeys = ['v', 'n', 'line', 't', 'k', 'p', 's', 'm', 'b', 'd', 'a', 'ti', 'to', 'ln'];
  const hasAny = shortKeys.some((k) => params.has(k));
  if (!hasAny) return null;

  const theme = Object.hasOwn(CODE_TO_THEME, params.get('t'))
    ? CODE_TO_THEME[params.get('t')]
    : DEFAULT_CONFIG.theme;
  let colors = [...DEFAULT_CUSTOM_COLORS];
  const kParam = params.get('k');
  if (kParam && /^[0-9a-fA-F]{18}$/.test(kParam)) {
    colors = [
      `#${kParam.slice(0, 6).toLowerCase()}`,
      `#${kParam.slice(6, 12).toLowerCase()}`,
      `#${kParam.slice(12, 18).toLowerCase()}`,
    ];
  }

  const defaultTop = (theme === 'custom' ? buildCustomTheme(colors) : THEMES[theme] || THEMES.rose)
    .defaultTopper;
  const pParam = params.get('p');
  const topper = pParam === 's' ? 'star' : pParam === 'h' ? 'heart' : defaultTop;
  const shape = Object.hasOwn(CODE_TO_SHAPE, params.get('s')) ? CODE_TO_SHAPE[params.get('s')] : 'tree';

  const track = Object.hasOwn(CODE_TO_TRACK, params.get('m'))
    ? CODE_TO_TRACK[params.get('m')]
    : DEFAULT_CONFIG.track;
  const bParam = params.get('b');
  const bloom =
    bParam !== null && !Number.isNaN(Number(bParam)) ? clamp(Number(bParam), 0, 100) : DEFAULT_CONFIG.bloom;
  const showCode = params.get('d') !== '0';
  const autoplay = params.get('a') !== '0';
  const tiParam = params.get('ti');
  const toParam = params.get('to');
  const lnParam = params.get('ln');

  return {
    theme,
    name: (params.get('n') || 'Noël').slice(0, 16),
    colors,
    topper,
    shape,
    track,
    bloom,
    showCode,
    autoplay,
    title: tiParam && tiParam.trim() ? tiParam.trim() : DEFAULT_CONFIG.title,
    to: toParam && toParam.trim() ? toParam.trim() : DEFAULT_CONFIG.to,
    lines: params.has('line')
      ? params.getAll('line').slice(0, 100)
      : lnParam && lnParam.trim()
        ? lnParam
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        : [...DEFAULT_CONFIG.lines],
  };
}

// 兼容旧版 ?cfg= Base64 长链接
function decodeLegacyCfgParam(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return {
      theme: parsed.t === 'custom' || THEMES[parsed.t] ? parsed.t : DEFAULT_CONFIG.theme,
      colors: Array.isArray(parsed.cl) && parsed.cl.length === 3 ? parsed.cl : [...DEFAULT_CUSTOM_COLORS],
      topper: parsed.p === 'star' || parsed.p === 'heart' ? parsed.p : DEFAULT_CONFIG.topper,
      track: TRACKS[parsed.m] ? parsed.m : DEFAULT_CONFIG.track,
      bloom: typeof parsed.b === 'number' ? clamp(parsed.b, 0, 100) : DEFAULT_CONFIG.bloom,
      showCode: parsed.c !== 0,
      autoplay: parsed.a !== 0,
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
  const fromShort = decodeShortParams(params);
  if (fromShort) return fromShort;

  const cfgParam = params.get('cfg');
  if (cfgParam) {
    const fromLegacy = decodeLegacyCfgParam(cfgParam);
    if (fromLegacy) return fromLegacy;
  }

  try {
    const saved = localStorage.getItem('noel_config_v6') || localStorage.getItem('noel_config_v5');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && (parsed.theme === 'custom' || THEMES[parsed.theme])) {
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          colors:
            Array.isArray(parsed.colors) && parsed.colors.length === 3
              ? parsed.colors
              : [...DEFAULT_CUSTOM_COLORS],
          shape: Object.hasOwn(SHAPE_TO_CODE, parsed.shape) ? parsed.shape : 'tree',
          track: TRACKS[parsed.track] ? parsed.track : DEFAULT_CONFIG.track,
          bloom: typeof parsed.bloom === 'number' ? clamp(parsed.bloom, 0, 100) : DEFAULT_CONFIG.bloom,
          autoplay: parsed.autoplay !== false,
          lines:
            Array.isArray(parsed.lines) && parsed.lines.length ? parsed.lines : [...DEFAULT_CONFIG.lines],
        };
      }
    }
  } catch (_) {}
  return { ...DEFAULT_CONFIG, colors: [...DEFAULT_CUSTOM_COLORS], lines: [...DEFAULT_CONFIG.lines] };
}

const config = { ...DEFAULT_CONFIG, ...(window.noelPack?.config || loadInitialConfig()) };
if (!config.name) config.name = 'Noël';

function buildShareUrl() {
  const url = new URL(window.noelPack?.url || window.location.href);
  const qs = buildCompactParams(config).toString();
  return qs ? `${url.origin}${url.pathname}?${qs}` : `${url.origin}${url.pathname}`;
}

function persistConfig(updateUrl = true) {
  try {
    if (!window.noelPack) localStorage.setItem('noel_config_v6', JSON.stringify(config));
  } catch (_) {}
  if (updateUrl && !window.noelPack) {
    try {
      window.history.replaceState(null, '', buildShareUrl());
    } catch (_) {}
  }
}

export {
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
};
