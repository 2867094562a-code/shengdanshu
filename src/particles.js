import * as THREE from '../vendor/three.module.min.js';

// Upload immutable birth, orbit and timing attributes once. Only change
// the two target buffers when the visitor chooses another silhouette.
export function constellation(geometry, data, count, config) {
  function pack(name, ...columns) {
    const values = new Float32Array(columns.length * count);
    columns.forEach((column, k) => {
      for (let i = 0; i < count; i++) values[i * columns.length + k] = column[i];
    });
    geometry.setAttribute(name, new THREE.BufferAttribute(values, columns.length));
    return values;
  }
  pack('position', ...data.origin);
  pack('aTangent', ...data.tangent);
  pack('aGalaxy', ...data.orbit);
  pack('aTiming', ...data.timing);
  pack('aAlpha', data.alpha);
  const uniforms = {
    uClock: { value: new THREE.Vector4() },
    uGrowth: { value: new THREE.Vector4() },
    uFinger: { value: new THREE.Vector4(3, 3, 0, 1) },
    uPulse: { value: new THREE.Vector4() },
    uBlend: { value: 1 },
  };
  let previous,
    next,
    started = -10;
  function target(shape, label, time) {
    const points = new Float32Array(count * 3);
    const cloud = shape === 'text' ? lettering(label) : null;
    const xyz = data[shape];
    for (let i = 0; i < count; i++) {
      const j = i * 3,
        r = Math.random(),
        a = r * Math.PI * 2,
        n = Math.random() - 0.5;
      let x, y, z;
      if (xyz) {
        x = xyz[0][i];
        y = xyz[1][i];
        z = xyz[2][i];
      } else if (shape === 'text') {
        const k = 2 * Math.floor((r * cloud.length) / 2);
        x = cloud[k] + n;
        y = cloud[k + 1] + Math.random();
        z = (Math.random() - 0.5) * 8;
      } else if (shape === 'rings') {
        const side = i % 2 ? 1 : -1,
          rad = 96 + n * 11;
        x = side * 62 + rad * Math.cos(a);
        y = rad * Math.sin(a) + side * 15;
        z = side * 48 * Math.cos(a) + Math.random() * 9;
      } else if (shape === 'planet') {
        const ring = i % 4 === 0,
          rad = ring ? 145 + Math.random() * 46 : 119;
        const h = ring ? n * 0.045 : n * 2,
          d = rad * Math.sqrt(1 - h * h);
        x = d * Math.cos(a);
        z = d * Math.sin(a);
        y = h * rad + x * 0.31 - z * 0.22;
      } else if (shape === 'galaxy') {
        const d = data.orbit[1][i] * 0.54,
          angle = data.orbit[0][i];
        x = d * Math.cos(angle);
        z = d * Math.sin(angle);
        y = z * 0.42 + x * 0.24 + data.orbit[2][i] * 0.5;
      } else {
        const angle = ((i % 6) * Math.PI) / 3,
          branch = i % 5,
          offset = branch ? n * 88 : 0;
        const h = branch ? 25 + branch * 24 + Math.abs(offset) : r * 179;
        x = h * Math.sin(angle) + offset * Math.cos(angle) + Math.random() * 4;
        y = h * Math.cos(angle) - offset * Math.sin(angle) + Math.random() * 4;
        z = Math.random() * 10;
      }
      points[j] = x;
      points[j + 1] = y;
      points[j + 2] = z;
    }
    if (next) {
      const a = uniforms.uBlend.value;
      for (let i = 0; i < next.length; i++) previous[i] += (next[i] - previous[i]) * a;
      next.set(points);
      geometry.attributes.aFrom.needsUpdate = geometry.attributes.aTo.needsUpdate = true;
      started = time;
    } else {
      previous = points.slice();
      next = points;
      geometry.setAttribute('aFrom', new THREE.BufferAttribute(previous, 3));
      geometry.setAttribute('aTo', new THREE.BufferAttribute(next, 3));
    }
  }
  target(config.shape, config.name, 0);
  return {
    uniforms,
    target,
    step(time) {
      const p = Math.min(1, Math.max(0, (time - started) / 1.65));
      uniforms.uBlend.value = p * p * (3 - 2 * p);
    },
  };
}

function lettering(text) {
  const c = document.createElement('canvas');
  c.width = 1100;
  c.height = 240;
  const g = c.getContext('2d');
  g.font = 'bold 176px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text || 'Noël', 550, 120, 1060);
  const pixels = g.getImageData(0, 0, 1100, 240).data,
    result = [];
  const scale = Math.min(1.35, 320 / Math.min(1060, g.measureText(text || 'Noël').width));
  for (let y = 0; y < 240; y += 2)
    for (let x = 0; x < 1100; x += 2)
      if (pixels[(y * 1100 + x) * 4 + 3] > 80) result.push((x - 550) * scale, (120 - y) * scale);
  return result.length ? result : [0, 0];
}

export const vertex = `
attribute vec3 aFrom,aTo,aTangent;
attribute vec4 aGalaxy,aTiming;
attribute float aSize,aAlpha,aKind,aPhase;
uniform vec4 uClock,uGrowth,uPulse,uFinger;
uniform float uTime,uBeat,uScale,uPixelRatio,uBlend;
varying vec3 vColor;
varying float vAlpha,vKind;
vec3 bez(vec3 a,vec3 b,vec3 c,vec3 d,float t){
  float s=1.-t;
  return s*s*s*a+3.*s*t*(s*b+t*c)+t*t*t*d;
}
void main(){
  float peel=smoothstep(0.,uClock.y,uClock.x-aTiming.x*uClock.z);
  float grow=smoothstep(0.,uGrowth.y,uGrowth.x-aTiming.y*uGrowth.z);
  float sw=aTiming.z;
  vec3 dest=mix(aFrom,aTo,uBlend);
  float burst=sin(3.14159*uBlend);
  float turn=burst*1.3*sw;
  dest.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*dest.xz;
  dest*=1.+burst*.24+uPulse.z*(.025*sin(uTime*3.)+.04*uBeat);
  dest.y+=burst*sin(aPhase*17.)*62.;
  vec3 p=dest;
  if(grow<1.){
    float a=aGalaxy.x+uClock.w*aGalaxy.w;
    vec3 galaxy=vec3(cos(a)*aGalaxy.y,aGalaxy.z,sin(a)*aGalaxy.y);
    galaxy.y+=galaxy.x*-.16-galaxy.z*.32;
    p=bez(position,aTangent,galaxy+vec3(-galaxy.z,30.,galaxy.x)*.38,galaxy,peel);
    p=bez(p,p*.8+vec3(-p.z*sw*.5,84.,p.x*sw*.5),dest*1.25+vec3(-dest.z*sw*.55,22.,dest.x*sw*.55),dest,grow);
  }
  float wave=1.-smoothstep(.0,.09,abs(aTiming.w-uGrowth.w));
  float tw=.69+.31*sin(uTime*(2.3+mod(aPhase,2.2))+aPhase);
  vColor=color*(1.+wave*.45+max(0.,tw-.95)*10.*(1.+uPulse.y));
  vKind=aKind;
  vAlpha=aAlpha*tw*smoothstep(.0,.15,peel)*(1.+.4*wave+.25*burst+uPulse.x*.24);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vec4 pos=projectionMatrix*mv;
  vec2 delta=pos.xy/max(1.,pos.w)-uFinger.xy;
  float falloff=1.-smoothstep(.0,.28,length(delta*vec2(uFinger.w,1.)));
  pos.xy+=delta*falloff*uFinger.z*pos.w;
  vColor+=vec3(.8,.48,.22)*falloff*abs(uFinger.z);
  gl_Position=pos;
  gl_PointSize=clamp(aSize*uScale*(1.+uBeat*.15)*uPixelRatio*540./max(32.,-mv.z),1.2,92.);
}`;
