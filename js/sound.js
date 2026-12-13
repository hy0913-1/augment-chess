// Chess.com-inspired procedural Web Audio sound effects (zero external assets)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, endFreq, duration, type = 'triangle', gainVal = 0.22, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  move() {
    // Crisp wooden tap
    this._tone(220, 110, 0.075, 'triangle', 0.24);
    this._tone(440, 180, 0.035, 'sine', 0.1);
  }

  capture() {
    // Punchier capture thud
    this._tone(320, 85, 0.11, 'sawtooth', 0.16);
    this._tone(160, 65, 0.12, 'triangle', 0.26);
  }

  castle() {
    this._tone(240, 130, 0.07, 'triangle', 0.2);
    this._tone(300, 150, 0.08, 'triangle', 0.22, 0.075);
  }

  check() {
    this._tone(520, 480, 0.12, 'square', 0.12);
    this._tone(680, 620, 0.16, 'triangle', 0.18, 0.08);
  }

  promote() {
    this._tone(440, 440, 0.09, 'triangle', 0.18, 0);
    this._tone(554, 554, 0.09, 'triangle', 0.18, 0.07);
    this._tone(659, 659, 0.16, 'triangle', 0.22, 0.14);
  }

  augmentOpen() {
    this._tone(330, 440, 0.14, 'sine', 0.15, 0);
    this._tone(495, 660, 0.18, 'sine', 0.16, 0.08);
  }

  augmentPick(tier = 'silver') {
    if (tier === 'prism') {
      this._tone(523, 523, 0.1, 'triangle', 0.2, 0);
      this._tone(659, 659, 0.1, 'triangle', 0.2, 0.07);
      this._tone(784, 784, 0.12, 'triangle', 0.22, 0.14);
      this._tone(1046, 1046, 0.25, 'sine', 0.22, 0.21);
    } else if (tier === 'gold') {
      this._tone(440, 440, 0.1, 'triangle', 0.2, 0);
      this._tone(587, 587, 0.12, 'triangle', 0.22, 0.07);
      this._tone(880, 880, 0.22, 'sine', 0.2, 0.14);
    } else {
      this._tone(392, 392, 0.1, 'triangle', 0.18, 0);
      this._tone(523, 523, 0.18, 'sine', 0.18, 0.07);
    }
  }

  augmentTrigger() {
    this._tone(620, 920, 0.14, 'sine', 0.16);
  }

  gameOver(win = true) {
    if (win) {
      this._tone(392, 392, 0.12, 'triangle', 0.22, 0);
      this._tone(494, 494, 0.12, 'triangle', 0.22, 0.1);
      this._tone(587, 587, 0.12, 'triangle', 0.22, 0.2);
      this._tone(784, 784, 0.35, 'triangle', 0.24, 0.3);
    } else {
      this._tone(330, 300, 0.16, 'triangle', 0.2, 0);
      this._tone(294, 250, 0.25, 'triangle', 0.2, 0.15);
    }
  }
}

export const soundFX = new SoundFX();
