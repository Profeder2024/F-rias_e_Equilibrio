// SISTEMA DE ÁUDIO PROCEDURAL WEB AUDIO API (ONDAS, TRÂNSITO, APITO, TROVÃO, ETS E MÚSICA MODERNA DE PRAIA)

class BeachAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.initialized = false;

    this.waveGain = null;
    this.trafficGain = null;
    this.rainGain = null;

    this.musicPlaying = false;
    this.currentTrack = "sunset";
    this.musicTimer = null;
    this.beatStep = 0;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.initialized = true;
    this._setupAmbientLoops();
  }

  _createNoiseBuffer(seconds = 3) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.5;
    }
    return buffer;
  }

  _setupAmbientLoops() {
    const noiseBuf = this._createNoiseBuffer(4);

    // 1. Som das Ondas da Praia (filtro passa-baixa com LFO lento)
    const waveSrc = this.ctx.createBufferSource();
    waveSrc.buffer = noiseBuf;
    waveSrc.loop = true;

    const waveFilter = this.ctx.createBiquadFilter();
    waveFilter.type = "lowpass";
    waveFilter.frequency.value = 380;

    this.waveGain = this.ctx.createGain();
    this.waveGain.gain.value = 0.06;

    const waveLFO = this.ctx.createOscillator();
    waveLFO.frequency.value = 0.14; // Vai e vem das ondas
    const waveLFOGain = this.ctx.createGain();
    waveLFOGain.gain.value = 0.045;
    waveLFO.connect(waveLFOGain);
    waveLFOGain.connect(this.waveGain.gain);

    waveSrc.connect(waveFilter);
    waveFilter.connect(this.waveGain);
    this.waveGain.connect(this.ctx.destination);
    waveSrc.start();
    waveLFO.start();

    // 2. Som de Trânsito das Avenidas (bandpass urbano suave)
    const trafficSrc = this.ctx.createBufferSource();
    trafficSrc.buffer = noiseBuf;
    trafficSrc.loop = true;

    const trafficFilter = this.ctx.createBiquadFilter();
    trafficFilter.type = "bandpass";
    trafficFilter.frequency.value = 160;
    trafficFilter.Q.value = 1.4;

    this.trafficGain = this.ctx.createGain();
    this.trafficGain.gain.value = 0.02;

    trafficSrc.connect(trafficFilter);
    trafficFilter.connect(this.trafficGain);
    this.trafficGain.connect(this.ctx.destination);
    trafficSrc.start();

    // 3. Som de Chuva
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = "highpass";
    rainFilter.frequency.value = 1200;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ctx.destination);
    rainSrc.start();
  }

  updateSpatialMix(playerX, weather) {
    if (!this.initialized || !this.ctx) return;
    if (this.muted) {
      this.waveGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      this.trafficGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      return;
    }

    // Mais perto do mar (X < 5) => ondas mais fortes; mais perto das avenidas (X > 8) => trânsito mais presente
    const seaProximity = Math.max(0, Math.min(1, (22 - playerX) / 34));
    const roadProximity = Math.max(0, Math.min(1, (playerX + 4) / 40));

    this.waveGain.gain.setTargetAtTime(0.015 + seaProximity * 0.08, this.ctx.currentTime, 0.3);
    this.trafficGain.gain.setTargetAtTime(0.01 + roadProximity * 0.065, this.ctx.currentTime, 0.3);

    const rainLevel = weather === "storm" ? 0.11 : weather === "rain" ? 0.06 : 0.0;
    this.rainGain.gain.setTargetAtTime(rainLevel, this.ctx.currentTime, 0.4);
  }

  toggleMute() {
    this.init();
    this.muted = !this.muted;
    if (this.muted && this.musicPlaying) {
      this.stopHeadphoneMusic();
    }
    return this.muted;
  }

  playTone(freq, duration = 0.18, type = "sine", vol = 0.12, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSuccess() {
    this.playTone(523.25, 0.12, "triangle", 0.14, 0);
    this.playTone(659.25, 0.12, "triangle", 0.14, 0.1);
    this.playTone(783.99, 0.22, "triangle", 0.16, 0.2);
  }

  playWhistle() {
    // Apito agudo do Guarda de Trânsito
    this.playTone(2850, 0.14, "sine", 0.18, 0);
    this.playTone(2950, 0.22, "sine", 0.18, 0.18);
  }

  playThunder() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    this.playTone(75, 0.9, "sawtooth", 0.22, 0);
    this.playTone(52, 1.1, "triangle", 0.24, 0.15);
  }

  playUFO() {
    this.playTone(640, 0.18, "sine", 0.13, 0);
    this.playTone(880, 0.18, "sine", 0.13, 0.14);
    this.playTone(520, 0.25, "sine", 0.13, 0.28);
  }

  playKick() {
    this.playTone(130, 0.14, "sine", 0.2, 0);
  }

  // PLAYER DE MÚSICA MODERNA DE PRAIA NO FONE DE OUVIDO
  startHeadphoneMusic(track = "sunset") {
    this.init();
    if (this.muted) return;
    this.currentTrack = track;
    this.stopHeadphoneMusic();
    this.musicPlaying = true;
    this.beatStep = 0;

    const scales = {
      sunset: [261.63, 329.63, 392.00, 493.88, 523.25, 392.00, 329.63, 293.66], // Tropical Beach House
      popverao: [293.66, 369.99, 440.00, 587.33, 440.00, 369.99, 329.63, 440.00], // Pop Verão / Funk Melódico
      chill: [220.00, 261.63, 329.63, 392.00, 329.63, 261.63, 246.94, 196.00] // Chill Vibes Maré
    };

    const tempoMs = track === "popverao" ? 260 : track === "sunset" ? 300 : 420;

    this.musicTimer = setInterval(() => {
      if (!this.musicPlaying || this.muted) return;
      const notes = scales[this.currentTrack] || scales.sunset;
      const note = notes[this.beatStep % notes.length];

      // Batida grave (kick) nos tempos pares
      if (this.beatStep % 2 === 0) {
        this.playTone(82, 0.12, "sine", 0.11, 0);
      }
      // Melodia solar sintética
      this.playTone(note, 0.22, this.currentTrack === "chill" ? "sine" : "triangle", 0.08, 0);
      this.beatStep++;
    }, tempoMs);
  }

  stopHeadphoneMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

const audioEngine = new BeachAudioEngine();
