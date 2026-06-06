class SoundSynthesizer {
  private ctx: AudioContext | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private isMuted: boolean = false;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.isMuted) {
      this.stopAmbientHum();
    } else if (this.ctx && this.ctx.state === 'running') {
      this.startAmbientHum();
    }
  }

  playBeep(freq: number = 880, duration: number = 0.08, type: OscillatorType = 'sine', gainVal: number = 0.1) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gainNode.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Context init blocked by browser user-interaction rules", e);
    }
  }

  playSelect() {
    this.playBeep(1200, 0.04, 'triangle', 0.08);
  }

  playScannerSweep() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.35);

      gainNode.gain.setValueAtTime(0.05, this.ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.08, this.ctx.currentTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);

      // Low pass filter to make it sound futuristic
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, this.ctx.currentTime);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    } catch (e) {
      console.warn(e);
    }
  }

  playWarning() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const duration = 0.5;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(440, this.ctx.currentTime + duration / 2);
      osc.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + duration);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(440, this.ctx.currentTime);
      osc2.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + duration / 2);
      osc2.frequency.linearRampToValueAtTime(440, this.ctx.currentTime + duration);

      gainNode.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 0.05);
      gainNode.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + duration - 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(this.ctx.destination);

      osc.start();
      osc2.start();
      osc.stop(this.ctx.currentTime + duration);
      osc2.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn(e);
    }
  }

  startAmbientHum() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      if (this.humOsc) return; // Already running

      this.humOsc = this.ctx.createOscillator();
      this.humGain = this.ctx.createGain();

      // Deep cyberpunk carrier hum
      this.humOsc.type = 'sine';
      this.humOsc.frequency.setValueAtTime(55, this.ctx.currentTime); // Low A

      // Frequency modulation to create a slow rhythmic pulsing
      const fmOsc = this.ctx.createOscillator();
      const fmGain = this.ctx.createGain();
      fmOsc.frequency.setValueAtTime(0.5, this.ctx.currentTime); // 0.5Hz pulse
      fmGain.gain.setValueAtTime(2, this.ctx.currentTime); // 2Hz frequency variation

      fmOsc.connect(fmGain);
      fmGain.connect(this.humOsc.frequency);

      // Low level gain
      this.humGain.gain.setValueAtTime(0.02, this.ctx.currentTime);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(120, this.ctx.currentTime);

      this.humOsc.connect(filter);
      filter.connect(this.humGain);
      this.humGain.connect(this.ctx.destination);

      fmOsc.start();
      this.humOsc.start();
    } catch (e) {
      console.warn("Ambient Audio Blocked", e);
    }
  }

  stopAmbientHum() {
    try {
      if (this.humOsc) {
        this.humOsc.stop();
        this.humOsc.disconnect();
        this.humOsc = null;
      }
      if (this.humGain) {
        this.humGain.disconnect();
        this.humGain = null;
      }
    } catch (e) {
      console.warn(e);
    }
  }
}

export const synth = new SoundSynthesizer();
