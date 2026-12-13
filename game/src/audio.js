// Original WebAudio sound: cast whoosh, plop, bite plip, reel clicks,
// splash and a soft dawn chorus. No audio files, everything synthesised.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainPeak, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, 1400, 0.10); },
  plop() { tone(420, 90, 0.18, 'sine', 0.16); noiseBurst(0.12, 700, 0.06); },
  nibble() { tone(900, 700, 0.07, 'sine', 0.05); },
  bite() { tone(660, 990, 0.12, 'triangle', 0.16); tone(990, 1320, 0.14, 'triangle', 0.14, 0.09); },
  hook() { noiseBurst(0.15, 2200, 0.12); tone(300, 520, 0.12, 'triangle', 0.10); },
  reelClick() { noiseBurst(0.03, 3200, 0.045); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, 900, big ? 0.20 : 0.11); },
  snap() { tone(1400, 200, 0.16, 'sawtooth', 0.10); },
  landed() { [523, 659, 784].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.12, i * 0.11)); },
  coin() { tone(1180, 1180, 0.09, 'square', 0.05); tone(1560, 1560, 0.16, 'square', 0.05, 0.08); },
  buy() { tone(740, 740, 0.1, 'triangle', 0.1); tone(1108, 1108, 0.18, 'triangle', 0.1, 0.09); },
  waterLap() { noiseBurst(0.7, 420, 0.035); },
  birds() {
    for (let i = 0; i < 3; i++) {
      const base = 2100 + Math.random() * 700;
      tone(base, base * 1.25, 0.12, 'sine', 0.025, i * 0.35 + Math.random() * 0.2);
      tone(base * 1.2, base * 0.95, 0.1, 'sine', 0.02, i * 0.35 + 0.16);
    }
  },
};
