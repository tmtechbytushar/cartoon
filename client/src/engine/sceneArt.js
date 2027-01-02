// Shared scene art: caches, hills, trees, floors, walls, windows and light.
// Anything detailed but static is painted once into a cached sprite, so the
// extra detail costs one drawImage per frame instead of hundreds of paths.

const W = 960;
const H = 540;
const sprites = new Map();
const MAX_SPRITES = 64;

export function sprite(key, w, h, res, paint) {
  let c = sprites.get(key);
  if (c) {
    sprites.delete(key); // refresh LRU order
    sprites.set(key, c);
    return c;
  }
  c = document.createElement('canvas');
  c.width = Math.ceil(w * res);
  c.height = Math.ceil(h * res);
  const g = c.getContext('2d');
  g.scale(res, res);
  paint(g);
  sprites.set(key, c);
  if (sprites.size > MAX_SPRITES) sprites.delete(sprites.keys().next().value);
  return c;
}

/** Evening and night colour for a finished drawing, leaving its cut-out shape. */
const TINT = { night: '#7a8bc8', sunset: '#ffcfa6', nightIn: '#c6b2be', sunsetIn: '#ffe2c4' };
export function tintLayer(g, tod, indoor = false) {
  const col = TINT[indoor ? `${tod}In` : tod];
  if (!col) return;
  const src = g.canvas;
  const copy = document.createElement('canvas');
  copy.width = src.width;
  copy.height = src.height;
  copy.getContext('2d').drawImage(src, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = col;
  g.fillRect(0, 0, src.width, src.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(copy, 0, 0);
  g.restore();
}

/**
 * One finished scene layer. Sprites made while painting it are dropped again,
 * and only a few layers are kept, so memory stays small on phones.
 */
const layers = new Map();
export function sceneLayer(key, res, tod, indoor, paint, lights) {
  let c = layers.get(key);
  if (c) {
    layers.delete(key);
    layers.set(key, c);
    return c;
  }
  const before = new Set(sprites.keys());
  c = document.createElement('canvas');
  c.width = Math.round(W * res);
  c.height = Math.round(H * res);
  const g = c.getContext('2d');
  g.scale(res, res);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  paint(g);
  tintLayer(g, tod, indoor);
  if (lights && tod !== 'day') lights(g);
  [...sprites.keys()].forEach((k) => before.has(k) || sprites.delete(k));
  layers.set(key, c);
  if (layers.size > 5) layers.delete(layers.keys().next().value);
  return c;
}

// Small deterministic random so art never flickers between repaints
export function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 16807 + 11) % 2147483647;
    return s / 2147483647;
  };
}

function linear(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([p, c]) => gr.addColorStop(p, c));
  return gr;
}

function radial(g, x, y, r0, r1, stops) {
  const gr = g.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([p, c]) => gr.addColorStop(p, c));
  return gr;
}

/* ---------------------------- Land behind scenes --------------------------- */

const LAND = {
  day: ['#a9cfd2', '#7fb99b', '#549a66'],
  sunset: ['#d9a58f', '#a9826a', '#6f7348'],
  night: ['#22334f', '#1a2c40', '#12262c'],
};
// Mountains from far to near: [body, sunlit side, shaded side]
const RIDGE = {
  day: [['#a5c9e2', '#c3deee', '#86aed0'], ['#8dbdbf', '#b0d8cc', '#6a9fae'], ['#6db089', '#9bd193', '#478a72']],
  sunset: [['#c99aa8', '#eebfa8', '#a07898'], ['#b88a80', '#e2b08c', '#8d6878'], ['#8f8258', '#c4a868', '#665e50']],
  night: [['#2c4166', '#3c5580', '#223456'], ['#223650', '#30486a', '#1a2a42'], ['#1a3040', '#284656', '#12242f']],
};
const BACK_H = 224;

/** One ridge of hills with spurs, woods and mist at its foot. at(x): its height. cols: [body, sunlit side, shaded side] */
export function paintRidge(g, { at, seed, cols: [body, lit, dark], woods = 0, mist, bottom = H }) {
  const r = rng(Math.round(seed * 10));
  g.save();
  g.beginPath();
  g.moveTo(-4, bottom);
  for (let x = -4; x <= W + 4; x += 4) g.lineTo(x, at(x));
  g.lineTo(W + 4, bottom);
  g.closePath();
  g.fillStyle = body;
  g.fill();
  g.clip();
  // Spurs running down: light on the right side, shade on the left
  for (let x = -50; x < W + 50; x += 14 + r() * 24) {
    const top = at(x) - 1;
    const h = 30 + r() * 70;
    const w = 14 + r() * 28;
    const bend = (r() - 0.5) * 22;
    [[lit, 1, 0.24], [dark, -1, 0.2]].forEach(([col, d, a]) => {
      g.globalAlpha = a * (0.5 + r() * 0.5);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x, top);
      g.quadraticCurveTo(x + d * w * 0.4, top + h * 0.35, x + d * w * 1.5 + bend, top + h);
      g.lineTo(x + d * w * 0.3 + 4 + bend, top + h * 0.94);
      g.quadraticCurveTo(x + 3 + bend * 0.2, top + h * 0.5, x, top);
      g.fill();
    });
  }
  // Woods on the slopes
  for (let i = 0; i < woods; i++) {
    const x = r() * W;
    const v = r();
    const py = at(x) + 1 + v * v * 84;
    const s = 1.6 + v * 2.8 + r() * 1.4;
    [[dark, 0.34, 0, 0, 1.3], [lit, 0.42, 0.4, -0.45, 0.72]].forEach(([col, a, dx, dy, k]) => {
      g.globalAlpha = a;
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(x + s * dx, py + s * dy, s * k, s * k * 0.74, 0, 0, Math.PI * 2);
      g.fill();
    });
  }
  g.globalAlpha = 1;
  // Mist lies in the valley in front of the next ridge
  const [from, to, rgb, strength] = mist;
  g.fillStyle = linear(g, 0, from, 0, to, [[0, `rgba(${rgb},0)`], [1, `rgba(${rgb},${strength})`]]);
  g.fillRect(0, from, W, bottom - from);
  g.restore();
}

/** Hazy ridges and a tree line; `y` is where they meet the ground. */
export function paintBackdrop(ctx, y, tod, hills = true) {
  const c = LAND[tod] || LAND.day;
  const img = sprite(`back2|${tod}|${hills}`, W, BACK_H, 2, (g) => {
    const haze = tod === 'night' ? '120,150,210' : tod === 'sunset' ? '255,214,170' : '236,248,250';
    const ridge = (base, amp, seed, cols, rough, woods, mist) => paintRidge(g, {
      at: (x) => base - amp * (0.5 + 0.3 * Math.sin(x * 0.0071 + seed) + 0.2 * Math.sin(x * 0.019 + seed * 2.3)) - rough * (Math.sin(x * 0.053 + seed * 3) * 0.6 + Math.sin(x * 0.121 + seed) * 0.3 + Math.sin(x * 0.29) * 0.12),
      seed, cols, woods, mist: [base - amp * 0.62, base + 14, haze, mist], bottom: BACK_H,
    });
    if (hills) {
      const m = RIDGE[tod] || RIDGE.day;
      ridge(166, 126, 2.7, m[0], 9, 0, 0.62);
      ridge(174, 110, 1.2, m[1], 3.4, 260, 0.52);
      ridge(190, 70, 4.1, m[2], 1.6, 620, 0.36);
    }
    // Two rows of trees with a lit top
    const r = rng(hills ? 5 : 11);
    [[c[1], 194, 15], [c[2], 208, 14]].forEach(([col, base, size], row) => {
      const tops = [];
      for (let x = -10; x < W + 20; x += 9) tops.push([x, base - r() * 13, size * (0.5 + r() * 0.7)]);
      const blobs = (fill, a, dx, dy, k) => {
        g.globalAlpha = a;
        g.fillStyle = fill;
        g.beginPath();
        tops.forEach(([x, py, q]) => {
          g.moveTo(x + dx * q + q * k, py + dy * q);
          g.arc(x + dx * q, py + dy * q, q * k, 0, Math.PI * 2);
        });
        g.fill();
      };
      blobs(col, 1, 0, 0, 1);
      g.fillRect(0, base, W, 40);
      blobs('#ffffff', 0.1, 0.24, -0.3, 0.62);
      blobs('#ffffff', 0.1, 0.36, -0.46, 0.34);
      blobs('#0c2c3c', 0.09, -0.3, 0.4, 0.6);
      g.globalAlpha = 1;
      g.fillStyle = linear(g, 0, base - 14, 0, base + 12, [[0, `rgba(${haze},0)`], [1, `rgba(${haze},${row ? 0.2 : 0.4})`]]);
      g.fillRect(0, base - 14, W, 60);
    });
  });
  ctx.drawImage(img, 0, y - BACK_H + 4, W, BACK_H);
}

/* ---------------------------------- Trees --------------------------------- */

function trunk(g, x, top, wTop, wBase) {
  g.fillStyle = linear(g, x - wBase, 0, x + wBase, 0, [[0, '#3f2614'], [0.6, '#7a5230'], [1, '#9a6c42']]);
  g.beginPath();
  g.moveTo(x - wTop, top);
  g.quadraticCurveTo(x - wTop, -20, x - wBase, 2);
  g.quadraticCurveTo(x, -3, x + wBase, 2);
  g.quadraticCurveTo(x + wTop, -20, x + wTop, top);
  g.fill();
  g.strokeStyle = 'rgba(43,24,10,0.45)';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 5; i++) {
    const bx = x - wTop + (i + 0.5) * wTop * 0.4;
    g.moveTo(bx, top + 6 + i * 3);
    g.quadraticCurveTo(bx + 2, top * 0.5, bx - 1, -6 - i * 2);
  }
  g.stroke();
}

function groundShade(ctx, x, y, rx) {
  [[1.2, 0.1], [0.8, 0.16]].forEach(([k, a]) => {
    ctx.fillStyle = `rgba(12,30,24,${a})`;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.16, y, rx * k, rx * 0.13 * k, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function frond(g, len, col, rib) {
  g.fillStyle = col;
  g.beginPath();
  // Feathered leaflets along a drooping spine
  for (let i = 0; i <= 15; i++) {
    const u = 0.08 + (i / 15) * 0.92;
    const px = len * u;
    const py = -len * 0.34 * Math.sin(u * 2.1) + len * 0.32 * u * u;
    const l = 21 * Math.sin(Math.min(1, u * 1.25) * 2.4) + 5;
    g.moveTo(px - 3.4, py);
    g.quadraticCurveTo(px + l * 0.35, py + l * 0.62, px + l * 0.62, py + l);
    g.quadraticCurveTo(px + l * 0.5, py + l * 0.4, px + 3.4, py);
    g.moveTo(px - 3.4, py);
    g.quadraticCurveTo(px + l * 0.4, py - l * 0.36, px + l * 0.8, py - l * 0.3);
    g.quadraticCurveTo(px + l * 0.4, py - l * 0.1, px + 3.4, py);
  }
  g.fill();
  g.strokeStyle = rib;
  g.lineWidth = 1.6;
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    g.lineTo(len * u, -len * 0.34 * Math.sin(u * 2.1) + len * 0.32 * u * u);
  }
  g.stroke();
}

export function paintPalmStem(g, x) {
  groundShade(g, x, 2, 40);
  g.save();
  g.translate(x, 0);
  const pt = (u) => [2 * (1 - u) * u * 18 + u * u * 24, -(2 * (1 - u) * u * 85 + u * u * 170)];
  const hw = (u) => 8.5 - u * 3.6 + (u < 0.1 ? 4 * (1 - u / 0.1) ** 2 : 0);
  const side = (d) => Array.from({ length: 41 }, (_, n) => [pt(n / 40)[0] + d * hw(n / 40), pt(n / 40)[1]]);
  const outline = [...side(-1), ...side(1).reverse()];
  g.beginPath();
  outline.forEach(([px, py], n) => (n ? g.lineTo(px, py) : g.moveTo(px, py)));
  g.closePath();
  g.fillStyle = '#8d6641';
  g.fill();
  g.clip();
  // Shaded left edge, sunlit right edge, bark rings
  [[-1, 'rgba(58,34,20,0.55)', 7], [1, 'rgba(226,184,128,0.55)', 5]].forEach(([d, col, lw]) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    side(d).forEach(([px, py], n) => (n ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.stroke();
  });
  g.strokeStyle = 'rgba(60,34,18,0.45)';
  g.lineWidth = 1.5;
  g.beginPath();
  for (let n = 1; n < 24; n++) {
    const [px, py] = pt(n / 24);
    const w = hw(n / 24);
    g.moveTo(px - w, py - 1);
    g.quadraticCurveTo(px, py + 4, px + w, py - 1);
  }
  g.stroke();
  g.restore();
}

/** Leaves of the palm around its heart. The front half holds the coconuts. */
export function paintPalmCrown(g, front) {
  const list = [[-2.95, 0], [-0.1, 0], [-2.55, 1], [-0.5, 1], [-3.45, 0], [0.35, 0], [-2.1, 2], [-1.0, 2], [-1.55, 1]];
  list.forEach(([a, tone], i) => {
    if (i > 4 !== front) return;
    g.save();
    const left = Math.cos(a) < 0;
    if (left) g.scale(-1, 1);
    g.rotate(left ? Math.PI - a : a);
    frond(g, 88, ['#1f6b36', '#2f8b42', '#58ad4c'][tone], ['#2f7d3c', '#5aa84c', '#9bd069'][tone]);
    g.restore();
  });
  if (!front) return;
  [[-6, 7, '#7a4a16'], [6, 8, '#8f5a1f'], [0, 13, '#a86d2a']].forEach(([cx, cy, col]) => {
    g.fillStyle = radial(g, cx + 2, cy - 2, 0.5, 7, [[0, '#d09a52'], [1, col]]);
    g.beginPath();
    g.arc(cx, cy, 6, 0, Math.PI * 2);
    g.fill();
  });
}

export const paintBananaStem = (g) => {
  groundShade(g, -22, 1, 22);
  groundShade(g, 14, 3, 26);
};

export function paintBananaTree(g, x, y, scale) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = linear(g, -8, 0, 8, 0, [[0, '#4d6b1c'], [0.6, '#93b04a'], [1, '#c0d27c']]);
  g.beginPath();
  g.moveTo(-6, -76);
  g.lineTo(-9, 2);
  g.lineTo(9, 2);
  g.lineTo(6, -76);
  g.fill();
  g.translate(0, -74);
  [[-2.9, 0], [-0.25, 0], [-2.35, 1], [-0.8, 1], [-1.5, 2]].forEach(([a, tone]) => {
    g.save();
    if (Math.cos(a) < 0) {
      g.scale(-1, 1);
      g.rotate(Math.PI - a);
    } else g.rotate(a);
    g.fillStyle = linear(g, 0, -14, 0, 14, [[0, ['#5a9a2c', '#74b437', '#8fca49'][tone]], [0.5, ['#4c8a26', '#5fa02f', '#79b93c'][tone]], [1, '#33691e']]);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(18, -20, 52, -20, 72, 14);
    g.bezierCurveTo(50, 12, 20, 14, 0, 0);
    g.fill();
    g.strokeStyle = 'rgba(214,236,150,0.8)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(40, -8, 72, 14);
    g.stroke();
    g.strokeStyle = 'rgba(30,70,15,0.3)';
    g.lineWidth = 0.8;
    g.beginPath();
    for (let i = 1; i < 8; i++) {
      g.moveTo(i * 8, -4 + i * 0.6);
      g.lineTo(i * 8 + 6, 8 + i * 0.4);
    }
    g.stroke();
    g.restore();
  });
  g.restore();
}

/* ------------------------------ Ground & floors --------------------------- */

const VANISH = 470;

function perspectiveLines(g, h, col, step, lw) {
  g.strokeStyle = col;
  g.lineWidth = lw;
  g.beginPath();
  for (let x = -W; x <= W * 2; x += step) {
    g.moveTo(480 + (x - 480) * 0.62, 0);
    g.lineTo(480 + (x - 480) * (0.62 + h / VANISH), h);
  }
  g.stroke();
}

/** Texture and light over an already filled ground from `y` to the bottom. */
export function paintGround(ctx, y, kind, tod = 'day', bottom = H) {
  const h = bottom - y;
  const night = tod === 'night';
  const img = sprite(`ground|${kind}|${y}|${bottom}|${night}`, W, h, 2, (g) => {
    const r = rng(y + kind.length * 17);
    const depth = () => Math.pow(r(), 0.8);

    // A point of the floor: across at the front of the room, and how far down
    const at = (x, py) => 480 + (x - 480) * (0.62 + py / VANISH);
    const plate = (x0, x1, a, b, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(at(x0, a), a);
      g.lineTo(at(x1, a), a);
      g.lineTo(at(x1, b), b);
      g.lineTo(at(x0, b), b);
      g.fill();
    };
    if (kind === 'wood') {
      for (let x = 480 - 52 * 22; x < W + 700; x += 52) {
        let a = -r() * h * 0.5;
        while (a < h) {
          const b = a + h * (0.42 + r() * 0.5);
          const [p, q] = [Math.max(0, a), Math.min(h, b)];
          if (q > 0) {
            plate(x, x + 52, p, q, r() > 0.5 ? `rgba(255,206,142,${(0.03 + r() * 0.13).toFixed(3)})` : `rgba(56,20,4,${(0.02 + r() * 0.13).toFixed(3)})`);
            // Grain follows the board
            for (let i = 0; i < 6; i++) {
              const gx = x + 4 + r() * 44;
              const [u, v] = [p + (q - p) * r() * 0.4, p + (q - p) * (0.6 + r() * 0.4)];
              g.strokeStyle = i % 3 ? 'rgba(60,24,6,0.15)' : 'rgba(255,220,168,0.16)';
              g.lineWidth = 0.7 + (v / h) * 0.9;
              g.beginPath();
              g.moveTo(at(gx, u), u);
              g.quadraticCurveTo(at(gx + 5 - r() * 10, (u + v) / 2), (u + v) / 2, at(gx, v), v);
              g.stroke();
            }
            if (r() > 0.72) {
              const [kx, ky] = [x + 14 + r() * 24, p + (q - p) * (0.3 + r() * 0.4)];
              const s = 1 + ky / h;
              ['rgba(60,24,6,0.18)', 'rgba(60,24,6,0.3)'].forEach((c, i) => {
                g.fillStyle = c;
                g.beginPath();
                g.ellipse(at(kx, ky), ky, (5 - i * 2.6) * s, (2.4 - i * 1.2) * s, 0, 0, Math.PI * 2);
                g.fill();
              });
            }
            if (b < h) {
              g.fillStyle = 'rgba(40,15,3,0.42)';
              g.fillRect(at(x, b), b - 0.7, at(x + 52, b) - at(x, b), 1.4);
              g.fillStyle = 'rgba(255,224,176,0.22)';
              g.fillRect(at(x, b), b + 0.7, at(x + 52, b) - at(x, b), 1);
            }
          }
          a = b;
        }
      }
      perspectiveLines(g, h, 'rgba(40,15,3,0.4)', 52, 1.5);
      g.save();
      g.translate(1.5, 0);
      perspectiveLines(g, h, 'rgba(255,220,170,0.17)', 52, 1);
      g.restore();
      // Polish: the light of the room lies on the boards
      for (let i = 0; i < 5; i++) {
        const x = 120 + i * 180 + r() * 80;
        g.fillStyle = linear(g, x - 70, 0, x + 70, 0, [[0, 'rgba(255,236,204,0)'], [0.5, 'rgba(255,236,204,0.1)'], [1, 'rgba(255,236,204,0)']]);
        g.fillRect(x - 70, 0, 140, h);
      }
    } else if (kind === 'tile' || kind === 'marble' || kind === 'gloss') {
      const line = kind === 'gloss' ? 'rgba(125,190,255,0.12)' : night ? 'rgba(148,163,184,0.18)' : 'rgba(71,85,105,0.24)';
      const rows = [0];
      for (let v = 0.06; v < 1; v = v * 1.55 + 0.05) rows.push(v * h);
      rows.push(h);
      // No two tiles have quite the same tone
      if (kind !== 'gloss')
        rows.slice(1).forEach((b, n) => {
          for (let x = 480 - 84 * 14; x < W + 700; x += 84) plate(x, x + 84, rows[n], b, r() > 0.5 ? `rgba(255,255,255,${(r() * 0.17).toFixed(3)})` : `rgba(70,60,80,${(r() * 0.07).toFixed(3)})`);
        });
      perspectiveLines(g, h, line, 84, 1.3);
      g.strokeStyle = line;
      g.beginPath();
      rows.slice(1, -1).forEach((y) => {
        g.moveTo(0, y);
        g.lineTo(W, y);
      });
      g.stroke();
      if (kind !== 'gloss') {
        g.save();
        g.translate(1.3, 0);
        perspectiveLines(g, h, 'rgba(255,255,255,0.32)', 84, 1);
        g.restore();
        g.fillStyle = 'rgba(255,255,255,0.4)';
        rows.slice(1, -1).forEach((y) => g.fillRect(0, y + 1, W, 1));
      }
      // Soft vertical reflections
      for (let i = 0; i < 7; i++) {
        const x = r() * W;
        g.fillStyle = linear(g, x - 60, 0, x + 60, 0, [[0, 'rgba(255,255,255,0)'], [0.5, `rgba(255,255,255,${kind === 'tile' ? 0.14 : 0.18})`], [1, 'rgba(255,255,255,0)']]);
        g.fillRect(x - 60, 0, 120, h);
      }
      if (kind === 'marble') {
        g.strokeStyle = 'rgba(100,116,139,0.16)';
        for (let i = 0; i < 34; i++) {
          const x = r() * W;
          const py = r() * h;
          const l = 50 + r() * 90;
          g.lineWidth = 0.6 + r() * 1.6;
          g.beginPath();
          g.moveTo(x, py);
          g.bezierCurveTo(x + l * 0.3, py + 12, x + l * 0.5, py - 10, x + l, py + 10);
          g.moveTo(x + l * 0.5, py);
          g.quadraticCurveTo(x + l * 0.6, py + 9, x + l * 0.8, py + 17);
          g.stroke();
        }
      }
    } else if (kind === 'grass') {
      // Light and dark patches, stretched flat by the distance
      for (let i = 0; i < 44; i++) {
        const py = depth() * h;
        g.fillStyle = r() > 0.5 ? 'rgba(200,244,124,0.13)' : 'rgba(6,60,30,0.11)';
        g.beginPath();
        g.ellipse(r() * W, py, 40 + r() * 120, 3 + (py / h) * 11, 0, 0, Math.PI * 2);
        g.fill();
      }
      // A nap of very short blades all over
      ['rgba(22,96,44,0.34)', 'rgba(176,228,104,0.4)'].forEach((col) => {
        g.strokeStyle = col;
        g.lineCap = 'round';
        for (let band = 0; band < 5; band++) {
          g.lineWidth = 0.6 + band * 0.2;
          g.beginPath();
          for (let i = 0; i < 330; i++) {
            const v = (band + r()) / 5;
            const x = r() * W;
            const l = 1.6 + v * 5;
            g.moveTo(x, v * h);
            g.lineTo(x + (r() - 0.35) * l * 0.8, v * h - l);
          }
          g.stroke();
        }
      });
      const cols = night ? ['#0f4a2c', '#1c6b3c', '#2f7d45'] : ['#1c7a3a', '#38a04a', '#86d160'];
      const bunches = [];
      for (let i = 0; i < 390; i++) bunches.push([depth(), r() * W, i % 3]);
      bunches.sort((a, b) => a[0] - b[0]).forEach(([v, x, ci]) => {
        const s = 0.4 + v * 0.95;
        const py = v * h;
        g.fillStyle = 'rgba(8,52,28,0.16)';
        g.beginPath();
        g.ellipse(x, py + 1.6, 6 * s, 1.5 * s, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = cols[ci];
        g.lineWidth = 0.7 + s * 0.8;
        g.beginPath();
        [-3.4, -1.6, 0.2, 1.8, 3.6].forEach((d, n) => {
          g.moveTo(x + d * s, py + 2);
          g.quadraticCurveTo(x + d * s * 1.2, py - 4 * s, x + d * s * 2.1, py - (6 + ci * 1.5 + (n % 2) * 2.6) * s);
        });
        g.stroke();
      });
      if (!night) {
        // Small flowers with petals, growing in groups
        const fl = ['#fff7ed', '#fde047', '#fda4af', '#d8b4fe'];
        for (let i = 0; i < 13; i++) {
          const v = depth();
          const x = r() * W;
          for (let n = 0; n < 3; n++) {
            const q = 0.8 + v * 1.1;
            const fx = x + (r() - 0.5) * 34;
            const fy = v * h - 4 + (r() - 0.5) * 7;
            g.fillStyle = fl[i % 4];
            g.beginPath();
            for (let p = 0; p < 5; p++) {
              const [px, py] = [fx + Math.cos(p * 1.257) * q, fy + Math.sin(p * 1.257) * q * 0.8];
              g.moveTo(px + q * 0.8, py);
              g.arc(px, py, q * 0.8, 0, Math.PI * 2);
            }
            g.fill();
            g.fillStyle = '#e89a2b';
            g.beginPath();
            g.arc(fx, fy, q * 0.55, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
    } else {
      // dirt | sand | road | concrete | mud | carpet
      const spec = {
        dirt: ['rgba(90,50,18,0.24)', 'rgba(255,232,190,0.28)', 420],
        sand: ['rgba(170,120,50,0.22)', 'rgba(255,255,240,0.5)', 520],
        road: ['rgba(8,12,22,0.32)', 'rgba(203,213,225,0.17)', 700],
        concrete: ['rgba(30,41,59,0.17)', 'rgba(255,255,255,0.2)', 480],
        mud: ['rgba(20,16,12,0.32)', 'rgba(214,200,170,0.17)', 420],
        carpet: ['rgba(60,0,16,0.24)', 'rgba(255,180,190,0.1)', 800],
      }[kind];
      for (let i = 0; i < 16; i++) {
        const py = depth() * h;
        g.fillStyle = r() > 0.5 ? spec[0].replace(/[\d.]+\)$/, '0.07)') : spec[1].replace(/[\d.]+\)$/, '0.09)');
        g.beginPath();
        g.ellipse(r() * W, py, 60 + r() * 130, 4 + (py / h) * 12, 0, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < spec[2]; i++) {
        const v = depth();
        const s = 0.5 + v * 1.5;
        g.fillStyle = i % 2 ? spec[0] : spec[1];
        g.beginPath();
        g.ellipse(r() * W, v * h, s * (0.7 + r()), s * 0.55, 0, 0, Math.PI * 2);
        g.fill();
      }
      if (kind === 'sand') {
        g.strokeStyle = 'rgba(176,124,52,0.2)';
        g.lineWidth = 1.3;
        for (let i = 0; i < 24; i++) {
          const x = r() * W;
          const py = depth() * h;
          g.beginPath();
          g.moveTo(x, py);
          g.quadraticCurveTo(x + 26, py - 5, x + 56, py);
          g.quadraticCurveTo(x + 82, py + 5, x + 112, py);
          g.stroke();
        }
      }
      if (kind === 'concrete') {
        perspectiveLines(g, h, 'rgba(30,41,59,0.16)', 168, 1.2);
      }
      if (kind === 'dirt' || kind === 'mud') {
        for (let i = 0; i < 26; i++) {
          const v = depth();
          const s = 1.4 + v * 3;
          const x = r() * W;
          g.fillStyle = 'rgba(50,30,14,0.3)';
          g.beginPath();
          g.ellipse(x, v * h + s * 0.4, s * 1.4, s * 0.6, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = kind === 'mud' ? '#8b8172' : '#cfae84';
          g.beginPath();
          g.ellipse(x, v * h, s * 1.1, s * 0.7, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // Contact shade at the back edge, light in the middle, darker toward camera
    g.fillStyle = linear(g, 0, 0, 0, h, [[0, `rgba(10,15,30,${kind === 'grass' ? 0.1 : 0.3})`], [0.14, 'rgba(10,15,30,0.05)'], [0.45, 'rgba(255,248,225,0.09)'], [1, 'rgba(10,15,30,0.26)']]);
    g.fillRect(0, 0, W, h);
  });
  ctx.drawImage(img, 0, y, W, h);
}

/* ------------------------------ Walls & windows --------------------------- */

const PANEL = {
  wood: ['#8a5630', '#6b3e1e', '#b57a49'],
  white: ['#f4f1ea', '#cfc9bd', '#ffffff'],
  teal: ['#8fd0d4', '#5da8ae', '#c9f0f1'],
  green: ['#7fb08a', '#578a64', '#b2d8b9'],
  sage: ['#a9c4ae', '#7b9a84', '#d6e8d8'],
  emerald: ['#2f8f78', '#1d6353', '#6cc4ae'],
  brick: ['#c8643c', '#95432a', '#e8946c'],
  red: ['#c8283c', '#8f1828', '#ee6a72'],
  maroon: ['#8f2444', '#5f142c', '#c25a78'],
  pink: ['#ff9abc', '#d9688f', '#ffd0e0'],
  dark: ['#4a342a', '#2e1e18', '#7a5a48'],
};

/** Light, cornice, skirting and an optional panelled lower wall. */
export function paintWall(ctx, floorY, tod = 'day', panel = null, panelH = 92) {
  const night = tod === 'night';
  const img = sprite(`wall2|${floorY}|${tod}|${panel}|${panelH}`, W, floorY, 2, (g) => {
    // Plaster: soft clouds of tone, then a fine grain
    const r = rng(floorY);
    for (let i = 0; i < 26; i++) {
      const [x, y, q] = [r() * W, r() * floorY, 60 + r() * 110];
      const c = i % 2 ? '255,255,255' : '70,40,40';
      g.fillStyle = radial(g, x, y, 0, q, [[0, `rgba(${c},${i % 2 ? 0.08 : 0.035})`], [1, `rgba(${c},0)`]]);
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    for (let i = 0; i < 1700; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,30,0.04)';
      g.fillRect(r() * W, r() * floorY, 1 + r() * 5, 0.8);
    }
    if (panel) {
      const [mid, dark, light] = PANEL[panel];
      const top = floorY - panelH;
      g.fillStyle = linear(g, 0, top, 0, floorY, [[0, mid], [1, dark]]);
      g.fillRect(0, top, W, panelH);
      if (panel === 'wood') {
        g.strokeStyle = 'rgba(50,22,8,0.16)';
        g.lineWidth = 0.9;
        g.beginPath();
        for (let i = 0; i < 260; i++) {
          const x = r() * W;
          const y = top + r() * panelH;
          g.moveTo(x, y);
          g.quadraticCurveTo(x + (r() - 0.5) * 4, y + 9, x + (r() - 0.5) * 3, y + 18 + r() * 22);
        }
        g.stroke();
      }
      for (let x = 14; x < W; x += 96) {
        const [px, py, pw, ph] = [x, top + 18, 78, panelH - 40];
        // Sunk panel with a raised middle
        g.fillStyle = linear(g, 0, py, 0, py + ph, [[0, 'rgba(20,10,10,0.2)'], [1, 'rgba(255,255,255,0.08)']]);
        g.fillRect(px, py, pw, ph);
        g.fillStyle = linear(g, 0, py, 0, py + ph, [[0, light], [0.12, mid], [1, dark]]);
        g.globalAlpha = 0.55;
        g.fillRect(px + 7, py + 7, pw - 14, ph - 14);
        g.globalAlpha = 1;
        g.lineWidth = 1.6;
        g.strokeStyle = dark;
        g.beginPath();
        g.moveTo(px, py + ph);
        g.lineTo(px, py);
        g.lineTo(px + pw, py);
        g.stroke();
        g.strokeStyle = light;
        g.beginPath();
        g.moveTo(px, py + ph);
        g.lineTo(px + pw, py + ph);
        g.lineTo(px + pw, py);
        g.moveTo(px + 7, py + ph - 7);
        g.lineTo(px + 7, py + 7);
        g.lineTo(px + pw - 7, py + 7);
        g.stroke();
      }
      g.fillStyle = light;
      g.fillRect(0, top - 5, W, 6);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(0, top - 5, W, 1.4);
      g.fillStyle = linear(g, 0, top + 1, 0, top + 9, [[0, 'rgba(20,10,5,0.34)'], [1, 'rgba(20,10,5,0)']]);
      g.fillRect(0, top + 1, W, 8);
    }
    // Skirting board with its own shadow line
    const trim = panel && panel !== 'wood' ? PANEL[panel][2] : panel ? PANEL.wood[0] : '#efe9de';
    g.fillStyle = trim;
    g.fillRect(0, floorY - 13, W, 13);
    g.fillStyle = linear(g, 0, floorY - 13, 0, floorY, [[0, 'rgba(255,255,255,0.45)'], [0.16, 'rgba(255,255,255,0)'], [0.7, 'rgba(40,24,20,0)'], [1, 'rgba(40,24,20,0.36)']]);
    g.fillRect(0, floorY - 13, W, 13);
    g.fillStyle = linear(g, 0, floorY - 20, 0, floorY - 13, [[0, 'rgba(40,24,20,0)'], [1, 'rgba(40,24,20,0.2)']]);
    g.fillRect(0, floorY - 20, W, 7);
    // Cornice in three steps
    [[0, 9, 0.8], [9, 5, 0.55], [14, 3, 0.35]].forEach(([y, h, a]) => {
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.fillRect(0, y, W, h);
      g.fillStyle = 'rgba(60,40,30,0.2)';
      g.fillRect(0, y + h - 1, W, 1);
    });
    g.fillStyle = linear(g, 0, 17, 0, 46, [[0, 'rgba(50,30,40,0.24)'], [1, 'rgba(50,30,40,0)']]);
    g.fillRect(0, 17, W, 29);
    // Room light and darker corners
    if (night) {
      g.fillStyle = 'rgba(15,20,48,0.3)';
      g.fillRect(0, 0, W, floorY);
      g.fillStyle = radial(g, 480, 70, 10, 470, [[0, 'rgba(255,214,140,0.5)'], [0.5, 'rgba(255,196,120,0.2)'], [1, 'rgba(255,190,110,0)']]);
    } else {
      g.fillStyle = radial(g, 560, 130, 20, 620, [[0, 'rgba(255,255,255,0.32)'], [1, 'rgba(255,255,255,0)']]);
    }
    g.fillRect(0, 0, W, floorY);
    [[0, 170], [W, W - 170]].forEach(([a, b]) => {
      g.fillStyle = linear(g, a, 0, b, 0, [[0, 'rgba(40,25,50,0.22)'], [1, 'rgba(40,25,50,0)']]);
      g.fillRect(Math.min(a, b), 0, 170, floorY);
    });
  });
  ctx.drawImage(img, 0, 0, W, floorY);
}

// Things in a room that are left out of the still picture, because they move:
// windows { x, y, w, h, city, curtain }, plants { x, y, s, flower } and lamps { x, len, col }
let room = null;
export function collectRoom(paint) {
  room = { windows: [], plants: [], lamps: [] };
  try {
    paint();
    return room;
  } finally {
    room = null;
  }
}
/** Put a thing on the list. False when nobody is collecting: then it has to be painted here and now. */
export const collect = (kind, item) => !!room?.[kind].push(item);
/** A hole in the wall, for windows that a scene builds itself. */
export function openWindow(g, x, y, w, h, city = false) {
  collect('windows', { x, y, w, h, city, curtain: null });
  g.clearRect(x, y, w, h);
}

/** Window frame with glass shine, sill and curtain rail. The glass stays open: roomLife.js draws what is behind it. */
export function paintWindow(ctx, x, y, w, h, tod = 'day', opts = {}) {
  const { curtain = null, frame = '#f5efe4', cols = 2, city = false } = opts;
  collect('windows', { x, y, w, h, city, curtain });
  const pad = 34;
  const img = sprite(`win2|${w}|${h}|${!!curtain}|${frame}|${cols}|${city}`, w + pad * 2, h + pad * 2, 2, (g) => {
    g.translate(pad, pad);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    // Glass shine
    [[0.1, 0.16, 0.15], [0.32, 0.05, 0.12], [0.62, 0.09, 0.08]].forEach(([u, k, a]) => {
      g.fillStyle = `rgba(255,255,255,${a})`;
      g.beginPath();
      g.moveTo(w * (u + 0.22), 0);
      g.lineTo(w * (u + 0.22 + k), 0);
      g.lineTo(w * (u + k - 0.06), h);
      g.lineTo(w * (u - 0.06), h);
      g.fill();
    });
    // Depth of the wall
    g.fillStyle = linear(g, 0, 0, 0, 22, [[0, 'rgba(10,15,35,0.42)'], [1, 'rgba(10,15,35,0)']]);
    g.fillRect(0, 0, w, 22);
    g.fillStyle = linear(g, 0, 0, 14, 0, [[0, 'rgba(10,15,35,0.26)'], [1, 'rgba(10,15,35,0)']]);
    g.fillRect(0, 0, 14, h);
    g.restore();
    // Frame: shadow on the wall, body, lit and shaded edges
    g.strokeStyle = 'rgba(30,18,10,0.16)';
    g.lineWidth = 16;
    g.strokeRect(0, 3, w + 2, h + 2);
    g.strokeStyle = 'rgba(30,18,10,0.3)';
    g.lineWidth = 12;
    g.strokeRect(-1, 1, w + 2, h + 2);
    const bars = (dx, dy) => {
      g.beginPath();
      for (let i = 1; i < cols; i++) {
        g.moveTo((w * i) / cols + dx, 0);
        g.lineTo((w * i) / cols + dx, h);
      }
      if (h > 110 && !city) {
        g.moveTo(0, h * 0.42 + dy);
        g.lineTo(w, h * 0.42 + dy);
      }
      g.stroke();
    };
    g.strokeStyle = 'rgba(20,14,30,0.26)';
    g.lineWidth = 5;
    bars(1.8, 1.8);
    g.strokeStyle = frame;
    g.lineWidth = 9;
    g.strokeRect(-2, -2, w + 4, h + 4);
    g.lineWidth = 5;
    bars(0, 0);
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 1.2;
    bars(-1.6, -1.6);
    g.strokeRect(-6, -6, w + 12, h + 12);
    g.strokeStyle = 'rgba(30,18,10,0.3)';
    g.strokeRect(1.6, 1.6, w - 3.2, h - 3.2);
    // Sill
    g.fillStyle = frame;
    g.fillRect(-13, h + 5, w + 26, 9);
    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.fillRect(-13, h + 5, w + 26, 2);
    g.fillStyle = linear(g, 0, h + 14, 0, h + 24, [[0, 'rgba(25,15,8,0.3)'], [1, 'rgba(25,15,8,0)']]);
    g.fillRect(-11, h + 14, w + 22, 10);
    if (curtain) {
      g.lineCap = 'round';
      [['rgba(30,14,10,0.28)', 5, 4], ['#7b5230', 5.4, 0], ['rgba(255,220,170,0.5)', 1.4, -1.4]].forEach(([c, lw, d]) => {
        g.strokeStyle = c;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(-28, -13 + d);
        g.lineTo(w + 28, -13 + d);
        g.stroke();
      });
      [-29, w + 29].forEach((x0) => {
        g.fillStyle = radial(g, x0 + 1, -15, 0.5, 6, [[0, '#d9a868'], [1, '#6a4322']]);
        g.beginPath();
        g.arc(x0, -13, 5, 0, Math.PI * 2);
        g.fill();
      });
    }
  });
  ctx.clearRect(x, y, w, h);
  ctx.drawImage(img, x - pad, y - pad, w + pad * 2, h + pad * 2);
}

/* -------------------------- Volume, water and grade ------------------------ */

export function paintRipples(ctx, y, h, tod, t) {
  const tone = { night: ['191,219,254,0.22', '6,14,44,0.24'], sunset: ['255,225,180,0.46', '110,44,70,0.16'] }[tod] || ['255,255,255,0.42', '10,70,110,0.16'];
  ctx.lineCap = 'round';
  // A dark trough under each light crest
  [[tone[1], 2.2, 2.4], [tone[0], 0, 1.5]].forEach(([c, dy, lw]) => {
    ctx.strokeStyle = `rgba(${c})`;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const v = ((i * 37) % 46) / 46;
      const len = (10 + v * 42) * (0.8 + 0.2 * Math.sin(t * 0.8 + i * 1.9));
      const x = ((i * 137 + t * (5 + v * 12)) % (W + 120)) - 60;
      const py = y + 5 + v * v * (h - 12) + Math.sin(t * 1.6 + i) * 1.4 + dy * (0.4 + v);
      ctx.moveTo(x, py);
      ctx.bezierCurveTo(x + len * 0.3, py - 2.8, x + len * 0.6, py + 1, x + len, py - 0.6);
    }
    ctx.stroke();
  });
  // Sparkles
  if (tod === 'night') return;
  ctx.fillStyle = tod === 'sunset' ? '#ffe9c0' : '#ffffff';
  for (let i = 0; i < 18; i++) {
    const a = Math.sin(t * 2.4 + i * 2.7);
    if (a < 0.35) continue;
    const v = ((i * 29) % 18) / 18;
    const [x, py, q] = [(i * 211 + 60) % W, y + 6 + v * (h - 14), (1.4 + v * 2.4) * a];
    ctx.beginPath();
    ctx.moveTo(x - q * 1.6, py);
    ctx.quadraticCurveTo(x, py, x, py - q);
    ctx.quadraticCurveTo(x, py, x + q * 1.6, py);
    ctx.quadraticCurveTo(x, py, x, py + q);
    ctx.quadraticCurveTo(x, py, x - q * 1.6, py);
    ctx.fill();
  }
}

/** Final light pass, drawn over characters so they sit inside the scene. */
export function paintGrade(ctx, tod, indoor) {
  const img = sprite(`grade|${tod}|${indoor}`, W, H, 0.5, (g) => {
    if (tod === 'night') {
      g.fillStyle = indoor ? 'rgba(40,28,60,0.08)' : 'rgba(22,34,88,0.12)';
      g.fillRect(0, 0, W, H);
    } else if (tod === 'sunset') {
      g.fillStyle = linear(g, W, 0, 0, H, [[0, 'rgba(255,170,80,0.2)'], [0.6, 'rgba(255,130,90,0.08)'], [1, 'rgba(90,50,120,0.13)']]);
      g.fillRect(0, 0, W, H);
    } else if (!indoor) {
      g.fillStyle = linear(g, W, 0, 200, H, [[0, 'rgba(255,246,200,0.12)'], [0.6, 'rgba(255,246,200,0)']]);
      g.fillRect(0, 0, W, H);
    }
    const v = tod === 'night' ? 0.32 : 0.15;
    g.fillStyle = radial(g, 480, 262, 330, 640, [[0, 'rgba(8,10,28,0)'], [1, `rgba(8,10,28,${v})`]]);
    g.fillRect(0, 0, W, H);
  });
  ctx.drawImage(img, 0, 0, W, H);
}

/* ------------------------------ Indoor furniture --------------------------- */

function box(g, x, y, w, h, r, top, bottom) {
  g.fillStyle = linear(g, 0, y, 0, y + h, [[0, top], [1, bottom]]);
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

export function paintSofa(ctx, x, y) {
  const img = sprite('sofa', 350, 130, 1.5, (g) => {
    g.translate(30, 8);
    g.fillStyle = 'rgba(15,10,25,0.3)';
    g.beginPath();
    g.ellipse(145, 106, 172, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#4a2a14';
    [6, 274].forEach((lx) => g.fillRect(lx, 96, 9, 11));
    box(g, 0, 0, 290, 86, 18, '#3f8fc4', '#1f5f92');
    [0, 1, 2].forEach((i) => {
      box(g, 12 + i * 90, 8, 86, 56, 12, '#58a6d6', '#2c77ac');
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath();
      g.roundRect(18 + i * 90, 11, 74, 7, 4);
      g.fill();
    });
    [0, 1, 2].forEach((i) => box(g, 10 + i * 90, 58, 89, 25, 8, '#6cb6e2', '#3582b8'));
    box(g, -2, 80, 294, 20, 6, '#2a6fa3', '#174a75');
    [-20, 274].forEach((ax) => {
      box(g, ax, 28, 36, 72, 14, '#4d9ccf', '#1d5a8b');
      g.fillStyle = 'rgba(255,255,255,0.2)';
      g.beginPath();
      g.roundRect(ax + 6, 31, 24, 6, 3);
      g.fill();
    });
    [[24, -0.14, '#f7c948', '#d99a1c'], [232, 0.16, '#ef8354', '#c65a2e']].forEach(([px, a, c1, c2]) => {
      g.save();
      g.translate(px + 18, 42);
      g.rotate(a);
      box(g, -19, -18, 38, 36, 9, c1, c2);
      g.strokeStyle = 'rgba(255,255,255,0.4)';
      g.lineWidth = 1.3;
      g.strokeRect(-12, -11, 24, 22);
      g.restore();
    });
  });
  ctx.drawImage(img, x - 30, y - 8, 350, 130);
}

export function paintBed(ctx, x, floorY, w, opts = {}) {
  const { quilt = ['#7c83ea', '#4a4fb8'], hospital = false } = opts;
  const img = sprite(`bed|${w}|${quilt[0]}|${hospital}`, w + 60, 190, 1.5, (g) => {
    g.translate(24, 176);
    g.fillStyle = 'rgba(15,10,25,0.3)';
    g.beginPath();
    g.ellipse(w / 2, 2, w / 2 + 16, 9, 0, 0, Math.PI * 2);
    g.fill();
    if (hospital) {
      g.strokeStyle = '#8fa1b5';
      g.lineWidth = 6;
      g.strokeRect(-4, -122, 10, 118);
      g.strokeRect(w - 6, -88, 10, 84);
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        g.moveTo(w * 0.42 + i * 26, -88);
        g.lineTo(w * 0.42 + i * 26, -58);
      }
      g.moveTo(w * 0.38, -88);
      g.lineTo(w * 0.8, -88);
      g.stroke();
      box(g, 0, -46, w, 12, 3, '#b9c7d6', '#7f92a8');
      g.fillStyle = '#334155';
      [10, w - 12].forEach((cx) => {
        g.beginPath();
        g.arc(cx, -4, 6, 0, Math.PI * 2);
        g.fill();
      });
    } else {
      box(g, -12, -150, 24, 150, 9, '#a3683a', '#5b3216');
      box(g, w - 8, -88, 18, 88, 7, '#a3683a', '#5b3216');
      box(g, 0, -56, w, 40, 4, '#99602f', '#623817');
      g.strokeStyle = 'rgba(255,214,160,0.3)';
      g.lineWidth = 1.5;
      g.strokeRect(16, -48, w - 36, 24);
    }
    const top = hospital ? -74 : -88;
    box(g, 6, top, w - 14, 34, 9, '#ffffff', '#cfd8e6');
    // Pillow
    box(g, 14, top - 18, 74, 28, 13, '#ffffff', '#d3dcec');
    g.strokeStyle = 'rgba(100,116,150,0.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(26, top - 4);
    g.quadraticCurveTo(48, top + 4, 74, top - 6);
    g.stroke();
    // Quilt with folds hanging over the side
    g.fillStyle = linear(g, 0, top - 10, 0, top + 52, [[0, quilt[0]], [1, quilt[1]]]);
    g.beginPath();
    g.moveTo(94, top - 5);
    g.quadraticCurveTo(w * 0.6, top - 16, w - 6, top - 3);
    g.lineTo(w - 4, top + 44);
    for (let i = 0; i < 6; i++) {
      const a = w - 4 - ((w - 92) / 6) * i;
      const b = w - 4 - ((w - 92) / 6) * (i + 1);
      g.quadraticCurveTo((a + b) / 2, top + 54, b, top + 44);
    }
    g.fill();
    g.strokeStyle = 'rgba(20,15,60,0.2)';
    g.beginPath();
    for (let i = 1; i < 6; i++) {
      const px = 92 + ((w - 92) / 6) * i;
      g.moveTo(px, top + 44);
      g.quadraticCurveTo(px + 5, top + 20, px - 3, top + 2);
    }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.moveTo(90, top - 6);
    g.quadraticCurveTo(102, top - 9, 114, top - 9);
    g.lineTo(110, top + 46);
    g.lineTo(88, top + 44);
    g.fill();
  });
  ctx.drawImage(img, x - 24, floorY - 176, w + 60, 190);
}

export function paintRug(ctx, x, y, rx, ry, col, trim) {
  const img = sprite(`rug|${rx}|${ry}|${col}`, rx * 2 + 20, ry * 2 + 16, 1.5, (g) => {
    g.translate(rx + 10, ry + 6);
    const ring = (k, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      g.ellipse(0, 0, rx * k, ry * k, 0, 0, Math.PI * 2);
      g.fill();
    };
    g.save();
    g.translate(0, 4);
    ring(1.01, 'rgba(20,10,20,0.3)');
    g.restore();
    ring(1, trim);
    ring(0.965, col);
    ring(0.84, trim);
    ring(0.825, col);
    g.fillStyle = trim;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      g.beginPath();
      g.ellipse(Math.cos(a) * rx * 0.9, Math.sin(a) * ry * 0.9, 5, 2, 0, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(Math.cos(a - 0.16) * rx * 0.3, Math.sin(a - 0.16) * ry * 0.3, Math.cos(a) * rx * 0.46, Math.sin(a) * ry * 0.46);
      g.quadraticCurveTo(Math.cos(a + 0.16) * rx * 0.3, Math.sin(a + 0.16) * ry * 0.3, 0, 0);
      g.fill();
    }
    ring(0.15, col);
    ring(1, linear(g, 0, -ry, 0, ry, [[0, 'rgba(20,5,25,0.26)'], [1, 'rgba(255,255,255,0.08)']]));
  });
  ctx.drawImage(img, x - rx - 10, y - ry - 6, rx * 2 + 20, ry * 2 + 16);
}

export function paintRoyalSofa(ctx, x, y) {
  const img = sprite('royal-sofa', 330, 150, 1.5, (g) => {
    g.translate(30, 34);
    g.fillStyle = 'rgba(30,0,15,0.35)';
    g.beginPath();
    g.ellipse(135, 102, 158, 9, 0, 0, Math.PI * 2);
    g.fill();
    const gold = linear(g, 0, -28, 0, 100, [[0, '#ffe9a3'], [0.5, '#e0a92e'], [1, '#93610f']]);
    const back = (inset) => {
      g.beginPath();
      g.moveTo(inset, 84);
      g.lineTo(inset, 22);
      g.quadraticCurveTo(inset + 4, inset - 4, 50, 4 + inset);
      g.quadraticCurveTo(95, -2 + inset, 135, -28 + inset);
      g.quadraticCurveTo(175, -2 + inset, 220, 4 + inset);
      g.quadraticCurveTo(266 - inset, inset - 4, 270 - inset, 22);
      g.lineTo(270 - inset, 84);
      g.fill();
    };
    g.fillStyle = gold;
    back(0);
    g.fillStyle = linear(g, 0, -10, 0, 80, [[0, '#fff3da'], [1, '#dcb98a']]);
    back(8);
    g.fillStyle = 'rgba(150,90,30,0.42)';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 9; c++) {
        g.beginPath();
        g.arc(32 + c * 24 + (r % 2) * 12, 18 + r * 16, 1.9, 0, Math.PI * 2);
        g.fill();
      }
    }
    box(g, 6, 58, 258, 26, 9, '#fff1d6', '#d0a877');
    g.fillStyle = gold;
    g.fillRect(0, 82, 270, 10);
    [12, 250].forEach((lx) => g.fillRect(lx, 90, 9, 13));
    [-14, 256].forEach((ax) => {
      box(g, ax, 34, 28, 58, 13, '#fbe3a2', '#a8731a');
      box(g, ax + 5, 40, 18, 44, 8, '#fff1d6', '#d0a877');
    });
    [30, 200].forEach((px) => {
      box(g, px, 38, 40, 22, 10, '#d8315b', '#8c1236');
      g.strokeStyle = '#f5c84a';
      g.lineWidth = 1.6;
      g.strokeRect(px + 9, 43, 22, 12);
    });
  });
  ctx.drawImage(img, x - 30, y - 34, 330, 150);
}
