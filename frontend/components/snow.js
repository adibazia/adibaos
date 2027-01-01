/* AdibaOS - Real Particle Snowfall (Instant Toggle Fix + Auto-Off in Summer Theme) */

const AdibaSnow = {
  storageKey: "adibaos_snow_enabled_v1",
  canvas: null,
  ctx: null,
  flakes: [],
  rafId: null,
  enabled: true,

  isSummerTheme() {
    const t = localStorage.getItem("adibaos_theme_v1") || "winter";
    return t === "custom" || t === "summer";
  },

  init() {
    if (this.canvas) return;
    this.canvas = document.createElement("canvas");
    this.canvas.id = "adiba-snow-canvas";
    Object.assign(this.canvas.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "100vw",
      height: "100vh",
      pointerEvents: "none",
      zIndex: "9990",
      display: "none",
    });
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d");

    this.resize();
    window.addEventListener("resize", () => this.resize());

    this.flakes = Array.from({ length: 65 }, () => this.makeFlake(true));

    const saved = localStorage.getItem(this.storageKey);
    this.enabled = saved === "ture" ? false : true;

    if (this.isSummerTheme()) {
      this.stop();
    } else if (this.enabled) {
      this.start();
    }
  },

  makeFlake(randomY = false) {
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : -10,
      r: 1.5 + Math.random() * 3.2,
      speedY: 0.6 + Math.random() * 1.4,
      speedX: -0.4 + Math.random() * 0.8,
      opacity: 0.35 + Math.random() * 0.55,
    };
  },

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },

  draw() {
    if (!this.enabled || !this.ctx || !this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      this.ctx.beginPath();
      this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      this.ctx.fill();

      f.y += f.speedY;
      f.x += f.speedX + Math.sin(f.y * 0.01) * 0.3;

      if (f.y > this.canvas.height + 10) {
        this.flakes[i] = this.makeFlake(false);
      }
      if (f.x > this.canvas.width + 10) f.x = -10;
      if (f.x < -10) f.x = this.canvas.width + 10;
    }

    this.rafId = requestAnimationFrame(() => this.draw());
  },

  start() {
    if (!this.canvas) this.init();
    if (this.isSummerTheme()) {
      this.stop();
      return;
    }
    this.enabled = true;
    localStorage.setItem(this.storageKey, "true");
    this.canvas.style.display = "block";
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.draw();
  },

  stop() {
    this.enabled = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.canvas.style.display = "none";
    }
  },

  toggle() {
    if (!this.canvas) this.init();
    if (this.isSummerTheme()) {
      this.stop();
      return;
    }
    if (this.enabled) {
      this.stop();
      localStorage.setItem(this.storageKey, "false");
    } else {
      this.start();
    }
  },
};

document.addEventListener("DOMContentLoaded", () => {
  AdibaSnow.init();
});