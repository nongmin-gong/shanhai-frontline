/* Live 60fps Atmospheric Canvas Backdrop Engine & Bespoke App-Store Vector Icon Library */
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

  // ==================== COLOR & MATH UTILITIES ====================
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRGB(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  function rgba(rgb, alpha) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
  }

  function parseHexColor(hex) {
    if (typeof hex !== 'string') return [255, 202, 69];
    const clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      return [
        parseInt(clean[0] + clean[0], 16) || 0,
        parseInt(clean[1] + clean[1], 16) || 0,
        parseInt(clean[2] + clean[2], 16) || 0
      ];
    }
    if (clean.length >= 6) {
      return [
        parseInt(clean.slice(0, 2), 16) || 0,
        parseInt(clean.slice(2, 4), 16) || 0,
        parseInt(clean.slice(4, 6), 16) || 0
      ];
    }
    return [255, 202, 69];
  }

  // ==================== PALETTE PRESETS ====================
  const MODE_PALETTES = {
    lobby: {
      nebula: [
        [14, 48, 56],   // deep jade ink
        [20, 34, 66],   // midnight indigo
        [22, 60, 54],   // Shan Hai teal
        [58, 42, 20],   // antique gold haze
        [14, 28, 48]    // obsidian blue
      ],
      astrolabe: [208, 170, 98],
      emberPrimary: [255, 202, 69],
      emberSecondary: [242, 168, 72],
      emberAccent: [88, 214, 182]
    },
    map: {
      nebula: [
        [15, 50, 58],
        [22, 38, 68],
        [24, 56, 48],
        [54, 40, 22],
        [16, 30, 46]
      ],
      astrolabe: [198, 164, 96],
      emberPrimary: [246, 198, 84],
      emberSecondary: [226, 158, 68],
      emberAccent: [92, 208, 174]
    },
    gacha: {
      nebula: [
        [64, 18, 30],   // imperial crimson
        [76, 46, 16],   // molten gold
        [34, 22, 58],   // cosmic purple
        [56, 28, 20],   // cinnabar bronze
        [24, 16, 42]    // deep vault
      ],
      astrolabe: [236, 192, 102],
      emberPrimary: [255, 212, 88],
      emberSecondary: [255, 128, 92],
      emberAccent: [255, 236, 166]
    },
    battle: {
      nebula: [
        [16, 34, 56],   // martial indigo
        [44, 22, 34],   // crimson smoke
        [18, 48, 48],   // dark jade
        [44, 34, 22],   // bronze ember
        [12, 24, 40]    // slate void
      ],
      astrolabe: [192, 156, 94],
      emberPrimary: [250, 194, 78],
      emberSecondary: [230, 134, 74],
      emberAccent: [84, 198, 176]
    }
  };

  const ABYSS_PALETTE = {
    nebula: [
      [34, 16, 62],   // eerie abyssal violet
      [10, 50, 58],   // bioluminescent deep teal
      [48, 16, 68],   // Carcosa magenta-violet
      [12, 36, 52],   // drowned abyss
      [24, 12, 46]    // eldritch shadow
    ],
    astrolabe: [108, 196, 184],
    emberPrimary: [54, 240, 208],   // bioluminescent cyan-teal spore
    emberSecondary: [168, 114, 255], // abyssal violet spore
    emberAccent: [110, 248, 176]    // sea-jade phosphorescence
  };

  // Authentic Bagua trigrams (3 lines each, 1 = solid Yang, 0 = broken Yin)
  const BAGUA_TRIGRAMS = [
    [1, 1, 1], // Qian
    [0, 1, 1], // Dui
    [1, 0, 1], // Li
    [0, 0, 1], // Zhen
    [1, 1, 0], // Xun
    [0, 1, 0], // Kan
    [1, 0, 0], // Gen
    [0, 0, 0]  // Kun
  ];

  // ==================== ATMOSPHERIC BACKDROP ENGINE ====================
  const PARTICLE_COUNT = 38;
  const NEBULA_COUNT = 5;
  const MAX_IMPACTS = 8;

  class AmbientEngine {
    constructor() {
      this.canvas = null;
      this.ctx = null;
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;

      this.mode = 'lobby';
      this.targetSan = 100;
      this.currentSan = 100;

      // Smoothly blended mode weights
      this.modeBlend = { lobby: 1, map: 0, gacha: 0, battle: 0 };

      this.rafId = null;
      this.running = false;
      this.paused = false;
      this.lastTime = 0;
      this.elapsed = 0;

      this.particles = [];
      this.nebulae = [];
      this.impacts = [];

      this._onResize = this._handleResize.bind(this);
      this._onVisibility = this._handleVisibility.bind(this);
      this._tick = this._loop.bind(this);
      this._resizeObserver = null;

      this._initEntities();
    }

    _initEntities() {
      this.nebulae = [];
      for (let i = 0; i < NEBULA_COUNT; i++) {
        this.nebulae.push({
          baseX: 0.16 + ((i * 0.19) % 0.72),
          baseY: 0.2 + ((i * 0.27) % 0.62),
          ampX: 0.08 + (i % 3) * 0.035,
          ampY: 0.07 + ((i + 1) % 3) * 0.03,
          speedX: 0.065 + i * 0.017,
          speedY: 0.052 + i * 0.013,
          phase: i * 1.37,
          radiusFactor: 0.34 + (i % 3) * 0.09,
          alpha: 0.22 + (i % 2) * 0.08
        });
      }

      this.particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        this.particles.push(this._createParticle(i, true));
      }
    }

    _createParticle(index, randomY) {
      const seed = (index + 1) * 0.61803398875;
      return {
        x: Math.random(),
        y: randomY ? Math.random() : 1.05 + Math.random() * 0.1,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -(0.012 + Math.random() * 0.022),
        size: 1.35 + (seed % 1) * 2.4,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 1.1 + Math.random() * 1.8,
        swayFreq: 0.6 + Math.random() * 1.1,
        swayAmp: 0.008 + Math.random() * 0.014,
        colorSlot: index % 6 === 0 ? 2 : index % 2 === 0 ? 0 : 1,
        orbitAngle: Math.random() * Math.PI * 2
      };
    }

    mount(canvasEl) {
      if (!canvasEl || typeof canvasEl.getContext !== 'function') return this;
      if (this.canvas === canvasEl && this.running) return this;

      this.unmount();

      this.canvas = canvasEl;
      this.ctx =
        canvasEl.getContext('2d', { alpha: false }) ||
        canvasEl.getContext('2d');

      this._handleResize();

      if (typeof root.addEventListener === 'function') {
        root.addEventListener('resize', this._onResize, { passive: true });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this._onVisibility);
      }
      if (typeof root.ResizeObserver === 'function') {
        try {
          this._resizeObserver = new root.ResizeObserver(this._onResize);
          this._resizeObserver.observe(canvasEl.parentElement || canvasEl);
        } catch (_) {
          this._resizeObserver = null;
        }
      }

      this.running = true;
      this.paused = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
      this.lastTime = 0;

      if (!this.paused) {
        this._startLoop();
      } else {
        // Render one static frame so canvas isn't blank if mounted while hidden
        this._render(0.016);
      }

      return this;
    }

    unmount() {
      this._stopLoop();
      this.running = false;

      if (typeof root.removeEventListener === 'function') {
        root.removeEventListener('resize', this._onResize);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this._onVisibility);
      }
      if (this._resizeObserver) {
        try {
          this._resizeObserver.disconnect();
        } catch (_) {}
        this._resizeObserver = null;
      }

      this.canvas = null;
      this.ctx = null;
    }

    isMounted() {
      return Boolean(this.canvas && this.ctx && this.running);
    }

    setMode(mode) {
      if (MODE_PALETTES[mode]) {
        this.mode = mode;
      } else {
        this.mode = 'lobby';
      }
      return this;
    }

    setSan(san) {
      const n = Number(san);
      this.targetSan = Number.isFinite(n) ? clamp(n, 0, 100) : 100;
      return this;
    }

    pulseImpact(color = '#ffca45') {
      if (this.impacts.length >= MAX_IMPACTS) {
        this.impacts.shift();
      }
      const rgb = parseHexColor(color);
      this.impacts.push({
        x: this.width * 0.5,
        y: this.height * 0.5,
        rgb,
        age: 0,
        duration: 1.25,
        maxRadius: Math.hypot(this.width, this.height) * 0.62
      });
      return this;
    }

    _handleResize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : null;
      const w = Math.max(
        1,
        Math.round(rect && rect.width > 0 ? rect.width : root.innerWidth || 1280)
      );
      const h = Math.max(
        1,
        Math.round(rect && rect.height > 0 ? rect.height : root.innerHeight || 720)
      );
      const dpr = Math.min(root.devicePixelRatio || 1, 1.5);

      if (w !== this.width || h !== this.height || dpr !== this.dpr) {
        this.width = w;
        this.height = h;
        this.dpr = dpr;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
    }

    _handleVisibility() {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        this.paused = true;
        this._stopLoop();
      } else {
        this.paused = false;
        this.lastTime = 0;
        if (this.running && !this.rafId) {
          this._startLoop();
        }
      }
    }

    _startLoop() {
      if (this.rafId) return;
      this.rafId = RAF(this._tick);
    }

    _stopLoop() {
      if (this.rafId) {
        CAF(this.rafId);
        this.rafId = null;
      }
    }

    _loop(now) {
      if (!this.running || this.paused) {
        this.rafId = null;
        return;
      }

      const ts = typeof now === 'number' ? now : Date.now();
      let dt = this.lastTime ? (ts - this.lastTime) / 1000 : 0.016;
      this.lastTime = ts;
      if (dt > 0.08 || dt < 0) dt = 0.016;

      this._render(dt);
      this.rafId = RAF(this._tick);
    }

    _getBlendedPalette() {
      const targetWeights = this.modeBlend;
      const modes = ['lobby', 'map', 'gacha', 'battle'];
      const abyss = clamp((40 - this.currentSan) / 40, 0, 1);

      const mixColor = (getter) => {
        let r = 0;
        let g = 0;
        let b = 0;
        for (let i = 0; i < modes.length; i++) {
          const m = modes[i];
          const w = targetWeights[m];
          if (w <= 0.001) continue;
          const c = getter(MODE_PALETTES[m]);
          r += c[0] * w;
          g += c[1] * w;
          b += c[2] * w;
        }
        const base = [Math.round(r), Math.round(g), Math.round(b)];
        if (abyss <= 0.001) return base;
        return lerpRGB(base, getter(ABYSS_PALETTE), abyss);
      };

      const nebula = [];
      for (let i = 0; i < NEBULA_COUNT; i++) {
        nebula.push(mixColor((p) => p.nebula[i]));
      }

      return {
        abyss,
        gachaWeight: targetWeights.gacha,
        nebula,
        astrolabe: mixColor((p) => p.astrolabe),
        emberPrimary: mixColor((p) => p.emberPrimary),
        emberSecondary: mixColor((p) => p.emberSecondary),
        emberAccent: mixColor((p) => p.emberAccent)
      };
    }

    _render(dt) {
      const ctx = this.ctx;
      if (!ctx) return;

      this.elapsed += dt;

      // Smoothly interpolate SAN and mode palette weights
      const blendRate = 1 - Math.exp(-dt * 3.2);
      this.currentSan = lerp(this.currentSan, this.targetSan, blendRate);
      for (const key of ['lobby', 'map', 'gacha', 'battle']) {
        const target = key === this.mode ? 1 : 0;
        this.modeBlend[key] = lerp(this.modeBlend[key], target, blendRate);
      }

      const w = this.width;
      const h = this.height;
      const dpr = this.dpr;
      const palette = this._getBlendedPalette();

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Deep obsidian base
      ctx.fillStyle = '#07090e';
      ctx.fillRect(0, 0, w, h);

      // 2. Drifting Shan Hai ink-wash nebula clouds
      this._drawNebulae(ctx, w, h, palette);

      // 3. Slow-rotating engraved antique bronze Shan Hai Astrolabe & Bagua Compass
      this._drawAstrolabe(ctx, w, h, palette);

      // 4. Expanding impact energy rings
      this._updateAndDrawImpacts(ctx, dt);

      // 5. Drifting golden fireflies -> bioluminescent abyssal spores
      this._updateAndDrawParticles(ctx, w, h, dt, palette);

      // 6. Creeping shadowy tendrils at screen corners when SAN <= 40 / <= 24
      if (this.currentSan <= 40.5) {
        this._drawCornerTendrils(ctx, w, h, palette);
      }

      // 7. Subtle outer obsidian vignette for crisp card contrast
      this._drawVignette(ctx, w, h, palette.abyss);

      ctx.restore();
    }

    _drawNebulae(ctx, w, h, palette) {
      const t = this.elapsed;
      const dim = Math.max(w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < this.nebulae.length; i++) {
        const n = this.nebulae[i];
        const cx =
          w * (n.baseX + Math.sin(t * n.speedX + n.phase) * n.ampX);
        const cy =
          h * (n.baseY + Math.cos(t * n.speedY + n.phase * 1.15) * n.ampY);
        const r =
          dim * n.radiusFactor * (1 + Math.sin(t * 0.19 + n.phase) * 0.08);
        const rgb = palette.nebula[i];
        const alpha =
          n.alpha * (1 + palette.gachaWeight * 0.25 + palette.abyss * 0.18);

        const grad = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
        grad.addColorStop(0, rgba(rgb, alpha));
        grad.addColorStop(0.48, rgba(rgb, alpha * 0.42));
        grad.addColorStop(1, rgba(rgb, 0));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawAstrolabe(ctx, w, h, palette) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = clamp(Math.min(w, h) * 0.42, 160, 440);
      const t = this.elapsed;

      // Subtle opacity (0.06..0.11) so foreground cards stay 100% legible
      const pulse = Math.sin(t * 0.75) * 0.008;
      const baseAlpha =
        0.078 + palette.gachaWeight * 0.02 + palette.abyss * 0.012 + pulse;
      const strokeRgb = palette.astrolabe;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer celestial degree ring (slow clockwise)
      const speedMul = 1 + palette.gachaWeight * 0.45;
      ctx.save();
      ctx.rotate(t * 0.032 * speedMul);
      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.85);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.945, 0, Math.PI * 2);
      ctx.stroke();

      // 72 solar/branch degree ticks
      for (let i = 0; i < 72; i++) {
        const a = (i * Math.PI * 2) / 72;
        const isMajor = i % 6 === 0;
        const r1 = baseR * (isMajor ? 0.915 : 0.938);
        const r2 = baseR * 0.995;
        ctx.strokeStyle = rgba(strokeRgb, baseAlpha * (isMajor ? 1.1 : 0.6));
        ctx.lineWidth = isMajor ? 1.3 : 0.75;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Middle Bagua Octagon & Eight Trigrams ring (slow counter-clockwise)
      ctx.save();
      ctx.rotate(-t * 0.024 * speedMul);

      // Engraved octagonal boundary
      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.78);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const r = baseR * 0.85;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // Concentric Bagua circle
      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.65);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.71, 0, Math.PI * 2);
      ctx.stroke();

      // Draw crisp geometric Bagua trigrams around the compass
      const trigramR = baseR * 0.78;
      const barHalfW = baseR * 0.058;
      const barGap = baseR * 0.022;
      const yinGap = baseR * 0.015;
      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 1.15);
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const bars = BAGUA_TRIGRAMS[i];
        ctx.save();
        ctx.rotate(a);
        for (let b = 0; b < 3; b++) {
          const y = -(trigramR + (b - 1) * barGap);
          if (bars[b] === 1) {
            ctx.beginPath();
            ctx.moveTo(-barHalfW, y);
            ctx.lineTo(barHalfW, y);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(-barHalfW, y);
            ctx.lineTo(-yinGap, y);
            ctx.moveTo(yinGap, y);
            ctx.lineTo(barHalfW, y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      ctx.restore();

      // Inner Shan Hai Astrolabe Star & Celestial Orbits
      ctx.save();
      ctx.rotate(t * 0.045 * speedMul);
      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.85);
      ctx.lineWidth = 1;

      const starR = baseR * 0.52;
      for (let s = 0; s < 2; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 4);
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          const px = Math.cos(a) * starR;
          const py = Math.sin(a) * starR;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Dashed eclipse ring + center eye motif
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.72);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = rgba(strokeRgb, baseAlpha * 0.9);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.14, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle eldritch pupil inside center when SAN <= 40
      if (palette.abyss > 0.05) {
        ctx.fillStyle = rgba(palette.emberPrimary, baseAlpha * palette.abyss * 0.95);
        ctx.beginPath();
        ctx.ellipse(0, 0, baseR * 0.025, baseR * 0.085, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();
    }

    _updateAndDrawImpacts(ctx, dt) {
      if (this.impacts.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let i = this.impacts.length - 1; i >= 0; i--) {
        const imp = this.impacts[i];
        imp.age += dt;
        const progress = imp.age / imp.duration;
        if (progress >= 1) {
          this.impacts.splice(i, 1);
          continue;
        }

        // Smooth cubic ease-out
        const ease = 1 - Math.pow(1 - progress, 3);
        const radius = Math.max(12, ease * imp.maxRadius);
        const fade = Math.pow(1 - progress, 1.45);

        // Soft expanding wash
        const wash = ctx.createRadialGradient(
          imp.x,
          imp.y,
          radius * 0.65,
          imp.x,
          imp.y,
          radius * 1.12
        );
        wash.addColorStop(0, rgba(imp.rgb, 0));
        wash.addColorStop(0.65, rgba(imp.rgb, 0.16 * fade));
        wash.addColorStop(1, rgba(imp.rgb, 0));
        ctx.fillStyle = wash;
        ctx.beginPath();
        ctx.arc(imp.x, imp.y, radius * 1.12, 0, Math.PI * 2);
        ctx.fill();

        // Primary crisp energy ring
        ctx.strokeStyle = rgba(imp.rgb, 0.58 * fade);
        ctx.lineWidth = 2.6 * (1 - progress * 0.55);
        ctx.beginPath();
        ctx.arc(imp.x, imp.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Trailing harmonic echo ring
        if (progress > 0.08) {
          const r2 = radius * 0.78;
          ctx.strokeStyle = rgba(imp.rgb, 0.28 * fade);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(imp.x, imp.y, r2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _updateAndDrawParticles(ctx, w, h, dt, palette) {
      const t = this.elapsed;
      const abyss = palette.abyss;
      const gacha = palette.gachaWeight;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];

        // Organic drift: calm embers rise gently; abyssal spores wander sinuously; gacha swirls subtly
        const sway =
          Math.sin(t * p.swayFreq + p.phase) * p.swayAmp * (1 + abyss * 1.35);
        const vertDrift = p.vy * (1 - abyss * 0.25 + gacha * 0.25);

        p.x += (p.vx + sway) * dt;
        p.y += vertDrift * dt;

        if (gacha > 0.05) {
          const dx = p.x - 0.5;
          const dy = p.y - 0.5;
          p.x += -dy * 0.045 * gacha * dt;
          p.y += dx * 0.045 * gacha * dt;
        }

        // Wrap particles smoothly around viewport edges
        if (p.y < -0.06) {
          p.y = 1.06;
          p.x = Math.random();
        } else if (p.y > 1.08) {
          p.y = -0.04;
        }
        if (p.x < -0.06) p.x = 1.06;
        else if (p.x > 1.06) p.x = -0.06;

        const px = p.x * w;
        const py = p.y * h;
        const rgb =
          p.colorSlot === 0
            ? palette.emberPrimary
            : p.colorSlot === 1
            ? palette.emberSecondary
            : palette.emberAccent;

        const pulse =
          0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * p.pulseSpeed + p.phase));
        const glowRadius = p.size * (3.6 + abyss * 2.1);
        const coreRadius = p.size * (0.65 + abyss * 0.15);

        const grad = ctx.createRadialGradient(px, py, 0, px, py, glowRadius);
        grad.addColorStop(0, rgba(rgb, 0.72 * pulse));
        grad.addColorStop(0.35, rgba(rgb, 0.26 * pulse));
        grad.addColorStop(1, rgba(rgb, 0));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba([255, 250, 235], 0.75 * pulse);
        ctx.beginPath();
        ctx.arc(px, py, coreRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawCornerTendrils(ctx, w, h, palette) {
      // Smooth ramp: gentle creep at san <= 40, intense creeping tendrils at san <= 24
      const mild = clamp((40 - this.currentSan) / 16, 0, 1);
      const severe = clamp((24 - this.currentSan) / 24, 0, 1);
      const strength = mild * 0.45 + severe * 0.55;
      if (strength <= 0.01) return;

      const t = this.elapsed;
      const minDim = Math.min(w, h);
      const maxReach = minDim * (0.14 + strength * 0.22);

      const corners = [
        { ox: 0, oy: 0, baseAngle: Math.PI * 0.25 },
        { ox: w, oy: 0, baseAngle: Math.PI * 0.75 },
        { ox: w, oy: h, baseAngle: -Math.PI * 0.75 },
        { ox: 0, oy: h, baseAngle: -Math.PI * 0.25 }
      ];

      ctx.save();
      ctx.lineCap = 'round';

      for (let c = 0; c < corners.length; c++) {
        const corner = corners[c];
        const tendrilCount = severe > 0.1 ? 4 : 3;

        for (let k = 0; k < tendrilCount; k++) {
          const spread = (k - (tendrilCount - 1) / 2) * 0.29;
          const angle = corner.baseAngle + spread;
          const reach = maxReach * (0.72 + (k % 2) * 0.3);
          const segments = 9;

          const pts = [];
          for (let s = 0; s <= segments; s++) {
            const frac = s / segments;
            const wave =
              Math.sin(t * (1.25 + k * 0.22) - frac * 4.2 + c * 1.7) *
              (12 + strength * 16) *
              frac;
            const perp = angle + Math.PI * 0.5;
            const dist = reach * frac;
            pts.push({
              x: corner.ox + Math.cos(angle) * dist + Math.cos(perp) * wave,
              y: corner.oy + Math.sin(angle) * dist + Math.sin(perp) * wave
            });
          }

          // Faint bioluminescent outer rim
          const rimColor =
            k % 2 === 0 ? palette.emberPrimary : palette.emberSecondary;
          for (let s = 0; s < segments; s++) {
            const frac = 1 - s / segments;
            ctx.strokeStyle = rgba(rimColor, (0.09 + severe * 0.14) * frac);
            ctx.lineWidth = (4 + strength * 9) * frac;
            ctx.beginPath();
            ctx.moveTo(pts[s].x, pts[s].y);
            ctx.lineTo(pts[s + 1].x, pts[s + 1].y);
            ctx.stroke();

            // Deep obsidian ink core
            ctx.strokeStyle = `rgba(3,4,8,${(0.68 + severe * 0.26) * frac})`;
            ctx.lineWidth = (2.6 + strength * 6.5) * frac;
            ctx.beginPath();
            ctx.moveTo(pts[s].x, pts[s].y);
            ctx.lineTo(pts[s + 1].x, pts[s + 1].y);
            ctx.stroke();
          }

          // Faint abyssal eye nodes inside deep corners when SAN <= 24
          if (severe > 0.15 && k === 1) {
            const ex = pts[3].x;
            const ey = pts[3].y;
            const blink = Math.max(0.15, Math.abs(Math.sin(t * 0.9 + c * 2.1)));
            ctx.fillStyle = rgba(palette.emberPrimary, 0.35 * severe * blink);
            ctx.beginPath();
            ctx.ellipse(ex, ey, 3.2, 1.5 * blink, angle, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }

    _drawVignette(ctx, w, h, abyss) {
      const cx = w * 0.5;
      const cy = h * 0.48;
      const innerR = Math.min(w, h) * 0.32;
      const outerR = Math.hypot(w, h) * 0.56;
      const edgeAlpha = 0.46 + abyss * 0.24;

      const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(7,9,14,0)');
      grad.addColorStop(0.68, 'rgba(7,9,14,0.18)');
      grad.addColorStop(1, `rgba(4,5,9,${edgeAlpha.toFixed(3)})`);

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // ==================== BESPOKE VECTOR ICON LIBRARY ====================
  function makeIcon(name, inner, size = 18) {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ` +
      `width="${size}" height="${size}" fill="none" stroke="currentColor" ` +
      `stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" ` +
      `class="shf-ico shf-ico-${name}" aria-hidden="true">${inner}</svg>`
    );
  }

  const ICONS = {
    // Carved crimson jade heart-seal
    hp: makeIcon(
      'hp',
      `<polygon points="12,2.2 18.9,5.1 21.8,12 18.9,18.9 12,21.8 5.1,18.9 2.2,12 5.1,5.1" fill="currentColor" fill-opacity="0.12" stroke-width="1.45"/>` +
        `<path d="M12 17.3s-5-3.1-5-6.6a2.85 2.85 0 0 1 5-1.85 2.85 2.85 0 0 1 5 1.85c0 3.5-5 6.6-5 6.6z" fill="#e04f63" fill-opacity="0.55" stroke-width="1.55"/>`
    ),

    // All-seeing mystic eye
    san: makeIcon(
      'san',
      `<path d="M2.2 12C5 7.3 8.3 5.5 12 5.5s7 1.8 9.8 6.5c-2.8 4.7-6.1 6.5-9.8 6.5S5 16.7 2.2 12z" fill="currentColor" fill-opacity="0.12"/>` +
        `<circle cx="12" cy="12" r="3.6" fill="#46dcb8" fill-opacity="0.28"/>` +
        `<ellipse cx="12" cy="12" rx="1.1" ry="2.7" fill="currentColor" stroke="none"/>` +
        `<path d="M12 2.8v1.4M7.2 4l.7 1.2M16.8 4l-.7 1.2" stroke-width="1.4"/>`
    ),

    // Ancient jade coin / bi-disc
    gold: makeIcon(
      'gold',
      `<circle cx="12" cy="12" r="9.2" fill="#e8ba58" fill-opacity="0.22"/>` +
        `<circle cx="12" cy="12" r="6.7" stroke-width="1" stroke-opacity="0.6" stroke-dasharray="2.5 2"/>` +
        `<rect x="9.3" y="9.3" width="5.4" height="5.4" rx="0.6" fill="#07090e" fill-opacity="0.65" stroke-width="1.5"/>` +
        `<path d="M12 3.2v1.6M12 19.2v1.6M3.2 12h1.6M19.2 12h1.6" stroke-width="1.35"/>`
    ),

    // Glowing Shang ritual wish talisman
    talisman: makeIcon(
      'talisman',
      `<circle cx="12" cy="3.4" r="1.35" stroke-width="1.5"/>` +
        `<polygon points="7.5,5.2 16.5,5.2 16.5,17.4 12,21.6 7.5,17.4" fill="#f0b84c" fill-opacity="0.22"/>` +
        `<path d="M12 7.8v1.9l-2 1.5 4 1.6-2 1.6v2.1" stroke-width="1.55"/>` +
        `<circle cx="12" cy="18.3" r="0.9" fill="currentColor" stroke="none"/>`
    ),

    // Four-point starlight crystal
    dust: makeIcon(
      'dust',
      `<path d="M12 2.4L14.3 9.7 21.6 12 14.3 14.3 12 21.6 9.7 14.3 2.4 12 9.7 9.7z" fill="#78c8ff" fill-opacity="0.24"/>` +
        `<path d="M12 5.2v13.6M5.2 12h13.6" stroke-width="1.15" stroke-opacity="0.65"/>` +
        `<path d="M5 4.2l.6 1.4 1.4.6-1.4.6L5 8.2l-.6-1.4L3 6.2l1.4-.6z" fill="currentColor" stroke="none"/>` +
        `<circle cx="18.6" cy="5.4" r="1" fill="currentColor" stroke="none"/>`
    ),

    // Swirling soul orb
    essence: makeIcon(
      'essence',
      `<circle cx="12" cy="12" r="7.4" fill="#5ce6be" fill-opacity="0.2"/>` +
        `<path d="M12 4.6a3.7 3.7 0 0 1 0 7.4 3.7 3.7 0 0 0 0 7.4" stroke-width="1.55"/>` +
        `<path d="M4.2 8.2c2.2-3.4 6.5-5.2 10.7-4.2M19.8 15.8c-2.2 3.4-6.5 5.2-10.7 4.2" stroke-width="1.35" stroke-opacity="0.8"/>` +
        `<circle cx="12" cy="8.3" r="1.15" fill="currentColor" stroke="none"/>`
    ),

    // Ancient bronze jian blade
    sword: makeIcon(
      'sword',
      `<path d="M20 4l-4.2 1-7.4 7.4 3.2 3.2L19 8.2z" fill="currentColor" fill-opacity="0.22"/>` +
        `<path d="M10.2 13.8L18.4 5.6" stroke-width="1.2" stroke-opacity="0.75"/>` +
        `<path d="M7.2 11.2l5.6 5.6" stroke-width="2"/>` +
        `<path d="M8.6 15.4l-3 3" stroke-width="1.9"/>` +
        `<circle cx="4.6" cy="19.4" r="1.3" stroke-width="1.5"/>`
    ),

    // Bronze guardian buckler
    shield: makeIcon(
      'shield',
      `<path d="M12 2.6l7.5 2.9v5.9c0 4.8-3.2 8.4-7.5 10-4.3-1.6-7.5-5.2-7.5-10V5.5z" fill="currentColor" fill-opacity="0.18"/>` +
        `<path d="M12 5.4l4.8 1.9v4c0 3.2-2 5.6-4.8 6.9-2.8-1.3-4.8-3.7-4.8-6.9v-4z" stroke-width="1.15" stroke-opacity="0.65"/>` +
        `<polygon points="12,9.2 14.2,11.6 12,14 9.8,11.6" fill="#e8ba58" fill-opacity="0.45" stroke-width="1.35"/>`
    ),

    // Stacked bamboo / silk scrolls
    deck: makeIcon(
      'deck',
      `<rect x="6.5" y="3.2" width="11.5" height="14.5" rx="1.6" fill="currentColor" fill-opacity="0.12" stroke-width="1.5"/>` +
        `<rect x="4" y="6.2" width="11.5" height="14.5" rx="1.6" fill="#0c111b" fill-opacity="0.82"/>` +
        `<rect x="4" y="6.2" width="11.5" height="14.5" rx="1.6" fill="currentColor" fill-opacity="0.16"/>` +
        `<path d="M7.2 10.5h5.2M7.2 13.8h5.2M7.2 17h3.2" stroke-width="1.4"/>`
    ),

    // Radiant compass star
    gacha: makeIcon(
      'gacha',
      `<circle cx="12" cy="12" r="8.6" stroke-width="1.15" stroke-opacity="0.55" stroke-dasharray="2.5 2.5"/>` +
        `<path d="M12 2.2l2.1 7.7 7.7 2.1-7.7 2.1L12 21.8l-2.1-7.7L2.2 12l7.7-2.1z" fill="#f0c25a" fill-opacity="0.28"/>` +
        `<path d="M6.4 6.4l3.5 2.1M17.6 6.4l-3.5 2.1M6.4 17.6l3.5-2.1M17.6 17.6l-3.5-2.1" stroke-width="1.25"/>` +
        `<circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>`
    ),

    // Ancient bronze coffer / temple gate
    vault: makeIcon(
      'vault',
      `<path d="M3 7.5c2.8 0 4.8-1.3 9-3.5 4.2 2.2 6.2 3.5 9 3.5" stroke-width="1.9"/>` +
        `<path d="M5.2 9.8h13.6M6.5 9.8v9.8M17.5 9.8v9.8M4 19.6h16" stroke-width="1.65"/>` +
        `<path d="M9.6 19.6v-5.2a2.4 2.4 0 0 1 4.8 0v5.2" fill="currentColor" fill-opacity="0.2"/>` +
        `<circle cx="12" cy="15.2" r="0.9" fill="currentColor" stroke="none"/>`
    ),

    // Sacred lightning tripod / astrolabe
    talent: makeIcon(
      'talent',
      `<path d="M7.2 10.5h9.6l-.8 5.2a4 4 0 0 1-8 0z" fill="currentColor" fill-opacity="0.18"/>` +
        `<path d="M5.5 9.2c0-1.2.8-1.9 1.7-1.9M18.5 9.2c0-1.2-.8-1.9-1.7-1.9" stroke-width="1.5"/>` +
        `<path d="M9 19.2l-1.2 2.4M15 19.2l1.2 2.4M12 19.6v2.2"/>` +
        `<path d="M12.6 2.6L9.8 6.8h2.6l-1 3.2 3-4.2h-2.5z" fill="#f5c654" fill-opacity="0.55" stroke-width="1.35"/>`
    ),

    // Refined speaker waves (on)
    soundOn: makeIcon(
      'soundOn',
      `<polygon points="4,9.2 8.2,9.2 13,5.2 13,18.8 8.2,14.8 4,14.8" fill="currentColor" fill-opacity="0.22"/>` +
        `<path d="M16.2 8.8a4.6 4.6 0 0 1 0 6.4M18.8 6.2a8.2 8.2 0 0 1 0 11.6"/>`
    ),

    // Refined speaker muted (off)
    soundOff: makeIcon(
      'soundOff',
      `<polygon points="4,9.2 8.2,9.2 13,5.2 13,18.8 8.2,14.8 4,14.8" fill="currentColor" fill-opacity="0.14"/>` +
        `<path d="M16.4 9.4l4.4 5.2M20.8 9.4l-4.4 5.2"/>`
    ),

    // Ancient musical chime / note
    music: makeIcon(
      'music',
      `<path d="M9 17.2V6.2l10-2.1v11.1"/>` +
        `<path d="M9 9.5l10-2.1" stroke-width="1.35" stroke-opacity="0.7"/>` +
        `<circle cx="6.5" cy="17.5" r="2.5" fill="currentColor" fill-opacity="0.25"/>` +
        `<circle cx="16.5" cy="15.4" r="2.5" fill="currentColor" fill-opacity="0.25"/>`
    ),

    // Expand corners
    fullscreen: makeIcon(
      'fullscreen',
      `<path d="M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5"/>` +
        `<path d="M4 4l4.8 4.8M20 4l-4.8 4.8M20 20l-4.8-4.8M4 20l4.8-4.8" stroke-width="1.35" stroke-opacity="0.65"/>`
    ),

    // Phone rotating from portrait to landscape
    rotatePhone: makeIcon(
      'rotatePhone',
      `<rect x="3.5" y="4.5" width="7.2" height="12.5" rx="1.4" stroke-dasharray="2 1.6" stroke-opacity="0.55" stroke-width="1.4"/>` +
        `<rect x="8.5" y="11.2" width="12.2" height="7.6" rx="1.5" fill="currentColor" fill-opacity="0.18"/>` +
        `<path d="M13.5 3.6a6.2 6.2 0 0 1 6.1 4.9" stroke-width="1.6"/>` +
        `<polyline points="17.5,7.3 19.7,8.7 20.9,6.4" stroke-width="1.6"/>`,
      20
    ),

    // Clean triple bar
    menu: makeIcon(
      'menu',
      `<path d="M4.2 6.5h15.6M4.2 12h15.6M4.2 17.5h15.6" stroke-width="1.9"/>` +
        `<circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none"/>`
    ),

    // Open ancient scroll
    rules: makeIcon(
      'rules',
      `<rect x="5" y="3.4" width="14" height="2.4" rx="1.2" fill="currentColor" fill-opacity="0.24"/>` +
        `<rect x="5" y="18.2" width="14" height="2.4" rx="1.2" fill="currentColor" fill-opacity="0.24"/>` +
        `<path d="M6.6 5.8v12.4M17.4 5.8v12.4"/>` +
        `<path d="M9.4 9.6h5.2M9.4 12.4h5.2M9.4 15.2h3.2" stroke-width="1.45"/>`
    ),

    // Pagoda / pavilion silhouette
    home: makeIcon(
      'home',
      `<path d="M2.8 10.6c3.2-.6 6.1-2.5 9.2-6 3.1 3.5 6 5.4 9.2 6" stroke-width="1.8"/>` +
        `<path d="M5.4 10.2h13.2M7 10.2v8.8M17 10.2v8.8M4.2 19.2h15.6"/>` +
        `<path d="M10.2 19v-4.2a1.8 1.8 0 0 1 3.6 0V19" fill="currentColor" fill-opacity="0.24"/>`
    )
  };

  function icon(name, cls = '') {
    const svg = ICONS[name];
    if (!svg) return '';
    const extra = typeof cls === 'string' ? cls.trim().replace(/"/g, '') : '';
    if (!extra) return svg;
    return svg.replace('class="shf-ico ', `class="shf-ico ${extra} `);
  }

  SHF.ambient = new AmbientEngine();
  SHF.ICONS = ICONS;
  SHF.icon = icon;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      ambient: SHF.ambient,
      ICONS: SHF.ICONS,
      icon: SHF.icon
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
