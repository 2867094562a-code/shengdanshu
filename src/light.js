import * as THREE from '../vendor/three.module.min.js';

// Bake a fractal dust field once, then drift the UVs in the compositor.
export function dust() {
  const canvas = document.createElement('canvas');
  const w = 1024,
    h = 512;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  let seed = 127;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const tile = document.createElement('canvas'),
    g = tile.getContext('2d');
  for (let size = 8; size <= 1024; size *= 2) {
    tile.width = size;
    tile.height = size / 2;
    const data = g.createImageData(size, size / 2);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = rand() * 255;
      data.data.set([v, v, v, 255], i);
    }
    g.putImageData(data, 0, 0);
    ctx.globalAlpha = size === 8 ? 1 : 0.48 * Math.pow(8 / size, 0.25);
    ctx.drawImage(tile, 0, 0, w, h);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3200; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = rand() ** 7;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.28 + r * 0.7) + ')';
    ctx.fillRect(x, y, 0.55 + r, 0.55 + r);
  }
  return new THREE.CanvasTexture(canvas);
}

export const atmosphere = `
  vec2 uv=vUv*.89+.055+vec2(.025*sin(uSkyTime*.06),.02*cos(uSkyTime*.08));
  float dust=texture2D(uDust,uv).r;
  float lane=abs(uv.y-.52-(uv.x-.5)*.53+.14*sin(uv.x*6.)+dust*.12);
  float cloud=pow(max(.0,dust-.23),2.2)*exp(-lane*6.);
  bg+=mix(vec3(.012,.019,.068),uSkyTint*.057,.48)+
      (uSkyTint*.84+vec3(.074,.068,.215))*cloud;
  bg+=vec3(.55,.45,.31)*smoothstep(.78,.99,dust);
  float horizon=uFloor;
  if(vUv.y<horizon && horizon>0.){
    float depth=horizon-vUv.y;
    vec2 reflected=vec2(vUv.x+.025*depth*sin(depth*510.+uSkyTime),horizon+depth*2.4+.006*sin(depth*417.+uSkyTime));
    bg+=texture2D(tScene,reflected).rgb*.27*exp(-depth*15.)*smoothstep(0.,.03,depth);
    bg+=uSkyTint*.033*exp(-depth*18.-abs(d.x)*6.);
  }
`;

export const glassBall = new THREE.ShaderMaterial({
  vertexShader: `
    varying vec3 n,tint;
    void main(){
      tint=instanceColor;
      n=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec3 n,tint;
    void main(){
      vec3 N=normalize(n);
      float l=max(0.,dot(N,normalize(vec3(-.45,.56,.7))));
      float rim=pow(1.-max(0.,N.z),2.);
      vec3 col=tint*(.13+l*.81+rim*.92)+vec3(1.,.89,.76)*(pow(l,22.)*1.9+rim*.34);
      col+=tint*smoothstep(.38,.95,-N.y)*.69;
      gl_FragColor=vec4(col,1.);
    }`,
});

export function jewelry(group) {
  const star = new THREE.Group();
  const positions = [],
    colors = [];
  function point(k) {
    const a = (k * Math.PI) / 5,
      r = k % 2 ? 12 : 29;
    return [Math.sin(a) * r, Math.cos(a) * r, 0];
  }
  for (let i = 0; i < 10; i++) {
    positions.push(0, 0, 11, ...point(i), ...point(i + 1));
    colors.push(
      1,
      1,
      0.88,
      ...(i % 2 ? [1, 0.78, 0.34] : [0.84, 0.32, 0.08]),
      ...(i % 2 ? [1, 0.97, 0.68] : [1, 0.68, 0.23]),
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  star.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  star.position.y = 225;
  group.add(star);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1, 1.006, 180),
      new THREE.MeshBasicMaterial({
        color: 0xffbb83,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -190;
    group.add(ring);
    rings.push(ring);
  }
  const threads = [];
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i <= 300; i++) {
      const p = i / 300,
        a = p * 22 + 0.35 + k * 0.11,
        r = 164 * Math.pow(1 - p, 0.91) + 5;
      pts.push(new THREE.Vector3(Math.cos(a) * r, -169 + p * 359 + 5 * k, Math.sin(a) * r));
    }
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, k ? 0.38 : 0.79, 5, false),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    group.add(mesh);
    threads.push(mesh);
  }
  return (camera, t, amount, shine, beat, theme) => {
    star.quaternion.copy(camera.quaternion);
    star.rotation.z += 0.075 * Math.sin(t * 1.7);
    star.visible = shine > 0.01;
    star.scale.setScalar(shine * (1 + 0.07 * beat));
    threads.forEach((m, i) => {
      m.visible = amount > 0.001;
      m.material.color.set(i ? theme.core : theme.ornB);
      m.material.opacity = amount * (0.7 + 0.25 * beat);
      m.geometry.setDrawRange(0, Math.floor(400 * amount) * 30);
    });
    rings.forEach((m, i) => {
      const p = (t * 0.22 + i / 3) % 1;
      m.scale.setScalar(112 + 116 * p + beat * 3);
      m.material.color.set(theme.ornB);
      m.material.opacity = amount * Math.sin(p * Math.PI) * 0.51;
    });
  };
}
