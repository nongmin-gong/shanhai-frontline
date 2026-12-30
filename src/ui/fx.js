/* Visual FX, Locked-60FPS Canvas 2D Additive VFX Engine, Choreographed Attacks & Gacha Ceremonies */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const RAF =
    typeof root.requestAnimationFrame === 'function'
      ? root.requestAnimationFrame.bind(root)
      : (cb) => setTimeout(() => cb(Date.now()), 16);

  const CAF =
    typeof root.cancelAnimationFrame === 'function'
      ? root.cancelAnimationFrame.bind(root)
      : clearTimeout;

  const NOW = () =>
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  const MAX_DPR = 1.5;

  const RARITY_BURST_CONFIG = {
    common: {
      count: 14,
      colors: ['#aeb8c9', '#dce4f0', '#ffffff'],
      ringRadius: 72,
      minSpeed: 85,
      maxSpeed: 185,
      minSize: 3,
      maxSize: 6.5,
      duration: 450,
      rings: 1,
      shape: 'spark',
      shake: null
    },
    rare: {
      count: 22,
      colors: ['#4ea8ff', '#8cd0ff', '#e0f2ff'],
      ringRadius: 104,
      minSpeed: 110,
      maxSpeed: 245,
      minSize: 4,
      maxSize: 8.5,
      duration: 530,
      rings: 1,
      shape: 'spark',
      shake: null
    },
    epic: {
      count: 30,
      colors: ['#c275ff', '#e4b3ff', '#8a4fff', '#ffffff'],
      ringRadius: 142,
      minSpeed: 140,
      maxSpeed: 310,
      minSize: 5,
      maxSize: 10.5,
      duration: 640,
      rings: 1,
      shape: 'mixed',
      shake: null
    },
    legendary: {
      count: 42,
      colors: ['#ffca45', '#ffe885', '#ff942e', '#fff7d6'],
      ringRadius: 182,
      minSpeed: 165,
      maxSpeed: 380,
      minSize: 5.5,
      maxSize: 12.5,
      duration: 740,
      rings: 2,
      shape: 'mixed',
      shake: { intensity: 'medium', duration: 220 }
    },
    mythic: {
      count: 58,
      colors: ['#ff4d6d', '#ffca45', '#fff4c2', '#62f0cc', '#c275ff', '#70b5ff'],
      ringRadius: 238,
      minSpeed: 195,
      maxSpeed: 460,
      minSize: 6,
      maxSize: 14.5,
      duration: 880,
      rings: 2,
      shape: 'mixed',
      shake: { intensity: 'heavy', duration: 320 }
    }
  };

  const SHOCKWAVE_COLORS = {
    common: '#cfd8e8',
    rare: '#4ea8ff',
    silver: '#8cc9ff',
    epic: '#c275ff',
    violet: '#c275ff',
    legendary: '#ffca45',
    gold: '#ffca45',
    mythic: '#ff4d6d',
    'mythic-prism': '#62f0cc'
  };

  const FACTION_SHATTER_PALETTE = {
    kunlun: { primary: '#38b596', accent: '#7ef2d4', glow: '#d8fff4', ink: '#101d1b' },
    dahuang: { primary: '#d94d38', accent: '#ff965c', glow: '#ffe0a3', ink: '#1f100e' },
    rlyeh: { primary: '#7c62e8', accent: '#b79eff', glow: '#62f0cc', ink: '#121024' },
    carcosa: { primary: '#d9ac4a', accent: '#ffe082', glow: '#fff6d6', ink: '#1d170b' },
    default: { primary: '#ff7854', accent: '#e4c173', glow: '#dce4f0', ink: '#141822' }
  };

  const COLOR_RGB_CACHE = new Map();

  function parseColorRgb(hex) {
    if (typeof hex !== 'string') return [255, 202, 69];
    const cached = COLOR_RGB_CACHE.get(hex);
    if (cached) return cached;
    let rgb = [255, 202, 69];
    if (hex.charAt(0) === '#') {
      const clean = hex.slice(1);
      if (clean.length === 3) {
        rgb = [
          parseInt(clean[0] + clean[0], 16) || 0,
          parseInt(clean[1] + clean[1], 16) || 0,
          parseInt(clean[2] + clean[2], 16) || 0
        ];
      } else if (clean.length >= 6) {
        rgb = [
          parseInt(clean.slice(0, 2), 16) || 0,
          parseInt(clean.slice(2, 4), 16) || 0,
          parseInt(clean.slice(4, 6), 16) || 0
        ];
      }
    }
    COLOR_RGB_CACHE.set(hex, rgb);
    return rgb;
  }

  function rgba(hex, alpha) {
    const rgb = parseColorRgb(hex);
    const a = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const u = 1 - t;
    return 1 - u * u * u;
  }

  function getElCenter(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r };
  }

  function findTargetEl(target) {
    if (!target || typeof document === 'undefined') return null;
    if (target.type === 'hq') {
      return document.getElementById(target.side === 'enemy' ? 'enemy-hq' : 'player-hq');
    }
    if (target.type === 'unit' && target.uid) {
      return document.querySelector(`.unit-tile[data-unit-uid="${target.uid}"]`);
    }
    return null;
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function swapRemove(arr, idx) {
    const last = arr.length - 1;
    if (idx !== last) arr[idx] = arr[last];
    arr.pop();
  }

  // Procedural midpoint-displacement jagged lightning bolt
  function buildLightningPoints(x1, y1, x2, y2, displace, depth) {
    let pts = [
      { x: x1, y: y1 },
      { x: x2, y: y2 }
    ];
    let disp = displace;
    for (let iter = 0; iter < depth; iter++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const offset = (Math.random() - 0.5) * 2 * disp;
        next.push({ x: mx + (-dy / len) * offset, y: my + (dx / len) * offset });
        next.push(b);
      }
      pts = next;
      disp *= 0.52;
    }
    return pts;
  }

  function strokePolyline(ctx, pts) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  class FXManager {
    constructor() {
      this.fxLayer = null;
      this.calloutLayer = null;
      this.dragSvg = null;
      this.dragGhostWrap = null;
      this.vfxCanvas = null;
      this.ctx = null;

      this._vw = 1280;
      this._vh = 720;
      this._dpr = 1;

      this._particles = [];
      this._shockwaves = [];
      this._rays = [];
      this._flashes = [];
      this._slashes = [];
      this._reticles = [];
      this._trails = [];
      this._ceremony = null;
      this._speedScale = 1;

      this._rafId = null;
      this._lastTick = 0;
      this._boundTick = (now) => this._tick(now);
      this._boundResize = () => this._resizeCanvas();
      this._resizeHooked = false;

      this._shakeRaf = null;
      this._shakeTimer = null;
      this._cssShakeTimer = null;
      this._comboFadeTimer = null;
      this._comboRemoveTimer = null;
      this._bossCutInFinish = null;
    }

    setSpeedScale(scale = 1) {
      const n = Number(scale);
      this._speedScale = clamp(Number.isFinite(n) ? n : 1, 0.45, 1.25);
    }

    _ms(ms) {
      return Math.max(24, Math.round(ms * (this._speedScale || 1)));
    }

    mount() {
      if (typeof document === 'undefined') return;
      this.fxLayer = document.getElementById('fx-layer');
      this.calloutLayer = document.getElementById('callout-layer');
      this.dragSvg = document.getElementById('drag-svg-layer');
      this.dragGhostWrap = document.getElementById('drag-ghost-layer');
      this.vfxCanvas = document.getElementById('vfx-canvas');

      if (this.vfxCanvas && typeof this.vfxCanvas.getContext === 'function') {
        const s = this.vfxCanvas.style;
        s.position = 'fixed';
        s.inset = '0';
        s.width = '100%';
        s.height = '100%';
        s.pointerEvents = 'none';
        s.zIndex = '136';

        this.ctx = this.vfxCanvas.getContext('2d', { alpha: true });
        this._resizeCanvas();
        if (typeof window !== 'undefined' && !this._resizeHooked) {
          window.addEventListener('resize', this._boundResize, { passive: true });
          this._resizeHooked = true;
        }
      }
    }

    _resizeCanvas() {
      if (!this.vfxCanvas || typeof window === 'undefined') return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const w = Math.max(1, window.innerWidth || 1280);
      const h = Math.max(1, window.innerHeight || 720);
      this._dpr = dpr;
      this._vw = w;
      this._vh = h;
      this.vfxCanvas.width = Math.round(w * dpr);
      this.vfxCanvas.height = Math.round(h * dpr);
      if (this.ctx) {
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    _ensureLoop() {
      if (!this.ctx || !this.vfxCanvas) return;
      if (this._rafId !== null) return;
      this._lastTick = NOW();
      this._rafId = RAF(this._boundTick);
    }

    _tick(now) {
      this._rafId = null;
      if (!this.ctx || !this.vfxCanvas) return;

      const dt = clamp((now - this._lastTick) / 1000, 0.001, 0.05);
      this._lastTick = now;

      const ctx = this.ctx;
      const vw = this._vw;
      const vh = this._vh;

      ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      // 1. Gacha Ceremony layer (starfield, bronze astrolabe, comet, god-rays, lightning)
      if (this._ceremony) {
        this._renderCeremony(ctx, now, dt);
      }

      // 2. Crisp opaque-core debris shards (ink + faction edge)
      this._renderDebrisPass(ctx, now, dt);

      // 3. Additive HDR VFX pass (flashes, volumetric rays, shockwaves, reticles, trails, slashes, sparks)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      this._renderFlashes(ctx, now);
      this._renderRays(ctx, now);
      this._renderShockwaves(ctx, now);
      this._renderReticles(ctx, now);
      this._renderTrails(ctx, now, dt);
      this._renderSlashes(ctx, now);
      this._renderAdditiveParticles(ctx, now, dt);
      ctx.restore();

      if (
        this._ceremony ||
        this._particles.length > 0 ||
        this._shockwaves.length > 0 ||
        this._rays.length > 0 ||
        this._flashes.length > 0 ||
        this._slashes.length > 0 ||
        this._reticles.length > 0 ||
        this._trails.length > 0
      ) {
        this._rafId = RAF(this._boundTick);
      } else {
        ctx.clearRect(0, 0, vw, vh);
      }
    }

    // ==================== CANVAS POOL EMITTERS ====================
    _spawnShockwave(_container, x, y, variant = 'gold', maxSize = 240, duration = 520, isSecondary = false) {
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      const color = SHOCKWAVE_COLORS[variant] || '#ffca45';
      const secondaryColor =
        variant === 'mythic-prism'
          ? '#ffca45'
          : variant === 'mythic'
          ? '#62f0cc'
          : variant === 'legendary'
          ? '#fff2b2'
          : color;

      this._shockwaves.push({
        x,
        y,
        maxRadius: Math.max(24, maxSize * 0.5),
        duration: Math.max(160, duration),
        start: NOW(),
        color,
        secondaryColor,
        lineWidth: isSecondary ? 2.2 : 3.2,
        isPrism: variant === 'mythic' || variant === 'mythic-prism'
      });
      this._ensureLoop();
    }

    _spawnFlash(x, y, radius, color = '#ffca45', duration = 360, alpha = 0.72) {
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      this._flashes.push({
        x,
        y,
        radius: Math.max(40, radius),
        color,
        duration: Math.max(120, duration),
        alpha,
        start: NOW()
      });
      this._ensureLoop();
    }

    _spawnGodRays(x, y, options = {}) {
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      this._rays.push({
        x,
        y,
        count: options.count || 12,
        radius: options.radius || Math.min(this._vw, this._vh) * 0.52,
        duration: options.duration || 700,
        colors: options.colors || ['#ffca45', '#fff2b2'],
        rotSpeed: options.rotSpeed !== undefined ? options.rotSpeed : 0.45,
        baseAngle: options.baseAngle || Math.random() * Math.PI * 2,
        beamSpread: options.beamSpread || 0.085,
        maxAlpha: options.maxAlpha || 0.42,
        start: NOW()
      });
      this._ensureLoop();
    }

    _spawnParticleBurst(options = {}) {
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      const {
        x = this._vw * 0.5,
        y = this._vh * 0.5,
        count = 24,
        colors = ['#ffca45', '#ffffff'],
        minSpeed = 120,
        maxSpeed = 340,
        minSize = 4,
        maxSize = 11,
        duration = 680,
        shape = 'mixed',
        gravity = 0,
        drag = 0.93,
        swirl = 0,
        inkColor = '#10141e'
      } = options;

      const shapes = shape === 'mixed' ? ['spark', 'star', 'prism'] : [shape];
      const now = NOW();

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.48;
        const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        const size = minSize + Math.random() * (maxSize - minSize);
        const color = colors[i % colors.length];
        const pShape = shapes[i % shapes.length];
        const lifeOffset = Math.random() * Math.min(120, duration * 0.2);

        this._particles.push({
          x,
          y,
          ox: x,
          oy: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size,
          rot: angle,
          vRot: (Math.random() - 0.5) * 7.5,
          color,
          inkColor,
          shape: pShape,
          gravity,
          drag,
          swirl,
          start: now,
          duration: Math.max(200, duration - lifeOffset)
        });
      }

      this._ensureLoop();
    }

    // ==================== CANVAS RENDER PASSES ====================
    _renderFlashes(ctx, now) {
      const list = this._flashes;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const t = (now - f.start) / f.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }
        const expand = t < 0.2 ? 0.4 + 0.6 * (t / 0.2) : 1 + (t - 0.2) * 0.45;
        const r = f.radius * expand;
        const alpha = f.alpha * (t < 0.15 ? t / 0.15 : Math.pow(1 - (t - 0.15) / 0.85, 1.6));
        if (alpha <= 0.005) continue;

        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        grad.addColorStop(0, rgba('#ffffff', alpha * 0.95));
        grad.addColorStop(0.28, rgba(f.color, alpha * 0.72));
        grad.addColorStop(0.68, rgba(f.color, alpha * 0.18));
        grad.addColorStop(1, rgba(f.color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _renderRays(ctx, now) {
      const list = this._rays;
      for (let i = 0; i < list.length; i++) {
        const ray = list[i];
        const t = (now - ray.start) / ray.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }
        const fadeIn = t < 0.16 ? t / 0.16 : 1;
        const fadeOut = t > 0.35 ? Math.pow(1 - (t - 0.35) / 0.65, 1.4) : 1;
        const alpha = ray.maxAlpha * fadeIn * fadeOut;
        if (alpha <= 0.004) continue;

        const rot = ray.baseAngle + (t * ray.duration * 0.001) * ray.rotSpeed;
        const stepAngle = (Math.PI * 2) / ray.count;

        ctx.save();
        ctx.translate(ray.x, ray.y);
        for (let b = 0; b < ray.count; b++) {
          const a = rot + b * stepAngle;
          const half = ray.beamSpread * (b % 2 === 0 ? 1 : 0.65);
          const len = ray.radius * (b % 2 === 0 ? 1 : 0.82);
          const color = ray.colors[b % ray.colors.length];

          const x1 = Math.cos(a - half) * len;
          const y1 = Math.sin(a - half) * len;
          const x2 = Math.cos(a + half) * len;
          const y2 = Math.sin(a + half) * len;

          const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
          grad.addColorStop(0, rgba('#ffffff', alpha * 0.85));
          grad.addColorStop(0.25, rgba(color, alpha * 0.62));
          grad.addColorStop(1, rgba(color, 0));

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _renderShockwaves(ctx, now) {
      const list = this._shockwaves;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const t = (now - s.start) / s.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }
        const eased = easeOutCubic(t);
        const r = s.maxRadius * (0.08 + 0.92 * eased);
        const alpha = t < 0.16 ? 0.95 : Math.max(0, 0.95 * Math.pow(1 - (t - 0.16) / 0.84, 1.35));
        if (alpha <= 0.005) continue;

        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(s.color, alpha * 0.28);
        ctx.lineWidth = s.lineWidth * 3.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(s.color, alpha * 0.92);
        ctx.lineWidth = s.lineWidth;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.68);
        ctx.lineWidth = Math.max(1, s.lineWidth * 0.42);
        ctx.stroke();

        if (s.isPrism) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, r * 0.94, t * 4, t * 4 + Math.PI * 1.35);
          ctx.strokeStyle = rgba(s.secondaryColor, alpha * 0.72);
          ctx.lineWidth = Math.max(1.5, s.lineWidth * 0.75);
          ctx.stroke();
        }
      }
    }

    _renderDebrisPass(ctx, now, dt) {
      const list = this._particles;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.shape !== 'debris') continue;
        const t = (now - p.start) / p.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }

        const damping = Math.pow(p.drag, dt * 60);
        p.vx *= damping;
        p.vy = p.vy * damping + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const alpha = t < 0.1 ? t / 0.1 : Math.max(0, 1 - Math.pow((t - 0.1) / 0.9, 1.5));
        const sc = 1 - 0.45 * t;
        const sz = p.size * sc;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(-sz * 0.9, -sz * 0.45);
        ctx.lineTo(sz * 0.95, -sz * 0.18);
        ctx.lineTo(sz * 0.35, sz * 0.85);
        ctx.lineTo(-sz * 0.72, sz * 0.5);
        ctx.closePath();

        ctx.fillStyle = rgba(p.inkColor, alpha * 0.92);
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = rgba(p.color, alpha * 0.95);
        ctx.stroke();
        ctx.restore();
      }
    }

    _renderAdditiveParticles(ctx, now, dt) {
      const list = this._particles;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.shape === 'debris') continue;
        const t = (now - p.start) / p.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }

        const damping = Math.pow(p.drag, dt * 60);
        p.vx *= damping;
        p.vy = p.vy * damping + p.gravity * dt;

        if (p.swirl) {
          const dx = p.x - p.ox;
          const dy = p.y - p.oy;
          const dist = Math.hypot(dx, dy) || 1;
          p.vx += (-dy / dist) * p.swirl * dt;
          p.vy += (dx / dist) * p.swirl * dt;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const scale = t < 0.15 ? 0.55 + (t / 0.15) * 0.65 : Math.max(0.12, 1.2 * (1 - (t - 0.15) / 0.85));
        const alpha = t < 0.12 ? t / 0.12 : Math.max(0, 1 - Math.pow((t - 0.12) / 0.88, 1.45));
        if (alpha <= 0.01) continue;

        const sz = p.size * scale;

        if (p.shape === 'spark') {
          const ang = Math.atan2(p.vy, p.vx);
          const spd = Math.hypot(p.vx, p.vy);
          const len = Math.max(sz * 1.4, Math.min(sz * 4.2, spd * 0.055));
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);

          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - cos * len, p.y - sin * len);
          ctx.lineTo(p.x + cos * len * 0.55, p.y + sin * len * 0.55);
          ctx.strokeStyle = rgba(p.color, alpha * 0.34);
          ctx.lineWidth = sz * 1.45;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(p.x - cos * len * 0.72, p.y - sin * len * 0.72);
          ctx.lineTo(p.x + cos * len * 0.5, p.y + sin * len * 0.5);
          ctx.strokeStyle = rgba('#ffffff', alpha * 0.92);
          ctx.lineWidth = Math.max(1.2, sz * 0.48);
          ctx.stroke();
        } else if (p.shape === 'star') {
          // Soft bloom halo + crisp 4-point star
          ctx.fillStyle = rgba(p.color, alpha * 0.28);
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz * 1.45, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const outer = sz * 1.25;
          const inner = sz * 0.34;
          ctx.beginPath();
          ctx.moveTo(0, -outer);
          ctx.lineTo(inner, -inner);
          ctx.lineTo(outer, 0);
          ctx.lineTo(inner, inner);
          ctx.lineTo(0, outer);
          ctx.lineTo(-inner, inner);
          ctx.lineTo(-outer, 0);
          ctx.lineTo(-inner, -inner);
          ctx.closePath();
          ctx.fillStyle = rgba(p.color, alpha * 0.92);
          ctx.fill();

          ctx.fillStyle = rgba('#ffffff', alpha * 0.85);
          ctx.beginPath();
          ctx.arc(0, 0, sz * 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.shape === 'prism') {
          ctx.fillStyle = rgba(p.color, alpha * 0.24);
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz * 1.35, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.15);
          ctx.lineTo(sz * 0.72, 0);
          ctx.lineTo(0, sz * 1.15);
          ctx.lineTo(-sz * 0.72, 0);
          ctx.closePath();
          ctx.fillStyle = rgba(p.color, alpha * 0.88);
          ctx.fill();
          ctx.strokeStyle = rgba('#ffffff', alpha * 0.7);
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        } else {
          // Luminous stardust mote
          ctx.fillStyle = rgba(p.color, alpha * 0.3);
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz * 1.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = rgba('#ffffff', alpha * 0.92);
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, sz * 0.55), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // ==================== 60FPS CANVAS SLASHES, RETICLES & PROJECTILES ====================
    _spawnCanvasSlash(x, y, opts = {}) {
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      const style = opts.style || 'claw';
      const defaults = {
        claw: { radius: 52, color: '#ff7854', secondaryColor: '#ffca45', duration: this._ms(280) },
        heavy: { radius: 86, color: '#ff4d42', secondaryColor: '#ffca45', duration: this._ms(340) },
        cross: { radius: 58, color: '#62f0cc', secondaryColor: '#b8fff0', duration: this._ms(260) },
        ambush: { radius: 60, color: '#c275ff', secondaryColor: '#ffe285', duration: this._ms(300) },
        counter: { radius: 54, color: '#ffca45', secondaryColor: '#fff6cc', duration: this._ms(250) },
        chevron: { radius: 44, color: '#62f0cc', secondaryColor: '#ffffff', duration: this._ms(240) }
      }[style] || { radius: 54, color: '#ff7854', secondaryColor: '#ffca45', duration: this._ms(280) };

      this._slashes.push({
        x,
        y,
        style,
        angle: opts.angle !== undefined ? opts.angle : -0.45,
        radius: opts.radius || defaults.radius,
        color: opts.color || defaults.color,
        secondaryColor: opts.secondaryColor || defaults.secondaryColor,
        duration: Math.max(110, opts.duration || defaults.duration),
        start: NOW()
      });
      this._ensureLoop();
    }

    _drawTaperedArc(ctx, x, y, radius, startAng, endAng, thickness, color, alpha, jagged = false) {
      if (alpha <= 0.005 || thickness <= 0.2) return;
      const steps = 16;
      const traceBand = (scale) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const a = startAng + (endAng - startAng) * u;
          const taper = Math.sin(u * Math.PI);
          const tooth = jagged && i > 1 && i < steps - 1 && i % 2 === 0 ? 1.48 : 1;
          const w = thickness * scale * taper * tooth;
          const px = x + Math.cos(a) * (radius + w);
          const py = y + Math.sin(a) * (radius + w);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let i = steps; i >= 0; i--) {
          const u = i / steps;
          const a = startAng + (endAng - startAng) * u;
          const taper = Math.sin(u * Math.PI);
          const tooth = jagged && i > 1 && i < steps - 1 && i % 2 === 0 ? 1.18 : 1;
          const w = thickness * scale * 0.36 * taper * tooth;
          ctx.lineTo(x + Math.cos(a) * (radius - w), y + Math.sin(a) * (radius - w));
        }
        ctx.closePath();
      };

      traceBand(2.05);
      ctx.fillStyle = rgba(color, alpha * 0.28);
      ctx.fill();

      traceBand(1.0);
      ctx.fillStyle = rgba(color, alpha * 0.9);
      ctx.fill();

      traceBand(0.42);
      ctx.fillStyle = rgba('#ffffff', alpha * 0.95);
      ctx.fill();
    }

    _renderSlashes(ctx, now) {
      const list = this._slashes;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const t = (now - s.start) / s.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }

        const alpha = t < 0.14 ? t / 0.14 : Math.pow(1 - (t - 0.14) / 0.86, 1.45);
        if (alpha <= 0.005) continue;

        const sweepHead = easeOutCubic(clamp(t / 0.32, 0, 1));
        const sweepTail = clamp((t - 0.16) / 0.84, 0, 1) * 0.35;
        const thickScale = 1 - t * 0.45;

        ctx.save();
        ctx.translate(s.x, s.y);

        if (s.style === 'claw') {
          ctx.rotate(s.angle + 0.45);
          const offsets = [-16, 0, 16];
          for (let k = 0; k < 3; k++) {
            const pHead = easeOutCubic(clamp((t - k * 0.04) / 0.3, 0, 1));
            if (pHead <= 0.02) continue;
            const r = s.radius * (k === 1 ? 1.0 : 0.9);
            const a0 = -1.05 + sweepTail * 0.7;
            const a1 = -1.05 + 2.1 * pHead;
            this._drawTaperedArc(
              ctx,
              0,
              offsets[k],
              r,
              a0,
              a1,
              (k === 1 ? 7.5 : 5.8) * thickScale,
              k === 1 ? s.secondaryColor : s.color,
              alpha
            );
          }
        } else if (s.style === 'heavy') {
          ctx.rotate(s.angle);
          const r = s.radius * (0.94 + 0.12 * easeOutCubic(t));
          const a0 = -1.35 + sweepTail * 0.8;
          const a1 = -1.35 + 2.7 * sweepHead;
          this._drawTaperedArc(ctx, 0, 0, r, a0, a1, 16 * thickScale, s.color, alpha);
          this._drawTaperedArc(ctx, 0, 0, r * 1.14, a0 + 0.18, a1 - 0.08, 7.5 * thickScale, s.secondaryColor, alpha * 0.85);
        } else if (s.style === 'cross') {
          for (let b = 0; b < 2; b++) {
            const pHead = easeOutCubic(clamp((t - b * 0.08) / 0.28, 0, 1));
            if (pHead <= 0.02) continue;
            ctx.save();
            ctx.rotate(s.angle + (b === 0 ? 0.66 : -0.66));
            const r = s.radius * (0.92 + 0.1 * t);
            const a0 = -0.95 + sweepTail * 0.6;
            const a1 = -0.95 + 1.9 * pHead;
            this._drawTaperedArc(ctx, 0, 0, r, a0, a1, 7.2 * thickScale, b === 0 ? s.color : s.secondaryColor, alpha);
            ctx.restore();
          }
        } else if (s.style === 'ambush') {
          ctx.rotate(s.angle);
          const r = s.radius * (0.95 + 0.08 * t);
          const a0 = -1.05 + sweepTail * 0.65;
          const a1 = -1.05 + 2.1 * sweepHead;
          this._drawTaperedArc(ctx, -6, 0, r, a0, a1, 9.5 * thickScale, s.color, alpha, true);
          this._drawTaperedArc(ctx, 6, 0, r * 0.82, a0 + Math.PI, a1 + Math.PI, 6.5 * thickScale, s.secondaryColor, alpha * 0.88, true);
        } else if (s.style === 'chevron') {
          ctx.rotate(s.angle);
          const shift = lerp(14, -22, easeOutCubic(t));
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let c = 0; c < 2; c++) {
            const cy = shift + c * 16;
            const w = s.radius * (0.62 - c * 0.12);
            const h = w * 0.48;
            ctx.beginPath();
            ctx.moveTo(-w, cy + h);
            ctx.lineTo(0, cy - h);
            ctx.lineTo(w, cy + h);
            ctx.strokeStyle = rgba(s.color, alpha * 0.42);
            ctx.lineWidth = 9 * thickScale;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(-w, cy + h);
            ctx.lineTo(0, cy - h);
            ctx.lineTo(w, cy + h);
            ctx.strokeStyle = rgba(s.secondaryColor, alpha * 0.94);
            ctx.lineWidth = 3 * thickScale;
            ctx.stroke();
          }
        } else {
          // 'counter' sharp golden riposte arc
          ctx.rotate(s.angle + Math.PI);
          const r = s.radius * (0.95 + 0.08 * t);
          const a0 = -1.05 + sweepTail * 0.65;
          const a1 = -1.05 + 2.1 * sweepHead;
          this._drawTaperedArc(ctx, 0, 0, r, a0, a1, 8.5 * thickScale, s.color, alpha);
        }

        ctx.restore();
      }
    }

    _spawnTargetReticle(x, y, color = '#ffca45', duration = 240) {
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      this._reticles.push({
        x,
        y,
        color,
        start: NOW(),
        duration: Math.max(80, duration),
        startRadius: 62,
        endRadius: 28
      });
      this._ensureLoop();
    }

    _renderReticles(ctx, now) {
      const list = this._reticles;
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const t = (now - r.start) / r.duration;
        if (t >= 1) {
          swapRemove(list, i);
          i--;
          continue;
        }

        const eased = easeOutCubic(t);
        const rad = lerp(r.startRadius, r.endRadius, eased);
        const alpha = t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.6);
        if (alpha <= 0.005) continue;

        ctx.save();
        ctx.translate(r.x, r.y);

        // Rotating outer tactical dashed ring
        ctx.save();
        ctx.rotate(t * 1.65);
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(r.color, alpha * 0.85);
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Counter-rotating inner precision ring
        ctx.save();
        ctx.rotate(-t * 2.1);
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.7, 0, Math.PI * 2);
        ctx.strokeStyle = rgba('#ffffff', alpha * 0.65);
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();

        // 4 inward-collapsing corner chevrons
        const chevRot = t * 1.1;
        const chevDist = rad * 0.9;
        const arm = 7.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let c = 0; c < 4; c++) {
          const a = chevRot + (Math.PI * 0.25) + (c * Math.PI * 0.5);
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(chevDist + arm, -arm * 0.75);
          ctx.lineTo(chevDist, 0);
          ctx.lineTo(chevDist + arm, arm * 0.75);
          ctx.strokeStyle = rgba(r.color, alpha * 0.95);
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(chevDist + arm, -arm * 0.75);
          ctx.lineTo(chevDist, 0);
          ctx.lineTo(chevDist + arm, arm * 0.75);
          ctx.strokeStyle = rgba('#ffffff', alpha * 0.8);
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }
    }

    _spawnCanvasProjectile(x1, y1, x2, y2, kind = 'artillery') {
      const cfgMap = {
        artillery: {
          duration: 290,
          arcLift: -82,
          coreColor: '#ffca45',
          trailColor: '#ff7b29',
          headRadius: 23,
          ribbonWidth: 16,
          sparkColors: ['#ff8e42', '#ffca45', '#fff2b2'],
          sparkGravity: 110
        },
        aerial: {
          duration: 185,
          arcLift: -36,
          coreColor: '#b8fff0',
          trailColor: '#62f0cc',
          headRadius: 18,
          ribbonWidth: 11.5,
          sparkColors: ['#62f0cc', '#9ce8ff', '#ffffff'],
          sparkGravity: 18
        },
        order: {
          duration: 215,
          arcLift: -42,
          coreColor: '#ffe896',
          trailColor: '#4ea8ff',
          headRadius: 19,
          ribbonWidth: 12.5,
          sparkColors: ['#4ea8ff', '#e4c173', '#ffffff'],
          sparkGravity: 12
        },
        siege: {
          duration: 195,
          arcLift: -16,
          coreColor: '#fff0b8',
          trailColor: '#ff4d38',
          headRadius: 25,
          ribbonWidth: 16,
          sparkColors: ['#ff5a3c', '#ffca45', '#ffffff'],
          sparkGravity: 28
        }
      };
      const cfg = cfgMap[kind] || cfgMap.order;
      const duration = this._ms(cfg.duration);

      if (!this.ctx) this.mount();
      if (!this.ctx) return wait(duration);

      const cx = (x1 + x2) * 0.5;
      const cy = (y1 + y2) * 0.5 + cfg.arcLift;

      return new Promise((resolve) => {
        this._trails.push({
          x1,
          y1,
          x2,
          y2,
          cx,
          cy,
          kind,
          cfg,
          start: NOW(),
          duration,
          fadeDuration: 110,
          pts: [{ x: x1, y: y1 }],
          lastSparkAt: 0,
          resolved: false,
          impactAt: 0,
          resolve
        });
        this._ensureLoop();
      });
    }

    _renderTrails(ctx, now) {
      const list = this._trails;
      for (let i = 0; i < list.length; i++) {
        const tr = list[i];
        const cfg = tr.cfg;
        let t = (now - tr.start) / tr.duration;

        if (!tr.resolved) {
          const clampedT = clamp(t, 0, 1);
          const u = 1 - clampedT;
          const px = u * u * tr.x1 + 2 * u * clampedT * tr.cx + clampedT * clampedT * tr.x2;
          const py = u * u * tr.y1 + 2 * u * clampedT * tr.cy + clampedT * clampedT * tr.y2;

          tr.pts.push({ x: px, y: py });
          if (tr.pts.length > 18) tr.pts.shift();

          // Live trailing ember sparks
          const sparkInterval = tr.kind === 'artillery' ? 14 : 22;
          if (now - tr.lastSparkAt >= sparkInterval) {
            tr.lastSparkAt = now;
            const burstCount = tr.kind === 'artillery' ? 2 : 1;
            for (let s = 0; s < burstCount; s++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 25 + Math.random() * (tr.kind === 'artillery' ? 95 : 65);
              this._particles.push({
                x: px + (Math.random() - 0.5) * 8,
                y: py + (Math.random() - 0.5) * 8,
                ox: px,
                oy: py,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 2.2 + Math.random() * 2.8,
                rot: ang,
                vRot: 0,
                color: cfg.sparkColors[(Math.random() * cfg.sparkColors.length) | 0],
                inkColor: '#000',
                shape: 'spark',
                gravity: cfg.sparkGravity,
                drag: 0.92,
                swirl: 0,
                start: now,
                duration: 240 + Math.random() * 160
              });
            }
          }

          if (t >= 1) {
            tr.resolved = true;
            tr.impactAt = now;
            tr.resolve();
          }
        }

        const fadeAlpha = tr.resolved ? clamp(1 - (now - tr.impactAt) / tr.fadeDuration, 0, 1) : 1;
        if (tr.resolved && fadeAlpha <= 0.01) {
          swapRemove(list, i);
          i--;
          continue;
        }

        // Tapered multi-point luminous ribbon tail
        const pts = tr.pts;
        if (pts.length > 1) {
          ctx.lineCap = 'round';
          for (let j = 1; j < pts.length; j++) {
            const frac = j / pts.length;
            const a = pts[j - 1];
            const b = pts[j];

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = rgba(cfg.trailColor, frac * 0.48 * fadeAlpha);
            ctx.lineWidth = Math.max(1.5, frac * cfg.ribbonWidth);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = rgba('#ffffff', frac * 0.94 * fadeAlpha);
            ctx.lineWidth = Math.max(1, frac * cfg.ribbonWidth * 0.36);
            ctx.stroke();
          }
        }

        // Blazing radial projectile head while in flight
        if (!tr.resolved && pts.length > 0) {
          const head = pts[pts.length - 1];
          const prev = pts.length > 1 ? pts[pts.length - 2] : { x: tr.x1, y: tr.y1 };
          const dir = Math.atan2(head.y - prev.y, head.x - prev.x);

          const grad = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, cfg.headRadius);
          grad.addColorStop(0, rgba('#ffffff', 0.98));
          grad.addColorStop(0.3, rgba(cfg.coreColor, 0.88));
          grad.addColorStop(0.68, rgba(cfg.trailColor, 0.34));
          grad.addColorStop(1, rgba(cfg.trailColor, 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(head.x, head.y, cfg.headRadius, 0, Math.PI * 2);
          ctx.fill();

          if (tr.kind === 'aerial' || tr.kind === 'siege') {
            ctx.save();
            ctx.translate(head.x, head.y);
            ctx.rotate(dir);
            const len = tr.kind === 'siege' ? 28 : 18;
            const span = tr.kind === 'siege' ? 7 : 10;
            ctx.beginPath();
            ctx.moveTo(len, 0);
            ctx.lineTo(-4, -span);
            ctx.lineTo(2, 0);
            ctx.lineTo(-4, span);
            ctx.closePath();
            ctx.fillStyle = rgba('#ffffff', 0.92);
            ctx.fill();
            ctx.restore();
          } else if (tr.kind === 'order') {
            ctx.save();
            ctx.translate(head.x, head.y);
            ctx.rotate(now * 0.012);
            ctx.strokeStyle = rgba(cfg.coreColor, 0.92);
            ctx.lineWidth = 1.8;
            ctx.strokeRect(-7, -7, 14, 14);
            ctx.restore();
          }
        }
      }
    }

    // ==================== STACKING TRIGGER CALLOUTS ====================
    pushCallout(title, detail = '', tone = 'gold') {
      if (typeof document === 'undefined') return;
      if (!this.calloutLayer) this.mount();
      if (!this.calloutLayer) return;

      const el = document.createElement('div');
      el.className = `trigger-callout tone-${tone}`;
      el.innerHTML = `
        <div class="callout-title">${title}</div>
        ${detail ? `<div class="callout-detail">${detail}</div>` : ''}
      `;
      this.calloutLayer.appendChild(el);

      while (this.calloutLayer.children.length > 3) {
        this.calloutLayer.firstElementChild.remove();
      }

      setTimeout(() => {
        el.classList.add('fade-out');
        setTimeout(() => el.remove(), 260);
      }, 2100);
    }

    // ==================== TURN TRANSITION BANNER ====================
    showTurnBanner(title, subtitle = '', tone = 'player') {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      this.fxLayer.querySelectorAll('.turn-banner').forEach((n) => n.remove());
      const el = document.createElement('div');
      el.className = `turn-banner tone-${tone}`;
      el.innerHTML = `
        <div class="turn-banner-title">${title}</div>
        ${subtitle ? `<div class="turn-banner-sub">${subtitle}</div>` : ''}
      `;
      this.fxLayer.appendChild(el);
      setTimeout(() => {
        el.classList.add('exit');
        setTimeout(() => el.remove(), 300);
      }, 920);
    }

    // ==================== ORDER / COUNTER CARD REVEAL ====================
    async playCardReveal(card, owner = 'player', target = null) {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      const el = document.createElement('div');
      el.className = `cast-reveal owner-${owner}`;
      const clsName = SHF.UNIT_CLASSES && SHF.UNIT_CLASSES[card.unitClass] ? SHF.UNIT_CLASSES[card.unitClass].name : '';
      const artHtml = typeof SHF.renderArtSVG === 'function' ? SHF.renderArtSVG(card.artId, card.faction) : '';
      el.innerHTML = `
        <div class="cast-reveal-art">${artHtml}</div>
        <div class="cast-reveal-info">
          <div class="cast-reveal-tag">${owner === 'enemy' ? '敌方施放' : '施放'} · ${clsName}</div>
          <div class="cast-reveal-name">${card.name}</div>
          <div class="cast-reveal-desc">${card.desc}</div>
        </div>
      `;
      this.fxLayer.appendChild(el);

      const targetEl = findTargetEl(target);
      if (targetEl) {
        const tc = getElCenter(targetEl);
        if (tc) {
          const startX = this._vw * 0.35;
          const startY = owner === 'enemy' ? this._vh * 0.25 : this._vh * 0.72;
          const projKind = target && target.type === 'hq' ? 'siege' : 'order';
          await this._spawnCanvasProjectile(startX, startY, tc.x, tc.y, projKind);
          this._spawnImpactRing(tc.x, tc.y, 'order');
          this._spawnParticleBurst({
            x: tc.x,
            y: tc.y,
            count: 14,
            colors: projKind === 'siege' ? ['#ff5a3c', '#ffca45', '#ffffff'] : ['#8cd0ff', '#e4c173', '#ffffff'],
            minSpeed: 70,
            maxSpeed: 185,
            minSize: 3,
            maxSize: 7,
            duration: this._ms(420),
            shape: 'spark'
          });
        }
      }

      await wait(this._ms(520));
      el.classList.add('fade-out');
      setTimeout(() => el.remove(), this._ms(260));
    }

    // ==================== COMBAT CHOREOGRAPHY HELPERS ====================
    _playImpactSfx(kind, isHeavy = false, isLethal = false) {
      if (SHF.sound && typeof SHF.sound.playImpactHit === 'function') {
        SHF.sound.playImpactHit(kind, isHeavy, isLethal);
      }
    }

    _applyTargetRecoil(el, nx, ny, px = 12, isHq = false) {
      if (!el) return;
      el.classList.add('shake-hit');
      if (isHq) el.classList.add('hq-hit-flash');

      const rx = (nx * px).toFixed(1);
      const ry = (ny * px).toFixed(1);
      el.style.transition = `transform ${this._ms(72)}ms cubic-bezier(0.18, 0.9, 0.3, 1)`;
      el.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(0.96)`;

      setTimeout(() => {
        if (!el.isConnected) return;
        el.style.transition = `transform ${this._ms(115)}ms cubic-bezier(0.22, 1.25, 0.36, 1)`;
        el.style.transform = '';
      }, this._ms(78));
    }

    _spawnCombatTag(x, y, text, tone = 'gold') {
      if (typeof document === 'undefined' || !text) return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      const palette = {
        gold: { bg: 'rgba(28, 22, 10, 0.9)', border: '#ffca45', color: '#fff3c4' },
        violet: { bg: 'rgba(26, 14, 42, 0.92)', border: '#c275ff', color: '#f3d9ff' },
        cyan: { bg: 'rgba(10, 32, 32, 0.9)', border: '#62f0cc', color: '#d8fff5' },
        crimson: { bg: 'rgba(38, 12, 14, 0.92)', border: '#ff5a3c', color: '#ffd9d0' },
        lethal: { bg: 'linear-gradient(90deg, rgba(110,18,36,0.95), rgba(145,84,12,0.95))', border: '#ffca45', color: '#fff8d6' }
      }[tone] || { bg: 'rgba(20, 22, 30, 0.9)', border: '#ffca45', color: '#fff3c4' };

      const sx = clamp(x, 76, Math.max(76, this._vw - 76));
      const sy = clamp(y, 44, Math.max(44, this._vh - 44));

      const tag = document.createElement('div');
      tag.className = `fx-combat-tag tone-${tone}`;
      tag.textContent = text;
      tag.style.cssText =
        `position:fixed;left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;z-index:142;pointer-events:none;` +
        `padding:3px 10px;border-radius:999px;border:1px solid ${palette.border};` +
        `background:${palette.bg};color:${palette.color};font-size:12px;font-weight:800;` +
        `letter-spacing:0.6px;white-space:nowrap;` +
        `transform:translate3d(-50%,-40%,0) scale(0.84);opacity:0;` +
        `transition:transform ${this._ms(180)}ms cubic-bezier(0.18,1.25,0.34,1), opacity ${this._ms(180)}ms ease;`;
      this.fxLayer.appendChild(tag);

      RAF(() => {
        if (!tag.isConnected) return;
        tag.style.opacity = '1';
        tag.style.transform = 'translate3d(-50%, -100%, 0) scale(1)';
      });

      setTimeout(() => {
        if (!tag.isConnected) return;
        tag.style.opacity = '0';
        tag.style.transform = 'translate3d(-50%, -145%, 0) scale(0.95)';
        setTimeout(() => tag.remove(), this._ms(190));
      }, this._ms(680));
    }

    async _triggerLethalFinisher(tc) {
      const minDim = Math.min(this._vw, this._vh);
      this._spawnGodRays(tc.x, tc.y, {
        count: 14,
        radius: minDim * 0.56,
        duration: this._ms(720),
        colors: ['#ff4d6d', '#ffca45', '#fff2b2'],
        rotSpeed: 0.65,
        maxAlpha: 0.5
      });
      this._spawnFlash(tc.x, tc.y, minDim * 0.34, '#ff4d6d', this._ms(360), 0.9);
      this._spawnShockwave(null, tc.x, tc.y, 'mythic', minDim * 0.44, this._ms(520), false);
      this._spawnShockwave(null, tc.x, tc.y, 'mythic-prism', minDim * 0.58, this._ms(600), true);
      this._spawnParticleBurst({
        x: tc.x,
        y: tc.y,
        count: 40,
        colors: ['#ff4d6d', '#ffca45', '#fff4c2', '#ff8547', '#ffffff'],
        minSpeed: 135,
        maxSpeed: 360,
        minSize: 4.5,
        maxSize: 11,
        duration: this._ms(640),
        shape: 'mixed'
      });
      this._triggerScreenShake('heavy', this._ms(340));
      this._spawnCombatTag(tc.x, tc.y - 34, '⚔ 绝杀一击!', 'lethal');
      await wait(this._ms(110));
    }

    // ==================== CHOREOGRAPHED ATTACK ANIMATION ====================
    async playAttackSequence(attacker, target, preview) {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      const atkEl = document.querySelector(`.unit-tile[data-unit-uid="${attacker.uid}"]`);
      const tgtEl = findTargetEl(target);
      if (!atkEl || !tgtEl) {
        await wait(this._ms(140));
        return;
      }

      const ac = getElCenter(atkEl);
      const tc = getElCenter(tgtEl);
      if (!ac || !tc) {
        await wait(this._ms(140));
        return;
      }

      const dx = tc.x - ac.x;
      const dy = tc.y - ac.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const attackAngle = Math.atan2(dy, dx);
      const deal = (preview && Number(preview.deal)) || Number(attacker.atk) || 0;
      const isHq = Boolean(target && target.type === 'hq');
      const isLethal = Boolean(isHq && preview && preview.isLethal);
      const isHeavyHit = deal >= 4 || isLethal;

      atkEl.classList.add('anim-attacking');

      try {
        // Step 0 — Target Lock-On Reticle
        const reticleColor =
          preview && preview.ambushFirst
            ? '#c275ff'
            : isLethal || attacker.unitClass === 'titan'
            ? '#ff4d6d'
            : attacker.unitClass === 'artillery'
            ? '#ff8e42'
            : attacker.unitClass === 'aerial'
            ? '#62f0cc'
            : '#ffca45';
        this._spawnTargetReticle(tc.x, tc.y, reticleColor, this._ms(220));

        // Branch A — Ambush Pre-Emptive Counter
        if (preview && preview.ambushFirst && target.type === 'unit') {
          atkEl.style.transition = `transform ${this._ms(95)}ms ease-out`;
          atkEl.style.transform = `translate3d(${(dx * 0.16).toFixed(1)}px, ${(dy * 0.16).toFixed(1)}px, 0) scale(1.04)`;
          await wait(this._ms(80));

          this.pushCallout('⚡ 伏击先手触发！', '防守方抢先造成伤害，若击杀攻击者则自身无伤', 'carcosa');
          tgtEl.classList.add('anim-attacking');
          tgtEl.style.transition = `transform ${this._ms(125)}ms cubic-bezier(0.2, 0.85, 0.25, 1)`;
          tgtEl.style.transform = `translate3d(${(-dx * 0.34).toFixed(1)}px, ${(-dy * 0.34).toFixed(1)}px, 0) scale(1.1)`;
          await wait(this._ms(130));

          this._spawnCanvasSlash(ac.x, ac.y, { style: 'ambush', angle: attackAngle + Math.PI });
          this._spawnImpactRing(ac.x, ac.y, 'ambush');
          this._spawnFlash(ac.x, ac.y, 74, '#c275ff', this._ms(220), 0.65);
          this._spawnParticleBurst({
            x: ac.x,
            y: ac.y,
            count: 18,
            colors: ['#c275ff', '#ffe285', '#ffffff'],
            minSpeed: 95,
            maxSpeed: 230,
            duration: this._ms(360),
            shape: 'spark'
          });
          this._spawnCombatTag(ac.x, ac.y - 26, '⚡ 伏击先手!', 'violet');
          this._playImpactSfx('ambush', false, false);
          this._applyTargetRecoil(atkEl, -nx, -ny, 11, false);

          tgtEl.style.transition = `transform ${this._ms(165)}ms ease-out`;
          tgtEl.style.transform = '';
          await wait(this._ms(185));
          tgtEl.classList.remove('anim-attacking');

          if (preview.attackerDies) {
            await wait(this._ms(120));
            return;
          }
        }

        // Branch B — Artillery (Parabolic Mortar Comet + Heavy Detonation)
        if (attacker.unitClass === 'artillery') {
          atkEl.style.transition = `transform ${this._ms(95)}ms ease-out`;
          atkEl.style.transform = `translate3d(${(-dx * 0.08).toFixed(1)}px, ${(-dy * 0.08).toFixed(1)}px, 0) scale(1.06)`;
          this._spawnFlash(ac.x, ac.y, 54, '#ff9c40', this._ms(170), 0.6);
          this._spawnParticleBurst({
            x: ac.x + nx * 16,
            y: ac.y + ny * 16,
            count: 8,
            colors: ['#ff8e42', '#ffca45', '#ffffff'],
            minSpeed: 75,
            maxSpeed: 165,
            minSize: 2.5,
            maxSize: 5.5,
            duration: this._ms(240),
            shape: 'spark'
          });

          await this._spawnCanvasProjectile(ac.x, ac.y, tc.x, tc.y, isHq ? 'siege' : 'artillery');

          this._spawnFlash(tc.x, tc.y, 108, '#ff7b38', this._ms(290), 0.78);
          this._spawnShockwave(null, tc.x, tc.y, 'gold', 148, this._ms(360), false);
          this._spawnShockwave(null, tc.x, tc.y, 'mythic', 192, this._ms(420), true);
          this._spawnParticleBurst({
            x: tc.x,
            y: tc.y,
            count: 24,
            colors: ['#ff8e42', '#ffca45', '#ff5a3c', '#ffffff'],
            minSpeed: 110,
            maxSpeed: 280,
            duration: this._ms(420),
            shape: 'spark'
          });
          this._applyTargetRecoil(tgtEl, nx, ny, isHeavyHit ? 14 : 10, isHq);
          this._triggerScreenShake(deal >= 4 || isHq ? 'heavy' : 'medium', this._ms(240));
          this._playImpactSfx('artillery', isHeavyHit, isLethal);

          if (isLethal) {
            await this._triggerLethalFinisher(tc);
          } else if (preview && preview.noRetaliation) {
            this._spawnCombatTag(tc.x, tc.y - 28, '✨ 无伤炮击', 'gold');
          } else if (deal >= 4) {
            this._spawnCombatTag(tc.x, tc.y - 28, '💥 重击!', 'crimson');
          }

          atkEl.style.transition = `transform ${this._ms(140)}ms ease-out`;
          atkEl.style.transform = '';
          await wait(this._ms(140));
        } else if (attacker.unitClass === 'aerial') {
          // Branch C — Aerial (Banking Ascent + Curved Dive + X-Cross Wind Slash)
          const tilt = dx >= 0 ? -7 : 7;
          atkEl.style.transition = `transform ${this._ms(90)}ms ease-out`;
          atkEl.style.transform = `translate3d(0, -10px, 0) scale(1.1) rotate(${tilt}deg)`;
          await wait(this._ms(80));

          atkEl.style.transition = `transform ${this._ms(165)}ms cubic-bezier(0.18, 0.88, 0.28, 1)`;
          atkEl.style.transform = `translate3d(${(dx * 0.44).toFixed(1)}px, ${(dy * 0.44).toFixed(1)}px, 0) scale(1.12) rotate(${-tilt * 0.7}deg)`;
          await this._spawnCanvasProjectile(ac.x, ac.y, tc.x, tc.y, 'aerial');

          this._spawnCanvasSlash(tc.x, tc.y, { style: 'cross', angle: attackAngle });
          this._spawnImpactRing(tc.x, tc.y, 'aerial');
          this._spawnFlash(tc.x, tc.y, 82, '#62f0cc', this._ms(220), 0.62);
          this._spawnParticleBurst({
            x: tc.x,
            y: tc.y,
            count: 18,
            colors: ['#62f0cc', '#9ce8ff', '#ffffff'],
            minSpeed: 95,
            maxSpeed: 245,
            duration: this._ms(360),
            shape: 'spark'
          });
          this._applyTargetRecoil(tgtEl, nx, ny, isHeavyHit ? 12 : 9, isHq);
          this._playImpactSfx('aerial', isHeavyHit, isLethal);

          if (isLethal) {
            await this._triggerLethalFinisher(tc);
          } else if (preview && preview.noRetaliation) {
            this._spawnCombatTag(tc.x, tc.y - 28, '✨ 制空无伤', 'cyan');
          }

          atkEl.style.transition = `transform ${this._ms(170)}ms ease-out`;
          atkEl.style.transform = '';
          await wait(this._ms(150));
        } else if (attacker.unitClass === 'titan') {
          // Branch D — Titan (Colossal Leap Slam + Hit-Stop + Heavy Cleave)
          atkEl.style.transition = `transform ${this._ms(135)}ms cubic-bezier(0.22, 0.85, 0.3, 1)`;
          atkEl.style.transform = `translate3d(${(dx * 0.12).toFixed(1)}px, ${(dy * 0.12 - 20).toFixed(1)}px, 0) scale(1.24)`;
          await wait(this._ms(135));
          await wait(this._ms(75)); // Apex hang

          atkEl.style.transition = `transform ${this._ms(90)}ms cubic-bezier(0.45, 0, 0.85, 0.35)`;
          atkEl.style.transform = `translate3d(${(dx * 0.62).toFixed(1)}px, ${(dy * 0.62).toFixed(1)}px, 0) scale(1.06)`;
          await wait(this._ms(90));

          this._spawnCanvasSlash(tc.x, tc.y, { style: 'heavy', angle: attackAngle });
          this._spawnFlash(tc.x, tc.y, 126, '#ff5a3c', this._ms(310), 0.85);
          this._spawnShockwave(null, tc.x, tc.y, 'gold', 142, this._ms(380), false);
          this._spawnShockwave(null, tc.x, tc.y, 'mythic', 188, this._ms(440), true);
          this._spawnParticleBurst({
            x: tc.x,
            y: tc.y,
            count: 28,
            colors: ['#ff5a3c', '#ffca45', '#fff2b2', '#ffffff'],
            minSpeed: 120,
            maxSpeed: 310,
            minSize: 4,
            maxSize: 9,
            duration: this._ms(430),
            shape: 'mixed'
          });
          this._applyTargetRecoil(tgtEl, nx, ny, 16, isHq);
          this._triggerScreenShake('heavy', this._ms(280));
          this._playImpactSfx('titan', true, isLethal);

          if (!isLethal) {
            this._spawnCombatTag(tc.x, tc.y - 30, '💥 重击!', 'crimson');
          }
          await wait(this._ms(80)); // Hit-stop

          if (isLethal) {
            await this._triggerLethalFinisher(tc);
          }

          if (preview && !preview.noRetaliation && preview.take > 0) {
            this._spawnCanvasSlash(ac.x, ac.y, { style: 'counter', angle: attackAngle });
            this._spawnImpactRing(ac.x, ac.y, 'melee');
            this._spawnParticleBurst({
              x: ac.x,
              y: ac.y,
              count: 10,
              colors: ['#ffca45', '#ffffff'],
              minSpeed: 80,
              maxSpeed: 180,
              duration: this._ms(280),
              shape: 'spark'
            });
          }

          atkEl.style.transition = `transform ${this._ms(190)}ms ease-out`;
          atkEl.style.transform = '';
          await wait(this._ms(165));
        } else {
          // Branch E — Beast (Tactile Pullback Crouch + Blazing Feral Claw Rush)
          atkEl.style.transition = `transform ${this._ms(85)}ms ease-out`;
          atkEl.style.transform = `translate3d(${(-dx * 0.08).toFixed(1)}px, ${(-dy * 0.08).toFixed(1)}px, 0) scale(0.95)`;
          await wait(this._ms(85));

          atkEl.style.transition = `transform ${this._ms(115)}ms cubic-bezier(0.2, 0.92, 0.28, 1)`;
          atkEl.style.transform = `translate3d(${(dx * 0.56).toFixed(1)}px, ${(dy * 0.56).toFixed(1)}px, 0) scale(1.13)`;
          await wait(this._ms(115));

          this._spawnCanvasSlash(tc.x, tc.y, { style: 'claw', angle: attackAngle });
          this._spawnImpactRing(tc.x, tc.y, 'melee');
          this._spawnFlash(tc.x, tc.y, 82, '#ff7854', this._ms(220), 0.68);
          this._spawnParticleBurst({
            x: tc.x,
            y: tc.y,
            count: 18,
            colors: ['#ff7854', '#ffca45', '#ffffff'],
            minSpeed: 100,
            maxSpeed: 245,
            duration: this._ms(360),
            shape: 'spark'
          });
          this._applyTargetRecoil(tgtEl, nx, ny, isHeavyHit ? 13 : 9, isHq);
          if (isHeavyHit) {
            this._triggerScreenShake('medium', this._ms(200));
          }
          this._playImpactSfx('beast', deal >= 4, isLethal);

          if (deal >= 4 && !isLethal) {
            this._spawnCombatTag(tc.x, tc.y - 26, '💥 重击!', 'gold');
          }
          await wait(this._ms(60)); // Hit-stop

          if (isLethal) {
            await this._triggerLethalFinisher(tc);
          }

          if (preview && !preview.noRetaliation && preview.take > 0) {
            this._spawnCanvasSlash(ac.x, ac.y, { style: 'counter', angle: attackAngle });
            this._spawnImpactRing(ac.x, ac.y, 'melee');
            this._spawnParticleBurst({
              x: ac.x,
              y: ac.y,
              count: 10,
              colors: ['#ffca45', '#fff2b2', '#ffffff'],
              minSpeed: 80,
              maxSpeed: 175,
              duration: this._ms(260),
              shape: 'spark'
            });
          }

          atkEl.style.transition = `transform ${this._ms(165)}ms ease-out`;
          atkEl.style.transform = '';
          await wait(this._ms(145));
        }
      } finally {
        atkEl.classList.remove('anim-attacking', 'shake-hit');
        atkEl.style.transition = '';
        atkEl.style.transform = '';
        tgtEl.classList.remove('anim-attacking', 'shake-hit', 'hq-hit-flash');
        tgtEl.style.transition = '';
        tgtEl.style.transform = '';
      }
    }

    _spawnProjectile(x1, y1, x2, y2, kind) {
      return this._spawnCanvasProjectile(x1, y1, x2, y2, kind);
    }

    _spawnImpactRing(x, y, kind = 'melee') {
      const variant = kind === 'ambush' ? 'epic' : kind === 'aerial' ? 'mythic-prism' : kind === 'order' ? 'rare' : 'gold';
      this._spawnShockwave(null, x, y, variant, kind === 'artillery' ? 140 : 108, this._ms(360), false);
    }

    _spawnSlash(x, y, color = '#ff7854') {
      this._spawnCanvasSlash(x, y, { style: 'heavy', color });
    }

    // ==================== TACTILE DEPLOY SLAM & FRONTLINE ADVANCE RUSH ====================
    playDeployImpact(unitUid, faction = 'kunlun', rarity = 'common') {
      if (typeof document === 'undefined' || !unitUid) return;
      if (!this.ctx) this.mount();

      const el = document.querySelector(`.unit-tile[data-unit-uid="${unitUid}"]`);
      if (!el) return;

      el.classList.remove('unit-just-deployed');
      void el.offsetWidth;
      el.classList.add('unit-just-deployed');
      setTimeout(() => {
        if (el.isConnected) el.classList.remove('unit-just-deployed');
      }, 380);

      if (!this.ctx) return;
      const center = getElCenter(el);
      if (!center) return;

      const pal = FACTION_SHATTER_PALETTE[faction] || FACTION_SHATTER_PALETTE.default;
      const factionData = SHF.FACTIONS && SHF.FACTIONS[faction];
      const primary = (factionData && factionData.color) || pal.primary;
      const feetY = center.rect.bottom - 8;
      const variant = rarity === 'mythic' ? 'mythic' : rarity === 'legendary' ? 'legendary' : 'gold';

      this._spawnShockwave(null, center.x, feetY, variant, Math.max(72, center.rect.width * 0.95), 340, false);
      if (variant === 'gold' && this._shockwaves.length > 0) {
        const ring = this._shockwaves[this._shockwaves.length - 1];
        ring.color = primary;
        ring.secondaryColor = pal.accent;
      }

      this._spawnParticleBurst({
        x: center.x,
        y: feetY,
        count: 10,
        colors: [primary, pal.accent, '#fff2d0'],
        minSpeed: 50,
        maxSpeed: 145,
        minSize: 2.5,
        maxSize: 5.5,
        duration: 360,
        shape: 'spark',
        gravity: 75,
        drag: 0.9
      });
    }

    playAdvanceRush(unitUid, owner = 'player') {
      if (typeof document === 'undefined' || !unitUid) return;
      if (!this.ctx) this.mount();

      const el = document.querySelector(`.unit-tile[data-unit-uid="${unitUid}"]`);
      if (!el) return;

      el.classList.remove('unit-just-advanced');
      void el.offsetWidth;
      el.classList.add('unit-just-advanced');
      setTimeout(() => {
        if (el.isConnected) el.classList.remove('unit-just-advanced');
      }, 360);

      if (!this.ctx) return;
      const center = getElCenter(el);
      if (!center) return;

      const isEnemy = owner === 'enemy';
      const primary = isEnemy ? '#ff5a3c' : '#62f0cc';
      const accent = isEnemy ? '#ff9c7a' : '#b8fff0';

      this._spawnFlash(center.x, center.y, 48, primary, 220, 0.44);
      this._spawnCanvasSlash(center.x, center.y, {
        style: 'chevron',
        angle: isEnemy ? Math.PI : 0,
        color: primary,
        secondaryColor: accent,
        duration: 260
      });

      this._spawnParticleBurst({
        x: center.x,
        y: isEnemy ? center.rect.top + 8 : center.rect.bottom - 8,
        count: 12,
        colors: [primary, accent, '#ffffff'],
        minSpeed: 65,
        maxSpeed: 165,
        minSize: 2.5,
        maxSize: 5,
        duration: 340,
        shape: 'spark',
        gravity: isEnemy ? -85 : 85,
        drag: 0.91
      });
    }

    // ==================== SCREEN SHAKE (#stage ONLY — ZERO #ambient-canvas REPAINT) ====================
    _triggerScreenShake(intensity = 'medium', duration = 260) {
      if (typeof document === 'undefined') return;
      const stageEl = document.getElementById('stage');
      if (!stageEl) return;

      if (this._shakeRaf) {
        CAF(this._shakeRaf);
        this._shakeRaf = null;
      }
      if (this._shakeTimer) {
        clearTimeout(this._shakeTimer);
        this._shakeTimer = null;
      }

      const maxAmp = intensity === 'heavy' ? 11 : intensity === 'medium' ? 6.5 : 3.5;
      const start = NOW();

      const step = (now) => {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / duration);
        if (progress >= 1) {
          stageEl.style.transform = '';
          this._shakeRaf = null;
          return;
        }
        const decay = (1 - progress) * (1 - progress);
        const angle = elapsed * 0.085;
        const dx = Math.sin(angle * 1.7) * maxAmp * decay;
        const dy = Math.cos(angle * 2.3) * maxAmp * 0.72 * decay;
        stageEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        this._shakeRaf = RAF(step);
      };

      this._shakeRaf = RAF(step);
      this._shakeTimer = setTimeout(() => {
        if (this._shakeRaf) {
          CAF(this._shakeRaf);
          this._shakeRaf = null;
        }
        stageEl.style.transform = '';
        this._shakeTimer = null;
      }, duration + 40);
    }

    // ==================== DEATH SHATTER (18 INK & FACTION SHARDS + RING) ====================
    playDeathShatter(selector, faction = 'kunlun') {
      if (typeof document === 'undefined') return;
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
      const center = getElCenter(el);
      if (!center) return;

      const pal = FACTION_SHATTER_PALETTE[faction] || FACTION_SHATTER_PALETTE.default;
      const factionData = SHF.FACTIONS && SHF.FACTIONS[faction];
      const primary = (factionData && factionData.color) || pal.primary;

      this._spawnFlash(center.x, center.y, 58, primary, 260, 0.52);
      this._spawnShockwave(null, center.x, center.y, 'gold', Math.max(88, center.rect.width * 1.25), 380, false);
      // Override last pushed shockwave color with exact faction hue
      if (this._shockwaves.length > 0) {
        const ring = this._shockwaves[this._shockwaves.length - 1];
        ring.color = primary;
        ring.secondaryColor = pal.accent;
      }

      // 18 glowing ink-and-faction-colored ember shards
      this._spawnParticleBurst({
        x: center.x,
        y: center.y,
        count: 18,
        colors: [primary, pal.accent, pal.glow],
        inkColor: pal.ink,
        minSpeed: 85,
        maxSpeed: 245,
        minSize: 5,
        maxSize: 10.5,
        duration: 540,
        shape: 'debris',
        gravity: 220,
        drag: 0.93
      });

      // Crisp accompanying ember sparks
      this._spawnParticleBurst({
        x: center.x,
        y: center.y,
        count: 10,
        colors: [pal.accent, pal.glow, '#ffffff'],
        minSpeed: 120,
        maxSpeed: 280,
        minSize: 2.5,
        maxSize: 5.5,
        duration: 420,
        shape: 'spark',
        gravity: 80,
        drag: 0.92
      });
    }

    // ==================== MYTHIC / LEGENDARY GRAND ENTRANCE ====================
    async playGrandEntrance(card, side = 'player') {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      const safeCard = card || {};
      const rarity = safeCard.rarity === 'mythic' ? 'mythic' : 'legendary';
      const isMythic = rarity === 'mythic';
      const totalMs = isMythic ? 1050 : 800;
      const fadeOutAt = isMythic ? 820 : 590;

      if (SHF.sound && typeof SHF.sound.playGrandEntrance === 'function') {
        SHF.sound.playGrandEntrance(rarity);
      }

      const factionName = (SHF.FACTIONS && SHF.FACTIONS[safeCard.faction] && SHF.FACTIONS[safeCard.faction].name) || '';
      const clsName = (SHF.UNIT_CLASSES && SHF.UNIT_CLASSES[safeCard.unitClass] && SHF.UNIT_CLASSES[safeCard.unitClass].name) || '';
      const sideLabel = side === 'enemy' ? '敌阵威压降临' : '契约召唤显圣';
      const subtitle = safeCard.subtitle || [factionName, clsName, sideLabel].filter(Boolean).join(' · ');
      const titleText = isMythic ? '✦ 至高神话降临 ✦' : '✦ 传奇现世 ✦';
      const artHtml =
        typeof SHF.renderArtSVG === 'function'
          ? SHF.renderArtSVG(safeCard.artId || 'pangu', safeCard.faction || 'kunlun', rarity)
          : '';

      const overlay = document.createElement('div');
      overlay.className = `grand-cutin rarity-${rarity} side-${side}`;
      overlay.innerHTML = `
        <div class="cutin-vignette"></div>
        <div class="cutin-showcase">
          <div class="cutin-crest">${isMythic ? 'APEX MYTHIC' : 'LEGENDARY'}</div>
          <div class="cutin-card-frame faction-${safeCard.faction || 'kunlun'}">
            ${artHtml}
          </div>
          <div class="cutin-banner">
            <div class="cutin-title">${titleText}</div>
            <div class="cutin-card-name">${safeCard.name || '太古尊神'}</div>
            <div class="cutin-subtitle">${subtitle}</div>
          </div>
        </div>
      `;
      this.fxLayer.appendChild(overlay);

      RAF(() => {
        if (overlay.isConnected) overlay.classList.add('is-active');
      });

      const cx = this._vw * 0.5;
      const cy = this._vh * 0.5;
      const minDim = Math.min(this._vw, this._vh);

      // Canvas-driven god-rays, flash, shockwaves & particle bursts (zero DOM particles!)
      setTimeout(() => {
        if (!overlay.isConnected) return;
        this._spawnFlash(cx, cy, minDim * (isMythic ? 0.58 : 0.44), isMythic ? '#ff4d6d' : '#ffca45', 420, isMythic ? 0.72 : 0.55);
        this._spawnGodRays(cx, cy, {
          count: isMythic ? 16 : 12,
          radius: minDim * (isMythic ? 0.72 : 0.56),
          duration: isMythic ? 820 : 620,
          colors: isMythic ? ['#ff4d6d', '#ffca45', '#62f0cc'] : ['#ffca45', '#ffe885'],
          rotSpeed: isMythic ? 0.65 : 0.42,
          maxAlpha: isMythic ? 0.42 : 0.34
        });

        this._spawnShockwave(null, cx, cy, rarity, minDim * (isMythic ? 0.82 : 0.62), isMythic ? 640 : 480, false);
        setTimeout(() => {
          if (overlay.isConnected) {
            this._spawnShockwave(
              null,
              cx,
              cy,
              isMythic ? 'mythic-prism' : 'gold',
              minDim * (isMythic ? 1.02 : 0.78),
              isMythic ? 700 : 520,
              true
            );
          }
        }, 105);

        this._spawnParticleBurst({
          x: cx,
          y: cy,
          count: isMythic ? 54 : 36,
          colors: isMythic
            ? ['#ff4d6d', '#ffca45', '#fff4c2', '#62f0cc', '#c275ff', '#ff7b54']
            : ['#ffca45', '#ffe885', '#fff7d6', '#ff9838'],
          minSpeed: isMythic ? 190 : 145,
          maxSpeed: isMythic ? 490 : 370,
          minSize: isMythic ? 6 : 5,
          maxSize: isMythic ? 14 : 11,
          duration: isMythic ? 780 : 600,
          shape: 'mixed',
          swirl: isMythic ? 120 : 0
        });

        this._triggerScreenShake(isMythic ? 'heavy' : 'medium', isMythic ? 340 : 240);
      }, 55);

      await wait(fadeOutAt);
      if (overlay.isConnected) overlay.classList.add('fade-out');
      await wait(totalMs - fadeOutAt);
      overlay.remove();
    }

    // ==================== NON-BLOCKING MYTHIC TRIGGER CELEBRATION ====================
    playMythicTrigger(card, subtitle = '') {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      const boardEl = document.getElementById('board-area') || document.getElementById('stage');
      const center = getElCenter(boardEl) || { x: this._vw * 0.5, y: this._vh * 0.48 };
      const minDim = Math.min(this._vw, this._vh);

      this._spawnFlash(center.x, center.y, minDim * 0.38, '#ff4d6d', 480, 0.58);
      this._spawnGodRays(center.x, center.y, {
        count: 10,
        radius: minDim * 0.42,
        duration: 620,
        colors: ['#ff4d6d', '#ffca45', '#62f0cc'],
        rotSpeed: 0.55,
        maxAlpha: 0.3
      });
      this._spawnShockwave(null, center.x, center.y, 'mythic', minDim * 0.62, 560, false);
      this._spawnShockwave(null, center.x, center.y, 'mythic-prism', minDim * 0.78, 640, true);

      this._spawnParticleBurst({
        x: center.x,
        y: center.y,
        count: 26,
        colors: ['#ff4d6d', '#ffca45', '#fff2b2', '#ff85a1', '#62f0cc'],
        minSpeed: 105,
        maxSpeed: 270,
        minSize: 5,
        maxSize: 11.5,
        duration: 780,
        shape: 'star',
        gravity: -65,
        drag: 0.94
      });

      const safeCard = card || {};
      const title = `✦ ${safeCard.name || '至高神话'} · 神威共鸣`;
      const detail = subtitle || safeCard.desc || '至高神话之力震荡山海战场！';
      this.pushCallout(title, detail, 'mythic');
    }

    // ==================== 4-BEAT CANVAS GACHA SUMMON CEREMONY ====================
    async playGachaMeteor(maxRarity = 'rare') {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      // Cleanly abort any prior active ceremony
      if (this._ceremony && typeof this._ceremony.finish === 'function') {
        this._ceremony.finish(true);
      }

      const validRarities = ['common', 'rare', 'epic', 'legendary', 'mythic'];
      const rarity = validRarities.includes(maxRarity) ? maxRarity : 'rare';
      const rank = { common: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 }[rarity];
      const totalMs = rank <= 2 ? 2100 : rank <= 4 ? 2400 : 2700;
      const beat4Start = totalMs - 260;

      if (SHF.sound && typeof SHF.sound.playGachaMeteor === 'function') {
        SHF.sound.playGachaMeteor(rarity);
      }

      // Remove any stale ceremony DOM nodes
      this.fxLayer.querySelectorAll('.gacha-ceremony, .gacha-ceremony-bg').forEach((n) => n.remove());
      document.querySelectorAll('.gacha-ceremony-ui').forEach((n) => n.remove());

      // Minimal DOM: translucent dark backdrop + interactive skip button + optional calligraphy overlay
      const bgEl = document.createElement('div');
      bgEl.className = 'gacha-ceremony-bg';
      bgEl.style.cssText =
        'position:fixed;inset:0;z-index:135;pointer-events:auto;' +
        'background:radial-gradient(ellipse at 50% 48%, rgba(12,18,38,0.92) 0%, rgba(4,6,12,0.97) 78%);' +
        'transition:opacity 0.24s ease;';
      this.fxLayer.appendChild(bgEl);

      const uiRoot = document.getElementById('app') || document.body;
      const uiLayer = document.createElement('div');
      uiLayer.className = 'gacha-ceremony-ui';
      uiLayer.style.cssText = 'position:fixed;inset:0;z-index:140;pointer-events:none;';

      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'gacha-skip-btn';
      skipBtn.textContent = '跳过 >>';
      skipBtn.style.cssText =
        'position:fixed;top:18px;right:20px;z-index:120;pointer-events:auto;' +
        'padding:7px 16px;border-radius:999px;' +
        'border:1px solid rgba(235,199,122,0.68);background:rgba(12,16,28,0.82);' +
        'color:#fff3d4;font-size:13px;font-weight:700;letter-spacing:1.2px;cursor:pointer;' +
        'box-shadow:0 4px 16px rgba(0,0,0,0.55);backdrop-filter:blur(6px);';

      const titleEl = document.createElement('div');
      titleEl.className = 'gacha-ceremony-title';
      titleEl.style.cssText =
        'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) scale(0.76);' +
        'font-family:var(--font-display, "Noto Serif SC", serif);' +
        'font-size:clamp(26px, 5.4vw, 46px);font-weight:900;letter-spacing:7px;' +
        'text-align:center;white-space:nowrap;opacity:0;pointer-events:none;' +
        'transition:opacity 0.24s ease, transform 0.28s cubic-bezier(0.16, 1.2, 0.34, 1);';

      if (rank >= 5) {
        titleEl.textContent = '✦ 至 高 神 话 降 临 ✦';
        titleEl.style.background = 'linear-gradient(90deg, #ff7ca0, #fff2a6, #62f0cc)';
        titleEl.style.webkitBackgroundClip = 'text';
        titleEl.style.backgroundClip = 'text';
        titleEl.style.color = 'transparent';
        titleEl.style.filter = 'drop-shadow(0 0 24px rgba(255,92,124,0.95)) drop-shadow(0 0 12px rgba(98,240,204,0.7))';
      } else if (rank === 4) {
        titleEl.textContent = '✦ 耀 金 传 奇 降 临 ✦';
        titleEl.style.color = '#ffe896';
        titleEl.style.textShadow = '0 0 26px rgba(255,202,69,0.95), 0 2px 12px rgba(0,0,0,0.85)';
      }

      uiLayer.appendChild(titleEl);
      uiLayer.appendChild(skipBtn);
      uiRoot.appendChild(uiLayer);

      // Prepare 72 radial warp stars
      const warpStars = [];
      const maxDist = Math.hypot(this._vw, this._vh) * 0.62;
      const starColors = ['#d8eeff', '#8cc9ff', '#ffe8a8', '#ffffff'];
      for (let i = 0; i < 72; i++) {
        warpStars.push({
          angle: (Math.PI * 2 * i) / 72 + (Math.random() - 0.5) * 0.14,
          dist: 36 + Math.random() * maxDist,
          speed: 260 + Math.random() * 440,
          len: 14 + Math.random() * 34,
          size: 1 + Math.random() * 1.8,
          color: starColors[i % starColors.length]
        });
      }

      return new Promise((resolve) => {
        let done = false;

        const finish = (skipped = false) => {
          if (done) return;
          done = true;
          this._ceremony = null;
          if (skipped) {
            this._particles.length = 0;
            this._shockwaves.length = 0;
            this._rays.length = 0;
            this._flashes.length = 0;
          }
          bgEl.remove();
          uiLayer.remove();
          resolve();
        };

        skipBtn.onclick = () => {
          if (SHF.sound && typeof SHF.sound.playUiClick === 'function') {
            SHF.sound.playUiClick();
          }
          finish(true);
        };

        this._ceremony = {
          start: NOW(),
          totalMs,
          beat4Start,
          rank,
          rarity,
          bgEl,
          titleEl,
          warpStars,
          maxDist,
          trail: [],
          emittedMotes: 0,
          bolts: [],
          lastBoltAt: 0,
          impactDone: false,
          epicDone: false,
          legendaryDone: false,
          mythicDone: false,
          dissolveStarted: false,
          finish
        };

        this._ensureLoop();
      });
    }

    _renderCeremony(ctx, now, dt) {
      const c = this._ceremony;
      if (!c) return;

      const elapsed = now - c.start;
      if (elapsed >= c.totalMs) {
        c.finish(false);
        return;
      }

      const vw = this._vw;
      const vh = this._vh;
      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const minDim = Math.min(vw, vh);

      // Compute Beat 4 dissolve fade factor
      let dissolve = 0;
      if (elapsed >= c.beat4Start) {
        dissolve = clamp((elapsed - c.beat4Start) / (c.totalMs - c.beat4Start), 0, 1);
        if (!c.dissolveStarted) {
          c.dissolveStarted = true;
          c.bgEl.style.opacity = '0';
          c.titleEl.style.opacity = '0';
        }
      }
      const masterAlpha = 1 - easeOutCubic(dissolve);

      // Determine current palette stage based on Beat 3 progression
      let primary = '#4ea8ff';
      let accent = '#a6dcff';
      let bronze = '#d4a656';
      let energy = 0.45;

      if (elapsed < 550) {
        // Beat 1: Star Abyss Rift Opens
        energy = 0.35 + 0.4 * (elapsed / 550);
      } else if (elapsed < 1150) {
        // Beat 2: Celestial Comet Diving
        energy = 0.75 + 0.45 * ((elapsed - 550) / 600);
      } else {
        // Beat 3: Rarity Escalation
        energy = 1.15;
        if (c.rank >= 5 && elapsed >= 1780) {
          primary = '#ff4d6d';
          accent = '#62f0cc';
          bronze = '#ffca45';
          energy = 1.65;
        } else if (c.rank >= 4 && elapsed >= 1600) {
          primary = '#ffca45';
          accent = '#fff2b2';
          bronze = '#ffe285';
          energy = 1.4;
        } else if (c.rank >= 3 && elapsed >= 1360) {
          primary = '#c275ff';
          accent = '#f0d4ff';
          bronze = '#c292ff';
          energy = 1.25;
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // --- Starfield streaks ---
      const inward = elapsed < 1150;
      const starWarpMult = elapsed < 550 ? 1.15 : elapsed < 1150 ? 1.55 : 0.75;
      for (let i = 0; i < c.warpStars.length; i++) {
        const s = c.warpStars[i];
        if (inward) {
          s.dist -= s.speed * starWarpMult * dt;
          if (s.dist < 22) s.dist = c.maxDist * (0.78 + Math.random() * 0.22);
        } else {
          s.dist += s.speed * 0.55 * dt;
          if (s.dist > c.maxDist) s.dist = 28 + Math.random() * 60;
        }

        const cos = Math.cos(s.angle);
        const sin = Math.sin(s.angle);
        const x1 = cx + cos * s.dist;
        const y1 = cy + sin * s.dist;
        const streak = s.len * (inward ? starWarpMult : 0.45);
        const x2 = cx + cos * (s.dist + streak);
        const y2 = cy + sin * (s.dist + streak);
        const fadeEdge = clamp(s.dist / 110, 0.12, 1) * masterAlpha * 0.78;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = rgba(elapsed >= 1360 && c.rank >= 3 ? accent : s.color, fadeEdge);
        ctx.lineWidth = s.size;
        ctx.stroke();
      }

      // --- Beat 1-3: 3D-Foreshortened Bronze Astrolabe (青铜山海星盘) ---
      const astroRadius = clamp(minDim * 0.27, 118, 215);
      const tiltY =
        elapsed < 550
          ? lerp(0.42, 0.56, easeOutCubic(elapsed / 550))
          : elapsed < 1150
          ? lerp(0.56, 0.62, (elapsed - 550) / 600)
          : lerp(0.62, 0.76, clamp((elapsed - 1150) / 400, 0, 1));
      const astroScale =
        elapsed < 550
          ? lerp(0.76, 1.0, easeOutCubic(elapsed / 550))
          : elapsed >= 1150 && elapsed < 1300
          ? 1 + 0.08 * Math.sin(((elapsed - 1150) / 150) * Math.PI)
          : 1.0;

      this._drawAstrolabe(
        ctx,
        cx,
        cy,
        astroRadius * astroScale,
        elapsed * 0.001,
        tiltY,
        bronze,
        primary,
        accent,
        energy,
        masterAlpha
      );

      // --- Beat 2 (550ms -> 1150ms): Celestial Comet Arc + Tapered Ribbon + 45 Stardust Motes ---
      if (elapsed >= 550 && elapsed <= 1175) {
        const t = clamp((elapsed - 550) / 600, 0, 1);
        const u = Math.pow(t, 1.28);
        const inv = 1 - u;

        const p0x = vw * 0.92;
        const p0y = vh * 0.06;
        const p1x = vw * 0.74;
        const p1y = vh * 0.12;
        const mx = inv * inv * p0x + 2 * inv * u * p1x + u * u * cx;
        const my = inv * inv * p0y + 2 * inv * u * p1y + u * u * cy;

        c.trail.push({ x: mx, y: my });
        if (c.trail.length > 20) c.trail.shift();

        // Emit up to 45 trailing stardust motes along the comet path
        const targetMotes = Math.floor(t * 45);
        while (c.emittedMotes < targetMotes) {
          c.emittedMotes++;
          const spreadAngle = Math.random() * Math.PI * 2;
          const spd = 18 + Math.random() * 68;
          this._particles.push({
            x: mx + (Math.random() - 0.5) * 10,
            y: my + (Math.random() - 0.5) * 10,
            ox: cx,
            oy: cy,
            vx: Math.cos(spreadAngle) * spd - 35,
            vy: Math.sin(spreadAngle) * spd - 12,
            size: 2.2 + Math.random() * 3.4,
            rot: 0,
            vRot: 0,
            color: c.emittedMotes % 3 === 0 ? '#ffe896' : '#7ee8ff',
            inkColor: '#000',
            shape: 'mote',
            gravity: 16,
            drag: 0.95,
            swirl: 0,
            start: now,
            duration: 420 + Math.random() * 260
          });
        }

        // Draw luminous tapered ribbon tail
        if (c.trail.length > 1) {
          ctx.lineCap = 'round';
          for (let i = 1; i < c.trail.length; i++) {
            const frac = i / c.trail.length;
            const a = c.trail[i - 1];
            const b = c.trail[i];

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = rgba('#4ea8ff', frac * 0.45 * masterAlpha);
            ctx.lineWidth = frac * 22;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = rgba('#ffffff', frac * 0.92 * masterAlpha);
            ctx.lineWidth = frac * 7.5;
            ctx.stroke();
          }
        }

        // Blazing comet head
        const headR = 26 + 16 * u;
        const headGrad = ctx.createRadialGradient(mx, my, 0, mx, my, headR);
        headGrad.addColorStop(0, rgba('#ffffff', masterAlpha));
        headGrad.addColorStop(0.28, rgba('#9ce8ff', 0.88 * masterAlpha));
        headGrad.addColorStop(0.65, rgba('#4ea8ff', 0.32 * masterAlpha));
        headGrad.addColorStop(1, rgba('#4ea8ff', 0));
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(mx, my, headR, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- Beat 3 Triggers & Persistent Stage VFX ---
      // 1150ms: Initial Azure Star-Ring Impact
      if (elapsed >= 1150 && !c.impactDone) {
        c.impactDone = true;
        this._spawnFlash(cx, cy, minDim * 0.42, '#4ea8ff', 360, 0.72);
        this._spawnShockwave(null, cx, cy, 'rare', minDim * 0.54, 480, false);
        this._spawnParticleBurst({
          x: cx,
          y: cy,
          count: 24,
          colors: ['#4ea8ff', '#9ce8ff', '#ffffff'],
          minSpeed: 110,
          maxSpeed: 280,
          minSize: 3.5,
          maxSize: 8,
          duration: 520,
          shape: 'spark'
        });
        this._triggerScreenShake('light', 150);
      }

      // 1360ms: Epic (rank >= 3) — Crackling Violet Lightning Arcs + Violet Shockwave
      if (c.rank >= 3 && elapsed >= 1360) {
        if (!c.epicDone) {
          c.epicDone = true;
          this._spawnFlash(cx, cy, minDim * 0.5, '#c275ff', 420, 0.75);
          this._spawnShockwave(null, cx, cy, 'epic', minDim * 0.68, 520, false);
          this._spawnParticleBurst({
            x: cx,
            y: cy,
            count: 30,
            colors: ['#c275ff', '#f0d4ff', '#8a4fff', '#ffffff'],
            minSpeed: 140,
            maxSpeed: 330,
            minSize: 4.5,
            maxSize: 9.5,
            duration: 560,
            shape: 'mixed'
          });
          this._triggerScreenShake('light', 180);
        }

        // Procedural jagged lightning arcs until Legendary takes over (or end of Beat 3 for Epic)
        const showBolts = c.rank === 3 ? elapsed < c.beat4Start : elapsed < 1610;
        if (showBolts) {
          if (now - c.lastBoltAt > 55 || c.bolts.length === 0) {
            c.lastBoltAt = now;
            c.bolts = [];
            const boltCount = 7;
            for (let b = 0; b < boltCount; b++) {
              const ang = (Math.PI * 2 * b) / boltCount + (Math.random() - 0.5) * 0.45;
              const reach = astroRadius * (1.15 + Math.random() * 0.72);
              const tx = cx + Math.cos(ang) * reach;
              const ty = cy + Math.sin(ang) * reach;
              c.bolts.push(buildLightningPoints(cx, cy, tx, ty, 32, 4));
              if (b % 2 === 0) {
                const branchAng = ang + (Math.random() > 0.5 ? 0.45 : -0.45);
                const midX = cx + Math.cos(ang) * reach * 0.52;
                const midY = cy + Math.sin(ang) * reach * 0.52;
                c.bolts.push(
                  buildLightningPoints(
                    midX,
                    midY,
                    midX + Math.cos(branchAng) * reach * 0.42,
                    midY + Math.sin(branchAng) * reach * 0.42,
                    18,
                    3
                  )
                );
              }
            }
          }

          for (let b = 0; b < c.bolts.length; b++) {
            ctx.strokeStyle = rgba('#c275ff', 0.42 * masterAlpha);
            ctx.lineWidth = 6.5;
            strokePolyline(ctx, c.bolts[b]);

            ctx.strokeStyle = rgba('#f3dcff', 0.92 * masterAlpha);
            ctx.lineWidth = 2.1;
            strokePolyline(ctx, c.bolts[b]);
          }
        }
      }

      // 1600ms: Legendary (rank >= 4) — Blazing Golden Light Pillar + 12 God-Rays + Fountain
      if (c.rank >= 4 && elapsed >= 1600) {
        if (!c.legendaryDone) {
          c.legendaryDone = true;
          this._spawnFlash(cx, cy, minDim * 0.64, '#ffca45', 460, 0.85);
          this._spawnGodRays(cx, cy, {
            count: 12,
            radius: minDim * 0.74,
            duration: c.rank === 4 ? 760 : 480,
            colors: ['#ffca45', '#ffe885', '#ff9838'],
            rotSpeed: 0.48,
            maxAlpha: 0.45
          });
          this._spawnShockwave(null, cx, cy, 'legendary', minDim * 0.82, 540, false);
          this._spawnParticleBurst({
            x: cx,
            y: cy,
            count: 40,
            colors: ['#ffca45', '#ffe885', '#ff942e', '#ffffff'],
            minSpeed: 155,
            maxSpeed: 390,
            minSize: 5,
            maxSize: 11.5,
            duration: 640,
            shape: 'mixed',
            gravity: -95
          });
          this._triggerScreenShake('medium', 220);

          if (c.rank === 4 && c.titleEl) {
            c.titleEl.style.opacity = '1';
            c.titleEl.style.transform = 'translate(-50%,-50%) scale(1)';
          }
        }

        // Render Golden Vertical Light Pillar (transitions to prismatic pillar if Mythic triggers)
        const isMythicActive = c.rank >= 5 && elapsed >= 1780;
        const pillarIntensity = isMythicActive ? 0.52 * masterAlpha : 0.9 * masterAlpha;
        this._drawLightPillar(
          ctx,
          cx,
          vh,
          isMythicActive ? '#ff4d6d' : '#ffca45',
          isMythicActive ? '#62f0cc' : '#fff6d6',
          pillarIntensity,
          now
        );
      }

      // 1780ms (after 180ms golden suspense hold!): Mythic (rank >= 5) Prismatic Supernova
      if (c.rank >= 5 && elapsed >= 1780 && !c.mythicDone) {
        c.mythicDone = true;
        this._spawnFlash(cx, cy, Math.max(vw, vh) * 0.65, '#ff4d6d', 540, 0.92);
        this._spawnFlash(cx, cy, minDim * 0.48, '#62f0cc', 460, 0.68);
        this._spawnGodRays(cx, cy, {
          count: 16,
          radius: Math.max(vw, vh) * 0.68,
          duration: 860,
          colors: ['#ff4d6d', '#ffca45', '#62f0cc', '#c275ff'],
          rotSpeed: 0.72,
          beamSpread: 0.09,
          maxAlpha: 0.5
        });
        this._spawnShockwave(null, cx, cy, 'mythic', minDim * 0.96, 600, false);
        this._spawnShockwave(null, cx, cy, 'mythic-prism', minDim * 1.16, 680, true);

        // Spiraling nebula stardust vortex
        this._spawnParticleBurst({
          x: cx,
          y: cy,
          count: 68,
          colors: ['#ff4d6d', '#ffca45', '#fff8d6', '#62f0cc', '#70b5ff', '#d475ff'],
          minSpeed: 185,
          maxSpeed: 495,
          minSize: 5.5,
          maxSize: 13.5,
          duration: 780,
          shape: 'mixed',
          swirl: 210,
          drag: 0.945
        });

        this._triggerScreenShake('heavy', 320);

        if (c.titleEl) {
          c.titleEl.style.opacity = '1';
          c.titleEl.style.transform = 'translate(-50%,-50%) scale(1.06)';
        }
      }

      // --- Beat 4 (Final 260ms): Radiant Iris Dissolve ---
      if (dissolve > 0) {
        const irisR = lerp(24, Math.hypot(vw, vh) * 0.58, easeOutCubic(dissolve));
        const irisAlpha = (1 - dissolve) * 0.72;
        ctx.beginPath();
        ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(c.rank >= 5 ? '#62f0cc' : c.rank >= 4 ? '#ffca45' : '#8cd0ff', irisAlpha);
        ctx.lineWidth = 14 * (1 - dissolve * 0.7);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawAstrolabe(ctx, cx, cy, radius, timeSec, tiltY, bronzeColor, primaryColor, accentColor, energy, alpha) {
      if (alpha <= 0.01) return;

      // Radial core bloom behind astrolabe
      const coreR = radius * (0.48 + 0.16 * energy);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      coreGrad.addColorStop(0, rgba('#ffffff', clamp(0.65 * energy, 0, 0.95) * alpha));
      coreGrad.addColorStop(0.28, rgba(primaryColor, clamp(0.45 * energy, 0, 0.85) * alpha));
      coreGrad.addColorStop(0.65, rgba(accentColor, 0.16 * alpha));
      coreGrad.addColorStop(1, rgba(primaryColor, 0));
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, tiltY);

      // Outer Bronze Ring + 24 Bagua / Astronomical Ticks
      const outerRot = timeSec * 0.52;
      ctx.save();
      ctx.rotate(outerRot);

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(bronzeColor, 0.78 * alpha);
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(primaryColor, 0.45 * alpha);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24;
        const major = i % 3 === 0;
        const r1 = radius * (major ? 0.83 : 0.88);
        const r2 = radius * 0.99;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(cos * r1, sin * r1);
        ctx.lineTo(cos * r2, sin * r2);
        ctx.strokeStyle = rgba(major ? accentColor : bronzeColor, (major ? 0.9 : 0.48) * alpha);
        ctx.lineWidth = major ? 2.6 : 1.2;
        ctx.stroke();
      }
      ctx.restore();

      // Middle Counter-Rotating Seal Ring + Sacred Interlaced Triangles + 8 Cardinal Nodes
      const midRot = -timeSec * 0.82;
      const midR = radius * 0.74;
      ctx.save();
      ctx.rotate(midRot);

      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, midR, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(bronzeColor, 0.65 * alpha);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);

      // Two interlaced sacred triangles (Shan Hai seal geometry)
      for (let tri = 0; tri < 2; tri++) {
        const offset = tri === 0 ? 0 : Math.PI / 3;
        ctx.beginPath();
        for (let v = 0; v < 3; v++) {
          const va = offset + (Math.PI * 2 * v) / 3;
          const vx = Math.cos(va) * midR * 0.94;
          const vy = Math.sin(va) * midR * 0.94;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.strokeStyle = rgba(tri === 0 ? bronzeColor : accentColor, 0.48 * alpha);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      for (let n = 0; n < 8; n++) {
        const na = (Math.PI * 2 * n) / 8;
        const nx = Math.cos(na) * midR;
        const ny = Math.sin(na) * midR;
        ctx.fillStyle = rgba(accentColor, 0.9 * alpha);
        ctx.beginPath();
        ctx.arc(nx, ny, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Inner Fast-Spinning Seal Ring
      const innerRot = timeSec * 1.45;
      const innerR = radius * 0.46;
      ctx.save();
      ctx.rotate(innerRot);
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(primaryColor, 0.85 * alpha);
      ctx.lineWidth = 2.2;
      ctx.stroke();

      for (let k = 0; k < 4; k++) {
        const ka = (Math.PI * 2 * k) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ka) * innerR * 0.35, Math.sin(ka) * innerR * 0.35);
        ctx.lineTo(Math.cos(ka) * innerR, Math.sin(ka) * innerR);
        ctx.strokeStyle = rgba('#ffffff', 0.65 * alpha);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
    }

    _drawLightPillar(ctx, cx, vh, outerColor, coreColor, intensity, now) {
      if (intensity <= 0.01) return;
      const pulse = 1 + 0.08 * Math.sin(now * 0.025);
      const outerW = 148 * pulse;
      const innerW = 34 * pulse;

      const gradOuter = ctx.createLinearGradient(cx - outerW, 0, cx + outerW, 0);
      gradOuter.addColorStop(0, rgba(outerColor, 0));
      gradOuter.addColorStop(0.5, rgba(outerColor, 0.46 * intensity));
      gradOuter.addColorStop(1, rgba(outerColor, 0));
      ctx.fillStyle = gradOuter;
      ctx.fillRect(cx - outerW, 0, outerW * 2, vh);

      const gradCore = ctx.createLinearGradient(cx - innerW, 0, cx + innerW, 0);
      gradCore.addColorStop(0, rgba(coreColor, 0));
      gradCore.addColorStop(0.5, rgba('#ffffff', 0.85 * intensity));
      gradCore.addColorStop(1, rgba(coreColor, 0));
      ctx.fillStyle = gradCore;
      ctx.fillRect(cx - innerW, 0, innerW * 2, vh);
    }

    // ==================== GACHA CARD FLIP RARITY BURST ====================
    playCardFlipBurst(el, rarity = 'common') {
      if (typeof document === 'undefined') return;
      if (!this.ctx) this.mount();
      if (!this.ctx) return;

      const safeRarity = RARITY_BURST_CONFIG[rarity] ? rarity : 'common';
      const cfg = RARITY_BURST_CONFIG[safeRarity];
      const center = getElCenter(el) || { x: this._vw * 0.5, y: this._vh * 0.5 };
      const mobileScale = this._vw < 600 ? 0.82 : 1;
      const ringSize = Math.round(cfg.ringRadius * 2 * mobileScale);

      this._spawnFlash(
        center.x,
        center.y,
        cfg.ringRadius * 0.85 * mobileScale,
        cfg.colors[0],
        cfg.duration * 0.65,
        safeRarity === 'mythic' ? 0.72 : safeRarity === 'legendary' ? 0.58 : 0.42
      );

      this._spawnShockwave(null, center.x, center.y, safeRarity, ringSize, cfg.duration * 0.78, false);
      if (cfg.rings > 1) {
        setTimeout(() => {
          this._spawnShockwave(
            null,
            center.x,
            center.y,
            safeRarity === 'mythic' ? 'mythic-prism' : 'gold',
            Math.round(ringSize * 1.28),
            cfg.duration * 0.86,
            true
          );
        }, 80);
      }

      if (safeRarity === 'legendary' || safeRarity === 'mythic') {
        this._spawnGodRays(center.x, center.y, {
          count: safeRarity === 'mythic' ? 12 : 8,
          radius: ringSize * 0.88,
          duration: cfg.duration * 0.9,
          colors: safeRarity === 'mythic' ? ['#ff4d6d', '#ffca45', '#62f0cc'] : ['#ffca45', '#ffe885'],
          rotSpeed: 0.5,
          maxAlpha: safeRarity === 'mythic' ? 0.36 : 0.28
        });
      }

      this._spawnParticleBurst({
        x: center.x,
        y: center.y,
        count: cfg.count,
        colors: cfg.colors,
        minSpeed: cfg.minSpeed * mobileScale,
        maxSpeed: cfg.maxSpeed * mobileScale,
        minSize: cfg.minSize,
        maxSize: cfg.maxSize,
        duration: cfg.duration,
        shape: cfg.shape,
        swirl: safeRarity === 'mythic' ? 110 : 0
      });

      if (cfg.shake) {
        this._triggerScreenShake(cfg.shake.intensity, cfg.shake.duration);
      }
    }

    // ==================== UNIFIED DRAG ARROW & GHOST HELPERS ====================
    showDragGhost(html, x, y) {
      if (typeof document === 'undefined') return;
      if (!this.dragGhostWrap) this.mount();
      if (!this.dragGhostWrap) return;
      this.dragGhostWrap.innerHTML = `<div class="drag-ghost-card">${html}</div>`;
      this.moveDragGhost(x, y);
    }

    moveDragGhost(x, y) {
      if (!this.dragGhostWrap || !this.dragGhostWrap.firstElementChild) return;
      this.dragGhostWrap.firstElementChild.style.left = x + 'px';
      this.dragGhostWrap.firstElementChild.style.top = y + 'px';
    }

    drawAimArrow(x1, y1, x2, y2, color = '#ff5b47', label = '') {
      if (typeof document === 'undefined') return;
      if (!this.dragSvg) this.mount();
      if (!this.dragSvg) return;
      const w = this._vw || (typeof window !== 'undefined' ? window.innerWidth : 1280);
      const h = this._vh || (typeof window !== 'undefined' ? window.innerHeight : 720);
      this.dragSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);

      const cx = (x1 + x2) / 2;
      const cy = Math.min(y1, y2) - Math.min(90, Math.hypot(x2 - x1, y2 - y1) * 0.25);

      this.dragSvg.innerHTML = `
        <defs>
          <marker id="aim-head" markerWidth="12" markerHeight="12" refX="7" refY="6" orient="auto">
            <path d="M1,1 L11,6 L1,11 L3.5,6 Z" fill="${color}" />
          </marker>
        </defs>
        <path d="M${x1},${y1} Q${cx},${cy} ${x2},${y2}"
              fill="none" stroke="${color}" stroke-width="4.5" stroke-dasharray="10 6"
              stroke-linecap="round" marker-end="url(#aim-head)"
              style="filter:drop-shadow(0 0 8px ${color})" />
        <circle cx="${x1}" cy="${y1}" r="6" fill="${color}" />
      `;

      if (this.dragGhostWrap) {
        if (label) {
          this.dragGhostWrap.innerHTML = `<div class="drag-aim-pill" style="left:${x2}px;top:${y2 - 36}px;border-color:${color}">${label}</div>`;
        } else {
          this.dragGhostWrap.innerHTML = '';
        }
      }
    }

    clearDragVisuals() {
      if (this.dragSvg) this.dragSvg.innerHTML = '';
      if (this.dragGhostWrap) this.dragGhostWrap.innerHTML = '';
    }

    // ==================== GPU-COMPOSITED MICRO SCREEN SHAKE ====================
    triggerScreenShake(intensity = 'md') {
      if (typeof document === 'undefined') return;
      const el = document.getElementById('stage') || document.getElementById('app');
      if (!el) return;

      const map = {
        sm: { cls: 'shake-sm', ms: 260 },
        light: { cls: 'shake-sm', ms: 260 },
        md: { cls: 'shake-md', ms: 340 },
        medium: { cls: 'shake-md', ms: 340 },
        lg: { cls: 'shake-lg', ms: 420 },
        heavy: { cls: 'shake-lg', ms: 420 }
      };
      const cfg = map[intensity] || map.md;

      if (this._cssShakeTimer) {
        clearTimeout(this._cssShakeTimer);
        this._cssShakeTimer = null;
      }

      el.classList.remove('shake-sm', 'shake-md', 'shake-lg');
      void el.offsetWidth;
      el.classList.add(cfg.cls);

      this._cssShakeTimer = setTimeout(() => {
        el.classList.remove('shake-sm', 'shake-md', 'shake-lg');
        this._cssShakeTimer = null;
      }, cfg.ms);
    }

    // ==================== BALATRO-STYLE FLOATING COMBO STREAK BADGE ====================
    showComboBadge(streak) {
      if (typeof document === 'undefined') return;
      if (!this.fxLayer) this.mount();
      if (!this.fxLayer) return;

      if (this._comboFadeTimer) {
        clearTimeout(this._comboFadeTimer);
        this._comboFadeTimer = null;
      }
      if (this._comboRemoveTimer) {
        clearTimeout(this._comboRemoveTimer);
        this._comboRemoveTimer = null;
      }

      const count = Math.floor(Number(streak) || 0);
      const existing = this.fxLayer.querySelectorAll('.combo-float-badge');
      let badge = existing.length ? existing[0] : null;
      for (let i = 1; i < existing.length; i++) {
        existing[i].remove();
      }

      if (count < 2) {
        if (badge) badge.remove();
        return;
      }

      let label = `⚡ 连击 ×${count}`;
      let tierClass = '';
      if (count === 3) {
        label = `🔥 战术连携 ×3`;
        tierClass = 'tier-mid';
      } else if (count >= 4) {
        label = `✦ 绝杀连击 ×${count}!`;
        tierClass = 'tier-high';
      }

      if (!badge) {
        badge = document.createElement('div');
        this.fxLayer.appendChild(badge);
      }

      badge.className = tierClass ? `combo-float-badge ${tierClass}` : 'combo-float-badge';
      badge.textContent = label;
      void badge.offsetWidth;
      badge.classList.add('is-active');

      this._comboFadeTimer = setTimeout(() => {
        this._comboFadeTimer = null;
        if (!badge.isConnected) return;
        badge.classList.remove('is-active');
        badge.classList.add('is-fading');
        this._comboRemoveTimer = setTimeout(() => {
          this._comboRemoveTimer = null;
          if (badge.isConnected) badge.remove();
        }, 260);
      }, 1300);
    }

    // ==================== BOSS PHASE II AWAKENING CUT-IN ====================
    playBossPhase2CutIn(bossName, phaseTitle, quote, effectText) {
      if (typeof document === 'undefined') return Promise.resolve();
      if (!this.fxLayer) this.mount();
      const host = this.fxLayer || document.getElementById('app') || document.body;
      if (!host) return Promise.resolve();

      if (typeof this._bossCutInFinish === 'function') {
        this._bossCutInFinish(true);
      }

      return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'boss-phase2-cutin';
        overlay.innerHTML = `
          <div class="bp2-vignette"></div>
          <div class="bp2-panel">
            <div class="bp2-kicker">⚠ BOSS PHASE II · 终焉觉醒 ⚠</div>
            <div class="bp2-boss-name">${escapeHtml(bossName || '太古凶煞')}</div>
            <div class="bp2-title">${escapeHtml(phaseTitle || '第二阶段 · 诡域狂暴')}</div>
            ${quote ? `<div class="bp2-quote">“${escapeHtml(quote)}”</div>` : ''}
            ${effectText ? `<div class="bp2-effect">${escapeHtml(effectText)}</div>` : ''}
            <div class="bp2-skip-hint">点击任意处跳过</div>
          </div>
        `;
        host.appendChild(overlay);

        let done = false;
        const timers = [];

        const finish = (immediate = false) => {
          if (done) return;
          done = true;
          while (timers.length) clearTimeout(timers.pop());
          overlay.removeEventListener('click', onSkip);
          if (this._bossCutInFinish === finish) this._bossCutInFinish = null;

          if (immediate) {
            if (overlay.isConnected) overlay.remove();
            resolve();
            return;
          }

          overlay.classList.add('fade-out');
          setTimeout(() => {
            if (overlay.isConnected) overlay.remove();
            resolve();
          }, 180);
        };

        const onSkip = (e) => {
          if (e) e.stopPropagation();
          finish(false);
        };

        this._bossCutInFinish = finish;
        overlay.addEventListener('click', onSkip);

        RAF(() => {
          if (!done && overlay.isConnected) {
            overlay.classList.add('is-active');
          }
        });

        // Apex crimson/eldritch shockwave, ember burst & heavy screen trauma shake
        timers.push(setTimeout(() => {
          if (done || !overlay.isConnected) return;
          const cx = this._vw * 0.5;
          const cy = this._vh * 0.5;
          const minDim = Math.min(this._vw, this._vh);

          this._spawnFlash(cx, cy, minDim * 0.54, '#ff3a5e', 480, 0.72);
          this._spawnGodRays(cx, cy, {
            count: 14,
            radius: minDim * 0.68,
            duration: 920,
            colors: ['#ff3a5e', '#9e58ff', '#ffca45'],
            rotSpeed: 0.72,
            maxAlpha: 0.38
          });
          this._spawnShockwave(null, cx, cy, 'mythic', minDim * 0.86, 680, false);

          timers.push(setTimeout(() => {
            if (done || !overlay.isConnected) return;
            this._spawnShockwave(null, cx, cy, 'violet', minDim * 1.04, 780, true);
          }, 95));

          this._spawnParticleBurst({
            x: cx,
            y: cy,
            count: 48,
            colors: ['#ff3a5e', '#ff7a45', '#b464ff', '#ffca45', '#ffe8b8'],
            minSpeed: 150,
            maxSpeed: 440,
            minSize: 4,
            maxSize: 11.5,
            duration: 900,
            shape: 'mixed',
            gravity: -45,
            swirl: 95,
            drag: 0.94
          });

          this.triggerScreenShake('lg');
        }, 140));

        // Natural ~1.9s completion (1580ms hold -> fade -> 1900ms resolve)
        timers.push(setTimeout(() => {
          if (done || !overlay.isConnected) return;
          overlay.classList.add('fade-out');
        }, 1580));

        timers.push(setTimeout(() => {
          finish(true);
        }, 1900));
      });
    }
  }

  SHF.fx = new FXManager();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SHF.fx;
  }
})(typeof window !== 'undefined' ? window : globalThis);
