const AUDIO_STORAGE_KEY = 'rangers_apprentice_audio_v1';

const DEFAULT_AUDIO_SETTINGS = {
  muted: false,
  master: 0.8,
  sfx: 0.85,
  ambient: 0.7,
  ui: 0.85
};

/**
 * Procedural Web Audio synthesizer with 4-bus mixer (Master, SFX, Ambient/Forest, UI/Alerts)
 * persisted in localStorage and applied immediately across Singleplayer & Multiplayer.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.uiGain = null;
    this.windGain = null;
    this.senseOsc = null;
    this.senseGain = null;
    this.initialized = false;

    this.settings = this._loadSettings();
  }

  _loadSettings() {
    try {
      const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          muted: Boolean(parsed.muted),
          master: this._clamp01(parsed.master, DEFAULT_AUDIO_SETTINGS.master),
          sfx: this._clamp01(parsed.sfx, DEFAULT_AUDIO_SETTINGS.sfx),
          ambient: this._clamp01(parsed.ambient, DEFAULT_AUDIO_SETTINGS.ambient),
          ui: this._clamp01(parsed.ui, DEFAULT_AUDIO_SETTINGS.ui)
        };
      }
    } catch (_) {}
    return { ...DEFAULT_AUDIO_SETTINGS };
  }

  _saveSettings() {
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (_) {}
  }

  _clamp01(val, fallback) {
    return typeof val === 'number' && !Number.isNaN(val) ? Math.max(0, Math.min(1, val)) : fallback;
  }

  getSettings() {
    return { ...this.settings };
  }

  updateSettings(partial) {
    if (typeof partial.muted === 'boolean') this.settings.muted = partial.muted;
    if (typeof partial.master === 'number') this.settings.master = this._clamp01(partial.master, this.settings.master);
    if (typeof partial.sfx === 'number') this.settings.sfx = this._clamp01(partial.sfx, this.settings.sfx);
    if (typeof partial.ambient === 'number') this.settings.ambient = this._clamp01(partial.ambient, this.settings.ambient);
    if (typeof partial.ui === 'number') this.settings.ui = this._clamp01(partial.ui, this.settings.ui);
    this._saveSettings();
    this._applyGains();
  }

  resetSettings() {
    this.settings = { ...DEFAULT_AUDIO_SETTINGS };
    this._saveSettings();
    this._applyGains();
    return this.getSettings();
  }

  _applyGains() {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const masterLevel = this.settings.muted ? 0 : this.settings.master * 0.55;
    this.masterGain.gain.setTargetAtTime(masterLevel, t, 0.025);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx, t, 0.025);
    this.ambientGain.gain.setTargetAtTime(this.settings.ambient, t, 0.03);
    this.uiGain.gain.setTargetAtTime(this.settings.ui, t, 0.025);
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      this._applyGains();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.ambientGain = this.ctx.createGain();
    this.uiGain = this.ctx.createGain();

    this.sfxGain.connect(this.masterGain);
    this.ambientGain.connect(this.masterGain);
    this.uiGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this._startAmbientWind();
    this._setupSenseHum();
    this.initialized = true;
    this._applyGains();
  }

  _createNoiseBuffer(seconds = 1.5) {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.floor(sr * seconds), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _startAmbientWind() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(3.0);
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.07;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.ambientGain);
    src.start();
  }

  _setupSenseHum() {
    this.senseOsc = this.ctx.createOscillator();
    this.senseOsc.type = 'sine';
    this.senseOsc.frequency.value = 112;

    this.senseGain = this.ctx.createGain();
    this.senseGain.gain.value = 0.0;

    this.senseOsc.connect(this.senseGain);
    this.senseGain.connect(this.uiGain);
    this.senseOsc.start();
  }

  setWindLevel(strength) {
    if (!this.windGain || !this.ctx) return;
    const target = Math.min(0.18, 0.04 + strength * 0.022);
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  /** Soft grass/pine-needle footsteps routed through SFX bus */
  playFootstep(crouched = false, sprinting = false) {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(0.09);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = crouched ? 420 : sprinting ? 780 : 580;
    bp.Q.value = 1.2;

    const g = this.ctx.createGain();
    const vol = crouched ? 0.032 : sprinting ? 0.095 : 0.06;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

    noise.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    noise.start(t);
  }

  playBowDraw() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(195, t + 0.35);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playBowRelease(power = 1) {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210 + power * 110, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.16);
    g.gain.setValueAtTime(0.18 * (0.5 + power * 0.5), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(0.22);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, t);
    bp.frequency.exponentialRampToValueAtTime(600, t + 0.2);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
  }

  playKnifeThrow() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(0.18);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, t);
    bp.frequency.exponentialRampToValueAtTime(900, t + 0.16);
    bp.Q.value = 2.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    noise.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    noise.start(t);
  }

  playImpact(kind = 'wood') {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (kind === 'headshot') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.12);
      g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    } else if (kind === 'flesh') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(170, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.12);
      g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    } else if (kind === 'clink') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1950, t);
      osc.frequency.exponentialRampToValueAtTime(1320, t + 0.18);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.09);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    }

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  playWhistle() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, t);
    osc.frequency.linearRampToValueAtTime(1540, t + 0.14);
    osc.frequency.setValueAtTime(1480, t + 0.18);
    osc.frequency.linearRampToValueAtTime(1880, t + 0.36);
    osc.frequency.linearRampToValueAtTime(1720, t + 0.5);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.19, t + 0.04);
    g.gain.setValueAtTime(0.17, t + 0.38);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.54);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.56);
  }

  playHoof(isGallop = false) {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const base = isGallop ? 125 : 98;
    osc.frequency.setValueAtTime(base + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.065);
    g.gain.setValueAtTime(isGallop ? 0.13 : 0.075, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playHorseJump() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(0.18);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, t);
    bp.frequency.linearRampToValueAtTime(340, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    noise.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    noise.start(t);
  }

  playSenseToggle(active) {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(active ? 330 : 520, t);
    osc.frequency.exponentialRampToValueAtTime(active ? 660 : 280, t + 0.28);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.34);

    if (this.senseGain) {
      this.senseGain.gain.setTargetAtTime(active ? 0.038 : 0.0, t, 0.25);
    }
  }

  playAlert(level = 'suspicious') {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = level === 'spotted' ? 'sawtooth' : 'triangle';

    if (level === 'spotted') {
      osc.frequency.setValueAtTime(290, t);
      osc.frequency.setValueAtTime(390, t + 0.1);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    } else {
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.linearRampToValueAtTime(310, t + 0.16);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    }

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playPickup() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(760, t + 0.07);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playPlayerHit() {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  /** Quick Audio Test Sound for verifying Master / SFX / UI sliders */
  playTestSound(kind = 'sfx') {
    this.init();
    if (kind === 'ui') {
      this.playPickup();
      setTimeout(() => this.playAlert('suspicious'), 200);
    } else {
      this.playBowDraw();
      setTimeout(() => this.playBowRelease(0.95), 260);
    }
  }
}
