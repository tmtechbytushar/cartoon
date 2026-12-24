// Things a character can carry, also used as stage props. Every item is drawn around its
// grip: (0,0) is the middle of the hand, y grows towards the ground.
import { glow, lg, line, oval, path, poly, rect } from './sceneKit.js';
import { GROUND_ITEMS, HAND_ITEMS } from './moreItems.js';

const INK = 'rgba(40,24,30,0.55)';
const stroke = (g, d, c = INK, w = 1) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
};

// h: distance from the grip to the underside. way: how it is carried ('side' hangs, 'front' is shown)
export const ITEMS = {
  ...HAND_ITEMS,
  ...GROUND_ITEMS,
  'money-bag': {
    h: 41, way: 'side',
    draw(g) {
      stroke(g, 'M-7 14 Q-8 0 0 -1 Q8 0 7 14', '#7d1f2b', 2.4);
      // Notes looking out of the open top
      [[-9, -0.2, '#8fc79a'], [-3, 0.06, '#b9dfb4'], [3, -0.08, '#7fb98d'], [8, 0.22, '#a6d3a6']].forEach(([x, a, c]) => {
        g.save();
        g.translate(x, 16);
        g.rotate(a);
        rect(g, c, -4.5, -10, 9, 14, 0.8);
        g.strokeStyle = '#3f7a50';
        g.lineWidth = 0.7;
        g.strokeRect(-3.4, -8.8, 6.8, 11);
        oval(g, '#e9f5e2', 0, -5, 2, 2);
        g.restore();
      });
      const d = 'M-14 14 L14 14 Q20 30 15 39 Q0 43 -15 39 Q-20 30 -14 14 Z';
      path(g, lg(g, -16, 0, 16, 0, '#a3263a', '#d8475a', '#96203a'), d);
      stroke(g, d);
      rect(g, '#f2c14e', -14.5, 14, 29, 3.4, 1);
      g.fillStyle = '#ffe9a8';
      g.font = '700 14px "Hind Siliguri", Inter, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('৳', 0, 29);
    },
  },
  files: {
    h: 14, way: 'front',
    draw(g) {
      g.save();
      g.rotate(-0.14);
      rect(g, '#f7f4ec', -11, -24, 27, 35, 1.5);
      rect(g, '#fffdf7', -13, -22, 27, 35, 1.5);
      const d = 'M-15 -20 L-4 -20 L-1 -16 L13 -16 L13 14 L-15 14 Z';
      path(g, lg(g, 0, -20, 0, 14, '#f0b64a', '#d8902c'), d);
      stroke(g, d);
      line(g, '#a86a1c', 1, [[-10, -8], [8, -8]], [[-10, -3], [4, -3]]);
      g.restore();
    },
  },
  papers: {
    h: 2, way: 'front',
    draw(g) {
      [[-34, 0, 0.3], [-16, -6, -0.5], [2, 1, 0.1], [20, -5, 0.7], [38, 0, -0.25]].forEach(([x, y, a], i) => {
        g.save();
        g.translate(x, y);
        g.scale(1, 0.5);
        g.rotate(a);
        rect(g, 'rgba(30,20,40,0.22)', -8, -9, 18, 24, 1);
        rect(g, i % 2 ? '#fffdf5' : '#f3f0e6', -9, -12, 18, 24, 1);
        line(g, '#9aa3b5', 1.2, [[-6, -7], [6, -7]], [[-6, -2], [6, -2]], [[-6, 3], [3, 3]]);
        g.restore();
      });
    },
  },
  ticket: {
    h: 6, way: 'front',
    draw(g) {
      g.save();
      g.translate(1, -7);
      g.rotate(-0.2);
      rect(g, '#f6e3a4', -13, -7.5, 26, 15, 1.6);
      g.strokeStyle = '#a7792a';
      g.lineWidth = 1;
      g.strokeRect(-11.4, -6, 22.8, 12);
      g.setLineDash([1.6, 1.6]);
      line(g, '#a7792a', 1, [[5, -6], [5, 6]]);
      g.setLineDash([]);
      line(g, '#b3322c', 1.8, [[-8, -2], [2, -2]]);
      line(g, '#6b5a3a', 1.1, [[-8, 2.4], [1, 2.4]]);
      g.restore();
    },
  },
  lantern: {
    h: 37, way: 'side',
    draw(g, t = 0) {
      const f = 0.85 + Math.sin(t * 11) * 0.06 + Math.sin(t * 7.3) * 0.05;
      glow(g, 0, 24, 74, '255,190,90', 0.5 * f);
      stroke(g, 'M-8 14 Q-9 0 0 0 Q9 0 8 14', '#59606c', 1.6);
      rect(g, lg(g, -8, 0, 8, 0, '#8d2f28', '#d65a44', '#7d2722'), -8, 31, 16, 6, 2);
      rect(g, '#59606c', -6, 9, 12, 4, 1.5);
      path(g, 'rgba(255,226,150,0.78)', 'M-6 13 Q-10 22 -6 31 L6 31 Q10 22 6 13 Z');
      stroke(g, 'M-6 13 Q-10 22 -6 31 M6 13 Q10 22 6 31', '#59606c', 1.3);
      path(g, '#ff8f2e', `M-2.6 30 Q-3.6 25 0 ${18 + Math.sin(t * 9)} Q3.6 25 2.6 30 Z`);
      path(g, '#fff3bf', 'M-1.2 30 Q-1.6 27 0 24 Q1.6 27 1.2 30 Z');
    },
  },
  briefcase: {
    h: 33, way: 'side',
    draw(g) {
      stroke(g, 'M-7 6 L-7 1 Q0 -3 7 1 L7 6', '#3b2417', 2.6);
      rect(g, lg(g, 0, 6, 0, 33, '#8a5a36', '#5c3820'), -20, 6, 40, 27, 3.5);
      g.strokeStyle = INK;
      g.strokeRect(-19.5, 6.5, 39, 26);
      line(g, '#3b2417', 1.4, [[-20, 17], [20, 17]]);
      [-10, 10].forEach((x) => rect(g, '#f0c65a', x - 2.5, 14.5, 5, 5, 1));
    },
  },
  basket: {
    h: 34, way: 'side',
    draw(g) {
      stroke(g, 'M-15 18 Q-13 0 0 0 Q13 0 15 18', '#8d5f28', 2.8);
      [[-8, '#7fb347'], [-1, '#e0574a'], [7, '#f0b13c']].forEach(([x, c]) => oval(g, c, x, 17, 6, 5.4));
      const d = 'M-18 18 L18 18 L13 34 L-13 34 Z';
      path(g, lg(g, 0, 18, 0, 34, '#d6a555', '#a87430'), d);
      stroke(g, d);
      line(g, '#8d5f28', 1, [[-16.5, 23], [16.5, 23]], [[-15, 28], [15, 28]], [[-9, 18], [-7, 34]], [[0, 18], [0, 34]], [[9, 18], [7, 34]]);
    },
  },
  'tin-sheet': {
    h: 12, way: 'front',
    draw(g) {
      for (let n = 0; n < 3; n++) {
        g.save();
        g.translate(n * 5 - 6, -n * 5);
        g.transform(1, 0, -0.25, 1, 0, 0);
        rect(g, lg(g, 0, -52, 0, 12, '#e3eaf0', '#a9b6c2'), -36, -52, 78, 64, 1);
        for (let x = -33; x < 42; x += 7) line(g, x % 2 ? '#8d9aa8' : '#7f8c9a', 1.6, [[x, -52], [x, 12]]);
        g.strokeStyle = 'rgba(40,50,66,0.6)';
        g.lineWidth = 1;
        g.strokeRect(-36, -52, 78, 64);
        g.restore();
      }
    },
  },
  umbrella: {
    h: 14, way: 'front',
    draw(g) {
      line(g, '#4a3527', 2, [[0, 12], [0, -92]]);
      stroke(g, 'M0 12 Q0 17 5 15', '#4a3527', 2.2);
      const d = 'M-52 -74 Q-44 -110 0 -112 Q44 -110 52 -74 Q43 -82 34 -74 Q26 -83 17 -74 Q8 -83 0 -74 Q-8 -83 -17 -74 Q-26 -83 -34 -74 Q-43 -82 -52 -74 Z';
      path(g, lg(g, -52, 0, 52, 0, '#1f2937', '#475569', '#111827'), d);
      stroke(g, `${d} M-17 -74 Q-12 -104 0 -112 Q12 -104 17 -74`, 'rgba(255,255,255,0.22)');
    },
  },
  teacup: {
    h: 7, way: 'front',
    draw(g, t = 0) {
      path(g, 'rgba(255,255,255,0.55)', 'M-4.8 -6.4 L4.8 -6.4 L3.7 6 Q0 7.2 -3.7 6 Z');
      path(g, '#b8743a', 'M-4.5 -3.6 L4.5 -3.6 L3.6 5.6 Q0 6.7 -3.6 5.6 Z');
      oval(g, '#e2b27c', 0, -3.6, 4.5, 1.1);
      stroke(g, 'M-4.8 -6.4 L4.8 -6.4 L3.7 6 Q0 7.2 -3.7 6 Z', '#8d5a2c', 0.9);
      const s = Math.sin(t * 3) * 1.8;
      stroke(g, `M0 -8.4 C${s} -12 ${-s} -15 ${s * 0.6} -19`, 'rgba(255,255,255,0.5)', 1.3);
    },
  },
  football: {
    h: 11, way: 'front',
    draw(g) {
      oval(g, '#fbfbf7', 0, 0, 11);
      g.strokeStyle = INK;
      g.stroke();
      poly(g, '#2a2a35', [[0, -4], [4, -1], [2.4, 3.6], [-2.4, 3.6], [-4, -1]]);
      [[0, -10], [9.4, -3], [5.8, 8], [-5.8, 8], [-9.4, -3]].forEach(([x, y]) => oval(g, '#2a2a35', x * 0.9, y * 0.9, 2.5));
    },
  },
  book: {
    h: 12, way: 'front',
    draw(g) {
      g.save();
      g.rotate(-0.12);
      rect(g, '#f6f1e4', -9, -17, 23, 29, 1);
      rect(g, lg(g, -11, 0, 11, 0, '#1f5f9a', '#3b8bd0'), -11, -18, 22, 30, 1.6);
      rect(g, '#f4d06b', -7, -12, 14, 5, 1);
      line(g, '#164a7a', 1.4, [[-8, -18], [-8, 12]]);
      g.restore();
    },
  },
  microphone: {
    h: 16, way: 'front',
    draw(g) {
      rect(g, '#2b3040', -2.6, -8, 5.2, 24, 2);
      oval(g, lg(g, -6, 0, 6, 0, '#aab2c0', '#5d6678'), 0, -14, 6.4, 7.4);
      rect(g, '#e1454d', -4, -9, 8, 3, 1);
    },
  },
  smartphone: {
    h: 9, way: 'front',
    draw(g) {
      rect(g, '#17141f', -5.4, -14, 10.8, 21, 2);
      rect(g, lg(g, 0, -12, 0, 5, '#9adcf5', '#4c8ecb'), -4.2, -12, 8.4, 16.4, 0.8);
    },
  },
  biryani: {
    h: 8, way: 'front',
    draw(g, t = 0) {
      oval(g, '#e9edf2', 0, 3, 21, 5.4);
      path(g, '#e8a33a', 'M-15 2 Q-11 -11 0 -12 Q11 -11 15 2 Z');
      [[-6, -4, '#8a4a22'], [3, -6, '#a65a2a'], [8, -1, '#8a4a22'], [-1, -9, '#5fa044'], [-9, 0, '#fff1c4']].forEach(([x, y, c]) => oval(g, c, x, y, 3, 2));
      const s = Math.sin(t * 2.4) * 2;
      stroke(g, `M-3 -14 C${-3 + s} -18 ${-3 - s} -22 -3 -26 M5 -14 C${5 - s} -18 ${5 + s} -22 5 -26`, 'rgba(255,255,255,0.5)', 1.3);
    },
  },
  giftbox: {
    h: 14, way: 'front',
    draw(g) {
      rect(g, lg(g, 0, -10, 0, 14, '#e0476a', '#b02a4c'), -14, -8, 28, 22, 2);
      rect(g, '#f06a88', -16, -13, 32, 7, 2);
      rect(g, '#ffd75e', -2.5, -13, 5, 27);
      path(g, '#ffd75e', 'M0 -13 Q-13 -25 -10 -14 Z M0 -13 Q13 -25 10 -14 Z');
    },
  },
  guitar: {
    h: 24, way: 'front',
    draw(g) {
      // Ektara
      line(g, '#a8743a', 3, [[-9, 8], [-1, -46]], [[9, 8], [1, -46]]);
      rect(g, '#7a4a22', -3, -52, 6, 10, 1.5);
      line(g, '#f4ead0', 0.9, [[0, -44], [0, 14]]);
      path(g, lg(g, -14, 0, 14, 0, '#8d4a1f', '#cf8840', '#7d4019'), 'M-13 6 L13 6 Q15 24 0 24 Q-15 24 -13 6 Z');
      oval(g, '#f0dcb0', 0, 6, 13, 3.6);
    },
  },
};

// Mirrored lettering would be unreadable
export const HAS_LETTERS = new Set(['money-bag', 'cash', 'newspaper', 'rice-sack', 'shopping-bag']);

const boxes = {};
const FLOOR = 340;
/** What an item covers around its origin (left, top, right, bottom), measured once from the drawing itself. */
export function itemBox(id) {
  if (boxes[id]) return boxes[id];
  const w = 420;
  const h = 440;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(w / 2, FLOOR);
  drawItem(g, id, 0);
  const { data } = g.getImageData(0, 0, w, h);
  let [l, t, r, b] = [w, h, 0, 0];
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2)
      if (data[(y * w + x) * 4 + 3] > 150) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
  boxes[id] = r ? { l: l - w / 2, t: t - FLOOR, r: r - w / 2 + 2, b: b - FLOOR + 2 } : { l: -18, t: -18, r: 18, b: 18 };
  return boxes[id];
}

/** motion: { speed, dist, air } for animals on the move. */
export function drawItem(ctx, id, t = 0, motion) {
  const it = ITEMS[id];
  if (!it) return false;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  it.draw(ctx, t, motion);
  ctx.restore();
  return true;
}
