/* Procedural Web Audio Sound & Dynamic Adaptive BGM Engine for 山海诡线 (SHAN HAI FRONTLINE) */
(function (root) {
  const SHF = (root.SHF = root.SHF || {});

  const PREFS_STORAGE_KEY = 'shanhai_audio_prefs_v1';
  const DEFAULT_PREFS = Object.freeze({
    muted: false,
    bgmEnabled: true,
    sfxEnabled: true,
    masterVolume: 0.75,
    bgmVolume: 0.38,
    sfxVolume: 0.75,
  });

  function clamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.sfxBus = null;
      this.sfxWetBus = null;
      this.bgmBus = null;
      this.bgmWetBus = null;
      this.reverbBus = null;
      this.convolver = null;
      this.reverbReturn = null;

      this._noiseBuffer = null;
      this._graphBuilt = false;
      this._lastHoverAt = 0;

      // BGM scheduler state
      this._bgmScene = null;
      this._bgmSan = 70;
      this._bgmTimer = null;
      this._bgmStep = 0;
      this._nextBeatTime = 0;

      this._prefs = this._loadPrefs();
      this.muted = this._prefs.muted;
      this.volume = this._prefs.masterVolume;
    }

    // ==================== PREFERENCES & LIFECYCLE ====================

    _loadPrefs() {
      const base = { ...DEFAULT_PREFS };
      try {
        if (typeof localStorage === 'undefined') return base;
        const raw = localStorage.getItem(PREFS_STORAGE_KEY);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return base;
        if (typeof parsed.muted === 'boolean') base.muted = parsed.muted;
        if (typeof parsed.bgmEnabled === 'boolean') base.bgmEnabled = parsed.bgmEnabled;
        if (typeof parsed.sfxEnabled === 'boolean') base.sfxEnabled = parsed.sfxEnabled;
        if (parsed.masterVolume !== undefined) base.masterVolume = clamp(parsed.masterVolume, 0, 1);
        if (parsed.bgmVolume !== undefined) base.bgmVolume = clamp(parsed.bgmVolume, 0, 1);
        if (parsed.sfxVolume !== undefined) base.sfxVolume = clamp(parsed.sfxVolume, 0, 1);
      } catch (_) {
        // Ignore storage restrictions in private browsing / Node environments
      }
      return base;
    }

    _savePrefs() {
      try {
        if (typeof localStorage === 'undefined') return;
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(this._prefs));
      } catch (_) {
        // Ignore storage quota/security errors
      }
    }

    getPrefs() {
      return { ...this._prefs };
    }

    _ensureContext() {
      if (typeof window === 'undefined') return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (!this._graphBuilt && this.ctx) {
        this._buildMasterChain();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _buildMasterChain() {
      const ctx = this.ctx;
      if (!ctx || this._graphBuilt) return;

      // Master Gain -> DynamicsCompressor -> Destination
      this.masterGain = ctx.createGain();
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, ctx.currentTime);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(ctx.destination);

      // Stereo Hall Convolution Reverb (~2.0s filtered stereo IR)
      this.reverbBus = ctx.createGain();
      this.reverbBus.gain.setValueAtTime(1.0, ctx.currentTime);

      this.convolver = ctx.createConvolver();
      this.convolver.normalize = true;
      this.convolver.buffer = this._createHallImpulse(ctx, 2.05);

      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.setValueAtTime(5200, ctx.currentTime);

      this.reverbReturn = ctx.createGain();
      this.reverbReturn.gain.setValueAtTime(0.46, ctx.currentTime);

      this.reverbBus.connect(this.convolver);
      this.convolver.connect(reverbFilter);
      reverbFilter.connect(this.reverbReturn);
      this.reverbReturn.connect(this.masterGain);

      // Dedicated SFX dry + wet buses
      this.sfxBus = ctx.createGain();
      this.sfxWetBus = ctx.createGain();
      const sfxReverbSend = ctx.createGain();
      sfxReverbSend.gain.setValueAtTime(0.22, ctx.currentTime);

      this.sfxBus.connect(this.masterGain);
      this.sfxBus.connect(sfxReverbSend);
      sfxReverbSend.connect(this.reverbBus);
      this.sfxWetBus.connect(this.reverbBus);

      // Dedicated BGM dry + wet buses
      this.bgmBus = ctx.createGain();
      this.bgmWetBus = ctx.createGain();
      const bgmReverbSend = ctx.createGain();
      bgmReverbSend.gain.setValueAtTime(0.38, ctx.currentTime);

      this.bgmBus.connect(this.masterGain);
      this.bgmBus.connect(bgmReverbSend);
      bgmReverbSend.connect(this.reverbBus);
      this.bgmWetBus.connect(this.reverbBus);

      // Shared 2.0s noise buffer to avoid per-SFX buffer allocations
      this._noiseBuffer = this._createNoiseBuffer(ctx, 2.0);

      this._graphBuilt = true;
      this._applyBusGains(true);
    }

    _createHallImpulse(ctx, durationSec) {
      const rate = ctx.sampleRate;
      const length = Math.max(1, Math.floor(rate * durationSec));
      const impulse = ctx.createBuffer(2, length, rate);

      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const progress = i / length;
          // Smooth exponential decay with warm early-reflection ramp
          const fadeIn = i < rate * 0.015 ? i / (rate * 0.015) : 1;
          const decay = Math.pow(1 - progress, 2.3) * Math.exp(-3.1 * progress);
          const white = Math.random() * 2 - 1;
          // Progressive air absorption damping for natural stone-hall warmth
          const alpha = 0.42 * (1 - progress * 0.65);
          lp = lp + alpha * (white - lp);
          data[i] = lp * fadeIn * decay * 0.7;
        }

        // Subtle early reflections in first 75ms
        const taps = ch === 0 ? [0.012, 0.024, 0.041, 0.063] : [0.015, 0.029, 0.047, 0.071];
        taps.forEach((sec, idx) => {
          const pos = Math.floor(sec * rate);
          if (pos < length) {
            data[pos] += (idx % 2 === 0 ? 1 : -1) * (0.24 / (idx + 1));
          }
        });
      }
      return impulse;
    }

    _createNoiseBuffer(ctx, durationSec) {
      const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _applyBusGains(immediate = false) {
      if (!this.ctx || !this._graphBuilt) return;
      const t = this.ctx.currentTime;
      const masterVal = this._prefs.muted ? 0 : this._prefs.masterVolume;
      const sfxVal = this._prefs.sfxEnabled ? this._prefs.sfxVolume : 0;
      const bgmVal = this._prefs.bgmEnabled ? this._prefs.bgmVolume : 0;

      if (immediate) {
        this.masterGain.gain.setValueAtTime(masterVal, t);
        this.sfxBus.gain.setValueAtTime(sfxVal, t);
        this.sfxWetBus.gain.setValueAtTime(sfxVal, t);
        this.bgmBus.gain.setValueAtTime(bgmVal, t);
        this.bgmWetBus.gain.setValueAtTime(bgmVal, t);
      } else {
        this.masterGain.gain.setTargetAtTime(masterVal, t, 0.02);
        this.sfxBus.gain.setTargetAtTime(sfxVal, t, 0.02);
        this.sfxWetBus.gain.setTargetAtTime(sfxVal, t, 0.02);
        this.bgmBus.gain.setTargetAtTime(bgmVal, t, 0.03);
        this.bgmWetBus.gain.setTargetAtTime(bgmVal, t, 0.03);
      }
    }

    init() {
      const ctx = this._ensureContext();
      if (!ctx) return null;
      this._applyBusGains(false);
      if (!this._prefs.muted && this._prefs.bgmEnabled && this._bgmScene && this._bgmScene !== 'none') {
        this._startBgmScheduler();
      }
      return this._prefs.muted ? null : ctx;
    }

    _ensureSfx() {
      const ctx = this.init();
      if (!ctx || !this._prefs.sfxEnabled) return null;
      return ctx;
    }

    toggleMute() {
      this._prefs.muted = !this._prefs.muted;
      this.muted = this._prefs.muted;
      this._savePrefs();
      if (this._prefs.muted) {
        this._stopBgmScheduler();
        this._applyBusGains(false);
      } else {
        this.init();
        this._applyBusGains(false);
        if (this._prefs.bgmEnabled && this._bgmScene && this._bgmScene !== 'none') {
          this._startBgmScheduler();
        }
      }
      return this.muted;
    }

    toggleBgm() {
      this._prefs.bgmEnabled = !this._prefs.bgmEnabled;
      this._savePrefs();
      if (!this._prefs.bgmEnabled) {
        this._stopBgmScheduler();
        this._applyBusGains(false);
      } else {
        this.init();
        this._applyBusGains(false);
        if (!this._prefs.muted && this._bgmScene && this._bgmScene !== 'none') {
          this._startBgmScheduler();
        }
      }
      return this._prefs.bgmEnabled;
    }

    toggleSfx() {
      this._prefs.sfxEnabled = !this._prefs.sfxEnabled;
      this._savePrefs();
      this._applyBusGains(false);
      return this._prefs.sfxEnabled;
    }

    setMasterVolume(v) {
      const clamped = clamp(v, 0, 1);
      this._prefs.masterVolume = clamped;
      this.volume = clamped;
      this._savePrefs();
      this._applyBusGains(false);
      return clamped;
    }

    setBgmVolume(v) {
      const clamped = clamp(v, 0, 1);
      this._prefs.bgmVolume = clamped;
      this._savePrefs();
      this._applyBusGains(false);
      return clamped;
    }

    setSfxVolume(v) {
      const clamped = clamp(v, 0, 1);
      this._prefs.sfxVolume = clamped;
      this._savePrefs();
      this._applyBusGains(false);
      return clamped;
    }

    // ==================== LOW-LEVEL SYNTHESIS HELPERS ====================

    _env(gainNode, t, attack, decay, peak) {
      const safePeak = Math.max(0.0002, peak);
      gainNode.gain.setValueAtTime(0.0001, t);
      gainNode.gain.exponentialRampToValueAtTime(safePeak, t + Math.max(0.002, attack));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.002, attack) + Math.max(0.01, decay));
    }

    _linEnv(gainNode, t, attack, hold, release, peak) {
      const safePeak = Math.max(0.0001, peak);
      gainNode.gain.setValueAtTime(0.0001, t);
      gainNode.gain.linearRampToValueAtTime(safePeak, t + Math.max(0.003, attack));
      gainNode.gain.setValueAtTime(safePeak, t + Math.max(0.003, attack) + Math.max(0, hold));
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.003, attack) + Math.max(0, hold) + Math.max(0.02, release));
    }

    _createPanner(ctx, pan) {
      if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(clamp(pan, -1, 1), ctx.currentTime);
        return p;
      }
      return null;
    }

    _routeVoice(ctx, node, bus, wetBus, wetAmount = 0, pan = 0) {
      const panner = this._createPanner(ctx, pan);
      const out = panner ? node.connect(panner) : node;
      out.connect(bus);
      if (wetBus && wetAmount > 0) {
        const wet = ctx.createGain();
        wet.gain.setValueAtTime(wetAmount, ctx.currentTime);
        out.connect(wet);
        wet.connect(wetBus);
      }
    }

    _playNoise(ctx, t, duration, filterType, freqStart, freqEnd, q, peak, bus, wetBus = null, wetAmount = 0, pan = 0) {
      if (!this._noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuffer;
      const maxOffset = Math.max(0, this._noiseBuffer.duration - duration - 0.05);
      const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(40, freqStart), t);
      if (freqEnd && freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
      }
      filter.Q.setValueAtTime(q || 1.0, t);

      const gain = ctx.createGain();
      this._env(gain, t, Math.min(0.012, duration * 0.2), Math.max(0.015, duration * 0.85), peak);

      src.connect(filter);
      filter.connect(gain);
      this._routeVoice(ctx, gain, bus, wetBus, wetAmount, pan);

      src.start(t, offset, duration + 0.02);
      src.stop(t + duration + 0.03);
    }

    _playGuqin(ctx, freq, t, dur, vol, bus, wetBus, options = {}) {
      const pan = options.pan || 0;
      const slide = Boolean(options.slide);
      const wet = options.wet !== undefined ? options.wet : 0.26;

      // Lowpass filter for warm silk-string tone (never harsh!)
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(Math.min(3600, freq * 5.5), t);
      lpf.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.35), t + dur * 0.7);
      lpf.Q.setValueAtTime(1.1, t);

      const master = ctx.createGain();
      this._env(master, t, 0.006, dur, vol);

      // Fundamental warm triangle
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      if (slide) {
        osc1.frequency.setValueAtTime(freq * 0.96, t);
        osc1.frequency.exponentialRampToValueAtTime(freq, t + 0.055);
      } else {
        osc1.frequency.setValueAtTime(freq, t);
      }

      // Soft chorus body
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 1.0025, t);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.45, t);

      // Gentle 2nd harmonic pluck shimmer
      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 2, t);
      const g3 = ctx.createGain();
      this._env(g3, t, 0.004, Math.min(0.32, dur * 0.45), 0.22);

      osc1.connect(lpf);
      osc2.connect(g2).connect(lpf);
      osc3.connect(g3).connect(lpf);
      lpf.connect(master);

      this._routeVoice(ctx, master, bus, wetBus, wet, pan);

      const stopAt = t + dur + 0.08;
      osc1.start(t);
      osc2.start(t);
      osc3.start(t);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      osc3.stop(stopAt);

      // Soft nail-on-string pluck transient
      this._playNoise(ctx, t, 0.018, 'bandpass', Math.min(4000, freq * 3.2), Math.min(2200, freq * 1.8), 2.2, vol * 0.16, bus, null, 0, pan);
    }

    _playXiao(ctx, freq, t, dur, vol, bus, wetBus, pan = 0) {
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(1450, t);

      const master = ctx.createGain();
      const atk = Math.min(0.3, dur * 0.3);
      const rel = Math.max(0.25, dur * 0.45);
      const hold = Math.max(0.05, dur - atk - rel * 0.5);
      this._linEnv(master, t, atk, hold, rel, vol);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(freq, t);
      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.14, t);

      // Gentle bamboo vibrato
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(4.5, t);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0.0001, t);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.007, t + atk + 0.15);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfoGain.connect(body.frequency);

      osc.connect(lpf);
      body.connect(bodyGain).connect(lpf);
      lpf.connect(master);
      this._routeVoice(ctx, master, bus, wetBus, 0.38, pan);

      const stopAt = t + atk + hold + rel + 0.08;
      osc.start(t);
      body.start(t);
      lfo.start(t);
      osc.stop(stopAt);
      body.stop(stopAt);
      lfo.stop(stopAt);

      // Soft airy breath texture
      this._playNoise(ctx, t, dur * 0.8, 'bandpass', freq * 1.25, freq * 1.1, 2.8, vol * 0.07, bus, wetBus, 0.25, pan);
    }

    _playTaiko(ctx, t, vol, bus, wetBus, pitchScale = 1.0, pan = 0) {
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(340, t);
      lpf.frequency.exponentialRampToValueAtTime(140, t + 0.28);

      const body = ctx.createOscillator();
      body.type = 'sine';
      body.frequency.setValueAtTime(115 * pitchScale, t);
      body.frequency.exponentialRampToValueAtTime(48 * pitchScale, t + 0.22);

      const gain = ctx.createGain();
      this._env(gain, t, 0.006, 0.34, vol);

      body.connect(lpf).connect(gain);
      this._routeVoice(ctx, gain, bus, wetBus, 0.18, pan);

      body.start(t);
      body.stop(t + 0.38);

      // Drumhead skin-slap transient
      this._playNoise(ctx, t, 0.055, 'bandpass', 360 * pitchScale, 150 * pitchScale, 1.4, vol * 0.42, bus, wetBus, 0.12, pan);
    }

    _playBronzeBell(ctx, freq, t, dur, vol, bus, wetBus, pan = 0, dark = false) {
      const partials = dark
        ? [
            { r: 1.0, a: 1.0, d: 1.0 },
            { r: 1.414, a: 0.45, d: 0.72 },
            { r: 2.11, a: 0.28, d: 0.55 },
            { r: 2.87, a: 0.16, d: 0.4 },
          ]
        : [
            { r: 1.0, a: 1.0, d: 1.0 },
            { r: 2.0, a: 0.42, d: 0.78 },
            { r: 2.756, a: 0.24, d: 0.58 },
            { r: 4.07, a: 0.12, d: 0.36 },
          ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * p.r, t);
        if (dark) {
          osc.frequency.exponentialRampToValueAtTime(freq * p.r * 0.975, t + dur * p.d);
        }
        const g = ctx.createGain();
        this._env(g, t, 0.008, dur * p.d, vol * p.a * 0.5);
        osc.connect(g);
        this._routeVoice(ctx, g, bus, wetBus, 0.45, pan);
        osc.start(t);
        osc.stop(t + dur * p.d + 0.06);
      });
    }

    _playStarHarp(ctx, freq, t, dur, vol, bus, wetBus, pan = 0) {
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, t);

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(Math.min(5800, freq * 4), t);
      lpf.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.5), t + dur * 0.8);

      const g1 = ctx.createGain();
      this._env(g1, t, 0.007, dur, vol);

      const g2 = ctx.createGain();
      this._env(g2, t, 0.005, dur * 0.55, vol * 0.25);

      osc1.connect(g1).connect(lpf);
      osc2.connect(g2).connect(lpf);
      this._routeVoice(ctx, lpf, bus, wetBus, 0.48, pan);

      const stopAt = t + dur + 0.06;
      osc1.start(t);
      osc2.start(t);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
    }

    // ==================== DYNAMIC ADAPTIVE BGM ENGINE ====================

    setBgmScene(scene, san = 70) {
      const normalized = scene ? String(scene) : null;
      this._bgmSan = clamp(san, 0, 100);

      if (!normalized || normalized === 'none') {
        this._bgmScene = null;
        this._stopBgmScheduler();
        return;
      }

      const sceneChanged = this._bgmScene !== normalized;
      this._bgmScene = normalized;
      if (sceneChanged) {
        this._bgmStep = 0;
        if (this.ctx) {
          this._nextBeatTime = this.ctx.currentTime + 0.06;
        }
      }

      if (this.ctx && !this._prefs.muted && this._prefs.bgmEnabled) {
        this._startBgmScheduler();
      }
    }

    updateBgmSan(san) {
      this._bgmSan = clamp(san, 0, 100);
    }

    _startBgmScheduler() {
      if (this._bgmTimer !== null) return;
      if (!this.ctx || this._prefs.muted || !this._prefs.bgmEnabled) return;
      if (!this._bgmScene || this._bgmScene === 'none') return;

      this._nextBeatTime = Math.max(this._nextBeatTime, this.ctx.currentTime + 0.05);
      this._bgmTimer = setInterval(() => this._tickBgm(), 220);
      this._tickBgm();
    }

    _stopBgmScheduler() {
      if (this._bgmTimer !== null) {
        clearInterval(this._bgmTimer);
        this._bgmTimer = null;
      }
    }

    _getSceneStepDuration(scene) {
      switch (scene) {
        case 'lobby':
          return 0.42;
        case 'map':
          return 0.36;
        case 'battle':
          return 0.275;
        case 'gacha':
          return 0.31;
        default:
          return 0.38;
      }
    }

    _tickBgm() {
      if (!this.ctx || this._prefs.muted || !this._prefs.bgmEnabled || !this._bgmScene) {
        this._stopBgmScheduler();
        return;
      }
      if (this.ctx.state === 'suspended') return;

      const now = this.ctx.currentTime;
      // Recover gracefully after tab sleep so missed beats do not burst
      if (this._nextBeatTime < now - 0.15) {
        this._nextBeatTime = now + 0.05;
      }

      const lookahead = 0.36;
      const stepDur = this._getSceneStepDuration(this._bgmScene);

      while (this._nextBeatTime < now + lookahead) {
        this._scheduleBgmStep(this._bgmScene, this._bgmStep, this._nextBeatTime, stepDur);
        this._nextBeatTime += stepDur;
        this._bgmStep += 1;
      }
    }

    _scheduleBgmStep(scene, step, t, stepDur) {
      const bus = this.bgmBus;
      const wet = this.bgmWetBus;
      if (!bus || !wet) return;

      if (scene === 'lobby') {
        // Serene D-minor pentatonic Guqin + breathing Xiao pad (32-step cycle)
        const s = step % 32;
        const guqinPhrase = {
          0: { f: 146.83, d: 2.2, v: 0.24, p: -0.15 }, // D3 drone
          2: { f: 293.66, d: 1.4, v: 0.22, p: 0.1, slide: true }, // D4
          4: { f: 440.0, d: 1.5, v: 0.22, p: 0.2 }, // A4
          6: { f: 523.25, d: 1.3, v: 0.2, p: -0.1 }, // C5
          8: { f: 587.33, d: 2.4, v: 0.25, p: 0.15, slide: true }, // D5
          12: { f: 440.0, d: 1.4, v: 0.19, p: -0.2 }, // A4
          14: { f: 392.0, d: 1.6, v: 0.21, p: 0.05 }, // G4
          16: { f: 174.61, d: 2.2, v: 0.22, p: -0.15 }, // F3 drone
          18: { f: 349.23, d: 1.5, v: 0.22, p: 0.12, slide: true }, // F4
          20: { f: 440.0, d: 1.4, v: 0.2, p: -0.1 }, // A4
          22: { f: 587.33, d: 1.5, v: 0.21, p: 0.2 }, // D5
          24: { f: 698.46, d: 2.3, v: 0.22, p: 0.1, slide: true }, // F5
          27: { f: 523.25, d: 1.2, v: 0.18, p: -0.15 }, // C5
          29: { f: 392.0, d: 1.5, v: 0.19, p: 0.1 }, // G4
        };
        const note = guqinPhrase[s];
        if (note) {
          this._playGuqin(this.ctx, note.f, t, note.d, note.v, bus, wet, {
            pan: note.p,
            slide: Boolean(note.slide),
            wet: 0.34,
          });
        }
        if (s === 0) {
          this._playXiao(this.ctx, 293.66, t, stepDur * 7.2, 0.11, bus, wet, -0.2);
          this._playBronzeBell(this.ctx, 293.66, t, 2.4, 0.09, bus, wet, 0.25, false);
        } else if (s === 16) {
          this._playXiao(this.ctx, 220.0, t, stepDur * 7.2, 0.1, bus, wet, 0.2);
        }
        return;
      }

      if (scene === 'map') {
        // Adventurous sparse Guqin + distant bronze chime (24-step cycle)
        const s = step % 24;
        const mapNotes = {
          0: { f: 146.83, d: 1.8, v: 0.24, p: -0.2 }, // D3
          1: { f: 220.0, d: 1.2, v: 0.18, p: 0.15 }, // A3
          3: { f: 349.23, d: 1.4, v: 0.21, p: -0.1, slide: true }, // F4
          6: { f: 440.0, d: 1.6, v: 0.22, p: 0.2 }, // A4
          9: { f: 392.0, d: 1.2, v: 0.19, p: 0 }, // G4
          12: { f: 196.0, d: 1.8, v: 0.22, p: -0.15 }, // G3
          14: { f: 293.66, d: 1.3, v: 0.2, p: 0.1 }, // D4
          16: { f: 523.25, d: 1.5, v: 0.22, p: 0.22, slide: true }, // C5
          19: { f: 440.0, d: 1.4, v: 0.19, p: -0.12 }, // A4
          21: { f: 349.23, d: 1.2, v: 0.17, p: 0.05 }, // F4
        };
        const note = mapNotes[s];
        if (note) {
          this._playGuqin(this.ctx, note.f, t, note.d, note.v, bus, wet, {
            pan: note.p,
            slide: Boolean(note.slide),
            wet: 0.3,
          });
        }
        if (s === 0 || s === 12) {
          this._playTaiko(this.ctx, t, 0.14, bus, wet, 0.85, -0.1);
        }
        if (s === 6) {
          this._playBronzeBell(this.ctx, 587.33, t, 2.0, 0.08, bus, wet, 0.32, false);
        } else if (s === 18) {
          this._playBronzeBell(this.ctx, 880.0, t, 2.1, 0.06, bus, wet, -0.32, false);
        }
        return;
      }

      if (scene === 'battle') {
        // Rhythmic muted Taiko war drums + heroic pentatonic Guqin + SAN-adaptive eldritch shimmer (16-step cycle)
        const s = step % 16;
        const san = this._bgmSan;
        const isUnsettled = san <= 40;
        const isMad = san <= 24;

        // Taiko war-drum cadence
        if (s === 0 || s === 8) {
          this._playTaiko(this.ctx, t, 0.28, bus, wet, 1.0, 0);
        } else if (s === 3 || s === 10 || s === 14) {
          this._playTaiko(this.ctx, t, 0.18, bus, wet, 1.18, s === 3 ? -0.2 : 0.2);
        } else if (s === 6 || s === 12) {
          this._playTaiko(this.ctx, t, 0.12, bus, wet, 0.9, 0.1);
        }

        // Heroic driving Guqin phrases (warps subtly into darker intervals at low SAN)
        const battleLead = {
          0: { f: 146.83, d: 0.95, v: 0.24, p: -0.2 },
          2: { f: 293.66, d: 0.7, v: 0.22, p: 0.15 },
          4: { f: isMad ? 311.13 : 349.23, d: 0.75, v: 0.23, p: -0.1, slide: true },
          6: { f: 440.0, d: 0.85, v: 0.24, p: 0.2 },
          8: { f: 146.83, d: 0.95, v: 0.23, p: -0.2 },
          10: { f: isUnsettled ? 415.3 : 523.25, d: 0.7, v: 0.22, p: 0.15 },
          12: { f: 587.33, d: 0.95, v: 0.25, p: -0.1, slide: true },
          14: { f: isMad ? 415.3 : 392.0, d: 0.7, v: 0.2, p: 0.2 },
        };
        const note = battleLead[s];
        if (note) {
          this._playGuqin(this.ctx, note.f, t, note.d, note.v, bus, wet, {
            pan: note.p,
            slide: Boolean(note.slide),
            wet: 0.24,
          });
        }

        // Low SAN eldritch harmonic shimmer drone
        if (isUnsettled && (s === 0 || s === 8)) {
          this._scheduleEldritchShimmer(this.ctx, t, stepDur * 7.5, san, bus, wet);
        }
        if (isMad && (s === 5 || s === 13)) {
          // Eerie bowed-glass tritone ghost ping
          this._playBronzeBell(this.ctx, s === 5 ? 622.25 : 415.3, t, 1.4, 0.06, bus, wet, s === 5 ? -0.4 : 0.4, true);
        }
        return;
      }

      if (scene === 'gacha') {
        // Celestial shimmering star-harp arpeggio (16-step cycle)
        const s = step % 16;
        const arp = [
          293.66, 440.0, 523.25, 659.25,
          783.99, 880.0, 1174.66, 880.0,
          392.0, 523.25, 659.25, 880.0,
          1046.5, 1174.66, 1318.51, 880.0,
        ];
        const freq = arp[s];
        const pan = ((s % 8) - 3.5) * 0.14;
        this._playStarHarp(this.ctx, freq, t, 1.35, 0.16, bus, wet, pan);
        if (s === 0 || s === 8) {
          this._playXiao(this.ctx, s === 0 ? 293.66 : 392.0, t, stepDur * 7.2, 0.08, bus, wet, 0);
          this._playBronzeBell(this.ctx, s === 0 ? 587.33 : 783.99, t, 2.1, 0.07, bus, wet, -pan, false);
        }
      }
    }

    _scheduleEldritchShimmer(ctx, t, dur, san, bus, wet) {
      const intensity = san <= 24 ? 1.0 : 0.52;
      const freqs = san <= 24 ? [146.83, 155.56, 207.65, 311.13] : [146.83, 155.56, 207.65];

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(san <= 24 ? 980 : 680, t);

      const master = ctx.createGain();
      this._linEnv(master, t, dur * 0.25, dur * 0.35, dur * 0.4, 0.085 * intensity);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(san <= 24 ? 3.4 : 1.8, t);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(san <= 24 ? 5.5 : 2.5, t);
      lfo.connect(lfoGain);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f * (idx % 2 === 0 ? 0.985 : 1.015), t + dur);
        lfoGain.connect(osc.frequency);

        const g = ctx.createGain();
        g.gain.setValueAtTime(1 / freqs.length, t);
        osc.connect(g).connect(lpf);
        osc.start(t);
        osc.stop(t + dur + 0.08);
      });

      lpf.connect(master);
      this._routeVoice(ctx, master, bus, wet, 0.55, 0);
      lfo.start(t);
      lfo.stop(t + dur + 0.08);
    }

    // ==================== MULTI-LAYERED ACOUSTIC FOLEY SFX ====================

    playUiClick() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Crisp carved jade / lacquered wood tap
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(540, t + 0.032);
      const g = ctx.createGain();
      this._env(g, t, 0.002, 0.035, 0.22);
      osc.connect(g);
      this._routeVoice(ctx, g, this.sfxBus, null, 0, 0);
      osc.start(t);
      osc.stop(t + 0.05);

      this._playNoise(ctx, t, 0.015, 'highpass', 2400, 3200, 1.2, 0.12, this.sfxBus);
    }

    playCardHover() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const nowMs = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      if (nowMs - this._lastHoverAt < 75) return;
      this._lastHoverAt = nowMs;

      const t = ctx.currentTime;
      // Ultra-subtle whisper-soft parchment brush
      this._playNoise(ctx, t, 0.045, 'bandpass', 1800, 2600, 1.8, 0.075, this.sfxBus, null, 0, 0);
    }

    playCardDraw() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Silky parchment slide + soft high-band air swoosh
      this._playNoise(ctx, t, 0.11, 'bandpass', 1200, 3100, 1.5, 0.22, this.sfxBus, this.sfxWetBus, 0.08, -0.08);
      this._playNoise(ctx, t + 0.015, 0.085, 'highpass', 3800, 4800, 0.9, 0.09, this.sfxBus, null, 0, 0.08);

      // Subtle paper snap body
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(125, t + 0.045);
      const g = ctx.createGain();
      this._env(g, t, 0.003, 0.045, 0.12);
      osc.connect(g);
      this._routeVoice(ctx, g, this.sfxBus, null, 0, 0);
      osc.start(t);
      osc.stop(t + 0.06);
    }

    playDeploy() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Weighty ancient stone-tablet sub-bass thud
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, t);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.22);
      const sg = ctx.createGain();
      this._env(sg, t, 0.005, 0.25, 0.56);
      sub.connect(sg);
      this._routeVoice(ctx, sg, this.sfxBus, this.sfxWetBus, 0.16, 0);
      sub.start(t);
      sub.stop(t + 0.28);

      // Stone grit impact transient
      this._playNoise(ctx, t, 0.065, 'lowpass', 1100, 260, 1.0, 0.32, this.sfxBus, this.sfxWetBus, 0.15, 0);

      // Warm bronze harmonic ring
      [293.66, 440.0, 587.33].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(1800, t);
        const g = ctx.createGain();
        this._env(g, t, 0.005, 0.24 - idx * 0.04, 0.16 / (idx + 1));
        osc.connect(lpf).connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.28, (idx - 1) * 0.15);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    }

    playAdvance() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Authoritative double war-drum cadence
      this._playTaiko(ctx, t, 0.45, this.sfxBus, this.sfxWetBus, 1.05, -0.15);
      this._playTaiko(ctx, t + 0.105, 0.52, this.sfxBus, this.sfxWetBus, 1.22, 0.15);

      // Bronze armor slide
      this._playNoise(ctx, t + 0.02, 0.16, 'bandpass', 1500, 3400, 2.2, 0.18, this.sfxBus, this.sfxWetBus, 0.2, 0);
      const ring = ctx.createOscillator();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(523.25, t + 0.04);
      ring.frequency.exponentialRampToValueAtTime(440.0, t + 0.22);
      const rg = ctx.createGain();
      this._env(rg, t + 0.04, 0.008, 0.18, 0.12);
      ring.connect(rg);
      this._routeVoice(ctx, rg, this.sfxBus, this.sfxWetBus, 0.25, 0);
      ring.start(t + 0.04);
      ring.stop(t + 0.25);
    }

    playAttack(kind) {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      if (kind === 'artillery') {
        // Whistling mortar arc -> deep boom -> fiery crackle
        const whistle = ctx.createOscillator();
        whistle.type = 'sine';
        whistle.frequency.setValueAtTime(1480, t);
        whistle.frequency.exponentialRampToValueAtTime(420, t + 0.14);
        const wg = ctx.createGain();
        this._env(wg, t, 0.01, 0.13, 0.16);
        whistle.connect(wg);
        this._routeVoice(ctx, wg, this.sfxBus, this.sfxWetBus, 0.2, -0.15);
        whistle.start(t);
        whistle.stop(t + 0.16);

        const impactT = t + 0.09;
        const boom = ctx.createOscillator();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(135, impactT);
        boom.frequency.exponentialRampToValueAtTime(34, impactT + 0.36);
        const bg = ctx.createGain();
        this._env(bg, impactT, 0.006, 0.38, 0.62);
        boom.connect(bg);
        this._routeVoice(ctx, bg, this.sfxBus, this.sfxWetBus, 0.28, 0);
        boom.start(impactT);
        boom.stop(impactT + 0.42);

        // Explosion rumble + fiery crackle
        this._playNoise(ctx, impactT, 0.32, 'lowpass', 900, 140, 0.9, 0.42, this.sfxBus, this.sfxWetBus, 0.25, 0);
        this._playNoise(ctx, impactT + 0.02, 0.24, 'bandpass', 2800, 1200, 2.0, 0.2, this.sfxBus, this.sfxWetBus, 0.22, 0.2);
        return;
      }

      if (kind === 'aerial') {
        // High rushing gale dive + sharp crystalline wind-slash
        this._playNoise(ctx, t, 0.22, 'bandpass', 2600, 680, 1.8, 0.3, this.sfxBus, this.sfxWetBus, 0.22, -0.2);

        const slash = ctx.createOscillator();
        slash.type = 'triangle';
        slash.frequency.setValueAtTime(1280, t + 0.02);
        slash.frequency.exponentialRampToValueAtTime(480, t + 0.19);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(3200, t + 0.02);
        const sg = ctx.createGain();
        this._env(sg, t + 0.02, 0.006, 0.19, 0.26);
        slash.connect(lpf).connect(sg);
        this._routeVoice(ctx, sg, this.sfxBus, this.sfxWetBus, 0.25, 0.18);
        slash.start(t + 0.02);
        slash.stop(t + 0.24);

        const shimmer = ctx.createOscillator();
        shimmer.type = 'sine';
        shimmer.frequency.setValueAtTime(1760, t + 0.03);
        shimmer.frequency.exponentialRampToValueAtTime(880, t + 0.16);
        const shg = ctx.createGain();
        this._env(shg, t + 0.03, 0.004, 0.14, 0.14);
        shimmer.connect(shg);
        this._routeVoice(ctx, shg, this.sfxBus, this.sfxWetBus, 0.3, 0.22);
        shimmer.start(t + 0.03);
        shimmer.stop(t + 0.19);
        return;
      }

      // 'beast' / 'titan' / melee: wind whoosh + metallic FM blade clang + deep impact crunch
      const isTitan = kind === 'titan';
      this._playNoise(ctx, t, 0.09, 'bandpass', 520, 1950, 1.4, 0.22, this.sfxBus, null, 0, -0.12);

      // Metallic FM blade clang (non-integer carrier:modulator ratio)
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(isTitan ? 640 : 812, t + 0.015);
      const modGain = ctx.createGain();
      this._env(modGain, t + 0.015, 0.002, 0.12, isTitan ? 240 : 320);

      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(isTitan ? 430 : 580, t + 0.015);
      mod.connect(modGain).connect(carrier.frequency);

      const clangGain = ctx.createGain();
      this._env(clangGain, t + 0.015, 0.003, 0.16, 0.24);
      carrier.connect(clangGain);
      this._routeVoice(ctx, clangGain, this.sfxBus, this.sfxWetBus, 0.24, 0.14);
      mod.start(t + 0.015);
      carrier.start(t + 0.015);
      mod.stop(t + 0.2);
      carrier.stop(t + 0.2);

      // Deep impact crunch
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(isTitan ? 165 : 195, t + 0.02);
      thud.frequency.exponentialRampToValueAtTime(isTitan ? 36 : 44, t + 0.2);
      const tg = ctx.createGain();
      this._env(tg, t + 0.02, 0.004, 0.2, isTitan ? 0.58 : 0.48);
      thud.connect(tg);
      this._routeVoice(ctx, tg, this.sfxBus, this.sfxWetBus, 0.15, 0);
      thud.start(t + 0.02);
      thud.stop(t + 0.24);

      this._playNoise(ctx, t + 0.02, 0.08, 'bandpass', 1400, 420, 1.2, 0.28, this.sfxBus, null, 0, 0);
    }

    playOrder() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Resonant ancient bronze singing-bowl
      [293.66, 588.5, 885.0].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const g = ctx.createGain();
        this._env(g, t, 0.025, 0.58 - i * 0.1, i === 0 ? 0.24 : 0.09);
        osc.connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.42, 0);
        osc.start(t);
        osc.stop(t + 0.65);
      });

      // Cascading jade pentatonic shimmer
      [392.0, 440.0, 587.33, 783.99].forEach((freq, i) => {
        this._playStarHarp(ctx, freq, t + i * 0.042, 0.48, 0.16, this.sfxBus, this.sfxWetBus, (i - 1.5) * 0.18);
      });
    }

    playCounterTrigger() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Dramatic dark occult bell
      this._playBronzeBell(ctx, 196.0, t, 0.72, 0.34, this.sfxBus, this.sfxWetBus, -0.15, true);

      // Sharp tritone sting
      [233.08, 329.63, 466.16].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + 0.015);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.52);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(1900, t);
        lpf.frequency.exponentialRampToValueAtTime(520, t + 0.5);
        const g = ctx.createGain();
        this._env(g, t + 0.015, 0.008, 0.52, 0.16);
        osc.connect(lpf).connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.4, (i - 1) * 0.2);
        osc.start(t + 0.015);
        osc.stop(t + 0.58);
      });

      this._playNoise(ctx, t, 0.11, 'bandpass', 2400, 900, 3.0, 0.16, this.sfxBus, this.sfxWetBus, 0.25, 0.15);
    }

    playTurnGong() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Felt mallet thump
      const mallet = ctx.createOscillator();
      mallet.type = 'sine';
      mallet.frequency.setValueAtTime(140, t);
      mallet.frequency.exponentialRampToValueAtTime(55, t + 0.14);
      const mg = ctx.createGain();
      this._env(mg, t, 0.006, 0.16, 0.34);
      mallet.connect(mg);
      this._routeVoice(ctx, mg, this.sfxBus, this.sfxWetBus, 0.25, 0);
      mallet.start(t);
      mallet.stop(t + 0.2);

      // Authentic Chinese bronze temple gong inharmonic partials
      const partials = [
        { f: 110.0, a: 0.34, d: 1.45 },
        { f: 111.6, a: 0.22, d: 1.4 },
        { f: 165.4, a: 0.18, d: 1.1 },
        { f: 233.8, a: 0.14, d: 0.9 },
        { f: 311.2, a: 0.11, d: 0.72 },
        { f: 446.0, a: 0.07, d: 0.52 },
        { f: 587.5, a: 0.04, d: 0.38 },
      ];
      partials.forEach((p, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 2 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(p.f, t);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(1800, t);
        const g = ctx.createGain();
        this._env(g, t, 0.025, p.d, p.a);
        osc.connect(lpf).connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.55, (idx % 2 === 0 ? -1 : 1) * 0.12);
        osc.start(t);
        osc.stop(t + p.d + 0.08);
      });
    }

    playMadnessWhisper() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Haunting Lovecraftian bowed-glass cluster
      const cluster = [185.0, 196.0, 261.63, 370.0];
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(3.2, t);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(4.5, t);
      lfo.connect(lfoGain);

      cluster.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.linearRampToValueAtTime(freq * 0.91, t + 0.85);
        lfoGain.connect(osc.frequency);

        const g = ctx.createGain();
        this._linEnv(g, t, 0.16, 0.2, 0.52, 0.11);
        osc.connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.62, (idx - 1.5) * 0.28);
        osc.start(t);
        osc.stop(t + 0.95);
      });
      lfo.start(t);
      lfo.stop(t + 0.95);

      // Eerie filtered whisper breath sweeping across stereo field
      this._playNoise(ctx, t + 0.05, 0.72, 'bandpass', 1050, 2150, 4.2, 0.15, this.sfxBus, this.sfxWetBus, 0.55, -0.35);
      this._playNoise(ctx, t + 0.18, 0.6, 'bandpass', 1900, 780, 4.5, 0.12, this.sfxBus, this.sfxWetBus, 0.55, 0.35);
    }

    playGachaMeteor(maxRarity = 'rare') {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const climaxSec = 0.72;

      const peakFreq =
        maxRarity === 'mythic' ? 1174.66 : maxRarity === 'legendary' ? 880.0 : maxRarity === 'epic' ? 659.25 : 587.33;

      // Rising sub-bass swell
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(62, t);
      sub.frequency.exponentialRampToValueAtTime(165, t + climaxSec);
      const sg = ctx.createGain();
      this._linEnv(sg, t, 0.18, 0.42, 0.15, 0.36);
      sub.connect(sg);
      this._routeVoice(ctx, sg, this.sfxBus, this.sfxWetBus, 0.28, 0);
      sub.start(t);
      sub.stop(t + climaxSec + 0.08);

      // Celestial shimmer swell
      [196.0, 293.66, 440.0].forEach((base, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(peakFreq * (idx === 0 ? 0.5 : idx === 1 ? 1.0 : 1.5), t + climaxSec);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(700, t);
        lpf.frequency.exponentialRampToValueAtTime(4200, t + climaxSec);
        const g = ctx.createGain();
        this._linEnv(g, t, 0.12, 0.5, 0.14, 0.16);
        osc.connect(lpf).connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.5, (idx - 1) * 0.25);
        osc.start(t);
        osc.stop(t + climaxSec + 0.08);
      });

      // Meteor air-rush sweep
      this._playNoise(ctx, t, climaxSec, 'bandpass', 420, 3200, 1.8, 0.22, this.sfxBus, this.sfxWetBus, 0.4, 0);

      // Sample-accurate impact reveal at climax
      this.playReveal(maxRarity, climaxSec);
    }

    playReveal(rarity = 'common', delaySec = 0) {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime + Math.max(0, Number(delaySec) || 0);

      if (rarity === 'mythic') {
        // Breathtaking 6-voice celestial supernova + deep sub-boom + temple gong + high pentatonic waterfall
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(115, t);
        sub.frequency.exponentialRampToValueAtTime(38, t + 0.72);
        const sg = ctx.createGain();
        this._env(sg, t, 0.008, 0.74, 0.65);
        sub.connect(sg);
        this._routeVoice(ctx, sg, this.sfxBus, this.sfxWetBus, 0.3, 0);
        sub.start(t);
        sub.stop(t + 0.8);

        this._playBronzeBell(ctx, 146.83, t, 1.6, 0.4, this.sfxBus, this.sfxWetBus, 0, false);

        const voices = [293.66, 392.0, 440.0, 587.33, 783.99, 1174.66];
        voices.forEach((f, i) => {
          const osc = ctx.createOscillator();
          osc.type = i % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, t + i * 0.05);
          const lpf = ctx.createBiquadFilter();
          lpf.type = 'lowpass';
          lpf.frequency.setValueAtTime(4200, t + i * 0.05);
          const g = ctx.createGain();
          this._env(g, t + i * 0.05, 0.014, 1.05, 0.24);
          osc.connect(lpf).connect(g);
          this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.52, (i - 2.5) * 0.2);
          osc.start(t + i * 0.05);
          osc.stop(t + i * 0.05 + 1.15);
        });

        // Sparkling high pentatonic waterfall
        [1174.66, 1567.98, 1760.0, 2349.32].forEach((f, i) => {
          this._playStarHarp(ctx, f, t + 0.18 + i * 0.06, 0.75, 0.14, this.sfxBus, this.sfxWetBus, (i % 2 === 0 ? -1 : 1) * 0.35);
        });
        return;
      }

      if (rarity === 'legendary') {
        // Triumphant golden brass-bell fanfare + deep gong + sparkle cascade
        this._playBronzeBell(ctx, 196.0, t, 1.15, 0.32, this.sfxBus, this.sfxWetBus, 0, false);

        [293.66, 440.0, 587.33, 880.0].forEach((f, i) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t + i * 0.055);
          const lpf = ctx.createBiquadFilter();
          lpf.type = 'lowpass';
          lpf.frequency.setValueAtTime(3400, t + i * 0.055);
          lpf.frequency.exponentialRampToValueAtTime(1100, t + i * 0.055 + 0.65);
          const g = ctx.createGain();
          this._env(g, t + i * 0.055, 0.012, 0.72, 0.24);
          osc.connect(lpf).connect(g);
          this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.45, (i - 1.5) * 0.22);
          osc.start(t + i * 0.055);
          osc.stop(t + i * 0.055 + 0.8);
        });

        [880.0, 1174.66, 1567.98].forEach((f, i) => {
          this._playStarHarp(ctx, f, t + 0.16 + i * 0.055, 0.55, 0.13, this.sfxBus, this.sfxWetBus, (i - 1) * 0.3);
        });
        return;
      }

      if (rarity === 'epic') {
        // Lush amethyst 3-note harp arpeggio + chime shimmer
        [329.63, 440.0, 659.25].forEach((f, i) => {
          this._playStarHarp(ctx, f, t + i * 0.055, 0.58, 0.22, this.sfxBus, this.sfxWetBus, (i - 1) * 0.22);
        });
        this._playBronzeBell(ctx, 659.25, t + 0.12, 0.65, 0.14, this.sfxBus, this.sfxWetBus, 0.25, false);
        return;
      }

      if (rarity === 'rare') {
        // Bright sapphire crystal chime
        [587.33, 880.0, 1174.66].forEach((f, i) => {
          this._playStarHarp(ctx, f, t + i * 0.045, 0.42, 0.18, this.sfxBus, this.sfxWetBus, (i - 1) * 0.2);
        });
        return;
      }

      // 'common': crisp tactile card flip snap
      this._playNoise(ctx, t, 0.055, 'bandpass', 1600, 3200, 1.8, 0.22, this.sfxBus, this.sfxWetBus, 0.08, 0);
      const tap = ctx.createOscillator();
      tap.type = 'triangle';
      tap.frequency.setValueAtTime(640, t);
      tap.frequency.exponentialRampToValueAtTime(320, t + 0.04);
      const tg = ctx.createGain();
      this._env(tg, t, 0.003, 0.045, 0.18);
      tap.connect(tg);
      this._routeVoice(ctx, tg, this.sfxBus, null, 0, 0);
      tap.start(t);
      tap.stop(t + 0.06);
    }

    playGrandEntrance(rarity = 'legendary') {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Monumental battlefield entrance slam
      this._playTaiko(ctx, t, 0.56, this.sfxBus, this.sfxWetBus, 0.78, 0);
      this._playNoise(ctx, t, 0.08, 'lowpass', 950, 220, 1.0, 0.28, this.sfxBus, this.sfxWetBus, 0.25, 0);

      // Heroic gong fanfare scaled by rarity
      this.playReveal(rarity, 0.04);
    }

    playLevelUp() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Ascending crystalline star-awakening chime
      [440.0, 587.33, 659.25, 880.0, 1174.66].forEach((f, i) => {
        this._playStarHarp(ctx, f, t + i * 0.06, 0.62, 0.19, this.sfxBus, this.sfxWetBus, (i - 2) * 0.16);
      });
      this._playBronzeBell(ctx, 880.0, t + 0.24, 0.85, 0.15, this.sfxBus, this.sfxWetBus, 0, false);
    }

    playVictory() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Heroic Chinese pentatonic bronze-bell & guzheng victory cadence
      this._playTaiko(ctx, t, 0.42, this.sfxBus, this.sfxWetBus, 0.9, 0);
      this._playBronzeBell(ctx, 293.66, t, 1.4, 0.26, this.sfxBus, this.sfxWetBus, -0.2, false);

      const notes = [293.66, 329.63, 440.0, 587.33, 880.0];
      notes.forEach((freq, i) => {
        this._playGuqin(ctx, freq, t + i * 0.105, 1.05, 0.28, this.sfxBus, this.sfxWetBus, {
          pan: (i - 2) * 0.16,
          slide: i === 3 || i === 4,
          wet: 0.4,
        });
      });
      this._playBronzeBell(ctx, 587.33, t + 0.42, 1.5, 0.22, this.sfxBus, this.sfxWetBus, 0.2, false);
    }

    playDefeat() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Solemn low temple bell + descending minor strings
      this._playBronzeBell(ctx, 110.0, t, 1.6, 0.32, this.sfxBus, this.sfxWetBus, 0, true);

      [220.0, 196.0, 164.81, 130.81].forEach((freq, i) => {
        const start = t + i * 0.16;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.985, start + 0.58);

        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(720, start);
        lpf.frequency.exponentialRampToValueAtTime(320, start + 0.55);

        const g = ctx.createGain();
        this._linEnv(g, start, 0.04, 0.12, 0.44, 0.2);
        osc.connect(lpf).connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.45, (i - 1.5) * 0.15);
        osc.start(start);
        osc.stop(start + 0.65);
      });
    }

    playComboChime(streak = 2) {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Chinese pentatonic scale: C5, D5, E5, G5, A5, C6, D6, E6
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const raw = Number(streak);
      const step = Number.isFinite(raw) ? Math.floor(raw) : 2;
      const idx = clamp(step - 1, 0, scale.length - 1);
      const freq = scale[idx];
      const pan = ((idx % 4) - 1.5) * 0.1;

      // Jade bell partials (pure fundamental + crystalline 2x/3.01x overtones)
      const partials = [
        { r: 1.0, a: 0.24, d: 0.48 },
        { r: 2.0, a: 0.11, d: 0.34 },
        { r: 3.01, a: 0.045, d: 0.22 },
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * p.r, t);
        const g = ctx.createGain();
        this._env(g, t, 0.004, p.d, p.a);
        osc.connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.38, pan);
        osc.start(t);
        osc.stop(t + p.d + 0.06);
      });

      // Delicate jade striker transient
      this._playNoise(ctx, t, 0.022, 'bandpass', Math.min(6000, freq * 2.4), Math.min(4200, freq * 1.8), 2.8, 0.09, this.sfxBus, this.sfxWetBus, 0.18, pan);
    }

    playBossEnrage() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Deep resonant temple bronze gong + war-drum shockwave
      this._playTaiko(ctx, t, 0.54, this.sfxBus, this.sfxWetBus, 0.72, 0);
      this._playBronzeBell(ctx, 98.0, t, 1.85, 0.38, this.sfxBus, this.sfxWetBus, 0, true);

      // Low sub-bass sweep (110Hz -> 38Hz)
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, t);
      sub.frequency.exponentialRampToValueAtTime(38, t + 0.88);
      const sg = ctx.createGain();
      this._env(sg, t, 0.01, 0.92, 0.62);
      sub.connect(sg);
      this._routeVoice(ctx, sg, this.sfxBus, this.sfxWetBus, 0.3, 0);
      sub.start(t);
      sub.stop(t + 0.98);

      // Ominous eldritch minor-second brass swell (D3 + Eb3 + octave voices)
      const cluster = [146.83, 155.56, 293.66, 311.13];
      cluster.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx < 2 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, t + 0.04);
        osc.frequency.linearRampToValueAtTime(freq * (idx % 2 === 0 ? 0.992 : 1.008), t + 1.15);

        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(340, t + 0.04);
        lpf.frequency.exponentialRampToValueAtTime(1850, t + 0.38);
        lpf.frequency.exponentialRampToValueAtTime(420, t + 1.15);
        lpf.Q.setValueAtTime(1.6, t + 0.04);

        const g = ctx.createGain();
        this._linEnv(g, t + 0.04, 0.16, 0.32, 0.6, idx < 2 ? 0.13 : 0.09);
        osc.connect(lpf).connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.52, (idx % 2 === 0 ? -1 : 1) * 0.25);
        osc.start(t + 0.04);
        osc.stop(t + 1.2);
      });

      // Dark roaring wind sweep
      this._playNoise(ctx, t + 0.03, 0.92, 'bandpass', 240, 920, 1.4, 0.24, this.sfxBus, this.sfxWetBus, 0.42, 0);
    }

    playLethalPing() {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Subtle metallic blade-draw whisper
      this._playNoise(ctx, t, 0.12, 'bandpass', 2600, 6400, 2.6, 0.1, this.sfxBus, this.sfxWetBus, 0.25, -0.1);

      // Subtle FM metallic blade shimmer (non-integer ratio)
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(2110, t);
      const modGain = ctx.createGain();
      this._env(modGain, t, 0.002, 0.18, 260);

      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(1480, t);
      mod.connect(modGain).connect(carrier.frequency);

      const cg = ctx.createGain();
      this._env(cg, t, 0.003, 0.26, 0.12);
      carrier.connect(cg);
      this._routeVoice(ctx, cg, this.sfxBus, this.sfxWetBus, 0.35, 0.08);
      mod.start(t);
      carrier.start(t);
      mod.stop(t + 0.3);
      carrier.stop(t + 0.3);

      // Crisp crystalline octave ping
      [1760.0, 2637.02].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + 0.025);
        const g = ctx.createGain();
        this._env(g, t + 0.025, 0.004, 0.36 - i * 0.08, i === 0 ? 0.1 : 0.05);
        osc.connect(g);
        this._routeVoice(ctx, g, this.sfxBus, this.sfxWetBus, 0.4, i === 0 ? -0.12 : 0.12);
        osc.start(t + 0.025);
        osc.stop(t + 0.44);
      });
    }

    /** Crisp layered collision SFX triggered at the exact millisecond of impact/hit-stop. */
    playImpactHit(kind = 'beast', isHeavy = false, isLethal = false) {
      const ctx = this._ensureSfx();
      if (!ctx) return;
      const t = ctx.currentTime;

      if (kind === 'artillery') {
        // Fiery mortar detonation: low shockwave + wide crackling explosion burst
        this._playTaiko(ctx, t, isHeavy ? 0.56 : 0.42, this.sfxBus, this.sfxWetBus, 0.68, 0);
        this._playNoise(ctx, t, 0.36, 'lowpass', 2400, 260, 0.9, isHeavy ? 0.36 : 0.28, this.sfxBus, this.sfxWetBus, 0.34, 0);
        this._playNoise(ctx, t, 0.14, 'bandpass', 1600, 620, 1.4, 0.22, this.sfxBus, this.sfxWetBus, 0.22, 0.08);
      } else if (kind === 'titan' || isHeavy) {
        // Colossal ground-crushing slam: sub-bass drop + bronze crunch
        this._playTaiko(ctx, t, 0.58, this.sfxBus, this.sfxWetBus, 0.65, 0);
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(102, t);
        sub.frequency.exponentialRampToValueAtTime(34, t + 0.32);
        const sg = ctx.createGain();
        this._env(sg, t, 0.004, 0.34, 0.52);
        sub.connect(sg);
        this._routeVoice(ctx, sg, this.sfxBus, this.sfxWetBus, 0.2, 0);
        sub.start(t);
        sub.stop(t + 0.38);
        this._playNoise(ctx, t, 0.18, 'bandpass', 1900, 480, 1.5, 0.26, this.sfxBus, this.sfxWetBus, 0.24, 0);
      } else if (kind === 'aerial') {
        // High-speed razor wind-blade slice + crisp steel chime
        this._playNoise(ctx, t, 0.16, 'bandpass', 3600, 1150, 2.2, 0.22, this.sfxBus, this.sfxWetBus, 0.26, 0.12);
        this._playBronzeBell(ctx, 1174.66, t, 0.22, 0.09, this.sfxBus, this.sfxWetBus, -0.1, false);
      } else if (kind === 'ambush') {
        // Sudden chilling fang-snap + sharp dissonant metallic sting
        this._playNoise(ctx, t, 0.12, 'bandpass', 4200, 1400, 2.6, 0.24, this.sfxBus, this.sfxWetBus, 0.28, -0.15);
        this._playBronzeBell(ctx, 622.25, t, 0.34, 0.14, this.sfxBus, this.sfxWetBus, 0.15, true);
      } else {
        // Punchy feral claw / melee crunch
        this._playTaiko(ctx, t, 0.34, this.sfxBus, this.sfxWetBus, 1.15, 0);
        this._playNoise(ctx, t, 0.11, 'bandpass', 2500, 780, 1.8, 0.22, this.sfxBus, this.sfxWetBus, 0.2, 0);
      }

      if (isLethal) {
        // Triumphant finishing blow resonant temple gong + luminous fifth chord
        this._playBronzeBell(ctx, 146.83, t + 0.02, 1.5, 0.36, this.sfxBus, this.sfxWetBus, 0, false);
        this._playBronzeBell(ctx, 440.0, t + 0.04, 1.1, 0.18, this.sfxBus, this.sfxWetBus, -0.2, false);
        this._playBronzeBell(ctx, 587.33, t + 0.06, 1.2, 0.16, this.sfxBus, this.sfxWetBus, 0.2, false);
      }
    }
  }

  SHF.sound = new SoundEngine();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SHF.sound;
  }
})(typeof window !== 'undefined' ? window : globalThis);
