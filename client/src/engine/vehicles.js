// Bus, microbus, CNG, truck and train, sized against 150-unit people.
// Bodies are cached sprites; only wheels, lights and bounce are live.

import { sprite, tintLayer } from './sceneArt.js';
import { lg, rect, poly, line, oval, path, text, glow, shadow } from './sceneKit.js';

function wheel(ctx, x, y, r, a, hub = '#d5dbe4') {
  oval(ctx, '#1b1a22', x, y, r);
  oval(ctx, '#34323e', x, y, r * 0.8);
  oval(ctx, hub, x, y, r * 0.56);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  for (let i = 0; i < 5; i++) oval(ctx, '#4a4a59', Math.cos(i * 1.257) * r * 0.34, Math.sin(i * 1.257) * r * 0.34, r * 0.1);
  ctx.restore();
  oval(ctx, '#7d8494', x, y, r * 0.14);
}

const glass = (g, x, y, w, h, r = 4) => {
  rect(g, '#20303f', x - 2, y - 2, w + 4, h + 4, r + 1);
  rect(g, lg(g, x, y, x + w, y + h, '#a9d6e8', '#5b8ba6', '#3e6782'), x, y, w, h, r);
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.clip();
  poly(g, 'rgba(255,255,255,0.34)', [[x + w * 0.1, y + h], [x + w * 0.42, y], [x + w * 0.62, y], [x + w * 0.3, y + h]]);
  g.restore();
};

const BODIES = {
  bus: {
    w: 420, h: 210, wheels: [[-112, 24], [108, 24]], lamp: [199, -52], lit: [[-186, -146, 268, 44], [160, -148, 38, 60]],
    draw(g) {
      const shape = 'M-202 -30 L-202 -164 Q-202 -180 -186 -180 L176 -180 Q198 -178 202 -150 L208 -76 L208 -30 Q208 -22 200 -22 L-194 -22 Q-202 -22 -202 -30 Z';
      path(g, lg(g, 0, -180, 0, -22, '#2fa578', '#1c8562', '#126148'), shape);
      g.save();
      g.clip(new Path2D(shape));
      rect(g, '#f7ecd2', -210, -98, 430, 20);
      rect(g, '#d8373f', -210, -78, 430, 12);
      rect(g, '#f4b93f', -210, -66, 430, 3);
      rect(g, 'rgba(255,255,255,0.25)', -202, -180, 410, 7);
      rect(g, 'rgba(10,10,40,0.2)', -210, -40, 430, 20);
      g.restore();
      for (let i = 0; i < 6; i++) glass(g, -186 + i * 45, -146, 38, 42);
      rect(g, '#123f33', 92, -152, 50, 126, 3);
      glass(g, 97, -146, 17, 74, 2);
      glass(g, 120, -146, 17, 74, 2);
      path(g, '#20303f', 'M156 -152 L188 -152 Q196 -150 198 -140 L203 -84 L156 -84 Z');
      path(g, lg(g, 158, -150, 200, -86, '#b7e0ee', '#4a7894'), 'M160 -148 L186 -148 Q192 -146 194 -138 L198 -88 L160 -88 Z');
      rect(g, '#241c26', 60, -172, 108, 17, 3);
      text(g, 'ঢাকা মেট্রো সার্ভিস', 114, -163, 11, '#ffd45c', 100);
      text(g, 'সোনার বাংলা', -80, -54, 20, '#fff4d8');
      line(g, '#0e4a38', 1.4, [[88, -152], [88, -24]], [[146, -152], [146, -24]]);
      line(g, '#78828f', 3, [[-150, -188], [40, -188]], [[-150, -188], [-150, -180]], [[-55, -188], [-55, -180]], [[40, -188], [40, -180]]);
      [['#b5633a', -140, 38, 17], ['#4e79a8', -98, 46, 13], ['#c9a255', -48, 34, 19]].forEach(([c, x, w, h]) => rect(g, c, x, -188 - h, w, h, 4));
      rect(g, '#39424f', 184, -40, 30, 15, 5);
      rect(g, '#39424f', -210, -40, 22, 13, 5);
      rect(g, '#fff3bf', 198, -60, 9, 14, 3);
      rect(g, '#f0813a', 199, -44, 8, 5, 2);
      rect(g, '#e23b3b', -203, -70, 6, 20, 2);
      line(g, '#2b3340', 3, [[202, -140], [216, -136]]);
      rect(g, '#2b3340', 212, -138, 7, 18, 3);
      [-112, 108].forEach((x) => oval(g, '#0e1a1c', x, -24, 31));
      rect(g, 'rgba(0,0,0,0)', 0, 0, 1, 1);
    },
  },
  micro: {
    w: 300, h: 150, wheels: [[-82, 20], [86, 20]], lamp: [143, -50], lit: [[-122, -106, 142, 36]],
    draw(g) {
      const shape = 'M-140 -28 L-138 -104 Q-136 -124 -114 -126 L58 -126 Q82 -124 96 -104 L118 -74 L140 -64 Q150 -58 149 -28 Q149 -20 140 -20 L-132 -20 Q-140 -20 -140 -28 Z';
      path(g, lg(g, 0, -126, 0, -20, '#ffffff', '#e7ebf0', '#aeb8c6'), shape);
      g.save();
      g.clip(new Path2D(shape));
      path(g, '#2f7fc0', 'M-142 -58 Q-20 -70 60 -56 T152 -48 L152 -40 Q60 -44 -142 -46 Z');
      rect(g, 'rgba(20,20,60,0.16)', -142, -34, 300, 16);
      g.restore();
      glass(g, -124, -110, 52, 38);
      glass(g, -64, -110, 56, 38);
      path(g, '#20303f', 'M0 -113 L54 -113 Q72 -111 82 -98 L100 -70 L0 -70 Z');
      path(g, lg(g, 0, -110, 90, -72, '#b7dcea', '#46708b'), 'M4 -110 L52 -110 Q68 -108 78 -96 L93 -74 L4 -74 Z');
      line(g, '#20303f', 4, [[40, -112], [40, -72]]);
      line(g, '#8e99a8', 1.5, [[-68, -114], [-68, -24]], [[0, -70], [0, -24]], [[46, -70], [52, -24]], [[-122, -62], [-4, -62]]);
      [[-14, -58], [34, -58]].forEach(([x, y]) => rect(g, '#7c8796', x, y, 12, 3.5, 1.5));
      path(g, '#fff4c2', 'M128 -62 L142 -58 Q147 -54 146 -46 L132 -48 Z');
      rect(g, '#e23b3b', -140, -88, 6, 26, 2);
      rect(g, '#39424f', 128, -36, 24, 14, 5);
      rect(g, '#39424f', -144, -36, 20, 14, 5);
      rect(g, '#20303f', 92, -86, 11, 14, 3);
      [-82, 86].forEach((x) => oval(g, '#161b25', x, -20, 26));
    },
  },
  cng: {
    w: 200, h: 140, wheels: [[-48, 15], [58, 14]], lamp: [80, -48], lit: [],
    draw(g) {
      path(g, '#3a2a30', 'M-62 -112 L40 -112 L66 -60 L66 -30 L-62 -30 Z');
      rect(g, '#a8323c', -50, -62, 40, 12, 4);
      rect(g, '#8a2731', -54, -92, 12, 38, 4);
      path(g, lg(g, 0, -124, 0, -96, '#3fae6b', '#1f7d4a'), 'M-78 -98 Q-78 -126 -50 -127 L24 -127 Q44 -126 54 -106 L50 -100 L-68 -98 Z');
      path(g, lg(g, 0, -100, 0, -16, '#35a061', '#187042'), 'M-78 -100 L-64 -100 L-62 -58 L-14 -56 L-10 -28 L30 -28 L36 -58 L62 -60 Q82 -54 82 -30 L76 -18 L-76 -18 Q-84 -30 -82 -56 Z');
      path(g, lg(g, 30, -104, 70, -60, 'rgba(200,232,242,0.85)', 'rgba(110,160,184,0.7)'), 'M38 -102 L52 -104 L68 -62 L42 -60 Z');
      line(g, '#17603a', 4, [[50, -104], [69, -60]], [[-12, -98], [-12, -56]]);
      g.strokeStyle = '#cfd6dd';
      g.lineWidth = 1.6;
      g.strokeRect(-60, -96, 44, 38);
      line(g, '#cfd6dd', 1, [[-49, -96], [-49, -58]], [[-38, -96], [-38, -58]], [[-27, -96], [-27, -58]], [[-60, -77], [-16, -77]]);
      rect(g, '#f4c43f', -82, -46, 64, 6);
      text(g, 'ঢাকা থ', -52, -30, 11, '#ffffff');
      oval(g, '#e6ebf0', 77, -48, 7, 8);
      oval(g, '#fff3bf', 79, -48, 5, 6);
      rect(g, '#e23b3b', -83, -40, 5, 10, 1);
      path(g, '#14613a', 'M44 -20 Q58 -44 76 -20 Z');
      oval(g, '#101d18', -48, -15, 19);
    },
  },
  truck: {
    w: 400, h: 220, wheels: [[-128, 23], [-74, 23], [122, 23]], lamp: [186, -60], lit: [[88, -140, 60, 40]],
    draw(g) {
      // Load under tarpaulin
      path(g, lg(g, 0, -196, 0, -120, '#3b86bd', '#24587f'), 'M-180 -118 Q-184 -168 -160 -178 Q-120 -196 -70 -188 Q-10 -198 30 -180 Q50 -168 50 -118 Z');
      line(g, '#f2d58a', 1.8, [[-140, -184], [-130, -118]], [[-80, -188], [-76, -118]], [[-20, -191], [-22, -118]], [[24, -182], [22, -118]]);
      rect(g, lg(g, 0, -122, 0, -44, '#e3a23a', '#b1681f'), -186, -122, 240, 78, 3);
      [0, 1, 2, 3].forEach((i) => {
        const x = -180 + i * 58;
        rect(g, ['#c8323f', '#1f7f6d', '#2b63a5', '#b83a7b'][i], x, -114, 52, 62, 3);
        rect(g, '#ffe7a8', x + 4, -110, 44, 54, 2);
        const c = ['#e5574b', '#e08a2c', '#4b9a5d', '#5b6fc2'][i];
        for (let k = 0; k < 6; k++) oval(g, c, x + 26 + Math.cos(k * 1.047) * 10, -83 + Math.sin(k * 1.047) * 10, 7);
        oval(g, '#fff6da', x + 26, -83, 6);
      });
      rect(g, '#2b3140', -188, -44, 372, 13);
      // Cab
      path(g, lg(g, 0, -168, 0, -34, '#f0b03c', '#e0762c', '#b84420'), 'M62 -40 L62 -158 Q62 -168 74 -168 L146 -168 Q158 -166 164 -146 L172 -100 L188 -92 L190 -40 Z');
      path(g, '#c8323f', 'M58 -166 Q66 -196 108 -200 Q148 -196 160 -166 Z');
      text(g, 'মা', 108, -180, 17, '#ffe7a8');
      path(g, '#20303f', 'M80 -152 L146 -152 L160 -98 L80 -98 Z');
      path(g, lg(g, 80, -150, 160, -100, '#b7dcea', '#46708b'), 'M84 -148 L143 -148 L155 -102 L84 -102 Z');
      line(g, '#20303f', 4, [[124, -150], [128, -100]]);
      line(g, '#8d3517', 1.5, [[78, -96], [78, -40]], [[130, -96], [134, -40]]);
      rect(g, '#ffe7a8', 86, -84, 38, 22, 3);
      text(g, 'সাবধানে', 105, -72, 11, '#b3271f', 34);
      rect(g, '#fff3bf', 180, -70, 9, 16, 3);
      rect(g, '#39424f', 164, -50, 32, 15, 4);
      [-128, -74, 122].forEach((x) => oval(g, '#15151d', x, -24, 29));
    },
  },
};

function drawBody(ctx, kind, x, y, t, moving, tod, dir = 1, scale = 1) {
  const b = BODIES[kind];
  const img = sprite(`veh|${kind}|${tod}`, b.w + 40, b.h + 20, 2, (g) => {
    g.save();
    g.translate(b.w / 2 + 20, b.h + 6);
    b.draw(g);
    g.restore();
    tintLayer(g, tod);
  });
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  shadow(ctx, 0, 1, b.w * 0.48, 10, 0.36);
  ctx.save();
  if (moving) ctx.translate(0, Math.sin(t * 15) * 0.8);
  if (dir < 0) {
    // Lettering must stay readable, so mirrored bodies use their own sprite
    ctx.drawImage(mirrored(kind, tod, b), -b.w / 2 - 20, -b.h - 6, b.w + 40, b.h + 20);
  } else ctx.drawImage(img, -b.w / 2 - 20, -b.h - 6, b.w + 40, b.h + 20);
  if (tod === 'night') b.lit.forEach(([a, c, w, h]) => rect(ctx, 'rgba(255,214,130,0.55)', a, c, w, h, 4));
  if (tod !== 'day') {
    const [lx, ly] = b.lamp;
    glow(ctx, lx, ly, 30, '255,240,180', 0.8);
    poly(ctx, lg(ctx, lx, 0, lx + 180, 0, 'rgba(255,240,180,0.34)', 'rgba(255,240,180,0)'), [[lx, ly - 5], [lx + 180, ly - 26], [lx + 180, 4], [lx, ly + 6]]);
  }
  ctx.restore();
  b.wheels.forEach(([wx, r]) => wheel(ctx, wx, -r + 1, r, (x * dir) / (r * scale), kind === 'truck' ? '#f0c04a' : undefined));
  ctx.restore();
}

function mirrored(kind, tod, b) {
  return sprite(`veh|${kind}|${tod}|m`, b.w + 40, b.h + 20, 2, (g) => {
    g.save();
    g.translate(b.w / 2 + 20, b.h + 6);
    const fill = g.fillText;
    g.fillText = function flipped(s, x, y, max) {
      g.save();
      g.translate(x, y);
      g.scale(-1, 1);
      fill.call(g, s, 0, 0, max);
      g.restore();
    };
    b.draw(g);
    g.fillText = fill;
    g.restore();
    tintLayer(g, tod);
  });
}

export const drawBus = (ctx, ...a) => drawBody(ctx, 'bus', ...a);
export const drawMicro = (ctx, ...a) => drawBody(ctx, 'micro', ...a);
export const drawCng = (ctx, ...a) => drawBody(ctx, 'cng', ...a);
export const drawTruck = (ctx, ...a) => drawBody(ctx, 'truck', ...a);

/** Train with its front at x, moving right. */
export function drawTrain(ctx, x, y, t, moving, tod, ghost = false) {
  const car = (loco) =>
    sprite(`train|${loco}|${tod}`, 340, 176, 2, (g) => {
      g.translate(10, 170);
      rect(g, '#262a35', 6, -24, 308, 9);
      if (loco) {
        path(g, lg(g, 0, -146, 0, -20, '#2f8f63', '#16583f'), 'M0 -20 L0 -128 L196 -128 L204 -146 L268 -146 Q286 -144 296 -112 L316 -76 L318 -20 Z');
        path(g, '#d8373f', 'M0 -74 L317 -74 L318 -52 L0 -52 Z');
        rect(g, '#f4c33f', 0, -78, 314, 4);
        rect(g, '#f4c33f', 0, -52, 318, 4);
        for (let i = 0; i < 6; i++) {
          rect(g, '#0f3d2c', 14 + i * 28, -118, 22, 30, 2);
          for (let k = 0; k < 5; k++) rect(g, 'rgba(255,255,255,0.14)', 16 + i * 28, -114 + k * 5.4, 18, 1.6);
        }
        glass(g, 208, -136, 26, 34);
        path(g, '#20303f', 'M242 -139 L266 -139 Q278 -137 285 -112 L290 -100 L242 -100 Z');
        path(g, lg(g, 242, -138, 288, -100, '#b7e0ee', '#4a7894'), 'M245 -136 L264 -136 Q274 -134 281 -112 L285 -103 L245 -103 Z');
        text(g, 'বাংলাদেশ রেলওয়ে', 108, -62, 15, '#fff4d8');
        poly(g, '#39424f', [[296, -20], [330, -6], [296, -6]]);
        oval(g, '#fff3bf', 308, -86, 6);
      } else {
        rect(g, lg(g, 0, -146, 0, -20, '#2c9166', '#17644a'), 0, -140, 320, 120, [8, 8, 3, 3]);
        rect(g, '#8f9aa6', 4, -148, 312, 11, 6);
        rect(g, '#d8373f', 0, -76, 320, 20);
        rect(g, '#f4c33f', 0, -80, 320, 4);
        [8, 284].forEach((dx) => {
          rect(g, '#0f4a35', dx, -130, 28, 108, 2);
          glass(g, dx + 6, -124, 16, 34, 2);
        });
        for (let i = 0; i < 6; i++) {
          glass(g, 48 + i * 39, -128, 29, 36, 3);
          line(g, '#20303f', 1.2, [[48 + i * 39, -110], [77 + i * 39, -110]]);
        }
        text(g, 'সুবর্ণ এক্সপ্রেস', 160, -66, 14, '#fff4d8');
      }
      tintLayer(g, tod);
    });
  ctx.save();
  ctx.translate(x, y + (moving ? Math.sin(t * 17) * 0.6 : 0));
  [[-330, true], [-660, false], [-990, false], [-1320, false]].forEach(([ox, loco]) => {
    if (x + ox > 980 || x + ox < -340) return;
    rect(ctx, '#15161d', ox - 10, -22, 14, 7);
    ctx.drawImage(car(loco), ox - 10, -170, 340, 176);
    if (tod === 'night' && !loco) for (let i = 0; i < 6; i++) rect(ctx, ghost ? 'rgba(150,235,205,0.72)' : 'rgba(255,216,130,0.75)', ox + 48 + i * 39, -128, 29, 36, 3);
    if (!loco)
      for (let i = 0; i < 6; i++) {
        if (!ghost && (i * 7 + ox) % 4 === 0) continue;
        // Passengers: plain dark shapes, all staring straight ahead on the ghost train
        const px = ox + 62.5 + i * 39 + (ghost ? 0 : Math.sin(i * 5 + ox) * 4);
        const c = ghost ? 'rgba(12,26,34,0.94)' : ['#5b3f39', '#3f4a66', '#6a4a5c'][(i * 5) % 3];
        oval(ctx, c, px, -108, 6.4, 7.8);
        path(ctx, c, `M${px - 11} -92 Q${px - 10} -101 ${px} -101 Q${px + 10} -101 ${px + 11} -92 Z`);
      }
    [34, 66, 254, 286].forEach((wx) => wheel(ctx, ox + wx, -11, 12, (x / 12) % 6.283, '#9aa3b2'));
  });
  if (tod !== 'day') {
    glow(ctx, -22, -86, 34, '255,240,180', 0.9);
    poly(ctx, lg(ctx, -22, 0, 220, 0, 'rgba(255,240,180,0.34)', 'rgba(255,240,180,0)'), [[-22, -90], [220, -120], [220, 6], [-22, -80]]);
  }
  ctx.restore();
}

/**
 * Where a vehicle is at this moment of its scene.
 * vehicleMotion: 'moving' drives past again and again, 'stopped' stands,
 * 'arrive' comes in and stops, 'depart' leaves, 'visit' comes, waits and leaves before the scene ends.
 */
export function travel(cfg, { rest, enter, exit, speed, gap = 160, delay = 0 }) {
  const { local = 0, length = 0 } = cfg.clock || {};
  const mode = cfg.vehicleMotion || 'moving';
  const l = Math.max(0, local - delay);
  if (mode === 'stopped') return { x: rest, moving: false };
  if (mode === 'moving') {
    const way = exit - enter;
    const run = Math.abs(way) + gap;
    return { x: enter + Math.sign(way) * ((l * speed) % run), moving: true };
  }
  const leave = mode === 'depart' ? Number(cfg.vehicleWait) || 0.8 : mode === 'visit' && length > 9 ? length - 4.6 : Infinity;
  if (local > leave) {
    const t = local - leave;
    return { x: rest + Math.sign(exit - enter) * speed * 0.3 * t * t, moving: true };
  }
  if (mode === 'depart') return { x: rest, moving: false };
  const T = (2 * Math.abs(rest - enter)) / speed;
  const u = Math.min(1, l / T);
  return { x: enter + (rest - enter) * (1 - (1 - u) * (1 - u)), moving: u < 1 };
}
