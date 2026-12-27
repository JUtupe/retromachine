/**
 * Makes the sounds of the reactions from noise and sine waves, so that there is
 * no licence to care about. After a change run it and commit the WAV files:
 *
 *   node apps/web/scripts/render-reaction-sounds.mjs
 *
 * The third argument of `render` is the loudness (RMS, in dB). The random
 * numbers always come in the same order, so a change of one sound leaves the
 * ones above it as they were.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const dir = new URL("../src/assets/sounds/reactions/", import.meta.url);
mkdirSync(dir, { recursive: true });
const rate = 44100;
const tau = 2 * Math.PI;
let seed = 1976;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const range = (a, b) => a + (b - a) * random();
const ramp = (x) => Math.max(0, Math.min(1, x));
function render(name, seconds, db, draw) {
  const samples = new Float64Array(Math.round(seconds * rate));
  function layer(start, length, signal) {
    const offset = Math.round(start * rate);
    for (let i = 0; i < length * rate && offset + i < samples.length; i++) {
      const t = i / rate;
      samples[offset + i] += signal(t) * ramp((length - t) / 0.004);
    }
  }
  function tone(start, f, end, slide, gain, decay) {
    let phase = 0;
    layer(start, 6 * decay, (t) => {
      phase += (tau * (end + (f - end) * Math.exp(-t / slide))) / rate;
      return gain * Math.sin(phase) * ramp(t / 0.001) * Math.exp(-t / decay);
    });
  }
  // A damped resonator driven by noise, with a moving centre frequency.
  function hiss(start, f, end, gain, decay, q = 1.4, attack = 0.001) {
    let a = 0,
      b = 0;
    layer(start, 6 * decay, (t) => {
      const w = (tau * (end + (f - end) * Math.exp(-t / decay))) / rate;
      const r = Math.exp(-w / (2 * q));
      const y =
        2 * r * Math.cos(w) * a -
        r * r * b +
        range(-1, 1) * Math.sqrt(1 - r) * Math.sin(w);
      b = a;
      a = y;
      return gain * y * Math.exp(-t / decay) * ramp(t / attack);
    });
  }
  function pluck(start, f, gain, decay) {
    tone(start, f * 1.04, f, 0.006, gain, decay);
    tone(start, f * 2.013, f * 2.005, 0.014, gain * 0.32, decay * 0.52);
    tone(start, f * 3.97, f * 3.97, 0.01, gain * 0.09, decay * 0.24);
    hiss(start, 1700, 800, gain * 0.55, 0.008);
  }
  function clap(start, size, gain) {
    for (const delay of [
      0,
      range(0.002, 0.005),
      range(0.006, 0.01),
      range(0.011, 0.015),
    ]) {
      hiss(
        start + delay,
        range(1800, 2900) * size,
        1250 * size,
        gain,
        range(0.002, 0.005),
        1.6,
        0.00025,
      );
    }
    hiss(start, 950 * size, 720 * size, gain * 0.83, 0.012, 3);
    hiss(start + 0.009, 3400 * size, 1500, gain * 0.37, 0.017);
    hiss(start + 0.017, 1650 * size, 860, gain * 0.25, 0.036, 1, 0.009);
  }
  draw({ tone, hiss, pluck, clap, layer });
  const dry = samples.slice();
  for (const [delay, gain] of [
    [0.013, 0.115],
    [0.022, -0.078],
    [0.037, 0.06],
    [0.057, 0.032],
  ]) {
    const d = Math.round(delay * rate);
    for (let i = d; i < samples.length; i++) samples[i] += dry[i - d] * gain;
  }
  let mean = 0,
    weight = 0;
  const fade = (i) => ramp(i / 35) * ramp((samples.length - 1 - i) / 400);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.tanh(samples[i] * 1.45);
    mean += samples[i] * fade(i);
    weight += fade(i);
  }
  let energy = 0,
    peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = (samples[i] - mean / weight) * fade(i);
    samples[i] = x;
    energy += x * x;
    peak = Math.max(peak, Math.abs(x));
  }
  const scale = Math.min(
    0.7 / peak,
    10 ** (db / 20) / Math.sqrt(energy / samples.length),
  );
  const wav = Buffer.alloc(44 + 2 * samples.length);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  for (let i = 0; i < samples.length; i++) {
    const pcm = Math.round(samples[i] * scale * 32768);
    wav.writeInt16LE(pcm, 44 + i * 2);
    samples[i] = pcm / 32768;
  }
  writeFileSync(new URL(name + ".wav", dir), wav);
  measure(name, samples);
}

// Energy-weighted spectral centroid in successive time windows.
function centroid(x, start, end) {
  let power = 0,
    moment = 0;
  const n = 256;
  for (let i = start; i + n <= end; i += n) {
    const window = x
      .slice(i, i + n)
      .map((v, j) => v * (0.5 - 0.5 * Math.cos((tau * j) / n)));
    for (let k = 1; k <= n / 2; k++) {
      let re = 0,
        im = 0;
      for (let j = 0; j < n; j++) {
        const angle = (tau * k * j) / n;
        re += window[j] * Math.cos(angle);
        im += window[j] * Math.sin(angle);
      }
      const p = re * re + im * im;
      power += p;
      moment += (p * k * rate) / n;
    }
  }
  return Math.round(moment / power);
}
function measure(name, x) {
  let peak = 0,
    index = 0,
    sum = 0,
    energy = 0;
  for (const [i, v] of x.entries()) {
    if (Math.abs(v) > peak) {
      peak = Math.abs(v);
      index = i;
    }
    sum += v;
    energy += v * v;
  }
  const edges = [0, 1103, Math.round(x.length * 0.52), x.length];
  console.log(
    name,
    x.length / rate,
    (20 * Math.log10(peak)).toFixed(1),
    (10 * Math.log10(energy / x.length)).toFixed(1),
    (sum / x.length).toExponential(1),
    Math.round((index * 1000) / rate),
    edges.slice(1).map((end, i) => centroid(x, edges[i], end)),
  );
}
console.log(
  "name seconds peak RMS DC peak-ms centroid-Hz (0-25ms, to 52%, rest)",
);
render("throw", 0.23, -34, ({ hiss }) => {
  hiss(0, 2500, 430, 1, 0.065, 1, 0.085);
  hiss(0.033, 950, 240, 0.85, 0.047, 1.8, 0.06);
});
for (let i = 1; i <= 3; i++)
  render("tomato" + i, 0.45, -25, ({ tone, hiss }) => {
    tone(0, range(230, 310), 72, 0.016, 0.65, 0.045);
    hiss(0, 4300, 1100, 1.8, 0.016, 1);
    hiss(0.005, 820, 260, 1.25, 0.066, 2.4);
    for (let j = 0; j < 21; j++) {
      const t = range(0.012, 0.19);
      const f = range(360, 1250);
      hiss(t, f, f * 0.42, 0.65, 0.018, 4);
      tone(t, f * 0.5, f, 0.008, 0.17, 0.011);
    }
    for (let j = 0; j < 4; j++) {
      const t = 0.195 + j * 0.051 + random() * 0.026;
      const f = range(530, 1130);
      tone(t, f * 0.54, f, 0.009, 0.18, 0.014);
      hiss(t, f * 2, f, 0.23, 0.009);
    }
  });
render("rose", 0.46, -29, ({ pluck, hiss }) => {
  hiss(0, 2600, 980, 0.48, 0.058, 1, 0.014);
  pluck(0.008, 392, 0.43, 0.076);
  pluck(0.081, 587.33, 0.27, 0.078);
});
render("plus", 0.09, -31, ({ pluck, tone }) => {
  pluck(0, 329.63, 0.43, 0.016);
  tone(0, 680, 160, 0.003, 0.34, 0.007);
});
render("milestone", 0.36, -29, ({ pluck }) => {
  [659.26, 830.61, 987.77].forEach((f, i) =>
    pluck(0.012 + i * 0.059, f, 0.32, 0.045),
  );
});
for (let i = 1; i <= 4; i++)
  render("clap" + i, 0.15, -32, ({ clap }) => clap(0, 0.74 + i * 0.098, 1));
render("ovation", 1.85, -25, ({ clap }) => {
  for (let i = 0; i < 23; i++) {
    const size = range(0.68, 1.23),
      period = range(0.18, 0.37);
    for (
      let t = i === 0 ? 0 : random() * 0.32;
      t < 1.78;
      t += period * range(0.83, 1.17)
    ) {
      clap(
        t,
        size,
        range(0.22, 0.62) *
          ramp((t + 0.1) / 0.48) *
          ramp((1.78 - t) / 0.72) ** 2,
      );
    }
  }
});
render("confetti", 0.62, -26, ({ tone, hiss }) => {
  hiss(0, 3900, 920, 2.7, 0.012);
  tone(0, 530, 96, 0.006, 0.66, 0.023);
  hiss(0.006, 780, 300, 0.92, 0.035);
  for (let i = 0; i < 63; i++) {
    const t = range(0.035, 0.55);
    hiss(
      t,
      range(1800, 5200),
      1400,
      0.32 * (1 - t / 0.56),
      range(0.005, 0.023),
      1.3,
      0.003,
    );
  }
});
render("record", 1.2, -27, ({ hiss, tone, layer }) => {
  for (let i = 0; i < 4; i++) {
    const t = i * 0.3;
    hiss(t, 4600, 800, 1.3, 0.006);
    hiss(t, 3200, 410, 0.61, 0.072, 4);
    let phase = 0;
    layer(t, 0.207, (s) => {
      phase += (tau * (160 + 730 * (1 - s / 0.15) ** 2)) / rate;
      return (
        0.23 *
        ramp(s / 0.009) *
        Math.exp(-s / 0.078) *
        Math.tanh(2 * Math.sin(phase) + 0.47 * Math.sin(phase * 3))
      );
    });
    for (let j = 0; j < 11; j++)
      hiss(t + random() * 0.26, 3700, 1800, 0.21, 0.0018);
    tone(t + 0.155, 170, 75, 0.012, 0.16, 0.022);
  }
});

// The shows of the whole team.
render("flood", 2.1, -24, ({ tone, hiss, layer }) => {
  hiss(0, 1700, 520, 1.5, 0.12, 1, 0.02);
  // The rush of the pouring juice swells and goes away.
  let a = 0,
    b = 0;
  layer(0, 2.05, (t) => {
    const swell = ramp(t / 0.55) * ramp((2 - t) / 0.75);
    const w = (tau * (300 + 260 * swell + 60 * Math.sin(t * 21))) / rate;
    const r = Math.exp(-w / 3);
    const y =
      2 * r * Math.cos(w) * a -
      r * r * b +
      range(-1, 1) * Math.sqrt(1 - r) * Math.sin(w);
    b = a;
    a = y;
    return 1.5 * swell * y;
  });
  // Glugs: each bubble goes up in pitch as it leaves.
  for (let i = 0; i < 44; i++) {
    const t = range(0.12, 1.75);
    const f = range(150, 520);
    tone(t, f, f * range(1.5, 2.1), 0.05, range(0.12, 0.34), range(0.02, 0.045));
  }
});
render("roseBed", 1.3, -28, ({ pluck }) => {
  [392, 440, 493.88, 587.33, 659.26, 783.99, 880, 987.77, 1174.66].forEach(
    (f, i) => pluck(0.01 + i * 0.075, f, 0.3 + i * 0.012, 0.12 + i * 0.012),
  );
});
render("stamp", 0.36, -26, ({ tone, hiss }) => {
  tone(0, 190, 52, 0.018, 1, 0.055);
  hiss(0, 2600, 420, 2, 0.016, 1);
  hiss(0.004, 620, 210, 1.2, 0.045, 2);
  tone(0.13, 240, 130, 0.01, 0.16, 0.02);
});
render("disco", 2, -26, ({ tone, hiss, pluck }) => {
  const beat = 0.25;
  const chords = [
    [220, 261.63, 329.63, 392],
    [293.66, 369.99, 440, 523.25],
  ];
  for (let i = 0; i < 8; i++) {
    const t = i * beat;
    if (i % 2 === 0) tone(t, 165, 50, 0.02, 0.95, 0.06);
    else hiss(t, 1900, 1300, 0.9, 0.035, 1);
    hiss(t + beat / 2, 7200, 6400, 0.55, 0.02, 1);
    if (i % 4 !== 3)
      for (const f of chords[i < 4 ? 0 : 1])
        pluck(t + (i % 2 ? beat / 2 : 0), f * 2, 0.13, 0.05);
    tone(t, i < 4 ? 110 : 146.83, i < 4 ? 110 : 146.83, 1, 0.34, 0.055);
  }
});
render("recordBreak", 0.85, -28, ({ tone, hiss }) => {
  hiss(0, 5200, 1500, 2.4, 0.012, 1);
  hiss(0.004, 1500, 480, 1.3, 0.04, 2);
  tone(0, 420, 120, 0.012, 0.5, 0.03);
  for (let i = 0; i < 40; i++) {
    const t = 0.02 + 0.62 * random() ** 1.6;
    const f = range(700, 3400);
    const gain = 0.5 * (1 - t / 0.75);
    tone(t, f, f * 0.98, 0.01, gain * 0.35, range(0.006, 0.022));
    hiss(t, f * 1.6, f, gain, 0.006, 2);
  }
});
