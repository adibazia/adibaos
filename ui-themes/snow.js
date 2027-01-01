/* AdibaOS - Real Particle Snowfall (Slow-Mo on Move) & Visible Snowy Cursor */

const AdibaSnow = {
  canvas: null,
  ctx: null,
  flakes: [],
  cursorDrops: [],
  mouse: { x: -100, y: -100, moving: false },
  rafId: null,
  speedFactor: 1,
  targetSpeed: 1,
  moveTimer: null,
  enabledKey: "adibaos_snow_enabled_v1",

  isEnabled() {
    return localStorage.getItem(this.enabledKey) !== "false";
  },

  initFlakes() {
    const count = window.innerWidth < 768 ? 55 : 110;
    this.flakes = [];
    for (let i = 0; i < count; i++) {
      this.flakes.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 2.8 + 0.8,
        vy: Math.random() * 1.15 + 0.35,
        vx: (Math.random() - 0.5) * 0.45,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.018 + 0.006,
        alpha: Math.random() * 0.55 + 0.3,
      });
    }
  },

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },

  draw() {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Smooth slow-motion transition when cursor moves
    this.speedFactor += (this.targetSpeed - this.speedFactor) * 0.08;

    // 1. Real soft snow particles (NO icons/emojis)
    for (const f of this.flakes) {
      f.sway += f.swaySpeed * this.speedFactor;
      f.y += f.vy * this.speedFactor;
      f.x += (f.vx + Math.sin(f.sway) * 0.35) * this.speedFactor;

      if (f.y > this.canvas.height + 10) {
        f.y = -10;
        f.x = Math.random() * this.canvas.width;
      }
      if (f.x > this.canvas.width + 10) f.x = -10;
      if (f.x < -10) f.x = this.canvas.width + 10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();
    }

    // 2. Cursor snow drops (settle when stopped, fall off when moving)
    if (window.matchMedia("(pointer: fine)").matches && this.mouse.x > 0) {
      if (!this.mouse.moving && this.cursorDrops.length < 7 && Math.random() < 0.08) {
        this.cursorDrops.push({
          ox: (Math.random() - 0.5) * 18,
          oy: (Math.random() - 0.5) * 10 - 6,
          x: this.mouse.x,
          y: this.mouse.y,
          r: Math.random() * 1.9 + 1.1,
          settled: true,
          vy: 0,
          alpha: 0.9,
        });
      }

      for (let i = this.cursorDrops.length - 1; i >= 0; i--) {
        const d = this.cursorDrops[i];
        if (d.settled) {
          d.x = this.mouse.x + d.ox;
          d.y = this.mouse.y + d.oy;
        } else {
          d.vy += 0.14;
          d.y += d.vy;
          d.alpha -= 0.018;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(d.alpha, 0)})`;
        ctx.fill();

        if (d.alpha <= 0 || d.y > this.canvas.height) {
          this.cursorDrops.splice(i, 1);
        }
      }
    }

    this.rafId = requestAnimationFrame(() => this.draw());
  },

  bindMouse() {
    window.addEventListener("mousemove", (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.moving = true;
      this.targetSpeed = 0.22;

      // Shake settled snow drops off cursor when moving
      for (const d of this.cursorDrops) {
        if (d.settled) {
          d.settled = false;
          d.vy = Math.random() * 1.2 + 0.4;
        }
      }

      clearTimeout(this.moveTimer);
      this.moveTimer = setTimeout(() => {
        this.mouse.moving = false;
        this.targetSpeed = 1;
      }, 260);
    });
  },

  start() {
    this.stop();
    if (!this.isEnabled()) return;

    const canvas = document.createElement("canvas");
    canvas.id = "snow-canvas";
    document.body.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.resize();
    this.initFlakes();
    window.addEventListener("resize", () => this.resize());
    this.bindMouse();
    this.draw();
  },

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.canvas) {
      this.canvas.remove();
      this.canvas = null;
      this.ctx = null;
    }
  },

  toggle() {
    const next = !this.isEnabled();
    localStorage.setItem(this.enabledKey, String(next));
    this.start();
  },
};

document.addEventListener("DOMContentLoaded", () => AdibaSnow.start());