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

// 按曲目缓动指数定制对称非线性 S 曲线
const easeInOutPower = (t, p = 2.2) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 0.5 * Math.pow(2 * x, p) : 1 - 0.5 * Math.pow(2 * (1 - x), p);
};

export { Spring, TAU, clamp, lerp, smoothstep, smootherstep, easeOutQuint, easeOutExpo, easeInOutPower };
