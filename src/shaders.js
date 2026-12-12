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
    float tw = 0.70 + 0.30 * sin(uTime * (2.3 + mod(aPhase, 2.2)) + aPhase);
    vAlpha = aAlpha * tw;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(32.0, -mvPos.z);
    float beatBoost = 1.0 + uBeat * 0.15;
    gl_PointSize = clamp(aSize * uScale * beatBoost * uPixelRatio * (540.0 / dist), 1.2, 92.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAG = `
  uniform float uOpacity;
  uniform vec3 uTintColor;
  uniform float uTintMix;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float glow = 0.0;
    if (vKind > 1.5) {
      float core = exp(-r * r * 7.8);
      float rayH = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 3.8);
      float rayV = exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 3.8);
      vec2 d = vec2(p.x + p.y, p.x - p.y) * 0.7071;
      float diag = (exp(-abs(d.y) * 28.0) * exp(-abs(d.x) * 5.2) + exp(-abs(d.x) * 28.0) * exp(-abs(d.y) * 5.2)) * 0.55;
      glow = core + (rayH + rayV) * 0.75 + diag;
    } else if (vKind > 0.5) {
      glow = smoothstep(1.0, 0.06, r) * 0.54 + exp(-r * r * 5.2) * 0.46;
    } else {
      glow = exp(-r * r * 4.5) * 0.94 + smoothstep(1.0, 0.16, r) * 0.20;
    }

    float a = clamp(glow * vAlpha * uOpacity, 0.0, 1.0);
    if (a < 0.008) discard;
    vec3 tinted = mix(vColor, uTintColor, clamp(uTintMix, 0.0, 1.0));
    vec3 finalCol = mix(tinted, vec3(1.0), smoothstep(0.58, 1.18, glow) * 0.50);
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
    float swirl = fbm(nPos * 2.9 + vec3(uTime * 0.07 + uSeed, uSeed * 2.1, -uTime * 0.05));
    float bands = sin(nPos.y * 9.0 + swirl * 5.4 + uSeed) * 0.5 + 0.5;
    float cloud = fbm(nPos * 5.4 + vec3(swirl * 1.9, uTime * 0.09, uSeed));

    if (uDissolve > 0.001) {
      float dNoise = fbm(nPos * 5.2 + vec3(uSeed, uTime * 0.32, -uSeed));
      float edge = dNoise - uDissolve * 1.18;
      if (edge < 0.0) discard;
      float glowEdge = smoothstep(0.22, 0.0, edge);
      vec3 baseCol = mix(uColorB, uColorA, mix(bands, cloud, 0.45));
      float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.4);
      vec3 col = baseCol * 0.94 + uRimColor * (fresnel * 1.45 + glowEdge * 2.8);
      gl_FragColor = vec4(col, uOpacity * (1.0 - smoothstep(0.84, 1.0, uDissolve)));
      return;
    }

    vec3 lightDir = normalize(vec3(0.65, 0.55, 0.72));
    float diff = clamp(dot(vNormal, lightDir) * 0.68 + 0.40, 0.14, 1.14);
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.5);

    vec3 surface = mix(uColorB, uColorA, mix(bands, cloud, 0.48));
    surface += uRimColor * pow(cloud, 2.8) * 0.36;
    vec3 col = surface * diff + uRimColor * fresnel * (1.36 + uBeat * 0.38);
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
  uniform float uDissolve;
  varying vec2 vPos;
  void main() {
    float r = length(vPos);
    float t = clamp((r - uInnerR) / max(0.001, uOuterR - uInnerR), 0.0, 1.0);
    float ang = atan(vPos.y, vPos.x);
    float bands = 0.55 + 0.45 * sin(t * 28.0 + sin(ang * 3.0 + uTime * 0.4) * 0.6);
    float gap = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.78, t);
    float sparkle = 0.8 + 0.2 * sin(ang * 14.0 - uTime * 1.4 + t * 18.0);

    float dissolveMask = 1.0;
    float edgeGlow = 0.0;
    if (uDissolve > 0.001) {
      float n = 0.5 + 0.5 * sin(ang * 9.0 + t * 16.0 + uTime * 1.2) * cos(ang * 5.0 - t * 11.0);
      float edge = n - uDissolve * 1.15;
      if (edge < 0.0) discard;
      edgeGlow = smoothstep(0.22, 0.0, edge) * 1.8;
      dissolveMask = 1.0 - smoothstep(0.82, 1.0, uDissolve);
    }

    vec3 col = mix(uInner, uOuter, t) * bands * sparkle + uInner * edgeGlow;
    float alpha = gap * (0.36 + 0.34 * bands) * uOpacity * dissolveMask;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

export { PARTICLE_VERT, PARTICLE_FRAG, PLANET_VERT, PLANET_FRAG, RING_VERT, RING_FRAG };
