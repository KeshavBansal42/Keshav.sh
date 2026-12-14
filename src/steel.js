// Render a separate stereo transient, resonant tail and air rush per action.
let ctx, bus;
const clips = new Map();
export function silence(value) {
  if (bus) bus.gain.setTargetAtTime(value ? 0 : 0.78, ctx.currentTime, 0.01);
}
export function openAudio() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0.78;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 5;
    limiter.attack.value = 0.003;
    bus.connect(limiter).connect(ctx.destination);
    ambience();
  }
  decode();
  return ctx.resume();
}
export function sound(kind) {
  if (!window.AudioContext) return;
  openAudio();
  const metal = ["clash", "parry", "heavy"].includes(kind);
  if (!clips.has(kind)) {
    const rate = ctx.sampleRate,
      length = metal ? 1.85 : 0.39;
    const buffer = ctx.createBuffer(2, Math.ceil(rate * length), rate);
    for (let ch = 0; ch < 2; ch++) {
      let samples = buffer.getChannelData(ch),
        low = 0,
        mid = 0,
        prev = 0;
      for (let j = 0; j < samples.length; j++) {
        const t = j / rate,
          noise = Math.random() * 2 - 1;
        low += 0.028 * (noise - low);
        mid += (0.06 + 0.36 * Math.exp(-100 * (t - 0.18) ** 2)) * (noise - mid);
        if (metal) {
          samples[j] =
            (noise - prev) * 0.45 * Math.exp(-110 * t) +
            mid * 0.9 * Math.exp(-28 * t) +
            0.42 *
              Math.sin(6.28 * (78 * t + 1.6 * (1 - Math.exp(-60 * t)))) *
              Math.exp(-20 * t);
          prev = noise;
        } else {
          const wind = kind === "rush";
          samples[j] =
            (wind
              ? low * 2 + mid * 0.35
              : mid * 0.17 + Math.sin(t * 580) * 0.18) *
            Math.sin((Math.PI * t) / length) ** 3;
        }
      }
      if (metal) {
        const pitch = kind === "parry" ? 1.25 : kind === "heavy" ? 0.71 : 1;
        for (const [k, hz] of [
          503, 1109, 1673, 2651, 3298, 4568, 6170, 8124,
        ].entries()) {
          let w = (2 * Math.PI * (hz * pitch + ch * 3)) / rate,
            amp = k === 2 ? 0.18 : 0.095;
          const decay = Math.exp(-(k === 2 ? 3.8 : 7 + k) / rate);
          for (let j = 0; j < samples.length; j++) {
            samples[j] += amp * Math.sin(w * j);
            amp *= decay;
          }
        }
        for (const delay of [0.062, 0.097, 0.163]) {
          for (let j = Math.floor(delay * rate); j < samples.length; j++)
            samples[j] += samples[j - Math.floor(delay * rate)] * 0.105;
        }
      }
    }
    clips.set(kind, buffer);
  }
  const source = ctx.createBufferSource();
  source.buffer = clips.get(kind);
  source.playbackRate.value = 0.95 + Math.random() * 0.1;
  source.connect(bus);
  source.start();
}

// Fetch before the first exchange, unlock playback only from user input.
const recordings = new Map();
export function preload() {
  if (!window.AudioContext || recordings.size) return;
  for (const type of ["swing", "hit"])
    for (let i = 1; i <= 6; i++) {
      const id = type + i;
      recordings.set(
        id,
        fetch("/audio/" + id + ".ogg", { priority: "low" })
          .then((r) => r.arrayBuffer())
          .catch(() => null),
      );
    }
}
const decoded = new Map();
export function combat(type, index, pan = 0) {
  if (!window.AudioContext) return;
  openAudio();
  const layer = (id, speed, level, delay = 0) => {
    const clip = decoded.get(id);
    if (clip) playClip(clip, speed, level, delay, pan);
    else sound(id.startsWith("swing") ? "rush" : "clash");
  };
  if (type === "round") {
    // A soft rising cadence under the results, after the impact transient.
    for (const [i, hz] of [293.66, 440, 587.33].entries())
      chime(hz, 0.21 + i * 0.13, 0.09);
  } else if (type === "parry") {
    layer("hit5", 1.3, 0.71);
    chime(1174.66, 0.018, 0.16);
    chime(1760, 0.04, 0.065);
  } else if (type === "block") {
    layer("hit2", 0.72, 0.58);
    thump(0.28);
  } else if (type === "land") {
    thump(0.29);
  } else if (type === "dash") {
    layer("swing3", 1.44, 0.29);
  } else if (type === "paper") {
    layer("hit" + (index + 1), [1.52, 1.27, 1.68, 1.13][index], 0.54);
  } else if (type === "push") {
    layer("hit6", 0.73, 0.92);
    layer("hit5", 1.06, 0.51, 0.025);
    thump(1);
  } else if (type === "slash") {
    layer("swing6", 1.26, 0.98);
    layer("swing5", 0.79, 0.62, 0.073);
    thump(0.84);
  } else if (type === "lock") {
    layer(index === 0 ? "hit5" : "hit6", index === 0 ? 1.03 : 0.94, 0.93);
    thump(0.46);
  } else
    layer(
      type + ((index % 4) + 1),
      [1.04, 0.93, 0.81, 1.12, 0.88, 1.17][index],
      1,
    );
}
function chime(frequency, delay, volume) {
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    start = ctx.currentTime + delay;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);
  osc.connect(gain).connect(bus);
  osc.start(start);
  osc.stop(start + 1.46);
}
function thump(volume) {
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime;
  osc.frequency.setValueAtTime(145, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.19);
  gain.gain.setValueAtTime(0.44 * volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  osc.connect(gain).connect(bus);
  osc.start();
  osc.stop(now + 0.44);
}
function decode() {
  for (const [id, buffer] of recordings) {
    if (decoded.has(id)) continue;
    decoded.set(id, null);
    buffer
      .then((data) => data && ctx.decodeAudioData(data))
      .then((clip) => decoded.set(id, clip))
      .catch(() => {});
  }
}
function playClip(clip, speed, level, delay, pan) {
  const source = ctx.createBufferSource();
  source.buffer = clip;
  source.playbackRate.value = speed;
  const data = clip.getChannelData(0);
  const offset = Math.max(
    0,
    data.findIndex((x) => Math.abs(x) > 0.025) / clip.sampleRate - 0.006,
  );
  const gain = ctx.createGain();
  gain.gain.value = level;
  source.connect(gain);
  if (pan && ctx.createStereoPanner) {
    const position = ctx.createStereoPanner();
    position.pan.value = pan;
    gain.connect(position).connect(bus);
  } else gain.connect(bus);
  source.start(ctx.currentTime + delay, offset);
}

// A single quiet tone under the bind. Let the release impact ring out.
let hum;
export function holdTone(active) {
  if (!active) {
    if (!hum) return;
    const { source, gain } = hum;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.028);
    source.stop(ctx.currentTime + 0.18);
    hum = null;
    return;
  }
  if (hum || !window.AudioContext) return;
  openAudio();
  const source = ctx.createOscillator(),
    gain = ctx.createGain();
  source.type = "sine";
  source.frequency.value = 109.5;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(0.052, ctx.currentTime, 0.095);
  source.connect(gain).connect(bus);
  source.start();
  hum = { source, gain };
}

// A seamless wind, low string drone and sparse drum pattern, generated once.
function ambience() {
  const rate = 22050,
    buffer = ctx.createBuffer(1, rate * 16, rate);
  const data = buffer.getChannelData(0);
  let wind = 0;
  for (let j = 0; j < data.length; j++) {
    const t = j / rate,
      a = 2 * Math.PI * t;
    wind += 0.052 * (Math.random() - 0.5 - wind);
    const breath =
      0.68 + 0.19 * Math.cos(a / 8) + 0.12 * Math.sin((a * 3) / 16);
    const strings =
      0.029 * Math.sin(73 * a + 0.6 * Math.sin(a / 8)) +
      0.018 * Math.sin(109.5 * a) +
      0.013 * Math.sin(146.25 * a);
    const beat = t % 4;
    const drum =
      0.094 *
      Math.sin(2 * Math.PI * (49 * beat + 1.3 * (1 - Math.exp(-32 * beat)))) *
      Math.exp(-5 * beat);
    const note = [292, 328.5, 438, 365][Math.floor(t / 4)];
    data[j] =
      breath * (wind * 0.33 + strings) +
      drum +
      0.015 *
        Math.sin(note * a + 0.9 * Math.sin(a * 4)) *
        Math.sin((Math.PI * beat) / 4) ** 2;
  }
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, ctx.currentTime, 0.52);
  source.connect(gain).connect(bus);
  source.start();
}
