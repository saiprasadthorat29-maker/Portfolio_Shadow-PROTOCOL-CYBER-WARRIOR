// Procedural Web Audio soundscape for SHADOW PROTOCOL (zero external asset dependencies)
class ShadowAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.ambientGain = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.lastFootstep = 0;
  }

  init() {
    if (this.started || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);

      // Subtle low-pass filtered urban wind / cyber city ambience
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.14;

      noise.connect(filter);
      filter.connect(this.ambientGain);
      this.ambientGain.connect(this.master);
      noise.start();

      // Electric cyber-vehicle motor hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      const engFilter = this.ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 280;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(engFilter);
      engFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();

      this.started = true;
    } catch {
      // Ignore blocked audio context until next user gesture
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.05);
    }
  }

  updateVehicleEngine(inVehicle, speed) {
    if (!this.started || !this.ctx || !this.engineGain || !this.engineOsc) return;
    const now = this.ctx.currentTime;
    if (inVehicle && !this.muted) {
      const targetFreq = 58 + Math.min(180, Math.abs(speed) * 4.5);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.08 + Math.min(0.1, Math.abs(speed) * 0.003), now, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  playFootstep(elapsed, sprinting) {
    if (!this.started || this.muted || !this.ctx) return;
    const interval = sprinting ? 0.27 : 0.44;
    if (elapsed - this.lastFootstep < interval) return;
    this.lastFootstep = elapsed;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(sprinting ? 115 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.07);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playChime(type = 'interact') {
    if (!this.started || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs =
      type === 'mission'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'door'
        ? [310, 465]
        : [440, 660];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type === 'door' ? 'sine' : 'triangle';
      const t0 = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(type === 'door' ? 0.1 : 0.14, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }
}

export const shadowAudio = new ShadowAudioEngine();
