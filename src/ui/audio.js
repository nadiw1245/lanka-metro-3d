export function createBusAudio() {
  let ctx = null;
  let osc = null;
  let gain = null;
  let rainGain = null;
  let hornGain = null;
  let enabled = false;
  let rainActive = false;

  const createNoiseBuffer = (c, seconds = 2) => {
    const length = Math.floor(c.sampleRate * seconds);
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  const ensureCtx = () => {
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();

      // Continuous EV transit traction motor hum
      osc = ctx.createOscillator();
      gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 95;
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      // Continuous filtered rain bed
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = createNoiseBuffer(ctx, 2.5);
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1650;
      rainFilter.Q.value = 0.7;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ctx.destination);
      rainSrc.start();

      // Dual-tone Sri Lankan bus air horn oscillators
      const hornA = ctx.createOscillator();
      const hornB = ctx.createOscillator();
      hornA.type = 'sawtooth';
      hornB.type = 'sawtooth';
      hornA.frequency.value = 349.23; // F4
      hornB.frequency.value = 440.0; // A4
      const hornFilter = ctx.createBiquadFilter();
      hornFilter.type = 'lowpass';
      hornFilter.frequency.value = 1280;
      hornGain = ctx.createGain();
      hornGain.gain.value = 0.0001;
      hornA.connect(hornFilter);
      hornB.connect(hornFilter);
      hornFilter.connect(hornGain);
      hornGain.connect(ctx.destination);
      hornA.start();
      hornB.start();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const setEnabled = (next) => {
    enabled = Boolean(next);
    if (enabled) {
      ensureCtx();
      if (rainGain && ctx) {
        rainGain.gain.setTargetAtTime(rainActive ? 0.028 : 0.0001, ctx.currentTime, 0.15);
      }
    } else if (ctx) {
      if (gain) gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      if (rainGain) rainGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      if (hornGain) hornGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
    }
  };

  const setRainNoise = (active) => {
    rainActive = Boolean(active);
    if (!enabled || !ctx || !rainGain) return;
    rainGain.gain.setTargetAtTime(rainActive ? 0.028 : 0.0001, ctx.currentTime, 0.25);
  };

  const setHorn = (active) => {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c || !hornGain) return;
    hornGain.gain.setTargetAtTime(active ? 0.085 : 0.0001, c.currentTime, active ? 0.015 : 0.05);
  };

  const updateMotor = (speedKmh) => {
    if (!enabled || !ctx || !osc || !gain) return;
    const absKmh = Math.abs(speedKmh);
    const targetFreq = 88 + absKmh * 3.8;
    const targetVol = absKmh > 0.5 ? Math.min(0.036, 0.006 + absKmh * 0.0005) : 0.0015;
    osc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.12);
    gain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.12);
  };

  const playTone = (freq, duration = 0.18, vol = 0.06, delay = 0, type = 'sine') => {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + duration + 0.02);
  };

  const playAirBrakeHiss = () => {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const src = c.createBufferSource();
    src.buffer = createNoiseBuffer(c, 0.45);
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2100;
    const g = c.createGain();
    const t0 = c.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start(t0);
    src.stop(t0 + 0.4);
  };

  const playSignalTick = (high = true) => {
    playTone(high ? 1150 : 880, 0.03, 0.022, 0, 'square');
  };

  const playReverseBeep = () => {
    playTone(1020, 0.16, 0.04, 0, 'square');
  };

  const playDoorChime = (opening) => {
    playAirBrakeHiss();
    if (opening) {
      playTone(659.25, 0.22, 0.06, 0);
      playTone(880.0, 0.3, 0.06, 0.14);
    } else {
      playTone(587.33, 0.2, 0.055, 0);
      playTone(440.0, 0.28, 0.055, 0.14);
    }
  };

  const playStopBell = () => {
    playTone(1046.5, 0.32, 0.075, 0);
  };

  const playNfcBeep = () => {
    playTone(1318.5, 0.14, 0.065, 0);
    playTone(1567.98, 0.18, 0.065, 0.1);
  };

  return {
    setEnabled,
    setRainNoise,
    setHorn,
    updateMotor,
    playAirBrakeHiss,
    playSignalTick,
    playReverseBeep,
    playDoorChime,
    playStopBell,
    playNfcBeep,
  };
}
