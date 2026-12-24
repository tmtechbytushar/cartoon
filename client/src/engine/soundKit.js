/**
 * The studio's sound effects. Each one is worked out on the device from plain maths,
 * so there is nothing to download and nothing to license.
 * Loops join up with themselves; `make(name)` gives { data, loop }, mono at RATE.
 */
export const RATE = 22050;
const TAU = Math.PI * 2;

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const empty = (seconds) => new Float32Array(Math.round(seconds * RATE));
const each = (out, fn) => {
  for (let i = 0; i < out.length; i++) out[i] = fn(i / RATE, i);
  return out;
};
function noise(seconds, seed) {
  const r = random(seed);
  return each(empty(seconds), () => r() * 2 - 1);
}
/** Two-pole filter. type: 'low' | 'high' | 'band' */
function filter(x, type, freq, q = 0.7) {
  const w = (TAU * Math.min(freq, RATE * 0.45)) / RATE;
  const alpha = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const a0 = 1 + alpha;
  const [b0, b1, b2] = { low: [(1 - c) / 2, 1 - c, (1 - c) / 2], high: [(1 + c) / 2, -1 - c, (1 + c) / 2], band: [alpha, 0, -alpha] }[type];
  const out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - alpha) * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}
/** Adds a sound at a moment. In a loop its tail runs on from the start again. */
function add(out, at, sound, gain = 1, wrap = false) {
  const from = Math.round(at * RATE);
  for (let i = 0; i < sound.length; i++) {
    let k = from + i;
    if (wrap) k %= out.length;
    if (k >= out.length) break;
    out[k] += sound[i] * gain;
  }
  return out;
}
const mix = (...parts) => each(new Float32Array(parts[0][0].length), (t, i) => parts.reduce((s, [p, g]) => s + p[i] * g, 0));
/** Lets the end melt into the beginning, so that noise repeats without a click. */
function seamless(x, seconds) {
  const n = Math.round(seconds * RATE);
  const over = x.length - n;
  const out = x.slice(0, n);
  for (let i = 0; i < over; i++) {
    const k = i / over;
    out[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k);
  }
  return out;
}
function level(x, { rms, peak }) {
  let sum = 0, top = 1e-9;
  for (const v of x) {
    sum += v * v;
    top = Math.max(top, Math.abs(v));
  }
  let g = rms ? rms / Math.sqrt(sum / x.length || 1) : peak / top;
  if (g * top > 0.9) g = 0.9 / top;
  return x.map((v) => v * g);
}
const rise = (t, a) => Math.min(1, t / a);
const fade = (t, len, r) => Math.min(1, Math.max(0, (len - t) / r));
/** A tone whose pitch moves; freq(t) in hertz. */
function tone(seconds, freq, env, partials = [1]) {
  let ph = 0;
  return each(empty(seconds), (t) => {
    ph += (TAU * freq(t)) / RATE;
    let s = 0;
    for (let h = 0; h < partials.length; h++) s += partials[h] * Math.sin(ph * (h + 1));
    return s * env(t);
  });
}
function echo(x, delay, back, seconds) {
  const out = empty(seconds);
  out.set(x.subarray(0, Math.min(x.length, out.length)));
  const d = Math.round(delay * RATE);
  for (let i = d; i < out.length; i++) out[i] += out[i - d] * back;
  return out;
}

/** Engine: uneven firing strokes, heard through a metal body. Two seconds, repeats exactly. */
function engine({ fire, seed, body, rough, rattle }) {
  const L = 2;
  const out = empty(L);
  const r = random(seed);
  const strokes = Math.round(fire * L);
  const len = Math.min(0.09, 2.6 / fire);
  for (let k = 0; k < strokes; k++) {
    const strong = (k % 4 === 0 ? 1.25 : 1) * (1 - rough / 2 + rough * r());
    const f = body * (0.92 + 0.16 * r());
    const n = random(seed + k * 7);
    const hit = each(empty(len), (t) => Math.exp(-t * 48) * (Math.sin(TAU * f * t) + 0.7 * Math.sin(TAU * f * 2.1 * t) + rattle * (n() * 2 - 1)));
    add(out, (k / strokes) * L, hit, strong, true);
  }
  return out;
}

/** The same as tone() for many partials: one turn of the wave is worked out once and then read. */
function voiced(seconds, freq, env, partials) {
  const N = 256;
  const wave = Float32Array.from({ length: N }, (_, i) => partials.reduce((s, g, h) => s + g * Math.sin((TAU * i * (h + 1)) / N), 0));
  let ph = 0;
  return each(empty(seconds), (t) => {
    ph = (ph + (freq(t) * N) / RATE) % N;
    return wave[ph | 0] * env(t);
  });
}

/** A crowd too far away to make out words: many mumbled syllables on top of each other. */
function murmur(seconds, voices, seed, low = 105, high = 240) {
  const out = empty(seconds);
  const r = random(seed);
  for (let v = 0; v < voices; v++) {
    const base = low + (high - low) * r();
    let t = r() * 0.5;
    while (t < seconds) {
      const len = 0.09 + r() * 0.16;
      const f = base * (0.88 + r() * 0.3);
      const open = 420 + r() * 700;
      const s = voiced(len, (x) => f * (1 + 0.05 * Math.sin(x * 20)), (x) => Math.sin((Math.PI * x) / len) ** 1.4,
        Array.from({ length: 9 }, (_, h) => Math.exp(-(((h + 1) * f - open) ** 2) / 90000) + 0.25 / (h + 1)));
      add(out, t, s, 0.4 + r() * 0.6, true);
      t += len * 0.9 + (r() < 0.16 ? 0.3 + r() * 0.8 : 0.02);
    }
  }
  return out;
}

const horn = (seconds, notes, bright) => {
  const env = (t) => rise(t, 0.025) * fade(t, seconds, 0.09);
  const partials = Array.from({ length: 12 }, (_, h) => 1 / (h + 1) ** bright);
  return mix(...notes.map((f) => [tone(seconds, (t) => f * (1 - 0.03 * Math.exp(-t * 30)), env, partials), 1]));
};

const LOOPS = {
  wind() {
    const gust = seamless(filter(filter(noise(9, 11), 'low', 520), 'high', 90), 8);
    const whistle = seamless(filter(noise(9, 12), 'band', 640, 9), 8);
    return each(empty(8), (t, i) => gust[i] * (0.55 + 0.45 * Math.sin((TAU * t) / 8)) + whistle[i] * 0.9 * Math.max(0, Math.sin((TAU * t) / 4 + 1)) ** 2);
  },
  birds() {
    const out = empty(9);
    const r = random(21);
    [0.3, 1.5, 2.1, 3.7, 4.6, 5.2, 6.9, 7.7].forEach((at, k) => {
      const f = 2300 + r() * 1900;
      const far = 0.35 + r() * 0.65;
      const count = 2 + Math.floor(r() * 4);
      const up = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < count; i++) {
        const len = 0.05 + r() * 0.06;
        add(out, at + i * (0.11 + (k % 3) * 0.03), tone(len, (t) => f * (1 + up * 0.22 * (t / len)) + 60 * Math.sin(t * 260), (t) => Math.sin((Math.PI * t) / len) ** 1.3, [1, 0.12]), far, true);
      }
    });
    // A doel's longer whistle now and then
    add(out, 3.0, tone(0.5, (t) => 1900 + 420 * Math.sin(t * 13), (t) => rise(t, 0.05) * fade(t, 0.5, 0.2), [1, 0.08]), 0.5, true);
    return out;
  },
  crickets() {
    const out = empty(6);
    [[4250, 0.5, 0, 1], [3780, 0.75, 0.21, 0.6], [4600, 1, 0.4, 0.4]].forEach(([f, every, from, gain]) => {
      for (let t = from; t < 6; t += every) {
        for (let k = 0; k < 4; k++) add(out, t + k * 0.034, tone(0.024, () => f, (x) => Math.sin((Math.PI * x) / 0.024)), gain, true);
      }
    });
    return out;
  },
  water() {
    const flow = seamless(filter(filter(noise(7, 31), 'low', 900), 'high', 180), 6);
    const r = random(32);
    const out = flow.map((v, i) => v * (0.7 + 0.3 * Math.sin((TAU * i) / RATE / 3)));
    for (let k = 0; k < 34; k++) {
      const f = 380 + r() * 700;
      const len = 0.05 + r() * 0.08;
      add(out, r() * 6, tone(len, (t) => f * (1 + (t / len) * 0.7), (t) => Math.sin((Math.PI * t) / len) ** 2), 0.05 + r() * 0.1, true);
    }
    return out;
  },
  waves() {
    const deep = seamless(filter(noise(11, 41), 'low', 480), 10);
    const foam = seamless(filter(noise(11, 42), 'high', 1600), 10);
    // Swells up slowly, breaks, runs back
    const swell = (u) => (u < 0.42 ? (u / 0.42) ** 2 : Math.exp(-(u - 0.42) * 4.6));
    return each(empty(10), (t, i) => deep[i] * (0.25 + 1.5 * swell((t / 5) % 1)) + foam[i] * 0.22 * swell((t / 5 + 0.93) % 1));
  },
  waterfall: () => seamless(mix([filter(noise(6, 51), 'low', 1500), 1], [filter(noise(6, 52), 'high', 2200), 0.16]), 5),
  rain() {
    const out = seamless(mix([filter(noise(6, 61), 'high', 2400), 0.3], [filter(noise(6, 62), 'band', 1100, 0.8), 0.35]), 5);
    const r = random(63);
    for (let k = 0; k < 120; k++) {
      const f = 900 + r() * 2200;
      add(out, r() * 5, each(empty(0.02), (t) => Math.exp(-t * 260) * Math.sin(TAU * f * t)), 0.12 + r() * 0.3, true);
    }
    return out;
  },
  crowd: () => murmur(8, 13, 71),
  children: () => murmur(7, 9, 75, 270, 420),
  city() {
    const hum = seamless(filter(filter(noise(9, 81), 'low', 330), 'high', 60), 8);
    return hum.map((v, i) => v * (0.75 + 0.25 * Math.sin((TAU * i) / RATE / 4)));
  },
  room: () => seamless(filter(noise(5, 91), 'low', 240), 4),
  clock() {
    const out = empty(2);
    [[0, 2100], [1, 1700]].forEach(([at, f]) => add(out, at, each(empty(0.05), (t) => Math.exp(-t * 130) * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.62 * t)))));
    return out;
  },
  // Horror: low tones rubbing against each other, with a breath passing through
  drone() {
    const breath = seamless(filter(noise(9, 101), 'band', 420, 3), 8);
    const w = (f) => TAU * (Math.round(f * 8) / 8);
    return each(empty(8), (t, i) => {
      const slow = 0.6 + 0.4 * Math.sin((TAU * t) / 8);
      return Math.sin(w(73) * t) + 0.9 * Math.sin(w(77.4) * t) + slow * (0.55 * Math.sin(w(146.6) * t) + 0.45 * Math.sin(w(155.3) * t) + 0.18 * Math.sin(w(311) * t)) + breath[i] * 2.4 * Math.max(0, Math.sin((TAU * t) / 4 - 0.6));
    });
  },
  bus: () => engine({ fire: 34, seed: 111, body: 118, rough: 0.5, rattle: 0.32 }),
  truck: () => engine({ fire: 26, seed: 121, body: 92, rough: 0.7, rattle: 0.5 }),
  micro: () => engine({ fire: 58, seed: 131, body: 165, rough: 0.25, rattle: 0.18 }),
  cng: () => engine({ fire: 42, seed: 141, body: 330, rough: 0.6, rattle: 0.55 }),
  train() {
    const out = seamless(filter(noise(2.4, 151), 'low', 260), 2).map((v) => v * 0.9);
    const n = noise(0.12, 152);
    const clack = each(empty(0.12), (t, i) => Math.exp(-t * 46) * (Math.sin(TAU * 190 * t) + 0.6 * Math.sin(TAU * 520 * t) + 0.5 * n[i]));
    [0, 0.16, 1, 1.16].forEach((at) => add(out, at, clack, 0.7, true));
    return out;
  },
  jet: () => seamless(mix([filter(noise(5, 161), 'low', 700), 1], [filter(noise(5, 162), 'band', 1900, 6), 0.5]), 4),
};

/**
 * An animal's voice: a rough buzz from the throat, shaped by its mouth.
 * mouth: [[hertz, sharpness, loudness], ...]; rasp adds breath, shake a trembling.
 */
function throat(seconds, freq, env, mouth, { rasp = 0, shake = 0, rate = 28, seed = 300, bright = 14 } = {}) {
  const buzz = voiced(seconds, (t) => freq(t) * (1 + 0.012 * Math.sin(TAU * 5.3 * t)), () => 1, Array.from({ length: bright }, (_, h) => 1 / (h + 1) ** 0.8));
  const n = noise(seconds, seed);
  const src = each(buzz, (t, i) => (buzz[i] * (1 - rasp) + n[i] * rasp * 1.6) * (1 - shake * (0.5 + 0.5 * Math.sin(TAU * rate * t))));
  const heard = mix(...mouth.map(([f, q, g]) => [filter(src, 'band', f, q), g]));
  return each(heard, (t, i) => heard[i] * env(t));
}
const swell = (L, a, r) => (t) => rise(t, a) * fade(t, L, r);
const several = (seconds, list) => list.reduce((out, [at, s, g = 1]) => add(out, at, s, g), empty(seconds));
const woof = (f, seed) => throat(0.2, (t) => f * (1.25 - 1.7 * t), (t) => rise(t, 0.012) * Math.exp(-t * 15) * fade(t, 0.2, 0.05), [[620, 1.6, 1], [1250, 2.4, 0.7]], { rasp: 0.34, seed });
const miaow = (L, f) => throat(L, (t) => f * (0.86 + 0.42 * Math.sin((Math.PI * t) / L)), swell(L, 0.1, 0.28), [[900, 2, 1], [1900, 3, 0.8], [3000, 4, 0.35]], { bright: 9 });
const tweet = (L, a, b) => tone(L, (t) => a + (b - a) * (t / L), (t) => Math.sin((Math.PI * t) / L), [1, 0.12]);

const CRIES = {
  moo: () => throat(1.7, (t) => 108 + 44 * Math.sin(Math.min(1, t / 1.3) * Math.PI * 0.8), swell(1.7, 0.22, 0.5), [[290, 2, 1], [640, 2.4, 0.55], [1100, 3, 0.16]], { rasp: 0.06 }),
  bleat: () => throat(1, (t) => 330 - 40 * t, swell(1, 0.05, 0.3), [[720, 2, 1], [1650, 3, 0.75]], { shake: 0.75, rate: 11, rasp: 0.1 }),
  bark: () => several(0.95, [[0, woof(330, 301)], [0.34, woof(350, 302), 0.9], [0.6, woof(320, 303), 0.8]]),
  yap: () => several(0.7, [[0, woof(640, 304)], [0.24, woof(700, 305), 0.9]]),
  howl: () => echo(throat(2.2, (t) => 300 + 230 * rise(t, 0.6) - 90 * Math.max(0, t - 1.3), swell(2.2, 0.3, 0.8), [[520, 3, 1], [1000, 4, 0.3]], { bright: 5 }), 0.24, 0.35, 3.4).map((v, i, a) => v * fade(i, a.length, 9000)),
  meow: () => miaow(0.85, 560),
  mew: () => miaow(0.5, 860),
  neigh: () => throat(1.6, (t) => 980 - 420 * t + 60 * Math.sin(TAU * 9 * t), swell(1.6, 0.06, 0.6), [[1100, 1.6, 1], [2300, 2.6, 0.6]], { shake: 0.55, rate: 10, rasp: 0.16 }),
  bray: () => several(2.3, [0, 0.8, 1.55].flatMap((at) => [[at, throat(0.34, () => 520, swell(0.34, 0.04, 0.1), [[900, 2, 1], [2000, 3, 0.5]], { rasp: 0.42 }), 0.7], [at + 0.34, throat(0.4, () => 230, swell(0.4, 0.04, 0.14), [[600, 2, 1], [1300, 3, 0.5]], { rasp: 0.16 })]])),
  trumpet: () => throat(1.5, (t) => 420 + 260 * rise(t, 0.3) - 120 * Math.max(0, t - 0.8), swell(1.5, 0.06, 0.4), [[820, 1.4, 1], [1700, 2, 0.8], [2900, 3, 0.45]], { rasp: 0.2, shake: 0.2, rate: 34, bright: 18 }),
  roar: () => throat(1.9, (t) => 86 + 34 * Math.sin((Math.PI * t) / 1.9), (t) => rise(t, 0.16) * fade(t, 1.9, 1), [[210, 1.2, 1], [520, 1.6, 0.9], [1000, 2, 0.34]], { rasp: 0.42, shake: 0.5, rate: 23 }),
  chatter: () => several(1.1, [0, 0.13, 0.26, 0.42, 0.55, 0.72].map((at, i) => [at, throat(0.11, (t) => 760 + (i % 2) * 200 + 1500 * t, swell(0.11, 0.015, 0.05), [[1300, 2, 1], [2400, 3, 0.6]], { rasp: 0.12 })])),
  cluck: () => several(1.3, [0, 0.24, 0.45, 0.78].map((at, i) => [at, throat(i === 3 ? 0.4 : 0.09, (t) => (i === 3 ? 620 + 500 * t : 540), swell(i === 3 ? 0.4 : 0.09, 0.012, i === 3 ? 0.2 : 0.05), [[1100, 2, 1], [2200, 3, 0.4]], { rasp: 0.14 }), i === 3 ? 1 : 0.7])),
  rooster: () => several(2.3, [[0, 0.2, 520, 640], [0.24, 0.24, 720, 760], [0.52, 0.34, 900, 980], [0.9, 1.1, 960, 520]].map(([at, L, a, b]) => [at, throat(L, (t) => a + (b - a) * (t / L) ** 1.6, swell(L, 0.03, L * 0.35), [[1250, 1.6, 1], [2500, 2.4, 0.6]], { rasp: 0.1 })])),
  peep: () => several(1, [[0, tweet(0.09, 3900, 3200)], [0.15, tweet(0.09, 3700, 3300)], [0.34, tweet(0.13, 3400, 4100), 0.9], [0.56, tweet(0.09, 4000, 3300), 0.8]]),
  quack: () => several(1.1, [0, 0.27, 0.5, 0.7].map((at, i) => [at, throat(0.19, (t) => 290 - 190 * t, swell(0.19, 0.015, 0.09), [[1050, 2.6, 1], [2200, 3, 0.7]], { rasp: 0.14, bright: 22 }), 1 - i * 0.16])),
  coo: () => several(1.7, [[0, 0.28], [0.36, 0.6], [1.06, 0.42]].map(([at, L]) => [at, tone(L, (t) => 270 + 70 * Math.sin((Math.PI * t) / L), (t) => Math.sin((Math.PI * t) / L) * (0.72 + 0.28 * Math.sin(TAU * 21 * t)), [1, 0.2])])),
  squawk: () => several(1, [[0, throat(0.4, (t) => 1150 - 700 * t, swell(0.4, 0.03, 0.16), [[1700, 1.5, 1], [3100, 2.4, 0.7]], { rasp: 0.24 })], [0.5, throat(0.3, (t) => 1250 - 800 * t, swell(0.3, 0.03, 0.14), [[1700, 1.5, 1], [3100, 2.4, 0.7]], { rasp: 0.24 }), 0.8]]),
  caw: () => several(1.5, [0, 0.46, 0.92].map((at) => [at, throat(0.34, (t) => 470 - 170 * t, swell(0.34, 0.035, 0.12), [[1250, 1.8, 1], [2000, 2.6, 0.8]], { rasp: 0.3, bright: 20 })])),
  hiss() {
    const n = filter(noise(1.5, 341), 'high', 3400);
    return n.map((v, i) => v * swell(1.5, 0.2, 0.7)(i / RATE));
  },
  croak: () => several(1.3, [0, 0.66].map((at) => [at, throat(0.46, () => 132, swell(0.46, 0.04, 0.14), [[480, 3, 1], [1350, 4, 0.6]], { shake: 0.9, rate: 31 })])),
};

const SHOTS = {
  ...CRIES,
  busHorn: () => add(horn(1, [349, 440], 0.75), 0, new Float32Array(1)),
  truckHorn: () => horn(1.25, [185, 233, 277], 0.7),
  carHorn() {
    const out = empty(0.62);
    [0, 0.32].forEach((at) => add(out, at, horn(0.24, [415, 523], 0.85)));
    return out;
  },
  cngHorn() {
    const out = empty(0.7);
    [0, 0.2, 0.4].forEach((at) => add(out, at, horn(0.14, [610], 0.6)));
    return out;
  },
  bell() {
    const out = empty(1.3);
    const ding = each(empty(0.7), (t) => Math.exp(-t * 7) * (Math.sin(TAU * 2350 * t) + 0.6 * Math.sin(TAU * 3920 * t) + 0.35 * Math.sin(TAU * 5870 * t)));
    [0, 0.09, 0.18, 0.5, 0.59].forEach((at, i) => add(out, at, ding, i % 2 ? 0.7 : 1));
    return out;
  },
  schoolBell() {
    const out = empty(2.4);
    for (let k = 0; k < 5; k++) add(out, k * 0.3, each(empty(1.2), (t) => Math.exp(-t * 4) * (Math.sin(TAU * 880 * t) + 0.7 * Math.sin(TAU * 2120 * t) + 0.4 * Math.sin(TAU * 3410 * t))));
    return out;
  },
  brakes() {
    const air = filter(noise(0.9, 201), 'high', 1500);
    return air.map((v, i) => v * Math.exp((-i / RATE) * 5));
  },
  whistle() {
    const L = 2.3;
    const env = (t) => rise(t, 0.12) * fade(t, L, 0.5);
    const steam = filter(noise(L, 211), 'band', 1200, 1);
    const tones = mix(...[311, 370, 415, 494].map((f) => [tone(L, (t) => f * (0.96 + 0.04 * rise(t, 0.2)), env, [1, 0.5, 0.3, 0.12]), 1]));
    return tones.map((v, i) => v + steam[i] * 0.8 * env(i / RATE));
  },
  shipHorn: () => horn(2.2, [116, 146], 0.8),
  owl() {
    const out = empty(1.7);
    const hoo = (len, f) => tone(len, (t) => f * (1 + 0.05 * Math.sin((Math.PI * t) / len)), (t) => Math.sin((Math.PI * t) / len) ** 0.8, [1, 0.16, 0.05]);
    add(out, 0, hoo(0.22, 372));
    add(out, 0.42, hoo(0.18, 368), 0.8);
    add(out, 0.68, hoo(0.62, 356));
    return echo(out, 0.21, 0.2, 2.3);
  },
  wail() {
    const L = 2.7;
    const env = (t) => Math.sin((Math.PI * t) / L) ** 1.2;
    const f = (t) => 330 + 260 * Math.sin((Math.PI * t) / L) + 9 * Math.sin(t * 34);
    const breath = filter(noise(L, 221), 'band', 900, 2);
    const voice = tone(L, f, env, [1, 0.35, 0.2, 0.06]).map((v, i) => v + breath[i] * 0.9 * env(i / RATE));
    return echo(voice, 0.26, 0.42, 4);
  },
  creak() {
    // A hinge sticks and slips, faster and slower
    const L = 1.7;
    const out = empty(L);
    let t = 0;
    while (t < L - 0.05) {
      const u = t / L;
      const f = 780 + 420 * Math.sin(u * 5);
      add(out, t, each(empty(0.03), (x) => Math.exp(-x * 170) * (Math.sin(TAU * f * x) + 0.6 * Math.sin(TAU * f * 2.7 * x))), Math.sin(Math.PI * u) ** 0.6);
      t += 0.011 + 0.02 * Math.abs(Math.sin(u * 7 + 0.4));
    }
    return echo(out, 0.07, 0.25, 2);
  },
  heartbeat() {
    const out = empty(3.2);
    const thump = (f) => each(empty(0.2), (t) => Math.exp(-t * 17) * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 2 * t)));
    for (let k = 0; k < 4; k++) {
      add(out, k * 0.8, thump(68));
      add(out, k * 0.8 + 0.24, thump(82), 0.7);
    }
    return out;
  },
  thunder() {
    const L = 3.6;
    const low = filter(noise(L, 231), 'low', 210);
    const crack = filter(noise(L, 232), 'low', 1400);
    const r = random(233);
    const rolls = Array.from({ length: 6 }, () => [r() * 1.8, 0.4 + r() * 0.6]);
    return each(empty(L), (t, i) => low[i] * rolls.reduce((s, [at, g]) => s + (t > at ? g * rise(t - at, 0.05) * Math.exp(-(t - at) * 2.2) : 0), 0) * 3 + crack[i] * 0.5 * Math.exp(-t * 7));
  },
  // The moment somebody gets a fright
  sting() {
    const L = 2.2;
    const shake = (t) => 0.72 + 0.28 * Math.sin(TAU * 12 * t);
    const env = (t) => rise(t, 0.012) * Math.exp(-t * 1.5) * shake(t);
    const strings = [220, 233, 311, 330, 466, 494].map((f, k) => [tone(L, (t) => f * (1 + 0.03 * t * (k % 2 ? 1 : -1)), env, [1, 0.6, 0.45, 0.3, 0.2]), 1]);
    const boom = each(empty(L), (t) => Math.exp(-t * 5) * Math.sin(TAU * (92 - 30 * Math.min(1, t * 3)) * t) * 5);
    return echo(mix(...strings, [boom, 1]), 0.19, 0.25, 2.8);
  },
};

export const LOOP_NAMES = Object.keys(LOOPS);
export const SHOT_NAMES = Object.keys(SHOTS);

export function make(name) {
  if (LOOPS[name]) return { loop: true, data: level(LOOPS[name](), { rms: 0.1 }) };
  if (SHOTS[name]) return { loop: false, data: level(SHOTS[name](), { peak: 0.6 }) };
  throw new Error(`Unknown sound: ${name}`);
}
