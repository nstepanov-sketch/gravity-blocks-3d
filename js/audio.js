(function (global) {
  const GB = (global.GB = global.GB || {});

  const SONGS = [
    "../01_komanda_santi_vpered.mp3",
    "../02_pozharnyj_otryad_santi.mp3",
    "../03_vyshe_oblakov_santyago.mp3",
    "../04_missiya_vypolnena_santi.mp3"
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.musicEnabled = false;
      this.songIdx = 0;
      this.audioEl = null;
    }

    _ensure() {
      if (!this.sfxEnabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    }

    _tone(freq, dur, type = "sine", vol = 0.14, slideTo = null, delay = 0) {
      const ctx = this._ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    pickup() {
      this._tone(420, 0.08, "triangle", 0.12, 620);
    }

    place() {
      // Crisp carved stone clack + warm wood resonance
      this._tone(160, 0.09, "triangle", 0.18, 95);
      this._tone(520, 0.06, "sine", 0.08, 390, 0.01);
    }

    holdSwap() {
      this._tone(380, 0.1, "sine", 0.12, 540);
      this._tone(540, 0.1, "sine", 0.11, 720, 0.06);
    }

    invalid() {
      this._tone(180, 0.12, "sawtooth", 0.07, 130);
    }

    clearLines(count, multiplier) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
      const boost = Math.min(3, Math.floor((multiplier - 1) / 3));
      const notes = Math.min(5, count + 2);
      for (let i = 0; i < notes; i++) {
        const f = scale[Math.min(scale.length - 1, i + boost)];
        this._tone(f, 0.24, "triangle", 0.16, f * 1.01, i * 0.055);
      }
    }

    gemCollect(idx) {
      const f = 920 + (idx % 5) * 140;
      this._tone(f, 0.18, "sine", 0.11, f * 1.25, idx * 0.04);
    }

    bomb() {
      this._tone(140, 0.32, "sawtooth", 0.18, 42);
      this._tone(260, 0.22, "triangle", 0.14, 65, 0.02);
    }

    gravityWave() {
      // Dramatic golden downward whoosh + harmonic chord shimmer!
      this._tone(680, 0.45, "sine", 0.16, 110);
      this._tone(340, 0.5, "triangle", 0.14, 72, 0.04);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, 0.3, "sine", 0.09, f * 1.04, 0.15 + i * 0.05);
      });
    }

    levelUp() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this._tone(f, 0.28, "triangle", 0.16, null, i * 0.08);
      });
    }

    click() {
      this._tone(640, 0.05, "sine", 0.09, 780);
    }

    setMusic(on) {
      this.musicEnabled = on;
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.volume = 0.28;
        this.audioEl.addEventListener("ended", () => {
          this.songIdx = (this.songIdx + 1) % SONGS.length;
          if (this.musicEnabled) {
            this.audioEl.src = SONGS[this.songIdx];
            this.audioEl.play().catch(() => {});
          }
        });
      }
      if (on) {
        if (!this.audioEl.src) this.audioEl.src = SONGS[this.songIdx];
        this.audioEl.play().catch(() => {});
      } else {
        this.audioEl.pause();
      }
    }
  }

  GB.SoundEngine = SoundEngine;
})(window);
