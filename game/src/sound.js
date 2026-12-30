// Every sound is made here from noise and tones: no recordings, nothing to load.
export function createSound() {
  let context = null;
  let master;
  let slideGain;
  let slideFilter;
  let noise;
  let muted = false;
  let lastScrub = 0;

  function start() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    slideFilter = context.createBiquadFilter();
    slideFilter.type = 'lowpass';
    slideFilter.frequency.value = 220;
    slideGain = context.createGain();
    slideGain.gain.value = 0;
    loopNoise().connect(slideFilter).connect(slideGain).connect(master);
    const wind = context.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = 340;
    wind.Q.value = 1.6;
    const windGain = context.createGain();
    windGain.gain.value = 0.018;
    const sway = context.createOscillator();
    const swayDepth = context.createGain();
    sway.frequency.value = 0.09;
    swayDepth.gain.value = 0.011;
    sway.connect(swayDepth).connect(windGain.gain);
    sway.start();
    loopNoise().connect(wind).connect(windGain).connect(master);
  }

  function loopNoise() {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.start();
    return source;
  }

  function burst({ frequency, q = 1, gain, length, type = 'bandpass' }) {
    if (!context) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const level = context.createGain();
    level.gain.setValueAtTime(gain, now);
    level.gain.exponentialRampToValueAtTime(0.0001, now + length);
    source.connect(filter).connect(level).connect(master);
    source.start(now, Math.random());
    source.stop(now + length);
  }

  function tone(frequency, gain, length, delay = 0, type = 'sine') {
    if (!context) return;
    const now = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, now);
    level.gain.exponentialRampToValueAtTime(gain, now + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, now + length);
    oscillator.connect(level).connect(master);
    oscillator.start(now);
    oscillator.stop(now + length + 0.02);
  }

  const pitchOf = { granite: 1, basalt: 0.78, slate: 1.4, soapstone: 0.6 };

  return {
    start,
    toggleMute() {
      muted = !muted;
      if (context) master.gain.value = muted ? 0 : 0.8;
      return muted;
    },
    slide(speed) {
      if (!context) return;
      slideGain.gain.setTargetAtTime(Math.min(0.3, speed * 0.085), context.currentTime, 0.08);
      slideFilter.frequency.setTargetAtTime(130 + speed * 95, context.currentTime, 0.08);
    },
    scrub() {
      if (!context || context.currentTime - lastScrub < 0.085) return;
      lastScrub = context.currentTime;
      burst({ frequency: 2300 + Math.random() * 900, q: 0.8, gain: 0.13, length: 0.09 });
    },
    knock(force, rockA, rockB) {
      const pitch = (pitchOf[rockA] + pitchOf[rockB]) / 2;
      const loud = Math.min(0.55, 0.07 + force * 0.22);
      const dull = rockA === 'soapstone' || rockB === 'soapstone';
      tone(410 * pitch, loud, dull ? 0.07 : 0.2);
      tone(1130 * pitch, loud * (dull ? 0.1 : 0.45), 0.1);
      burst({ frequency: 1500 * pitch, gain: loud * 0.7, length: 0.05 });
    },
    release() {
      burst({ frequency: 480, gain: 0.12, length: 0.3 });
    },
    click() {
      tone(720, 0.05, 0.05, 0, 'triangle');
    },
    score(points) {
      const notes = [392, 494, 587, 784, 988];
      for (let i = 0; i <= Math.min(points, 4); i++) tone(notes[i], 0.14, 0.9, i * 0.13, 'triangle');
    },
    blank() {
      tone(294, 0.1, 0.5, 0, 'triangle');
      tone(247, 0.1, 0.7, 0.16, 'triangle');
    },
    whistle() {
      tone(1660, 0.07, 0.35, 0, 'square');
    },
  };
}
