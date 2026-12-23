// Shared scene art: sky, clouds, trees, floors, walls, windows and light.
// Anything detailed but static is painted once into a cached sprite, so the
// extra detail costs one drawImage per frame instead of hundreds of paths.

const W = 960;
const H = 540;
const sprites = new Map();
const MAX_SPRITES = 48;

function sprite(key, w, h, res, paint) {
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

// Small deterministic random so art never flickers between repaints
function rng(seed) {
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

/* ------------------------------ Sky & clouds ------------------------------ */

export function paintSky(ctx, palette, tod, t) {
  const cols = palette?.[tod] || palette?.day || ['#6ec6ff', '#bfe9ff'];
  const img = sprite(`sky|${tod}|${cols.join()}`, W, H, 1, (g) => {
    g.fillStyle = linear(g, 0, 0, 0, H * 0.74, [[0, cols[0]], [1, cols[1]]]);
    g.fillRect(0, 0, W, H);
    if (tod === 'night') {
      const r = rng(7);
      for (let i = 0; i < 130; i++) {
        g.fillStyle = `rgba(226,236,255,${(0.15 + r() * 0.55).toFixed(2)})`;
        const s = 0.5 + r() * 1.1;
        g.fillRect(r() * W, r() * r() * 330, s, s);
      }
      g.fillStyle = radial(g, 810, 88, 20, 230, [[0, 'rgba(219,234,254,0.42)'], [0.35, 'rgba(147,197,253,0.13)'], [1, 'rgba(147,197,253,0)']]);
      g.fillRect(560, 0, 400, 330);
      g.fillStyle = radial(g, 800, 78, 4, 40, [[0, '#fffef2'], [1, '#e7e3c4']]);
      g.beginPath();
      g.arc(810, 88, 29, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(148,144,112,0.28)';
      [[802, 80, 6], [820, 96, 8], [816, 74, 3.4], [799, 100, 4]].forEach(([x, y, q]) => {
        g.beginPath();
        g.arc(x, y, q, 0, Math.PI * 2);
        g.fill();
      });
    } else {
      const sun = tod === 'sunset';
      const y = sun ? 175 : 88;
      const glow = sun ? '255,190,110' : '255,247,205';
      g.fillStyle = radial(g, 790, y, 10, sun ? 430 : 300, [[0, `rgba(${glow},0.85)`], [0.2, `rgba(${glow},0.4)`], [1, `rgba(${glow},0)`]]);
      g.fillRect(0, 0, W, H);
      g.fillStyle = radial(g, 784, y - 6, 4, 38, [[0, '#fffdf0'], [0.7, sun ? '#ffd9a0' : '#fff0a3'], [1, sun ? '#ff9d5c' : '#ffdf5e']]);
      g.beginPath();
      g.arc(790, y, 35, 0, Math.PI * 2);
      g.fill();
      // Pale haze where the sky meets the land
      g.fillStyle = linear(g, 0, 190, 0, 400, [[0, 'rgba(255,255,255,0)'], [1, sun ? 'rgba(255,226,190,0.5)' : 'rgba(255,255,255,0.5)']]);
      g.fillRect(0, 190, W, 350);
    }
  });
  ctx.drawImage(img, 0, 0, W, H);

  if (tod === 'night') {
    [[85, 48], [160, 128], [310, 42], [395, 76], [510, 82], [660, 52], [920, 120]].forEach(([x, y], i) => {
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 2.1 + i * 1.3));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    });
    ctx.globalAlpha = 1;
  }
}

export function paintClouds(ctx, tod, t, speed = 1) {
  const tone = {
    day: ['#ffffff', '#c9dcee'],
    sunset: ['#fff1e2', '#e39a93'],
    night: ['#4a5a7d', '#26324f'],
  }[tod] || ['#ffffff', '#c9dcee'];
  const shapes = [
    { base: 110, y: 66, s: 1.05, v: 12, k: 1 },
    { base: 450, y: 104, s: 0.72, v: 8.5, k: 2 },
    { base: 760, y: 60, s: 0.94, v: 14, k: 3 },
    { base: 330, y: 168, s: 0.5, v: 5, k: 2 },
  ];
  shapes.forEach((c) => {
    const img = sprite(`cloud|${tod}|${c.k}`, 190, 90, 1.5, (g) => {
      const r = rng(c.k * 31);
      const puffs = [];
      for (let i = 0; i < 11; i++) {
        const u = i / 10;
        puffs.push([24 + u * 142, 64 - Math.sin(u * Math.PI) * (20 + r() * 14), 12 + Math.sin(u * Math.PI) * (11 + r() * 8)]);
      }
      const blob = (dx, dy, k) => {
        g.beginPath();
        puffs.forEach(([x, y, q]) => {
          g.moveTo(x + dx + q * k, y + dy);
          g.arc(x + dx, y + dy, q * k, 0, Math.PI * 2);
        });
        g.fill();
      };
      // Flat-ish base, shaded underside, lit crown
      g.beginPath();
      g.rect(0, 0, 190, 74);
      g.clip();
      g.fillStyle = tone[1];
      blob(0, 2, 1);
      g.fillStyle = linear(g, 0, 18, 0, 76, [[0, tone[0]], [0.55, tone[0]], [1, tone[1]]]);
      blob(1.5, -3, 0.93);
    });
    const x = ((c.base + t * c.v * speed) % (W + 260)) - 180;
    ctx.globalAlpha = tod === 'night' ? 0.55 : 0.94;
    ctx.drawImage(img, x, c.y - 45, 190 * c.s, 90 * c.s);
  });
  ctx.globalAlpha = 1;
}

/* ---------------------------- Land behind scenes --------------------------- */

const LAND = {
  day: ['#a9cfd2', '#7fb99b', '#549a66'],
  sunset: ['#d9a58f', '#a9826a', '#6f7348'],
  night: ['#22334f', '#1a2c40', '#12262c'],
};

/** Hazy ridges and a tree line; `y` is where they meet the ground. */
export function paintBackdrop(ctx, y, tod, hills = true) {
  const c = LAND[tod] || LAND.day;
  const img = sprite(`back|${tod}|${hills}`, W, 190, 1, (g) => {
    const ridge = (base, amp, seed, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 190);
      for (let x = 0; x <= W; x += 12) {
        g.lineTo(x, base - amp * (0.5 + 0.3 * Math.sin(x * 0.0071 + seed) + 0.2 * Math.sin(x * 0.019 + seed * 2.3)));
      }
      g.lineTo(W, 190);
      g.fill();
    };
    if (hills) {
      ridge(140, 110, 1.2, c[0]);
      ridge(156, 70, 4.1, c[1]);
    }
    const r = rng(hills ? 5 : 11);
    [[c[1], 160, 15], [c[2], 174, 14]].forEach(([col, base, size]) => {
      g.fillStyle = col;
      g.beginPath();
      for (let x = -10; x < W + 20; x += 11) {
        const q = size * (0.55 + r() * 0.75);
        const py = base - r() * 12;
        g.moveTo(x + q, py);
        g.arc(x, py, q, 0, Math.PI * 2);
      }
      g.rect(0, base, W, 40);
      g.fill();
    });
    if (tod !== 'night') {
      g.fillStyle = linear(g, 0, 90, 0, 190, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,250,235,0.28)']]);
      g.globalCompositeOperation = 'source-atop';
      g.fillRect(0, 0, W, 190);
    }
  });
  ctx.drawImage(img, 0, y - 186, W, 190);
}

/* ---------------------------------- Trees --------------------------------- */

// blobs: [x, y, radius]; light comes from the upper right, like the sun
function foliage(g, blobs, cols, seed, leaves) {
  const r = rng(seed);
  g.fillStyle = cols[0];
  g.beginPath();
  blobs.forEach(([x, y, q]) => {
    for (let a = 0; a < 6.28; a += 0.5) {
      const k = q * (0.24 + r() * 0.12);
      const px = x + Math.cos(a) * q * 0.82;
      const py = y + Math.sin(a) * q * 0.82;
      g.moveTo(px + k, py);
      g.arc(px, py, k, 0, Math.PI * 2);
    }
    g.moveTo(x + q * 0.85, y);
    g.arc(x, y, q * 0.85, 0, Math.PI * 2);
  });
  g.fill();
  for (let layer = 1; layer < cols.length; layer++) {
    g.fillStyle = cols[layer];
    const shift = layer / cols.length;
    for (let i = 0; i < leaves; i++) {
      const [x, y, q] = blobs[Math.floor(r() * blobs.length)];
      const a = r() * 6.28;
      const d = Math.sqrt(r()) * q * (1.02 - shift * 0.45);
      const px = x + Math.cos(a) * d + q * 0.34 * shift;
      const py = y + Math.sin(a) * d - q * 0.42 * shift;
      g.beginPath();
      g.ellipse(px, py, 2.6 + r() * 3.6, 1.8 + r() * 1.8, r() * 3.1, 0, Math.PI * 2);
      g.fill();
    }
  }
}

const GREENS = ['#174a2b', '#23703a', '#3a9447', '#6dbb52', '#a6d765'];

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
  ctx.fillStyle = 'rgba(12,30,24,0.22)';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.16, y, rx, rx * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function paintRoundTree(ctx, x, y, scale, t) {
  const kind = Math.abs(Math.round(x)) % 3;
  const img = sprite(`tree|${kind}`, 170, 190, 2, (g) => {
    g.translate(85, 182);
    trunk(g, 0, -90, 7, 13);
    g.strokeStyle = '#5b3a20';
    g.lineCap = 'round';
    [[-26, -96, 5], [24, -98, 5], [4, -112, 6]].forEach(([bx, by, lw]) => {
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(0, -56);
      g.quadraticCurveTo(bx * 0.3, -78, bx, by);
      g.stroke();
    });
    const sets = [
      [[-30, -94, 30], [30, -92, 31], [0, -124, 38], [-20, -112, 28], [24, -116, 28]],
      [[-34, -98, 25], [34, -100, 27], [-8, -134, 30], [18, -128, 30], [0, -100, 30]],
      [[-24, -88, 32], [26, -90, 32], [-14, -120, 32], [16, -122, 34], [0, -140, 24]],
    ];
    foliage(g, sets[kind], GREENS, 13 + kind, 150);
  });
  const sway = Math.sin(t * 1.5 + x) * 0.012;
  groundShade(ctx, x, y + 2, 58 * scale);
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(scale, 0, -sway * scale, scale, 0, 0);
  ctx.drawImage(img, -85, -182, 170, 190);
  ctx.restore();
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

export function paintPalmTree(ctx, x, y, scale, t, flip = 1) {
  const stem = sprite('palm-stem', 70, 190, 2, (g) => {
    g.translate(22, 182);
    const pt = (u) => [2 * (1 - u) * u * 18 + u * u * 24, -(2 * (1 - u) * u * 85 + u * u * 170)];
    for (let i = 0; i < 46; i++) {
      const u = i / 45;
      const [px, py] = pt(u);
      const hw = 8.5 - u * 3.6 + (i % 3 === 0 ? 0.8 : 0) + (u < 0.08 ? 3 * (1 - u / 0.08) : 0);
      g.fillStyle = linear(g, px - hw, 0, px + hw, 0, [[0, '#4a2f1b'], [0.6, i % 3 ? '#8d6641' : '#6e4c2d'], [1, '#b58d60']]);
      g.fillRect(px - hw, py - 4.5, hw * 2, 5.4);
    }
  });
  const crown = sprite('palm-crown', 230, 190, 2, (g) => {
    g.translate(115, 82);
    const list = [[-2.95, 0], [-0.1, 0], [-2.55, 1], [-0.5, 1], [-3.45, 0], [0.35, 0], [-2.1, 2], [-1.0, 2], [-1.55, 1]];
    list.forEach(([a, tone]) => {
      g.save();
      const left = Math.cos(a) < 0;
      if (left) g.scale(-1, 1);
      g.rotate(left ? Math.PI - a : a);
      frond(g, 88, ['#1f6b36', '#2f8b42', '#58ad4c'][tone], ['#2f7d3c', '#5aa84c', '#9bd069'][tone]);
      g.restore();
    });
    [[-6, 7, '#7a4a16'], [6, 8, '#8f5a1f'], [0, 13, '#a86d2a']].forEach(([cx, cy, col]) => {
      g.fillStyle = radial(g, cx + 2, cy - 2, 0.5, 7, [[0, '#d09a52'], [1, col]]);
      g.beginPath();
      g.arc(cx, cy, 6, 0, Math.PI * 2);
      g.fill();
    });
  });
  const sway = Math.sin(t * 1.8 + x * 0.02);
  groundShade(ctx, x, y + 2, 40 * scale);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);
  ctx.transform(1, 0, -sway * 0.014, 1, 0, 0);
  ctx.drawImage(stem, -22, -182, 70, 190);
  ctx.translate(24, -170);
  ctx.rotate(sway * 0.035);
  ctx.drawImage(crown, -115, -82, 230, 190);
  ctx.restore();
}

export function paintBananaTree(ctx, x, y, scale, t) {
  const img = sprite('banana', 150, 160, 2, (g) => {
    g.translate(75, 152);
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
  });
  const sway = Math.sin(t * 2.1 + x) * 0.018;
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(scale, 0, -sway * scale, scale, 0, 0);
  ctx.drawImage(img, -75, -152, 150, 160);
  ctx.restore();
}

export function paintPlant(ctx, x, y, s = 1) {
  const img = sprite('plant', 100, 120, 2, (g) => {
    g.translate(50, 114);
    const cols = ['#1f6b3a', '#2f8a48', '#55ad5a'];
    [-2.5, -0.65, -2.15, -1.0, -1.85, -1.25, -1.55].forEach((a, i) => {
      g.save();
      g.translate(0, -34);
      g.rotate(a);
      g.fillStyle = cols[i % 3];
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(16, -13, 40, -10, 58 + (i % 2) * 8, 0);
      g.bezierCurveTo(40, 8, 16, 9, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(200,240,180,0.45)';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(2, 0);
      g.lineTo(54, 0);
      g.stroke();
      g.restore();
    });
    g.fillStyle = linear(g, -18, 0, 18, 0, [[0, '#8f3d1c'], [0.6, '#d0683a'], [1, '#e58a57']]);
    g.beginPath();
    g.moveTo(-17, -36);
    g.lineTo(17, -36);
    g.lineTo(12, 0);
    g.lineTo(-12, 0);
    g.fill();
    g.fillStyle = '#dd7b48';
    g.fillRect(-19.5, -41, 39, 8);
    g.fillStyle = 'rgba(70,20,5,0.3)';
    g.fillRect(-17, -33, 34, 3);
  });
  groundShade(ctx, x, y, 24 * s);
  ctx.drawImage(img, x - 50 * s, y - 114 * s, 100 * s, 120 * s);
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
  const img = sprite(`ground|${kind}|${y}|${bottom}|${night}`, W, h, 1, (g) => {
    const r = rng(y + kind.length * 17);
    const depth = () => Math.pow(r(), 0.8);

    if (kind === 'wood') {
      perspectiveLines(g, h, 'rgba(40,15,3,0.34)', 52, 1.3);
      for (let i = 0; i < 85; i++) {
        const v = depth();
        const py = v * h;
        const lane = Math.floor(r() * 40) - 10;
        const k = 0.62 + py / VANISH;
        const x = 480 + (lane * 52 - W - 480 + W) * k;
        g.fillStyle = r() > 0.5 ? 'rgba(255,205,140,0.09)' : 'rgba(50,18,2,0.11)';
        const bh = 8 + v * 26;
        g.beginPath();
        g.moveTo(x, py);
        g.lineTo(x + 52 * k, py);
        g.lineTo(x + 52 * (k + bh / VANISH), Math.min(h, py + bh));
        g.lineTo(x, Math.min(h, py + bh));
        g.fill();
      }
    } else if (kind === 'tile' || kind === 'marble' || kind === 'gloss') {
      const line = kind === 'gloss' ? 'rgba(125,190,255,0.12)' : night ? 'rgba(148,163,184,0.18)' : 'rgba(71,85,105,0.2)';
      perspectiveLines(g, h, line, 84, 1.1);
      g.beginPath();
      for (let v = 0.06; v < 1; v = v * 1.55 + 0.05) {
        g.moveTo(0, v * h);
        g.lineTo(W, v * h);
      }
      g.stroke();
      // Soft vertical reflections
      for (let i = 0; i < 7; i++) {
        const x = r() * W;
        g.fillStyle = linear(g, x - 60, 0, x + 60, 0, [[0, 'rgba(255,255,255,0)'], [0.5, `rgba(255,255,255,${kind === 'tile' ? 0.14 : 0.18})`], [1, 'rgba(255,255,255,0)']]);
        g.fillRect(x - 60, 0, 120, h);
      }
      if (kind === 'marble') {
        g.strokeStyle = 'rgba(100,116,139,0.16)';
        for (let i = 0; i < 14; i++) {
          const x = r() * W;
          const py = r() * h;
          g.beginPath();
          g.moveTo(x, py);
          g.bezierCurveTo(x + 30, py + 14, x + 60, py - 12, x + 110, py + 12);
          g.stroke();
        }
      }
    } else if (kind === 'grass') {
      for (let i = 0; i < 26; i++) {
        const py = depth() * h;
        g.fillStyle = r() > 0.5 ? 'rgba(190,240,120,0.13)' : 'rgba(6,60,30,0.13)';
        g.beginPath();
        g.ellipse(r() * W, py, 50 + r() * 110, 4 + (py / h) * 11, 0, 0, Math.PI * 2);
        g.fill();
      }
      const cols = night ? ['#0f4a2c', '#1c6b3c', '#2f7d45'] : ['#1c7a3a', '#38a04a', '#86d160'];
      cols.forEach((col, ci) => {
        g.strokeStyle = col;
        g.lineCap = 'round';
        for (let i = 0; i < 120; i++) {
          const v = depth();
          const s = 0.4 + v * 0.95;
          const x = r() * W;
          const py = v * h;
          g.lineWidth = 0.7 + s * 0.8;
          g.beginPath();
          [-3, -1, 1.5, 3.5].forEach((d) => {
            g.moveTo(x + d * s, py + 2);
            g.quadraticCurveTo(x + d * s * 1.2, py - 4 * s, x + d * s * 2.1, py - (7 + ci * 1.5) * s);
          });
          g.stroke();
        }
      });
      if (!night) {
        const fl = ['#fff7ed', '#fde047', '#fda4af'];
        for (let i = 0; i < 26; i++) {
          const v = depth();
          g.fillStyle = fl[i % 3];
          g.beginPath();
          g.arc(r() * W, v * h - 3, 1 + v * 1.7, 0, Math.PI * 2);
          g.fill();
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
    g.fillStyle = linear(g, 0, 0, 0, h, [[0, 'rgba(10,15,30,0.3)'], [0.14, 'rgba(10,15,30,0.05)'], [0.45, 'rgba(255,248,225,0.09)'], [1, 'rgba(10,15,30,0.26)']]);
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
};

/** Light, cornice, skirting and an optional panelled lower wall. */
export function paintWall(ctx, floorY, tod = 'day', panel = null, panelH = 92) {
  const night = tod === 'night';
  const img = sprite(`wall|${floorY}|${tod}|${panel}|${panelH}`, W, floorY, 1, (g) => {
    // Fine plaster grain
    const r = rng(floorY);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(60,40,30,0.035)';
      g.fillRect(r() * W, r() * floorY, 2 + r() * 5, 1);
    }
    if (panel) {
      const [mid, dark, light] = PANEL[panel];
      const top = floorY - panelH;
      g.fillStyle = linear(g, 0, top, 0, floorY, [[0, mid], [1, dark]]);
      g.fillRect(0, top, W, panelH);
      for (let x = 14; x < W; x += 96) {
        g.strokeStyle = dark;
        g.lineWidth = 2;
        g.strokeRect(x, top + 18, 78, panelH - 40);
        g.strokeStyle = light;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x + 2, floorY - 23);
        g.lineTo(x + 77, floorY - 23);
        g.lineTo(x + 77, top + 20);
        g.stroke();
      }
      g.fillStyle = light;
      g.fillRect(0, top - 5, W, 6);
      g.fillStyle = 'rgba(20,10,5,0.28)';
      g.fillRect(0, top + 1, W, 4);
    }
    const trim = panel && panel !== 'wood' ? PANEL[panel][2] : panel ? PANEL.wood[0] : '#efe9de';
    g.fillStyle = trim;
    g.fillRect(0, floorY - 13, W, 13);
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.fillRect(0, floorY - 13, W, 1.6);
    // Cornice
    g.fillStyle = linear(g, 0, 0, 0, 17, [[0, 'rgba(255,255,255,0.75)'], [0.7, 'rgba(255,255,255,0.45)'], [0.75, 'rgba(60,40,30,0.24)'], [1, 'rgba(60,40,30,0)']]);
    g.fillRect(0, 0, W, 17);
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
      g.fillStyle = linear(g, a, 0, b, 0, [[0, 'rgba(40,25,50,0.24)'], [1, 'rgba(40,25,50,0)']]);
      g.fillRect(Math.min(a, b), 0, 170, floorY);
    });
  });
  ctx.drawImage(img, 0, 0, W, floorY);
}

/** Window with a view, reveal, glass shine, sill and optional curtains. */
export function paintWindow(ctx, x, y, w, h, tod = 'day', opts = {}) {
  const { curtain = null, frame = '#f5efe4', cols = 2, city = false, floorY = 0 } = opts;
  const pad = 34;
  const img = sprite(`win|${w}|${h}|${tod}|${curtain}|${frame}|${cols}|${city}`, w + pad * 2, h + pad * 2, 1.5, (g) => {
    g.translate(pad, pad);
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    const sky = { day: ['#5db4ee', '#d8f0fb'], sunset: ['#f0785f', '#ffd9a0'], night: ['#0b1430', '#25375f'] }[tod] || ['#5db4ee', '#d8f0fb'];
    g.fillStyle = linear(g, 0, 0, 0, h, [[0, sky[0]], [0.85, sky[1]]]);
    g.fillRect(0, 0, w, h);
    const r = rng(w + h);
    if (tod === 'night') {
      g.fillStyle = '#f4efcf';
      g.beginPath();
      g.arc(w * 0.76, h * 0.26, 12, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 24; i++) g.fillRect(r() * w, r() * h * 0.6, 1.3, 1.3);
    } else {
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.beginPath();
      [[0.2, 0.26, 11], [0.28, 0.22, 14], [0.37, 0.27, 10], [0.68, 0.16, 8], [0.74, 0.14, 10], [0.8, 0.17, 7]].forEach(([u, v, q]) => {
        g.moveTo(w * u + q, h * v);
        g.arc(w * u, h * v, q, 0, Math.PI * 2);
      });
      g.fill();
    }
    if (city) {
      [[0, LAND[tod]?.[0] || '#a9cfd2'], [1, tod === 'night' ? '#16213c' : tod === 'sunset' ? '#8f6170' : '#7391aa']].forEach(([layer, col]) => {
        for (let bx = -10; bx < w; ) {
          const bw = 22 + r() * 34;
          const bh = h * (0.28 + r() * (layer ? 0.32 : 0.5));
          g.fillStyle = col;
          g.fillRect(bx, h - bh, bw, bh);
          if (layer) {
            for (let wy = h - bh + 7; wy < h - 5; wy += 10) {
              for (let wx = bx + 5; wx < bx + bw - 5; wx += 9) {
                g.fillStyle = tod === 'night' ? (r() > 0.45 ? '#ffe08a' : '#22304f') : 'rgba(255,255,255,0.32)';
                g.fillRect(wx, wy, 4.5, 5.5);
              }
            }
          }
          bx += bw + (layer ? 6 : -3);
        }
      });
    } else {
      const land = LAND[tod] || LAND.day;
      [[0.72, 9, land[1], 14], [0.86, 12, land[2], 17]].forEach(([v, step, col, q]) => {
        g.fillStyle = col;
        g.beginPath();
        for (let px = -8; px < w + 14; px += step) {
          const py = h * v - r() * 10;
          const k = q * (0.6 + r() * 0.6);
          g.moveTo(px + k, py);
          g.arc(px, py, k, 0, Math.PI * 2);
        }
        g.rect(0, h * v, w, h);
        g.fill();
      });
    }
    // Glass shine
    g.fillStyle = 'rgba(255,255,255,0.13)';
    [[0.1, 0.16], [0.32, 0.05]].forEach(([u, k]) => {
      g.beginPath();
      g.moveTo(w * (u + 0.22), 0);
      g.lineTo(w * (u + 0.22 + k), 0);
      g.lineTo(w * (u + k - 0.06), h);
      g.lineTo(w * (u - 0.06), h);
      g.fill();
    });
    g.fillStyle = linear(g, 0, 0, 0, 20, [[0, 'rgba(10,15,35,0.38)'], [1, 'rgba(10,15,35,0)']]);
    g.fillRect(0, 0, w, 20);
    g.restore();
    // Frame
    g.strokeStyle = 'rgba(30,18,10,0.3)';
    g.lineWidth = 12;
    g.strokeRect(-1, 1, w + 2, h + 2);
    g.strokeStyle = frame;
    g.lineWidth = 9;
    g.strokeRect(-2, -2, w + 4, h + 4);
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 1; i < cols; i++) {
      g.moveTo((w * i) / cols, 0);
      g.lineTo((w * i) / cols, h);
    }
    if (h > 110 && !city) {
      g.moveTo(0, h * 0.42);
      g.lineTo(w, h * 0.42);
    }
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.4)';
    g.lineWidth = 1.2;
    g.strokeRect(-6, -6, w + 12, h + 12);
    g.fillStyle = frame;
    g.fillRect(-13, h + 5, w + 26, 9);
    g.fillStyle = 'rgba(25,15,8,0.25)';
    g.fillRect(-11, h + 14, w + 22, 4);
    if (curtain) {
      const drape = (cx, dir) => {
        const cw = Math.min(48, w * 0.3);
        g.save();
        g.translate(cx, -10);
        g.scale(dir, 1);
        g.beginPath();
        g.moveTo(-22, 0);
        g.lineTo(cw, 0);
        g.bezierCurveTo(cw - 2, h * 0.4, cw * 0.35, h * 0.58, cw * 0.12, h * 0.66);
        g.quadraticCurveTo(cw * 0.42, h * 0.86, cw * 0.4, h + 22);
        g.lineTo(-22, h + 22);
        g.fillStyle = curtain;
        g.fill();
        g.clip();
        for (let i = -20; i < cw; i += 11) {
          g.fillStyle = linear(g, i, 0, i + 11, 0, [[0, 'rgba(255,255,255,0.26)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(25,5,30,0.34)']]);
          g.fillRect(i, 0, 11, h + 24);
        }
        g.fillStyle = 'rgba(255,240,200,0.75)';
        g.fillRect(-22, h * 0.63, cw * 0.4 + 22, 5);
        g.restore();
      };
      drape(0, 1);
      drape(w, -1);
      g.strokeStyle = '#7b5230';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-28, -13);
      g.lineTo(w + 28, -13);
      g.stroke();
    }
  });
  ctx.drawImage(img, x - pad, y - pad, w + pad * 2, h + pad * 2);
  // Daylight falling on the floor
  if (floorY && tod !== 'night') {
    ctx.fillStyle = tod === 'sunset' ? 'rgba(255,176,96,0.2)' : 'rgba(255,250,220,0.2)';
    ctx.beginPath();
    ctx.moveTo(x - 30, floorY + 14);
    ctx.lineTo(x + w - 30, floorY + 14);
    ctx.lineTo(x + w - 95, floorY + 84);
    ctx.lineTo(x - 125, floorY + 84);
    ctx.fill();
  }
}

/* -------------------------- Volume, water and grade ------------------------ */

/** Side shading, weathering and a lit edge over a flat building face. */
export function shadeBuilding(ctx, x, y, w, h, night) {
  const img = sprite(`bld|${w}|${h}|${night}`, w, h, 1, (g) => {
    const r = rng(w * 3 + h);
    g.fillStyle = linear(g, 0, 0, w, 0, [[0, 'rgba(10,14,40,0.34)'], [0.3, 'rgba(10,14,40,0.05)'], [0.85, 'rgba(255,248,225,0.14)'], [1, 'rgba(255,248,225,0.3)']]);
    g.fillRect(0, 0, w, h);
    g.fillStyle = linear(g, 0, 0, 0, h, [[0, 'rgba(255,255,255,0.12)'], [1, 'rgba(10,14,40,0.24)']]);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      const px = r() * w;
      const l = 14 + r() * 50;
      g.fillStyle = linear(g, 0, 10, 0, 10 + l, [[0, 'rgba(20,20,35,0.13)'], [1, 'rgba(20,20,35,0)']]);
      g.fillRect(px, 10, 3 + r() * 6, l);
    }
  });
  ctx.drawImage(img, x, y, w, h);
}

export function paintRipples(ctx, y, h, tod, t) {
  ctx.strokeStyle = tod === 'night' ? 'rgba(191,219,254,0.2)' : tod === 'sunset' ? 'rgba(255,225,180,0.42)' : 'rgba(255,255,255,0.36)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 30; i++) {
    const v = ((i * 37) % 30) / 30;
    const len = 10 + v * 42;
    const x = ((i * 137 + t * (5 + v * 12)) % (W + 120)) - 60;
    const py = y + 5 + v * v * (h - 12) + Math.sin(t * 1.6 + i) * 1.4;
    ctx.moveTo(x, py);
    ctx.quadraticCurveTo(x + len / 2, py - 2.4, x + len, py);
  }
  ctx.stroke();
}

/** Final light pass, drawn over characters so they sit inside the scene. */
export function paintGrade(ctx, tod, indoor) {
  const img = sprite(`grade|${tod}|${indoor}`, W, H, 0.5, (g) => {
    if (tod === 'night') {
      g.fillStyle = indoor ? 'rgba(40,28,60,0.1)' : 'rgba(22,34,88,0.2)';
      g.fillRect(0, 0, W, H);
    } else if (tod === 'sunset') {
      g.fillStyle = linear(g, W, 0, 0, H, [[0, 'rgba(255,170,80,0.2)'], [0.6, 'rgba(255,130,90,0.08)'], [1, 'rgba(90,50,120,0.13)']]);
      g.fillRect(0, 0, W, H);
    } else if (!indoor) {
      g.fillStyle = linear(g, W, 0, 200, H, [[0, 'rgba(255,246,200,0.12)'], [0.6, 'rgba(255,246,200,0)']]);
      g.fillRect(0, 0, W, H);
    }
    const v = tod === 'night' ? 0.44 : 0.24;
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

/** Desk with drawers. Returns nothing; top surface is at floorY - h. */
export function paintDesk(ctx, x, floorY, w, h, wood = ['#a9713f', '#6d4120']) {
  const img = sprite(`desk|${w}|${h}|${wood[0]}`, w + 24, h + 16, 1.5, (g) => {
    g.translate(12, 4);
    g.fillStyle = 'rgba(15,10,25,0.28)';
    g.beginPath();
    g.ellipse(w / 2, h, w / 2 + 6, 6, 0, 0, Math.PI * 2);
    g.fill();
    box(g, 8, 8, 10, h - 8, 2, wood[0], wood[1]);
    box(g, w - 66, 8, 58, h - 10, 3, wood[0], wood[1]);
    g.fillStyle = 'rgba(20,10,5,0.35)';
    g.fillRect(18, 10, w - 84, 8);
    const dh = (h - 22) / 3;
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = 'rgba(30,12,3,0.45)';
      g.lineWidth = 1.4;
      g.strokeRect(w - 61, 13 + i * dh, 48, dh - 4);
      g.fillStyle = '#e8c987';
      g.fillRect(w - 44, 13 + i * dh + (dh - 4) / 2 - 1.5, 14, 3);
    }
    box(g, 0, 0, w, 10, 3, '#e0ad74', wood[0]);
  });
  ctx.drawImage(img, x - 12, floorY - h - 4, w + 24, h + 16);
}

/** Panelled doors with handles over an already filled cabinet face. */
export function paintCabinets(ctx, x, y, w, h) {
  const img = sprite(`cab|${w}|${h}`, w, h, 1.5, (g) => {
    g.fillStyle = linear(g, 0, 0, 0, h, [[0, 'rgba(255,220,170,0.2)'], [1, 'rgba(30,10,0,0.32)']]);
    g.fillRect(0, 0, w, h);
    const n = Math.max(1, Math.round(w / 92));
    const dw = w / n;
    for (let i = 0; i < n; i++) {
      const dx = i * dw;
      g.fillStyle = 'rgba(30,10,0,0.42)';
      g.fillRect(dx, 0, 1.8, h);
      g.fillStyle = linear(g, dx, 0, dx + dw, h, [[0, 'rgba(30,10,0,0.24)'], [1, 'rgba(255,220,170,0.16)']]);
      g.fillRect(dx + 11, 11, dw - 22, h - 22);
      g.strokeStyle = 'rgba(30,10,0,0.4)';
      g.lineWidth = 1.4;
      g.strokeRect(dx + 11, 11, dw - 22, h - 22);
      g.fillStyle = '#e8c987';
      g.beginPath();
      g.roundRect(i % 2 ? dx + 4.5 : dx + dw - 7.5, h / 2 - 9, 3, 18, 1.5);
      g.fill();
    }
  });
  ctx.drawImage(img, x, y, w, h);
}

/** Leafy crown without a trunk (mangroves). */
export function paintCanopy(ctx, x, y, t) {
  const img = sprite('canopy', 240, 190, 1.5, (g) => {
    g.translate(120, 95);
    foliage(g, [[-52, 16, 44], [52, 14, 46], [0, -16, 58], [-30, -18, 40], [34, -20, 42], [0, 26, 44]], GREENS, 29, 260);
  });
  const sway = Math.sin(t * 1.3 + x) * 0.01;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.drawImage(img, -120, -95, 240, 190);
  ctx.restore();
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
