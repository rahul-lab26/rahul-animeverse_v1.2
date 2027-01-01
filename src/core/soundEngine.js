// Local-first procedural Web Audio API sound synthesizer

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  ensureContext() {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  playTone(freqStart, freqEnd, duration = 0.22, type = 'sine', gainVal = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  playCharge() {
    this.playTone(220, 440, 0.25, 'sine', 0.06);
  }

  playActivate() {
    this.playTone(320, 720, 0.3, 'triangle', 0.08);
  }

  playExplosion() {
    this.playTone(150, 42, 0.55, 'sawtooth', 0.12);
    this.playTone(540, 110, 0.45, 'sine', 0.08);
  }

  playLightning() {
    this.playTone(880, 260, 0.18, 'sawtooth', 0.06);
  }
}

export const soundEngine = new SoundEngine();
