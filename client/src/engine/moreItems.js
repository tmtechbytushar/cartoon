// More props: things for the hand, and bigger things and animals that stand on the ground.
// Hand items: (0,0) is the grip and h the distance to the underside.
// Ground items (stage: true): (0,0) is the middle of the bottom edge, y grows downwards.
import { glow, lg, line, oval, path, poly, rect } from './sceneKit.js';
import { makeAnimals } from './animals.js';

const TAU = Math.PI * 2;
const INK = 'rgba(40,24,30,0.55)';
const { sin, cos, abs, PI } = Math;

const stroke = (g, d, c = INK, w = 1) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
};
/** Filled shape with the thin dark outline all props share. */
const shape = (g, c, d, ink = INK, w = 1) => {
  path(g, c, d);
  stroke(g, d, ink, w);
};
const ring = (g, c, w, x, y, r) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
};
const label = (g, text, x, y, size, c) => {
  g.fillStyle = c;
  g.font = `700 ${size}px "Hind Siliguri", Inter, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};
const at = (g, x, y, a, draw) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  draw();
  g.restore();
};
const flame = (g, x, y, s, t) => {
  const f = sin(t * 11 + x) * 2;
  path(g, '#ff7a1f', `M${x - 7 * s} ${y} Q${x - 9 * s} ${y - 12 * s} ${x + f * s} ${y - (24 + f) * s} Q${x + 9 * s} ${y - 11 * s} ${x + 7 * s} ${y} Z`);
  path(g, '#ffd24a', `M${x - 4 * s} ${y} Q${x - 5 * s} ${y - 7 * s} ${x + f * 0.6 * s} ${y - 14 * s} Q${x + 5 * s} ${y - 7 * s} ${x + 4 * s} ${y} Z`);
};
const steam = (g, x, y, t) => {
  const s = sin(t * 2.6) * 2.4;
  stroke(g, `M${x - 5} ${y} C${x - 5 + s} ${y - 6} ${x - 5 - s} ${y - 11} ${x - 5} ${y - 17} M${x + 5} ${y - 2} C${x + 5 - s} ${y - 8} ${x + 5 + s} ${y - 13} ${x + 5} ${y - 19}`, 'rgba(255,255,255,0.55)', 1.6);
};
const eye = (g, x, y, r, t, seed = 0) => {
  if ((t * 0.31 + seed) % 1 > 0.965) line(g, '#1d1720', 1.4, [[x - r, y], [x + r, y]]);
  else {
    oval(g, '#1d1720', x, y, r, r * 1.15);
    oval(g, '#fff', x + r * 0.3, y - r * 0.4, r * 0.34);
  }
};
const bikeWheel = (g, x, r, tyre = 3.4) => {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI;
    line(g, '#aab2c0', 0.8, [[x - cos(a) * r, -r - sin(a) * r], [x + cos(a) * r, -r + sin(a) * r]]);
  }
  ring(g, '#26222e', tyre, x, -r, r - tyre / 2);
  oval(g, '#c7ced9', x, -r, 3);
};

function sittingCat(g, t = 0) {
  stroke(g, `M-11 -4 Q-26 -4 -23 ${-17 + sin(t * 2) * 3} Q-21 -24 ${-26 + sin(t * 2) * 3} -29`, '#6b7080', 4.6);
  shape(g, lg(g, 0, -32, 0, 0, '#8b8f9a', '#6b7080'), 'M-13 0 Q-17 -14 -4 -26 L9 -26 Q14 -12 12 0 Z');
  path(g, '#eef0f4', 'M4 -24 Q12 -18 10 -4 L2 -4 Q0 -16 4 -24 Z');
  [1, 9].forEach((x) => oval(g, '#eef0f4', x, -2, 4, 2.6));
  line(g, '#565b69', 2, [[-10, -16], [-3, -15]], [[-12, -10], [-4, -9]]);
  at(g, 5, -32, sin(t * 0.8) * 0.06, () => {
    shape(g, '#8b8f9a', 'M-11 -4 L-11 -18 L-4 -11 L5 -11 L12 -18 L12 -4 Q10 6 0 6 Q-10 6 -11 -4 Z');
    poly(g, '#eab0a4', [[-9.4, -14], [-9.4, -9], [-6, -10.4]]);
    poly(g, '#eab0a4', [[10.4, -14], [10.4, -9], [7, -10.4]]);
    [-4, 6].forEach((x, i) => {
      oval(g, '#d6ec7a', x, -3, 2.8, 3);
      eye(g, x, -3, 1.4, t, i * 0);
    });
    poly(g, '#e88a94', [[-0.6, 0.6], [2.6, 0.6], [1, 2.4]]);
    line(g, 'rgba(255,255,255,0.75)', 0.8, [[-5, 2], [-14, 0]], [[-5, 3.4], [-14, 4]], [[7, 2], [16, 0]], [[7, 3.4], [16, 4]]);
  });
}

const ANIMALS = makeAnimals({ cat: sittingCat });

export const HAND_ITEMS = {
  cash: {
    h: 9, way: 'front',
    draw(g) {
      [[-0.32, '#8fc79a'], [-0.08, '#a9d8ad'], [0.16, '#8fc79a']].forEach(([a, c]) =>
        at(g, 0, 7, a, () => {
          rect(g, c, -8, -30, 16, 30, 1);
          g.strokeStyle = '#3f7a50';
          g.lineWidth = 0.9;
          g.strokeRect(-6.4, -28.4, 12.8, 26.8);
          oval(g, '#e9f5e2', 0, -15, 3.6);
          label(g, '৳', 0, -14.6, 6, '#2f6a40');
        })
      );
    },
  },
  letter: {
    h: 9, way: 'front',
    draw(g) {
      at(g, 2, -4, -0.12, () => {
        rect(g, '#fdf6e3', -17, -11, 34, 23, 1.6);
        g.strokeStyle = INK;
        g.lineWidth = 1;
        g.strokeRect(-17, -11, 34, 23);
        line(g, '#c8b88f', 1.4, [[-16, -10], [0, 3], [16, -10]]);
        oval(g, '#c0392b', 0, 3, 3.6);
      });
    },
  },
  newspaper: {
    h: 14, way: 'front',
    draw(g) {
      at(g, 3, -8, -0.1, () => {
        shape(g, '#efece3', 'M-17 -19 L0 -16 L17 -19 L17 20 L0 23 L-17 20 Z');
        line(g, '#b9b4a6', 1, [[0, -16], [0, 23]]);
        label(g, 'খবর', -8, -11, 8, '#26222e');
        rect(g, '#8d99ad', 3, -13, 11, 11, 0.6);
        for (let y = -4; y < 18; y += 4) line(g, '#8b8778', 1, [[-14, y], [-3, y + 1.6]], [[3, y + 5], [14, y + 3]]);
      });
    },
  },
  laptop: {
    h: 6, way: 'front',
    draw(g) {
      shape(g, '#3a4152', 'M-15 -26 L16 -26 L18 1 L-13 1 Z');
      path(g, lg(g, 0, -24, 0, 0, '#8fd6f4', '#3f7fc0'), 'M-13 -24 L14.4 -24 L16 -1 L-11.4 -1 Z');
      line(g, 'rgba(255,255,255,0.8)', 1.6, [[-8, -18], [6, -18]], [[-8, -13], [10, -13]], [[-7.6, -8], [2, -8]]);
      shape(g, '#aeb7c6', 'M-15 1 L19 1 L22 5.4 L-19 5.4 Z');
    },
  },
  camera: {
    h: 11, way: 'front',
    draw(g) {
      rect(g, '#3a4152', -6, -14, 12, 6, 1.6);
      rect(g, lg(g, 0, -10, 0, 11, '#4a5266', '#23283a'), -16, -10, 32, 21, 3.4);
      rect(g, '#b5493c', -16, -4, 32, 3);
      oval(g, '#aeb7c6', 1, 1.4, 8.4);
      oval(g, '#1b2233', 1, 1.4, 6.6);
      oval(g, '#5f8fd0', 2.6, -0.4, 2.4);
      rect(g, '#fff3bf', 9, -8, 5, 3, 1);
    },
  },
  torch: {
    h: 7, way: 'front',
    draw(g, t = 0) {
      const f = 0.9 + sin(t * 23) * 0.04;
      path(g, lg(g, 20, 0, 150, 0, `rgba(255,244,190,${0.55 * f})`, 'rgba(255,244,190,0)'), 'M20 -8 L150 -44 L150 40 L20 6 Z');
      rect(g, lg(g, 0, -5, 0, 5, '#6b7688', '#2b3040'), -14, -4.6, 26, 9, 2);
      shape(g, '#c7ced9', 'M11 -5 L20 -8 L20 7 L11 4.4 Z');
      oval(g, '#fff6cf', 20, -0.6, 2.6, 7);
      rect(g, '#e1454d', -4, -6.4, 7, 2.6, 1);
    },
  },
  stick: {
    h: 81, way: 'front',
    draw(g) {
      line(g, '#5c3820', 5.4, [[-4, 80], [1, -48]]);
      line(g, '#a8743a', 3, [[-4.4, 79], [0.6, -48]]);
      [-30, 14, 52].forEach((y) => oval(g, '#6f4524', -1 - (y - 8) * 0.03, y, 3.4, 2));
    },
  },
  'cricket-bat': {
    h: 58, way: 'side',
    draw(g) {
      line(g, '#2f3b52', 5, [[0, -9], [0, 14]]);
      shape(g, lg(g, -7, 0, 7, 0, '#f0d29a', '#c99a55'), 'M-3 13 L3 13 Q7.6 17 7.6 24 L7.6 53 Q7.6 58 0 58 Q-7.6 58 -7.6 53 L-7.6 24 Q-7.6 17 -3 13 Z');
      rect(g, '#d8373f', -7, 28, 14, 9);
      line(g, 'rgba(120,80,30,0.4)', 1, [[0, 38], [0, 57]]);
    },
  },
  kite: {
    h: 12, way: 'front',
    draw(g, t = 0) {
      const s = sin(t * 2) * 4;
      line(g, 'rgba(250,250,250,0.8)', 1, [[0, 0], [26 + s, -72]]);
      at(g, 34 + s, -92, 0.3 + s * 0.02, () => {
        path(g, '#e23d63', 'M0 -28 L-21 0 L0 0 Z');
        path(g, '#f6c343', 'M0 -28 L21 0 L0 0 Z');
        path(g, '#2f7fc0', 'M-21 0 L0 26 L0 0 Z');
        path(g, '#3fae84', 'M21 0 L0 26 L0 0 Z');
        stroke(g, 'M0 -28 L-21 0 L0 26 L21 0 Z M0 -28 L0 26 M-21 0 Q0 -12 21 0');
        poly(g, '#e23d63', [[0, 26], [-6, 36], [6, 36]]);
      });
    },
  },
  balloon: {
    h: 10, way: 'front',
    draw(g, t = 0) {
      const s = sin(t * 1.7) * 4;
      [[-15, -76, '#e1454d'], [15, -80, '#3b8bd0'], [0, -98, '#f0b13c']].forEach(([x, y, c]) => {
        stroke(g, `M0 0 Q${x * 0.2 + s} ${y * 0.5} ${x + s} ${y + 17}`, 'rgba(70,60,80,0.7)', 1);
        oval(g, c, x + s, y, 13.5, 16.5);
        poly(g, c, [[x + s, y + 14], [x + s - 3.4, y + 20], [x + s + 3.4, y + 20]]);
        oval(g, 'rgba(255,255,255,0.5)', x + s - 4.6, y - 6, 2.8, 4.8, 0.4);
      });
    },
  },
  bouquet: {
    h: 17, way: 'front',
    draw(g) {
      [[-10, -20], [-3, -27], [6, -26], [12, -18], [1, -17]].forEach(([x, y]) => line(g, '#3f8a4a', 1.8, [[0, 4], [x, y]]));
      [[-12, -14], [14, -13], [0, -31]].forEach(([x, y]) => oval(g, '#4fa05a', x, y, 5, 3, x / 14));
      [[-10, -20, '#e1454d'], [-3, -28, '#f4d06b'], [7, -27, '#e86a9a'], [13, -18, '#f4f0ff'], [1, -18, '#c0306a']].forEach(([x, y, c]) => {
        for (let k = 0; k < 5; k++) oval(g, c, x + cos(k * 1.257) * 3.4, y + sin(k * 1.257) * 3.4, 3.1);
        oval(g, c === '#f4d06b' ? '#b5651d' : '#ffe07a', x, y, 2.2);
      });
      shape(g, lg(g, -10, 0, 10, 0, '#f3e3ef', '#d9b9d0'), 'M-12 -11 L12 -11 L4 17 L-4 17 Z');
      rect(g, '#d8475a', -6.4, 1, 12.8, 3.6, 1);
    },
  },
  'water-bottle': {
    h: 14, way: 'front',
    draw(g) {
      rect(g, '#2f7fc0', -3.6, -22, 7.2, 5, 1.2);
      shape(g, 'rgba(190,230,248,0.85)', 'M-3 -17 L3 -17 Q7 -13 7 -8 L7 11 Q7 14 4 14 L-4 14 Q-7 14 -7 11 L-7 -8 Q-7 -13 -3 -17 Z');
      path(g, 'rgba(90,170,220,0.6)', 'M-6.4 -5 L6.4 -5 L6.4 11 Q6 13.4 4 13.4 L-4 13.4 Q-6 13.4 -6.4 11 Z');
      rect(g, '#3b8bd0', -7, -3, 14, 8);
    },
  },
  medicine: {
    h: 10, way: 'front',
    draw(g) {
      rect(g, '#f4f6fa', -5, -20, 10, 6, 1.4);
      shape(g, lg(g, -8, 0, 8, 0, '#a8541f', '#d07a34', '#8d4418'), 'M-6 -14 L6 -14 Q9 -11 9 -8 L9 7 Q9 10 6 10 L-6 10 Q-9 10 -9 7 L-9 -8 Q-9 -11 -6 -14 Z');
      rect(g, '#fffdf5', -9, -8, 18, 13);
      rect(g, '#e1454d', -1.6, -6.4, 3.2, 10);
      rect(g, '#e1454d', -5, -3, 10, 3.2);
    },
  },
  key: {
    h: 8, way: 'front',
    draw(g) {
      at(g, 2, -2, -0.5, () => {
        ring(g, '#a8790f', 5, 0, 0, 6);
        ring(g, '#f0c64f', 3, 0, 0, 6);
        rect(g, '#d8a52c', 6, -2, 21, 4, 1);
        rect(g, '#d8a52c', 18, 1, 3.4, 6);
        rect(g, '#d8a52c', 23.4, 1, 3.4, 5);
      });
    },
  },
  candle: {
    h: 12, way: 'front',
    draw(g, t = 0) {
      glow(g, 0, -28, 62, '255,196,96', 0.42 + sin(t * 9) * 0.05);
      rect(g, lg(g, -5, 0, 5, 0, '#fffaf0', '#e2d5bd'), -4.6, -18, 9.2, 28, 1.6);
      path(g, '#fffaf0', 'M-4.6 -16 Q-6.4 -8 -4 -6 L-3 -14 Z');
      line(g, '#3a2530', 1.2, [[0, -18], [0, -22]]);
      flame(g, 0, -19.5, 0.62, t);
      shape(g, '#b88a3a', 'M-11 9 L11 9 L8 13 L-8 13 Z');
    },
  },
  sickle: {
    h: 12, way: 'front',
    draw(g) {
      rect(g, lg(g, -3, 0, 3, 0, '#a8743a', '#6f4524'), -3, -5, 6, 17, 2);
      shape(g, lg(g, 0, -40, 24, 0, '#eef2f6', '#98a5b4'), 'M-2 -5 C-8 -28 6 -44 26 -34 C12 -33 3 -24 3 -5 Z');
    },
  },
  broom: {
    h: 46, way: 'front',
    draw(g) {
      line(g, '#8d5f28', 4, [[2, -44], [-1, 16]]);
      shape(g, lg(g, -14, 0, 12, 0, '#c99a45', '#edcb7c', '#b07c30'), 'M-5 12 L4 12 L14 46 L-17 46 Z');
      line(g, '#94681f', 1, [[-2, 18], [-9, 45]], [[0, 18], [-2, 45]], [[2, 18], [6, 45]]);
      rect(g, '#d8373f', -6.4, 14, 12, 4, 1);
    },
  },
  fish: {
    h: 46, way: 'side',
    draw(g) {
      line(g, '#a8743a', 1.6, [[0, -2], [0, 9]]);
      shape(g, lg(g, -10, 0, 10, 0, '#8fa6b8', '#eef4f8', '#7d95a8'), 'M0 7 Q12 14 10 27 Q7 37 2.4 40 L9 47 L0 45 L-9 47 L-2.4 40 Q-7 37 -10 27 Q-12 14 0 7 Z');
      stroke(g, 'M-7.6 17 Q0 21 7.6 17', '#5f7688', 1.2);
      for (let y = 22; y < 37; y += 4.6) stroke(g, `M-6 ${y} q3 3 6 0 q3 3 6 0`, 'rgba(80,105,125,0.55)', 0.9);
      poly(g, '#7d95a8', [[-10, 24], [-15, 31], [-8.6, 32]]);
      oval(g, '#1d1720', -3.6, 13, 1.6);
    },
  },
  sweets: {
    h: 12, way: 'front',
    draw(g) {
      [[-8, -4], [0, -5.4], [8, -4], [-4, -9.4], [4.6, -9.4]].forEach(([x, y], i) => {
        oval(g, i % 2 ? '#fff8ea' : '#c0672a', x, y, 5.4);
        oval(g, 'rgba(255,255,255,0.55)', x - 1.6, y - 2, 1.5);
      });
      shape(g, lg(g, 0, -3, 0, 12, '#c8703c', '#8d4218'), 'M-17 -4 L17 -4 Q16 12 7 12 L-7 12 Q-16 12 -17 -4 Z');
      rect(g, '#dd8a52', -18, -5.4, 36, 4, 2);
      line(g, '#f6d9b4', 1.2, [[-13, 3], [-8, 6], [-3, 3], [2, 6], [7, 3], [12, 6]]);
    },
  },
  pitcher: {
    h: 34, way: 'side',
    draw(g) {
      shape(g, lg(g, -16, 0, 16, 0, '#8d9aab', '#e8eef4', '#76849a'), 'M-8 0 L8 0 L6 7 Q18 12 17 23 Q15 34 0 34 Q-15 34 -17 23 Q-18 12 -6 7 Z');
      oval(g, '#5f6c80', 0, 0, 8.4, 2.4);
      line(g, 'rgba(70,84,104,0.55)', 1.2, [[-16.4, 20], [16.4, 20]], [[-15.6, 25], [15.6, 25]]);
    },
  },
  bucket: {
    h: 34, way: 'side',
    draw(g) {
      stroke(g, 'M-14 13 Q-13 0 0 0 Q13 0 14 13', '#7f8c9a', 2);
      shape(g, lg(g, -15, 0, 15, 0, '#2b6fae', '#5aa8e0', '#23609a'), 'M-15 12 L15 12 L11 34 L-11 34 Z');
      oval(g, '#8fd6f4', 0, 12, 14.6, 3.2);
      line(g, 'rgba(255,255,255,0.4)', 1.4, [[-13.4, 19], [13.4, 19]]);
    },
  },
  'shopping-bag': {
    h: 40, way: 'side',
    draw(g) {
      stroke(g, 'M-8 14 Q-8 0 0 0 Q8 0 8 14', '#2f6a40', 2);
      [[-9, 9, 0.2], [-5, 5, -0.1]].forEach(([x, y, a]) => at(g, x, y, a, () => rect(g, '#4fa05a', -1.6, 0, 3.2, 14, 1.6)));
      oval(g, '#e0574a', 3, 13, 5.4);
      path(g, '#8a4fa8', 'M7 15 Q6 5 12 6 Q15 9 12 16 Z');
      shape(g, lg(g, 0, 14, 0, 40, '#e9d3a0', '#c9a55f'), 'M-15 14 L15 14 L17 40 L-17 40 Z');
      line(g, '#d8373f', 2, [[-15.6, 21], [15.6, 21]], [[-16.4, 34], [16.4, 34]]);
      label(g, 'বাজার', 0, 28, 9, '#7a4a22');
    },
  },
  'school-bag': {
    h: 37, way: 'side',
    draw(g) {
      stroke(g, 'M-5 7 Q-5 0 0 0 Q5 0 5 7', '#1d2c4a', 2.6);
      shape(g, lg(g, 0, 6, 0, 37, '#3b6fd0', '#234a9a'), 'M-15 14 Q-15 6 -7 6 L7 6 Q15 6 15 14 L15 34 Q15 37 12 37 L-12 37 Q-15 37 -15 34 Z');
      shape(g, '#f0b13c', 'M-10 22 L10 22 L10 33 Q10 34.6 8 34.6 L-8 34.6 Q-10 34.6 -10 33 Z');
      line(g, '#1d2c4a', 1.3, [[-14, 17], [14, 17]], [[-10, 26], [10, 26]]);
      rect(g, '#f4f6fa', 3, 15.4, 2.4, 5, 1);
    },
  },
};

const wheelSpan = 31;

export const GROUND_ITEMS = {
  khat: {
    w: 92, stage: true,
    draw(g) {
      [-84, 78].forEach((x) => rect(g, lg(g, x, 0, x + 7, 0, '#5c3820', '#9a6236'), x, -40, 7, 40, 2));
      shape(g, lg(g, 0, -62, 0, -20, '#9a6236', '#6f4524'), 'M-87 -20 L-87 -56 Q-82 -66 -77 -56 L-77 -20 Z');
      rect(g, lg(g, 0, -26, 0, -14, '#a86c3c', '#6f4524'), -84, -24, 168, 10, 2);
      shape(g, lg(g, 0, -38, 0, -22, '#f6f0e4', '#d8cdb8'), 'M-77 -36 L80 -36 Q84 -36 84 -32 L84 -22 L-77 -22 Z');
      shape(g, '#fffaf0', 'M-74 -36 Q-76 -47 -62 -46 L-44 -46 Q-36 -45 -38 -36 Z');
      shape(g, lg(g, 0, -42, 0, -14, '#c0306a', '#8d1f4c'), 'M-28 -39 Q30 -44 84 -38 L85 -15 Q30 -12 -28 -16 Z');
      for (let x = -16; x < 80; x += 18) oval(g, '#f4d06b', x, -27, 3.2);
      line(g, '#f4d06b', 1.6, [[-27, -19], [84, -18]]);
    },
  },
  almirah: {
    w: 36, stage: true,
    draw(g) {
      shape(g, lg(g, -34, 0, 34, 0, '#7a4a22', '#b5793f', '#6f4524'), 'M-34 -148 L34 -148 L34 -5 L-34 -5 Z');
      rect(g, '#5c3820', -37, -153, 74, 7, 2);
      [-31, 1.5].forEach((x) => {
        rect(g, '#8d5a30', x, -141, 29.5, 130, 2);
        rect(g, '#a86f3e', x + 4, -136, 21.5, 52, 1.5);
        rect(g, '#a86f3e', x + 4, -76, 21.5, 58, 1.5);
      });
      [-4, 4].forEach((x) => oval(g, '#f0c65a', x, -76, 2.1));
      [-33, 27].forEach((x) => rect(g, '#4a2a16', x, -6, 6, 6, 1));
    },
  },
  tv: {
    w: 44, stage: true,
    draw(g, t = 0) {
      shape(g, lg(g, 0, -30, 0, 0, '#a86f3e', '#6f4524'), 'M-44 -30 L44 -30 L44 -2 L-44 -2 Z');
      line(g, '#5c3820', 1.4, [[0, -29], [0, -3]]);
      [-6, 6].forEach((x) => oval(g, '#f0c65a', x, -16, 1.8));
      rect(g, '#23283a', -7, -36, 14, 7);
      rect(g, '#171a26', -39, -84, 78, 49, 3);
      rect(g, lg(g, 0, -81, 0, -38, '#6fc0ee', '#cfeaf6'), -36, -81, 72, 43, 1);
      path(g, '#4fa05a', 'M-36 -52 Q-14 -64 8 -52 Q24 -58 36 -52 L36 -38 L-36 -38 Z');
      oval(g, '#ffe07a', 20, -70, 6);
      oval(g, '#fff', -20 + ((t * 4) % 40), -72, 8, 3);
    },
  },
  'plant-pot': {
    w: 18, stage: true,
    draw(g, t = 0) {
      const s = sin(t * 1.4) * 0.03;
      [[-0.95, 34], [-0.5, 46], [-0.1, 52], [0.35, 47], [0.85, 36]].forEach(([a, l], i) =>
        at(g, 0, -24, a + s, () => {
          path(g, i % 2 ? '#3f8a4a' : '#57ab5c', `M0 0 Q-9 ${-l * 0.55} 0 ${-l} Q9 ${-l * 0.55} 0 0 Z`);
          line(g, 'rgba(230,255,220,0.35)', 1, [[0, -4], [0, -l + 5]]);
        })
      );
      shape(g, lg(g, -14, 0, 14, 0, '#a8502c', '#d98256', '#94421f'), 'M-15 -24 L15 -24 L11 0 L-11 0 Z');
      rect(g, '#c8703c', -17, -28, 34, 6, 2);
    },
  },
  ladder: {
    w: 20, stage: true,
    draw(g) {
      line(g, '#7a5a24', 5.4, [[-18, 0], [-12, -152]], [[18, 0], [12, -152]]);
      line(g, '#c9a14c', 3, [[-18.6, 0], [-12.6, -152]], [[17.4, 0], [11.4, -152]]);
      for (let y = -14; y > -150; y -= 19) {
        const x = 18 + y * 0.04;
        line(g, '#7a5a24', 4.6, [[-x, y], [x, y]]);
        line(g, '#d6b163', 2.4, [[-x, y - 0.6], [x, y - 0.6]]);
      }
    },
  },
  chest: {
    w: 34, stage: true,
    draw(g) {
      shape(g, lg(g, 0, -32, 0, 0, '#9a6236', '#5c3820'), 'M-32 -26 L32 -26 L32 0 L-32 0 Z');
      shape(g, lg(g, 0, -48, 0, -26, '#b5793f', '#7a4a22'), 'M-34 -26 Q-34 -48 -20 -48 L20 -48 Q34 -48 34 -26 Z');
      [-24, 18].forEach((x) => rect(g, '#d8a52c', x, -47, 6, 47, 1));
      rect(g, '#d8a52c', -34, -28, 68, 3.6, 1);
      rect(g, '#f0c65a', -6, -31, 12, 13, 2);
      oval(g, '#3b2417', 0, -26, 1.9);
      rect(g, '#3b2417', -0.9, -26, 1.8, 5);
    },
  },
  'clay-stove': {
    w: 34, stage: true,
    draw(g, t = 0) {
      glow(g, 0, -10, 60, '255,150,60', 0.34 + sin(t * 9) * 0.05);
      [[-30, -0.2], [30, 0.24]].forEach(([x, a]) => at(g, x, -3, a, () => rect(g, '#7a4a22', -18, -2.6, 34, 5, 2)));
      shape(g, lg(g, -28, 0, 28, 0, '#a86a3e', '#cf9564', '#94562c'), 'M-26 0 Q-30 -26 -20 -30 L20 -30 Q30 -26 26 0 Z');
      path(g, '#3a1d14', 'M-13 0 Q-14 -18 0 -19 Q14 -18 13 0 Z');
      flame(g, -5, 0, 0.62, t);
      flame(g, 5, 0, 0.7, t + 1);
      shape(g, lg(g, -22, 0, 22, 0, '#5f6c80', '#c7ced9', '#566276'), 'M-17 -54 L17 -54 Q25 -44 20 -33 Q14 -28 0 -28 Q-14 -28 -20 -33 Q-25 -44 -17 -54 Z');
      rect(g, '#8d99ad', -20, -57, 40, 4.4, 2);
      oval(g, '#566276', 0, -60, 3.6, 3);
      steam(g, 0, -64, t);
    },
  },
  campfire: {
    w: 28, stage: true,
    draw(g, t = 0) {
      glow(g, 0, -22, 100, '255,150,60', 0.42 + sin(t * 9) * 0.05);
      [-22, -12, 12, 22].forEach((x, i) => oval(g, i % 2 ? '#8b8f9a' : '#6b7080', x, -3, 7, 5));
      at(g, 0, -6, 0.28, () => rect(g, '#6f4524', -22, -3.4, 44, 7, 3));
      at(g, 0, -6, -0.28, () => rect(g, '#8d5a30', -22, -3.4, 44, 7, 3));
      flame(g, -9, -7, 1, t);
      flame(g, 9, -7, 1.05, t + 2);
      flame(g, 0, -7, 1.6, t + 1);
      for (let i = 0; i < 5; i++) {
        const u = (t * 0.6 + i * 0.2) % 1;
        oval(g, `rgba(255,190,90,${1 - u})`, sin(i * 9 + t * 2) * 12, -30 - u * 46, 1.4);
      }
    },
  },
  tubewell: {
    w: 30, stage: true,
    draw(g, t = 0) {
      shape(g, '#c3bcb2', 'M-32 0 L32 0 L28 -7 L-28 -7 Z');
      rect(g, lg(g, -7, 0, 7, 0, '#1c6a50', '#3fae84', '#175a43'), -6, -72, 12, 66, 2);
      rect(g, '#175a43', -9, -12, 18, 6, 1.5);
      rect(g, '#2a9c78', -9, -76, 18, 7, 2);
      line(g, '#2a9c78', 6, [[4, -54], [22, -54], [24, -46]]);
      at(g, 0, -78, -0.2 + sin(t * 1.2) * 0.05, () => {
        line(g, '#26313f', 4, [[6, 0], [-34, 14], [-38, 30]]);
        oval(g, '#8d99ad', 0, 0, 3.4);
      });
      line(g, 'rgba(120,200,240,0.85)', 2.6, [[24, -44], [24.6, -8]]);
      oval(g, 'rgba(150,215,245,0.7)', 25, -7, 8 + sin(t * 8), 2);
    },
  },
  'rice-sack': {
    w: 36, stage: true,
    draw(g) {
      const sack = (x, y, s) => {
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        shape(g, lg(g, -17, 0, 17, 0, '#b88d52', '#e8c88e', '#a87b40'), 'M-8 -40 Q-20 -34 -18 -16 Q-19 0 -14 0 L14 0 Q19 0 18 -16 Q20 -34 8 -40 Z');
        shape(g, '#d6b073', 'M-8 -40 L-12 -48 L-4 -46 L0 -50 L4 -46 L12 -48 L8 -40 Z');
        line(g, '#8d5f28', 2, [[-8, -40], [8, -40]]);
        label(g, 'ধান', 0, -19, 11, '#7a4a22');
        g.restore();
      };
      sack(-17, 0, 1);
      sack(18, 0, 1.04);
      sack(0, -36, 0.86);
    },
  },
  signboard: {
    w: 34, stage: true,
    draw(g) {
      rect(g, lg(g, -3, 0, 3, 0, '#6f4524', '#a86f3e'), -3, -84, 6, 84, 1);
      shape(g, lg(g, 0, -90, 0, -58, '#c08a4c', '#95602c'), 'M-34 -88 L26 -88 L38 -74 L26 -60 L-34 -60 Z');
      line(g, 'rgba(80,45,20,0.4)', 1, [[-33, -78], [32, -78]], [[-33, -69], [33, -69]]);
      [-28, 20].forEach((x) => oval(g, '#4a2a16', x, -74, 1.6));
      line(g, '#fff4d8', 3.4, [[-18, -74], [12, -74]], [[5, -80], [12, -74], [5, -68]]);
    },
  },
  dustbin: {
    w: 17, stage: true,
    draw(g) {
      shape(g, lg(g, -16, 0, 16, 0, '#1f7a52', '#49b583', '#1a6645'), 'M-15 -42 L15 -42 L12 0 L-12 0 Z');
      line(g, 'rgba(10,50,34,0.45)', 1.6, [[-7, -38], [-5.6, -4]], [[0, -38], [0, -4]], [[7, -38], [5.6, -4]]);
      shape(g, '#2f9468', 'M-18 -42 Q-16 -50 0 -51 Q16 -50 18 -42 Z');
      rect(g, '#175a43', -5, -54, 10, 4, 1.6);
    },
  },
  bicycle: {
    w: 58, stage: true,
    draw(g) {
      bikeWheel(g, -wheelSpan, 22);
      bikeWheel(g, wheelSpan, 22);
      line(g, '#b3293a', 3.6, [[-wheelSpan, -22], [-14, -52], [18, -54], [-2, -22], [-wheelSpan, -22]], [[-2, -22], [-16, -58]], [[17, -58], [wheelSpan, -22]]);
      rect(g, '#26222e', -26, -63, 20, 5.4, 2.6);
      line(g, '#c7ced9', 3, [[17, -56], [15, -68], [24, -71]]);
      rect(g, '#26222e', 20, -73, 9, 4, 2);
      line(g, '#59606c', 2, [[-47, -45], [-24, -45]], [[-44, -45], [-wheelSpan, -22]]);
      oval(g, '#8d95a5', -2, -22, 5.6);
      line(g, '#26222e', 2.4, [[-2, -22], [3, -13]], [[-1, -12.4], [8, -12.4]]);
    },
  },
  motorbike: {
    w: 62, stage: true,
    draw(g) {
      bikeWheel(g, -35, 20, 6);
      bikeWheel(g, 37, 20, 6);
      line(g, '#aab2c0', 4, [[37, -20], [24, -58]]);
      rect(g, '#7d8494', -38, -20, 34, 5, 2.4);
      shape(g, lg(g, 0, -36, 0, -12, '#8d95a5', '#4a5266'), 'M-14 -34 L14 -34 L12 -12 L-10 -12 Z');
      line(g, '#4a5266', 1.4, [[-12, -28], [12, -28]], [[-11, -22], [12, -22]]);
      shape(g, lg(g, 0, -58, 0, -36, '#e1454d', '#96203a'), 'M-6 -46 Q-2 -60 14 -58 Q26 -56 27 -44 L18 -36 L-4 -36 Z');
      shape(g, '#e1454d', 'M-50 -46 L-24 -44 L-18 -34 L-36 -34 Z');
      shape(g, '#26222e', 'M-48 -50 Q-30 -56 -4 -49 L-4 -44 L-46 -45 Z');
      line(g, '#c7ced9', 3, [[24, -60], [17, -70], [8, -70]]);
      rect(g, '#26222e', 3, -72, 9, 4, 2);
      oval(g, '#e9edf2', 31, -55, 6, 7);
      oval(g, '#fff3bf', 33, -55, 4, 5.4);
      stroke(g, 'M21 -32 Q37 -48 55 -30', '#e1454d', 4);
      rect(g, '#e23b3b', -53, -47, 5, 5, 1);
    },
  },
  ...ANIMALS,
};
