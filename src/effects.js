export function effects(canvas, finger, skip) {
  const $ = (id) => document.getElementById(id),
    layer = $('sparks'),
    g = layer.getContext('2d');
  const particles = [],
    rand = Math.random,
    flakes = Array.from({ length: 72 }, () => [rand(), rand(), rand() ** 3, rand() * 6]);
  let hold,
    lastTap = 0,
    down,
    attract = false,
    idle,
    finished = false,
    fire = 0,
    prevDay;
  function wake() {
    document.body.classList.remove('idle');
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (finished && !$('settings-backdrop').classList.contains('open')) document.body.classList.add('idle');
    }, 10000);
  }
  for (const event of ['pointermove', 'pointerdown', 'keydown'])
    window.addEventListener(event, wake, { passive: true });
  $('skip').onclick = skip;
  function burst(x, y, color) {
    for (let i = 0; i < 94; i++) {
      const a = rand() * Math.PI * 2,
        v = (0.3 + rand()) * Math.min(160, innerWidth * 0.22);
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, life: 1 + rand() * 0.7 });
    }
  }
  function move(e) {
    finger.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
      attract ? -0.98 : 1.7,
      innerWidth / innerHeight,
    );
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) release();
    if (particles.length < 500)
      particles.push({
        x: e.clientX,
        y: e.clientY,
        vx: rand() * 40 - 20,
        vy: -rand() * 36,
        color: '#ffdfbb',
        life: 0.6,
      });
  }
  function release() {
    clearTimeout(hold);
    attract = false;
    down = null;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('clean')) document.body.classList.remove('clean');
    if (!e.isPrimary) {
      release();
      return;
    }
    down = { x: e.clientX, y: e.clientY };
    move(e);
    hold = setTimeout(() => {
      attract = true;
      move(e);
    }, 480);
  });
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerup', (e) => {
    if (down && !attract) {
      if (e.timeStamp - lastTap < 340 && lastTap) burst(e.clientX, e.clientY, '#ffe8a8');
      lastTap = e.timeStamp;
    }
    release();
  });
  function countdown() {
    const now = new Date(),
      y = now.getFullYear(),
      day = now.getMonth() === 11 && now.getDate() === 25;
    const days = Math.ceil(
      (new Date(y + (now.getMonth() === 11 && now.getDate() > 25 ? 1 : 0), 11, 25) - now) / 86400000,
    );
    $('count').textContent = day ? '圣诞快乐' : '距圣诞 ' + days + ' 天';
    if (day && prevDay === false) {
      burst(innerWidth * 0.5, innerHeight * 0.36, '#ffe0aa');
      skip();
    }
    prevDay = day;
  }
  countdown();
  setInterval(countdown, 30000);
  function frame(time, t, c, theme, dt) {
    const w = innerWidth,
      h = innerHeight;
    if (layer.width !== w || layer.height !== h) {
      layer.width = w;
      layer.height = h;
    }
    if (!attract) finger.z *= Math.exp(-dt * 5);
    const ready = t > c.greetingStart;
    if (ready !== finished) {
      document.body.classList.toggle('finished', ready);
      finished = ready;
      wake();
      fire = 0;
    }
    $('skip').hidden = ready;
    if (ready && fire < 4 && t - c.greetingStart > 2 + fire * 0.95 && t - c.greetingStart < 6) {
      burst(
        w * [0.24, 0.78, 0.18, 0.82][fire],
        h * (0.21 + rand() * 0.17),
        fire % 2 ? theme.mid : theme.ornB,
      );
      fire++;
    }
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, r, p] of flakes) {
      const a = x * w + Math.sin(time * 0.3 + p) * 19,
        b = ((y + time * (0.005 + 0.022 * r)) % 1) * h;
      g.fillStyle = '#ffebdc';
      g.globalAlpha = (0.38 + 0.24 * Math.sin(time + p)) * (1 - r * 0.8);
      g.beginPath();
      g.arc(a, b, 0.72 + r * r * 5, 0, 7);
      g.fill();
      if (p < 0.9) {
        g.fillRect(a - 4, b, 8, 0.65);
        g.fillRect(a, b - 5, 0.65, 10);
      }
    }
    const m = (time % 8) * 0.74;
    if (m < 1) {
      const x = w * (0.9 - m * 0.49),
        y = h * (0.05 + m * 0.39);
      const grad = g.createLinearGradient(x, y, x + 100, y - 60);
      grad.addColorStop(0, '#fff4dd');
      grad.addColorStop(1, '#ffeedd00');
      g.globalAlpha = Math.sin(m * Math.PI);
      g.strokeStyle = grad;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 100, y - 60);
      g.stroke();
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      g.strokeStyle = p.color;
      g.globalAlpha = Math.min(1, p.life);
      g.beginPath();
      g.moveTo(p.x - p.vx * 0.042, p.y - p.vy * 0.042);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 81 * dt;
      g.lineTo(p.x, p.y);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  return { frame };
}
