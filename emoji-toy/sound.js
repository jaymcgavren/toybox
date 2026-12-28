// emoji-toy: Sound: notes and noises made live, one small voice per group.
"use strict";

// ==================================================================
//  SOUND
//  Notes are made live from oscillators, one small voice per group.
// ==================================================================
const AudioContextType = window.AudioContext || window.webkitAudioContext;
let audioContext = null;
let master = null;
let noiseBuffer = null;
let voices = [];
function initAudio() {
  if (!AudioContextType || audioContext) {
    return;
  }
  audioContext = new AudioContextType();
  master = audioContext.createGain();
  master.gain.value = 0.45;
  const squash = audioContext.createDynamicsCompressor();
  const out = audioContext.createGain();
  out.gain.value = VOLUME;
  master.connect(squash);
  squash.connect(out);
  out.connect(audioContext.destination);
  noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate / 2, audioContext.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let k = 0; k < samples.length; k++) {
    samples[k] = Math.random() * 2 - 1;
  }
  wakeAudio();
}
// iPad Safari only reliably starts audio at the end of a touch. The tap
// that started it is heard once it starts, if it's still recent.
let waiting = null;
function wakeAudio() {
  if (!audioContext || audioContext.state === "running") {
    return;
  }
  const resuming = audioContext.resume();
  if (resuming && resuming.then) {
    resuming.then(
      () => {
        const waited = waiting;
        waiting = null;
        if (waited && audioContext.state === "running" && performance.now() - waited.at < 600) {
          waited.go();
        }
      },
      () => {}
    );
  }
}
function audioOn() {
  return !!(audioContext && audioContext.state === "running");
}

// Room for a new sound of this length? A spare one gives way when busy.
function voice(length, spare) {
  const t = audioContext.currentTime;
  voices = voices.filter((slot) => {
    return slot.end > t;
  });
  if (voices.length >= MAX_VOICES - (spare ? 3 : 0)) {
    if (spare) {
      return null;
    }
    const old = voices.shift();
    old.input.gain.cancelScheduledValues(t);
    old.input.gain.setTargetAtTime(0, t, 0.015);
  }
  const gain = audioContext.createGain();
  gain.gain.value = 0;
  const slot = { input: gain, end: t + length };
  voices.push(slot);
  return slot;
}
// One oscillator through an envelope: up in a, then dying away over d.
function tone(output, type, frequency, t, attack, peak, decay, bend) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(bend ? frequency * bend[0] : frequency, t);
  if (bend) {
    oscillator.frequency.exponentialRampToValueAtTime(frequency * bend[1], t + bend[2]);
  }
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.setTargetAtTime(0, t + attack, decay);
  oscillator.connect(gain);
  gain.connect(output.input);
  oscillator.start(t);
  oscillator.stop(t + attack + decay * 7);
  return oscillator;
}
function hiss(output, t, decay, peak, filterType, frequency) {
  const noise = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  noise.buffer = noiseBuffer;
  filter.type = filterType;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(peak, t);
  gain.gain.setTargetAtTime(0, t, decay);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(output.input);
  noise.start(t);
  noise.stop(t + decay * 7);
}
function through(output, type, frequency) {
  const filter = audioContext.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.connect(output.input);
  return { input: filter };
}
const VOICES = {
  boing(output, frequency, t) {
    tone(output, "sine", frequency, t, 0.01, 0.9, 0.16, [0.6, 1.05, 0.09]);
    tone(output, "sine", frequency * 2, t, 0.01, 0.15, 0.06);
  },
  kalimba(output, frequency, t) {
    tone(output, "sine", frequency, t, 0.004, 0.7, 0.22);
    tone(output, "sine", frequency * 5.4, t, 0.002, 0.14, 0.03);
  },
  chirp(output, frequency, t) {
    tone(output, "triangle", frequency * 2, t, 0.008, 0.9, 0.05, [0.8, 1.3, 0.06]);
    tone(output, "triangle", frequency * 2.2, t + 0.1, 0.008, 0.75, 0.05, [0.8, 1.35, 0.06]);
  },
  pluck(output, frequency, t) {
    tone(output, "triangle", frequency, t, 0.003, 0.85, 0.12);
    tone(through(output, "lowpass", 1400), "square", frequency * 2, t, 0.002, 0.15, 0.04);
  },
  toot(output, frequency, t) {
    const filter = through(output, "lowpass", 900);
    const oscillator = tone(filter, "square", frequency / 2, t, 0.02, 0.5, 0.18);
    const lfo = audioContext.createOscillator();
    const depth = audioContext.createGain();
    lfo.frequency.value = 6;
    depth.gain.value = frequency * 0.012;
    lfo.connect(depth);
    depth.connect(oscillator.frequency);
    lfo.start(t);
    lfo.stop(t + 1.4);
  },
  bell(output, frequency, t) {
    tone(output, "sine", frequency * 2, t, 0.003, 0.6, 0.35);
    tone(output, "sine", frequency * 5.52, t, 0.002, 0.2, 0.12);
  },
  block(output, frequency, t) {
    tone(output, "sine", frequency * 3, t, 0.002, 0.8, 0.035);
    hiss(output, t, 0.01, 0.3, "highpass", 3000);
  },
  glass(output, frequency, t) {
    tone(output, "sine", frequency * 2, t, 0.004, 0.45, 0.3);
    tone(output, "sine", frequency * 4.02, t, 0.004, 0.2, 0.2);
  },
  fanfare(output, frequency, t) {
    const filter = through(output, "lowpass", 2000);
    tone(filter, "sawtooth", frequency, t, 0.01, 0.6, 0.09);
    tone(filter, "sawtooth", frequency * 1.5, t + 0.11, 0.01, 0.65, 0.14);
  },
  twinkle(output, frequency, t) {
    tone(output, "sine", frequency * 4, t, 0.002, 0.5, 0.06);
  },
  pop(output, frequency, t) {
    tone(output, "sine", 900, t, 0.002, 0.4, 0.04, [1, 0.35, 0.08]);
    hiss(output, t, 0.015, 0.25, "bandpass", 2200);
  },
};
const LENGTH = {
  boing: 1.2,
  kalimba: 1.6,
  chirp: 0.6,
  pluck: 0.9,
  toot: 1.4,
  bell: 2.4,
  block: 0.3,
  glass: 2,
  fanfare: 1.2,
  twinkle: 0.5,
  pop: 0.6,
};
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; // two octaves of a five-note scale
function sound(name, step, loud, pan, delay, spare) {
  // pan is no longer used: every sound plays in the middle
  if (!audioOn() || loud <= 0) {
    return;
  }
  const slot = voice(LENGTH[name] + (delay || 0), spare);
  if (!slot) {
    return;
  }
  const t = audioContext.currentTime + 0.005 + (delay || 0);
  slot.input.gain.setValueAtTime(loud, t);
  slot.input.connect(master);
  VOICES[name](slot, 262 * Math.pow(2, SCALE[clamp(step, 0, SCALE.length - 1)] / 12), t);
}
function stepAt(y) {
  return Math.round((1 - clamp(y / H, 0, 1)) * (SCALE.length - 1));
}
function panAt(x) {
  return clamp((x / W) * 2 - 1, -1, 1);
}
