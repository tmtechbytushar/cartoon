// More clothes, hair, beards, hats and small things for the characters.
// Clothes are drawn in torso space (hip at 0,0, shoulders near y -52, clipped to the body);
// hats and hair in head space (middle of the face at 0,0, top of the hair near y -31).
import { blend, buttons, dark, flower, gamcha, light, lineOf, locks, luma, star } from './characterArt.js';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;
const MID = 3.8; // front centre in three-quarter view

const fill = (g, c, d) => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
const ink = (g, c, w, d) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
};
const both = (g, c, d, line, w = 1) => {
  fill(g, c, d);
  ink(g, line || lineOf(c), w, d);
};
const dot = (g, c, x, y, rx, ry = rx, a = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, TAU);
  g.fill();
};
const inside = (g, d, draw) => {
  g.save();
  g.clip(new Path2D(d));
  draw();
  g.restore();
};
const write = (g, s, x, y, size, c, mirrored) => {
  g.save();
  g.translate(x, y);
  if (mirrored) g.scale(-1, 1); // lettering stays readable when the person faces left
  g.fillStyle = c;
  g.font = `700 ${size}px "Hind Siliguri", Inter, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, 0, 0);
  g.restore();
};

/* --------------------------------- Clothes -------------------------------- */

const zip = (g, c = '#d9dee8') => ink(g, c, 1.3, `M${MID} -50 Q${MID + 0.8} -26 ${MID} 6`);
const belt = (g, c = '#241a22', buckle = '#e2b13c') => {
  fill(g, c, 'M-18 -4.4 Q0 -1 18 -5 L18 0.6 Q0 4.4 -18 1 Z');
  fill(g, buckle, `M${MID - 2.8} -3.4 h6 v5.4 h-6 Z`);
};
const placket = (g, top, c, len = 28) => {
  fill(g, light(top, luma(top) > 0.7 ? 0 : 0.12), `M${MID - 2.6} -52 h5 v${len} h-5 Z`);
  ink(g, c, 0.9, `M${MID - 2.6} -51 L${MID - 2.4} ${-52 + len} L${MID} ${-49.6 + len} L${MID + 2.4} ${-52 + len} V-51`);
};

/** wear: arms, legs and shoes. collar: see drawNeck. tunic: how far it hangs below the hip. wrap: reaches the feet. */
export const OUTFITS = {
  tshirt: {
    wear: { sleeve: 'short', shoe: 'sneakers', watch: true }, collar: 'crew',
    torso(g, { top, accent }) {
      fill(g, accent, 'M-20 -35 Q0 -30 20 -36 L20 -26 Q0 -20 -20 -25 Z');
      ink(g, light(top, 0.6), 1.2, 'M-20 -36.4 Q0 -31.4 20 -37.4 M-20 -23.6 Q0 -18.6 20 -24.6');
    },
  },
  polo: {
    wear: { sleeve: 'short', shoe: 'sneakers', watch: true }, collar: 'own',
    torso(g, { top, accent }) {
      placket(g, top, dark(top, 0.4), 16);
      buttons(g, '#fff', [[MID, -45], [MID, -40]], 0.8);
      for (let y = -32; y < 6; y += 8) ink(g, accent, 2.6, `M-20 ${y} Q0 ${y + 5} 20 ${y - 1}`);
    },
  },
  jersey: {
    wear: { sleeve: 'short', shoe: 'sneakers', shorts: true }, collar: 'crew', letters: true,
    torso(g, { top, accent, mirrored }) {
      fill(g, accent, 'M-20 -54 L-9 -54 Q-10 -24 -8 9 L-20 9 Z M20 -54 L12.6 -54 Q14 -24 12.4 9 L20 9 Z');
      write(g, '১০', 2.6, -25, 17, luma(top) > 0.55 ? dark(accent, 0.35) : '#ffffff', mirrored);
      star(g, -4.6, -43, 2.2, light(accent, 0.3));
    },
  },
  hoodie: {
    wear: { sleeve: 'full', shoe: 'sneakers' }, collar: 'hood',
    torso(g, { top, line }) {
      ink(g, line, 1, 'M-12 -4 L-9 -17 Q3 -13 14 -17 L16 -4');
      fill(g, dark(top, 0.1), 'M-12 -3 L-9 -17 Q3 -13 14 -17 L16 -3 Q2 1 -12 -3 Z');
      ink(g, '#f4f1ea', 1.3, 'M0 -49 L-0.6 -36 M7 -49 L7.8 -37');
      ink(g, light(top, 0.3), 1, 'M-20 1 Q0 5 20 0');
    },
  },
  jacket: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'own',
    torso(g, { top, accent, line }) {
      fill(g, accent, `M-3 -54 L11 -54 L${MID + 4} 8 L${MID - 3} 8 Z`);
      [-1, 1].forEach((s) => both(g, light(top, 0.08), `M${MID + s * 6} -54 L${MID + s * 12} -42 L${MID + s * 5} -33 L${MID + s * 3} -40 Z`, line, 0.9));
      ink(g, '#cfd5df', 1.2, `M${MID - 3} -36 L${MID - 3.6} 8 M${MID + 3.6} -36 L${MID + 4.6} 8`);
      ink(g, line, 1, 'M-12 -28 L-5 -25 M-12 -10 L-6 -6');
      ink(g, light(top, 0.35), 0.8, 'M-12 -29.4 L-5 -26.4');
    },
  },
  sweater: {
    wear: { sleeve: 'full', shoe: 'formal', cuff: '#f8fafc', watch: true }, collar: 'white',
    torso(g, { top, accent }) {
      fill(g, '#f8fafc', `M-3 -54 L11 -54 L${MID} -34 Z`);
      fill(g, accent, `M${MID - 1.4} -49 h3 l1 12 l-2.4 2 l-2.4 -2 Z`);
      ink(g, dark(top, 0.4), 1.8, `M-3 -54 L${MID} -33 L11 -54`);
      for (let j = 0; j < 3; j++) for (let i = -2; i < 3; i++) both(g, j % 2 ? accent : light(top, 0.3), `M${i * 7 + 1} ${-24 + j * 10} l3 4 l-3 4 l-3 -4 Z`, dark(top, 0.3), 0.5);
      ink(g, dark(top, 0.3), 2.4, 'M-20 2 Q0 5.6 20 1.6');
    },
  },
  suspenders: {
    wear: { sleeve: 'short', shoe: 'school' }, collar: 'own',
    torso(g, { top, bottom, accent }) {
      ink(g, dark(top, 0.3), 0.8, `M${MID} -50 V4`);
      buttons(g, dark(top, 0.5), [[MID, -42], [MID, -33], [MID, -24]], 0.8);
      ink(g, dark(bottom, 0.4), 4, 'M-9 -56 Q-8 -28 -7 4 M11.6 -56 Q12 -28 11 4');
      ink(g, bottom, 2.8, 'M-9 -56 Q-8 -28 -7 4 M11.6 -56 Q12 -28 11 4');
      both(g, accent, `M${MID - 6} -51 L${MID} -48.6 L${MID + 5} -51 V-46 L${MID} -48 L${MID - 6} -46 Z`, dark(accent, 0.5), 0.8);
    },
  },
  dungaree: {
    wear: { sleeve: 'short', shoe: 'sneakers' }, collar: 'crew',
    torso(g, { top, bottom, accent }) {
      for (let y = -50; y < 0; y += 6) ink(g, light(top, 0.55), 2, `M-20 ${y} Q0 ${y + 4} 20 ${y}`);
      const bib = 'M-8 -34 L12 -34 Q12 -20 20 -14 L20 9 L-20 9 L-20 -14 Q-9 -20 -8 -34 Z';
      both(g, bottom, bib, dark(bottom, 0.5));
      ink(g, bottom, 3.4, 'M-6 -33 L-9 -55 M10.4 -33 L12 -55');
      buttons(g, '#f2c14e', [[-6, -31], [10, -31]], 1.6);
      both(g, light(bottom, 0.12), 'M-3 -26 h11 v10 q-5.5 3 -11 0 Z', dark(bottom, 0.4), 0.8);
      star(g, 2.6, -20.6, 2.6, accent);
    },
  },
  frock: {
    wear: { sleeve: 'short', shoe: 'school', bare: 1 }, collar: 'white', tunic: 26, flare: 5, band: 3,
    torso(g, { top, accent }) {
      g.globalAlpha = 0.85;
      [[-9, -40], [-5, -28], [10, -38], [9, -26], [1, -34]].forEach(([x, y]) => flower(g, x, y, 1.5, light(accent, 0.2), '#fff7d6'));
      g.globalAlpha = 1;
      both(g, accent, 'M-20 -18 Q0 -13 20 -18.6 L20 -13 Q0 -8 -20 -12.6 Z', dark(accent, 0.45), 0.8);
      both(g, accent, `M${MID} -14 q-8 -6 -8 0 q0 6 8 0 q8 6 8 0 q0 -6 -8 0 Z`, dark(accent, 0.5), 0.8);
      ink(g, light(top, 0.4), 0.8, 'M-8 -8 L-10 8 M0 -7 V8 M8 -8 L10 8');
    },
  },
  kurti: {
    wear: { sleeve: 'long', shoe: 'sandals' }, collar: 'none', tunic: 21, band: 2.6, pattern: 'print',
    torso(g, { top, accent }) {
      both(g, dark(top, 0.2), `M-3 -54 Q-2 -40 ${MID} -30 Q9 -40 9.6 -54 Z`, accent, 1.2);
      for (let i = 0; i < 4; i++) dot(g, accent, MID, -27 + i * 6, 1.4);
      ink(g, accent, 1, `M${MID - 4} -26 Q${MID - 7} -14 ${MID - 3} -4 M${MID + 4} -26 Q${MID + 7} -14 ${MID + 3} -4`);
      g.globalAlpha = 0.7;
      [[-10, -34], [-8, -20], [-11, -6], [12, -18], [11, -4]].forEach(([x, y]) => dot(g, accent, x, y, 1.1));
      g.globalAlpha = 1;
    },
  },
  lehenga: {
    wear: { sleeve: 'short', shoe: 'sandals' }, jewels: true, collar: 'jewel', wrap: true, flare: 6, pattern: 'motif', band: 8,
    torso(g, { top, accent, bottom }) {
      fill(g, light(top, 0.1), 'M-18 -20 Q0 -17 18 -21 V-6 H-18 Z');
      ink(g, dark(top, 0.3), 0.8, 'M-8 -18 L-9 -6 M0 -17 V-5 M8 -18 L9 -6');
      g.fillStyle = accent;
      for (let y = -46; y < -21; y += 6) for (let x = -12; x < 14; x += 6) dot(g, accent, x + ((y / 6) % 2) * 3, y, 1);
      ink(g, accent, 2, 'M-18 -20.6 Q0 -17.4 18 -21.6');
      fill(g, bottom, 'M-18 -7 Q0 -3.4 18 -8 V9 H-18 Z');
      ink(g, accent, 2.6, 'M-18 -6 Q0 -2.4 18 -7');
      const veil = 'M-17 -56 L-6 -56 Q-3 -34 -7 -18 Q-9 -6 -8 9 L-18 9 Z';
      both(g, light(top, 0.16), veil, accent, 1.2);
    },
  },
  burqa: {
    wear: { sleeve: 'full', shoe: 'school' }, collar: 'none', wrap: true, wrapColor: 'top', flare: 3, band: 2,
    torso(g, { top, accent }) {
      ink(g, light(top, 0.2), 1, 'M-8 -30 Q-6 -10 -9 8 M9 -30 Q8 -10 11 8');
      ink(g, accent, 1.4, `M${MID} -34 V8`);
      buttons(g, accent, [[MID, -28], [MID, -20], [MID, -12], [MID, -4]], 1);
    },
  },
  jubba: {
    wear: { sleeve: 'full', shoe: 'sandals' }, collar: 'band', wrap: true, wrapColor: 'top', flare: 1, band: 1.4,
    torso(g, { top, accent }) {
      placket(g, top, accent, 34);
      buttons(g, accent, [[MID, -45], [MID, -38], [MID, -31], [MID, -24]], 0.9);
      ink(g, dark(top, 0.24), 0.9, 'M-10 -35 h7 v8 h-7 Z');
    },
  },
  sherwani: {
    wear: { sleeve: 'full', shoe: 'formal', pants: 'salwar' }, collar: 'band', tunic: 30, band: 3,
    torso(g, { top, accent }) {
      g.globalAlpha = 0.75;
      for (let y = -46; y < 6; y += 7) for (let x = -12; x < 16; x += 7) flower(g, x + (((y + 46) / 7) % 2) * 3.4, y, 0.9, accent, light(accent, 0.6));
      g.globalAlpha = 1;
      fill(g, dark(top, 0.12), `M${MID - 4} -54 h8 V9 h-8 Z`);
      ink(g, accent, 1.4, `M${MID - 4} -54 V9 M${MID + 4} -54 V9`);
      buttons(g, light(accent, 0.3), [-46, -38, -30, -22, -14, -6].map((y) => [MID, y]), 1.3);
    },
  },
  royal: {
    wear: { sleeve: 'full', shoe: 'formal' }, collar: 'fur', wrap: true, wrapColor: 'bottom', flare: 5, band: 6, pattern: 'motif',
    torso(g, { top, accent, bottom }) {
      fill(g, bottom, `M${MID - 5} -54 h10 L${MID + 9} 9 h-18 Z`);
      ink(g, accent, 2.4, `M${MID - 5} -54 L${MID - 9} 9 M${MID + 5} -54 L${MID + 9} 9`);
      for (let y = -40; y < 0; y += 9) both(g, accent, `M${MID} ${y} l2.6 3.4 l-2.6 3.4 l-2.6 -3.4 Z`, dark(accent, 0.5), 0.6);
      [[-12, -30], [-13, -16], [14, -26], [14, -12]].forEach(([x, y]) => flower(g, x, y, 1.6, accent, light(top, 0.5)));
      both(g, accent, 'M-18 -12 Q0 -8 18 -13 L18 -7 Q0 -2 -18 -6 Z', dark(accent, 0.5), 0.8);
      dot(g, '#c8234a', MID, -7.4, 2.4, 2);
    },
  },
  chef: {
    wear: { sleeve: 'full', shoe: 'formal' }, collar: 'band', tunic: 12,
    torso(g, { top, accent }) {
      ink(g, dark(top, 0.3), 1, `M${MID + 6} -52 Q${MID + 7} -30 ${MID + 5} -14`);
      buttons(g, '#4a4552', [-46, -38, -30, -22].flatMap((y) => [[MID - 4.4, y], [MID + 3.4, y]]), 1.2);
      both(g, accent, 'M-7 -57 L2.6 -50 L12 -57 L10 -47 L3 -44 L-5 -47 Z', dark(accent, 0.5), 0.8);
      both(g, '#f4f1ea', 'M-20 -15 Q0 -10 20 -16 V12 H-20 Z', '#b9b2a8', 0.9);
    },
  },
  worker: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'own',
    torso(g, { top, accent }) {
      const vest = 'M-20 -56 L-5 -56 L2 -30 L2 9 L-20 9 Z M20 -56 L10.6 -56 L5.6 -30 L5.6 9 L20 9 Z';
      both(g, accent, vest, dark(accent, 0.5), 0.9);
      inside(g, vest, () => {
        ink(g, '#8f97a3', 5.4, 'M-20 -13 Q0 -8 20 -14 M-10 -56 L-8 9 M12.6 -56 L13 9');
        ink(g, '#f2f5f8', 3.8, 'M-20 -13 Q0 -8 20 -14 M-10 -56 L-8 9 M12.6 -56 L13 9');
      });
      ink(g, dark(top, 0.3), 0.8, `M${MID} -48 V6`);
    },
  },
  army: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'own',
    torso(g, { top, accent }) {
      [['#8a8a56', [[-10, -44, 7, 4], [8, -30, 7, 5], [-6, -14, 8, 4], [12, -8, 6, 4]]], ['#3b3a26', [[6, -46, 6, 3], [-12, -28, 6, 4], [4, -18, 6, 3], [-10, -4, 6, 3]]]].forEach(([c, l]) => l.forEach(([x, y, a, b], i) => dot(g, c, x, y, a, b, i)));
      ink(g, dark(top, 0.6), 0.9, `M${MID} -50 V4 M-11 -36 h8 v8 h-8 Z M8 -36 h6 v8 h-6 Z`);
      fill(g, accent, 'M-11 -40 h8 v2.6 h-8 Z');
      belt(g, '#3a3a24', '#c9a85a');
    },
  },
  fire: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'own', tunic: 10,
    torso(g, { top, accent }) {
      zip(g, dark(top, 0.6));
      ['M-20 -30 Q0 -25 20 -31', 'M-20 -8 Q0 -3 20 -9'].forEach((d) => { ink(g, '#4a4436', 7, d); ink(g, accent, 5.6, d); ink(g, '#f4f6f8', 2.2, d); });
      both(g, dark(top, 0.12), 'M-12 -24 h8 v9 h-8 Z', dark(top, 0.6), 0.8);
    },
  },
  nurse: {
    wear: { sleeve: 'short', shoe: 'school', watch: true }, collar: 'own', tunic: 20,
    torso(g, { top, accent }) {
      ink(g, dark(top, 0.3), 0.9, `M${MID} -50 V8 M-11 -14 h8 v9 h-8 Z`);
      buttons(g, accent, [-42, -33, -24, -15].map((y) => [MID + 2, y]), 0.9);
      fill(g, '#fff', 'M-11 -37 h7.6 v7.6 h-7.6 Z');
      fill(g, '#e02f3d', 'M-8.2 -36 h2 v2 h2 v2 h-2 v2 h-2 v-2 h-2 v-2 h2 Z');
      ink(g, accent, 2.4, 'M-20 -17 Q0 -13 20 -18');
    },
  },
  lawyer: {
    wear: { sleeve: 'full', shoe: 'formal', cuff: '#f8fafc' }, collar: 'white', tunic: 22,
    torso(g, { top }) {
      fill(g, '#f7f8fc', `M-3 -54 L11 -54 L${MID + 4} 9 L${MID - 4} 9 Z`);
      both(g, '#ffffff', `M${MID - 1} -47 L${MID - 5} -27 L${MID - 0.6} -26 L${MID + 0.6} -44 L${MID + 3} -26 L${MID + 6.4} -28 L${MID + 2} -47 Z`, '#aab2c2', 0.9);
      ink(g, light(top, 0.4), 1.2, `M-3 -54 L${MID - 4} -20 V9 M11 -54 L${MID + 4} -20 V9`);
      ink(g, light(top, 0.18), 1, 'M-10 -40 Q-8 -14 -11 8 M13 -40 Q12 -14 14 8');
    },
  },
  pilot: {
    wear: { sleeve: 'full', shoe: 'formal', cuff: '#e8c04a', watch: true }, collar: 'white',
    torso(g, { top, accent }) {
      fill(g, '#f7f8fc', `M-3 -54 L11 -54 L${MID + 0.6} -28 Z`);
      fill(g, '#17141d', `M${MID - 1.4} -49 h3 l1 14 l-2.4 4 l-2.4 -4 Z`);
      ink(g, light(top, 0.35), 1, `M-3 -54 L${MID} -27 L11 -54 M${MID} -27 V8`);
      buttons(g, accent, [-20, -11, -2].flatMap((y) => [[MID - 4, y], [MID + 4, y]]), 1.3);
      both(g, accent, 'M-13 -37 q4 -3 5 0 q1 -3 5 0 q-3 3 -5 3 q-2 0 -5 -3 Z', dark(accent, 0.5), 0.6);
      ink(g, accent, 1.4, 'M-15 -48 l5 -2 M-15 -45.6 l5 -2 M14 -48 l-3 -2');
    },
  },
  bare: {
    wear: { sleeve: 'none', shoe: 'sandals' }, collar: 'none', wrap: true, wrapColor: 'bottom', pattern: 'check', band: 2.2, skinTop: true,
    torso(g, { skin, bottom }) {
      ink(g, dark(skin, 0.3), 1.1, 'M-6 -33 Q0 -29 4 -33 Q9 -29 13 -33 M4 -30 V-12 M2 -22 h4 M2 -16 h4');
      ink(g, dark(skin, 0.42), 1, 'M4 -9 q0.6 1.4 0 2.4');
      dot(g, dark(skin, 0.4), -4, -36, 1.1); dot(g, dark(skin, 0.4), 10.6, -36, 1);
      fill(g, bottom, 'M-20 -5 Q0 -1 20 -6 V9 H-20 Z');
      ink(g, dark(bottom, 0.5), 1, 'M-20 -5 Q0 -1 20 -6');
    },
  },
  clown: {
    wear: { sleeve: 'full', shoe: 'sneakers', pants: 'salwar' }, collar: 'ruff',
    torso(g, { accent, bottom }) {
      fill(g, bottom, `M${MID} -56 H24 V10 H${MID} Z`);
      [[-9, -38, accent], [-6, -22, bottom], [-10, -7, accent], [11, -34, '#ffffff'], [10, -18, accent], [12, -3, '#ffffff']].forEach(([x, y, c]) => dot(g, c, x, y, 3.2));
      [-40, -28, -16].forEach((y) => { dot(g, '#c8234a', MID, y, 3); dot(g, '#ff6f7a', MID + 0.6, y - 0.8, 1.6); });
    },
  },
  hero: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'none', letters: true,
    torso(g, { accent, bottom, mirrored }) {
      ink(g, 'rgba(255,255,255,0.18)', 1.4, 'M-8 -40 Q-4 -30 3 -32 Q10 -30 13 -40 M-5 -22 Q3 -17 11 -22 M-4 -14 Q3 -10 10 -14');
      both(g, accent, `M${MID} -45 L${MID + 9} -39 L${MID} -25 L${MID - 10} -39 Z`, dark(accent, 0.6), 1.2);
      write(g, 'ব', MID - 0.4, -36.4, 11, '#c8234a', mirrored);
      belt(g, accent, '#fff3c4');
      fill(g, bottom, 'M-20 2 Q0 6 20 1 V10 H-20 Z');
    },
  },
  farmer: {
    wear: { sleeve: 'none', shoe: 'none', rolled: true }, collar: 'crew', wrap: true, wrapColor: 'bottom', wrapEnd: 0.62, pattern: 'check', band: 2,
    torso(g, { top }) {
      ink(g, dark(top, 0.4), 1.6, 'M-12 -56 Q-12 -40 -20 -33 M12.4 -56 Q12.6 -40 20 -33');
      for (let y = -40; y < 6; y += 6) ink(g, light(top, 0.4), 0.8, `M-20 ${y} Q0 ${y + 4} 20 ${y}`);
      dot(g, 'rgba(90,60,30,0.35)', 8, -14, 4, 3); dot(g, 'rgba(90,60,30,0.3)', -6, -6, 5, 3);
    },
  },
  robe: {
    wear: { sleeve: 'full', shoe: 'sandals' }, collar: 'none', wrap: true, wrapColor: 'top', flare: 4, band: 3,
    torso(g, { top, accent }) {
      both(g, light(top, 0.14), 'M-18 -56 L-2 -56 Q4 -36 14 -22 L20 -12 V0 Q0 -14 -18 -38 Z', dark(top, 0.4), 1);
      ink(g, accent, 1.4, 'M-2 -56 Q4 -36 14 -22 L20 -12');
      ink(g, dark(top, 0.3), 0.9, 'M-12 -54 Q-6 -34 16 -8 M-7 -54 Q-1 -36 17 -14');
    },
  },
  blazer: {
    wear: { sleeve: 'full', shoe: 'formal', watch: true }, collar: 'crew', tunic: 7,
    torso(g, { top, accent, line }) {
      fill(g, accent, `M-5 -56 L12 -56 L${MID + 1} -18 Z`);
      [-1, 1].forEach((s) => both(g, light(top, 0.12), `M${MID + s * 7} -56 L${MID + s * 12} -44 L${MID + s * 8} -41 L${MID + s * 9} -37 L${MID} -17 L${MID + s * 2} -34 Z`, line, 0.9));
      ink(g, line, 1.1, `M${MID} -17 Q${MID + 1} -4 ${MID - 1} 9`);
      buttons(g, light(top, 0.5), [[MID + 1.6, -13], [MID + 1.4, -4]], 1.3);
      ink(g, dark(top, 0.4), 1.2, 'M-13 -7 h9 M10 -7.4 h7');
      fill(g, '#ffffff', 'M-12 -35 l6 -1.6 l0.4 3 l-6 1.4 Z');
    },
  },
  waistcoat: {
    wear: { sleeve: 'full', shoe: 'sandals', pants: 'salwar' }, collar: 'band', tunic: 24, band: 1.4,
    torso(g, { top, accent }) {
      const coat = 'M-20 -56 L-6 -56 Q-2 -44 2.6 -40 L1.4 3 Q-8 5 -20 2 Z M20 -56 L11 -56 Q8 -46 5.4 -40 L6.4 3 Q12 4 20 1 Z';
      placket(g, top, dark(top, 0.3), 20);
      both(g, accent, coat, dark(accent, 0.5), 1);
      buttons(g, light(accent, 0.55), [-35, -28, -21, -14, -7].map((y) => [7.4, y]), 1);
      ink(g, dark(accent, 0.4), 1, 'M-13 -12 h8 M10.6 -12.6 h6 M-13 -34 h7');
      ink(g, light(accent, 0.25), 0.8, 'M-16 -48 Q-14 -22 -16 0');
    },
  },
  floral: {
    wear: { sleeve: 'short', shoe: 'sandals', shorts: true }, collar: 'own',
    torso(g, { top, accent }) {
      [[-11, -42], [-5, -31], [-13, -20], [-6, -10], [11, -38], [13, -24], [10, -12], [-12, 0], [13, 0]].forEach(([x, y], i) => {
        flower(g, x, y, 2.5, i % 2 ? accent : '#ffffff', i % 2 ? '#fff3c4' : accent);
        ink(g, '#2f8a5a', 1.2, `M${x + 3} ${y + 4} q3 1 4 4`);
      });
      placket(g, top, dark(top, 0.3), 58);
      buttons(g, '#fff8e8', [-44, -34, -24, -14, -4].map((y) => [MID, y]), 0.9);
    },
  },
  tracksuit: {
    wear: { sleeve: 'full', shoe: 'sneakers', watch: true }, collar: 'own',
    torso(g, { top, accent }) {
      fill(g, accent, 'M-20 -56 L-10 -56 Q-6 -46 -20 -38 Z M20 -56 L12.6 -56 Q10 -46 20 -38 Z');
      zip(g, '#eef2f8');
      ink(g, '#ffffff', 1.3, 'M-20 -35 Q-8 -40 -7 -55 M20 -35 Q9 -42 10.4 -55');
      fill(g, accent, 'M-20 -18 Q0 -12 20 -19 V-12 Q0 -5 -20 -11 Z');
      ink(g, dark(top, 0.35), 2.4, 'M-20 3 Q0 7 20 2');
      star(g, 10.6, -31, 2.4, '#ffffff');
    },
  },
  raincoat: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'hood', tunic: 26, band: 2,
    torso(g, { top, line }) {
      both(g, light(top, 0.16), `M${MID - 4} -54 h8 V9 h-8 Z`, line, 0.8);
      buttons(g, dark(top, 0.5), [-44, -32, -20, -8].map((y) => [MID, y]), 1.6);
      ink(g, line, 1, 'M-14 -18 h9 v8 h-9 Z M11 -18 h6 v8 h-6 Z');
      ink(g, 'rgba(255,255,255,0.6)', 1.8, 'M-15 -46 Q-17 -34 -15 -26 M-15 -21 v3');
    },
  },
  cowboy: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'own',
    torso(g, { top, accent }) {
      for (let y = -50; y < 8; y += 8) ink(g, light(top, 0.3), 1.2, `M-20 ${y} Q0 ${y + 4} 20 ${y}`);
      for (let x = -14; x < 18; x += 8) ink(g, dark(top, 0.25), 1.2, `M${x} -54 V8`);
      const vest = 'M-20 -56 L-5 -56 Q-3 -34 1 -26 L0 6 L-20 6 Z M20 -56 L11 -56 Q9 -36 6.6 -26 L7.4 6 L20 6 Z';
      both(g, '#7a4a28', vest, '#3f2412', 1);
      ink(g, '#c9945c', 0.9, 'M-4 -54 Q-2 -34 2 -26 M10.6 -54 Q8 -36 6 -26');
      both(g, accent, 'M-8 -56 Q2 -50 13 -56 L5 -41 Z', dark(accent, 0.5), 0.9);
      belt(g, '#4a2a16', '#ffd35a'); star(g, 13, -33, 3.6, '#ffd35a');
    },
  },
  pirate: {
    wear: { sleeve: 'full', shoe: 'boots', cuff: '#f2c14e' }, collar: 'own', tunic: 24, band: 3,
    torso(g, { top, accent, line }) {
      fill(g, '#f8f2e4', `M-4 -56 L12 -56 L${MID + 5} 9 L${MID - 5} 9 Z`);
      for (let y = -40; y < 6; y += 7) ink(g, '#c8283c', 2.6, `M${MID - 7} ${y} h14`);
      [-1, 1].forEach((s) => both(g, light(top, 0.1), `M${MID + s * 7} -56 L${MID + s * 13} -42 L${MID + s * 5} -12 L${MID + s * 4} 9 L${MID + s * 9} 9 L${MID + s * 9} -20 Z`, line, 0.9));
      buttons(g, accent, [-34, -25, -16].flatMap((y) => [[MID - 9, y], [MID + 9, y]]), 1.5);
      both(g, '#3a2418', 'M-20 -5 Q0 0 20 -6 V1 Q0 6 -20 2 Z', '#1c100a', 0.9); both(g, '#ffd35a', `M${MID - 4} -5 h8 v8 h-8 Z`, '#8a5f12', 1);
    },
  },
  knight: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'band', tunic: 16, band: 3,
    torso(g, { accent, bottom }) {
      fill(g, '#aab6c6', 'M-22 -58 H22 V10 H-22 Z');
      fill(g, 'rgba(255,255,255,0.45)', 'M6 -56 Q12 -34 9 -8 L14 -8 Q18 -34 13 -56 Z'); fill(g, 'rgba(40,50,80,0.25)', 'M-20 -58 L-11 -58 Q-14 -30 -11 8 L-20 8 Z');
      for (let y = -22; y < 8; y += 7) ink(g, '#66748a', 1.1, `M-20 ${y} Q0 ${y + 6} 20 ${y}`);
      both(g, bottom, `M${MID - 8} -46 H${MID + 8} V-32 Q${MID + 7} -22 ${MID} -18 Q${MID - 7} -22 ${MID - 8} -32 Z`, accent, 1.6);
      star(g, MID, -34, 4.6, accent); [[-13, -48], [14, -48], [-13, -10], [14, -10]].forEach(([x, y]) => dot(g, '#eef3f8', x, y, 1.3));
      belt(g, '#4a3020', accent);
    },
  },
  space: {
    wear: { sleeve: 'full', shoe: 'boots', cuff: '#f08a2c' }, collar: 'fur',
    torso(g, { top, accent, bottom }) {
      ink(g, dark(top, 0.2), 1.1, 'M-20 -18 Q0 -12 20 -19 M-20 -10 Q0 -4 20 -11');
      both(g, '#3a4458', `M${MID - 9} -38 h18 v14 h-18 Z`, '#1c2230', 1); ['#ff5a5c', '#ffd35a', '#5ae0a0'].forEach((c, i) => dot(g, c, MID - 5 + i * 5, -34, 1.5));
      fill(g, '#8fe0ff', `M${MID - 6.6} -30 h13 v4 h-13 Z`);
      ink(g, accent, 3, 'M-20 -47 Q-12 -46 -11 -56 M20 -47 Q13 -46 12 -56');
      ink(g, '#8d98ac', 2.6, `M${MID - 9} -28 Q-14 -22 -16 -8`); belt(g, bottom, '#dfe6ee'); star(g, -11, -38, 2.6, accent);
    },
  },
  robot: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'band',
    torso(g, { top, accent }) {
      fill(g, 'rgba(255,255,255,0.35)', 'M7 -58 L14 -58 L13 10 L8 10 Z');
      ink(g, dark(top, 0.35), 1.2, 'M-20 -14 Q0 -9 20 -15 M-14 -56 V8 M17 -56 V8');
      both(g, '#1f2a3c', `M${MID - 11} -46 h20 v24 h-20 Z`, '#0e1420', 1.1);
      ink(g, accent, 1.5, `M${MID - 9} -30 l4 0 l2 -7 l3 12 l2.4 -8 l1.6 3 h3.4`);
      dot(g, '#ff5a5c', MID - 7, -42, 1.5); dot(g, '#ffd35a', MID - 2.6, -42, 1.5); dot(g, accent, MID + 2, -42, 1.5);
      [[-17, -52], [-17, 4], [18, 4], [-9, -4], [0, -3], [10, -4]].forEach(([x, y]) => dot(g, dark(top, 0.45), x, y, 1.4));
    },
  },
  ninja: {
    wear: { sleeve: 'full', shoe: 'boots' }, collar: 'none', tunic: 8,
    torso(g, { top, accent }) {
      ink(g, light(top, 0.25), 1.6, `M-8 -56 L${MID + 8} -14 M12 -56 L${MID - 3} -34`);
      both(g, accent, 'M-20 -10 Q0 -5 20 -11 V-3 Q0 3 -20 -3 Z', dark(accent, 0.5), 1); both(g, accent, 'M8 -5 l5 17 l-4 1 l-4 -16 Z', dark(accent, 0.5), 0.9);
      ink(g, '#8a5a34', 2.4, 'M-16 -52 L17 -20'); [[-6, -42], [2, -34], [10, -27]].forEach(([x, y]) => star(g, x, y, 2.6, '#c9d2de'));
    },
  },
  gown: {
    wear: { sleeve: 'none', shoe: 'sandals' }, jewels: true, collar: 'jewel', wrap: true, wrapColor: 'top', flare: 8, band: 4,
    torso(g, { top, accent }) {
      both(g, light(top, 0.14), `M-16 -46 Q-4 -54 ${MID} -44 Q9 -54 18 -46 L14 -12 Q2 -7 -14 -12 Z`, dark(top, 0.4), 1);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) dot(g, j % 2 ? '#ffffff' : accent, -11 + i * 5 + (j % 2) * 2, -40 + j * 8, 0.9);
      both(g, accent, 'M-19 -13 Q0 -8 19 -14 V-7 Q0 -2 -19 -7 Z', dark(accent, 0.45), 0.9);
      flower(g, 10, -10, 3, '#ffffff', accent);
    },
  },
  fairy: {
    wear: { sleeve: 'none', shoe: 'sandals' }, jewels: true, collar: 'jewel', tunic: 24, flare: 7, band: 3, pattern: 'print',
    torso(g, { top, accent }) {
      for (let i = 0; i < 7; i++) both(g, i % 2 ? light(top, 0.3) : light(top, 0.1), `M${-18 + i * 6} -12 q-4 14 0 22 q5 -6 4 -22 Z`, dark(top, 0.25), 0.7);
      both(g, accent, 'M-19 -14 Q0 -9 19 -15 V-10 Q0 -4 -19 -9 Z', dark(accent, 0.4), 0.8);
      [[-10, -42], [-3, -32], [12, -40], [9, -26], [-9, -22]].forEach(([x, y]) => star(g, x, y, 2, '#fffbe0'));
    },
  },
  hillwear: {
    wear: { sleeve: 'short', shoe: 'sandals' }, jewels: true, collar: 'jewel', wrap: true, pattern: 'motif', band: 6,
    torso(g, { top, accent, bottom }) {
      for (let j = 0; j < 4; j++) {
        fill(g, j % 2 ? accent : bottom, `M-20 ${-46 + j * 9} Q0 ${-41 + j * 9} 20 ${-47 + j * 9} v4 Q0 ${-37 + j * 9} -20 ${-42 + j * 9} Z`);
        for (let i = 0; i < 7; i++) fill(g, light(top, 0.55), `M${-16 + i * 5.4} ${-37 + j * 9} l2 2.4 l-2 2.4 l-2 -2.4 Z`);
      }
      both(g, bottom, 'M-20 -8 Q0 -3 20 -9 V10 H-20 Z', dark(bottom, 0.4), 0.9); ink(g, accent, 2.2, 'M-20 -6 Q0 -1 20 -7');
    },
  },
  scout: {
    wear: { sleeve: 'short', shoe: 'school', shorts: true, watch: true }, collar: 'own',
    torso(g, { top, accent }) {
      ink(g, dark(top, 0.4), 0.9, `M${MID} -50 V4 M-12 -36 h8.4 v9 h-8.4 Z M8.6 -36 h7 v9 h-7 Z`); buttons(g, '#fff3c4', [[MID, -24], [MID, -15]], 0.9);
      both(g, accent, 'M-9 -56 Q2 -46 13 -56 L6.4 -40 L9 -27 L4 -33 L0 -27 L1.6 -40 Z', dark(accent, 0.5), 1); dot(g, '#f2c14e', 3.9, -40, 2);
      ['#e0453c', '#3f8fd0', '#f2c14e'].forEach((c, i) => dot(g, c, -11 + i * 3.4, -31, 1.3)); belt(g, '#5a3a20', '#d9dee8');
    },
  },
};

/** Things worn over the clothes. */
export const EXTRAS = {
  gamcha: (g, { accent }) => gamcha(g, accent),
  garland(g) {
    const n = 17;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = -9 + u * 22;
      const y = -51 + sin(u * PI) * 30;
      flower(g, x, y, 1.7, i % 3 ? '#ff9f2e' : '#ffe27a', '#d9601f');
    }
  },
  roses(g) {
    for (let i = 0; i <= 15; i++) {
      const u = i / 15;
      flower(g, -9 + u * 22, -51 + sin(u * PI) * 28, 1.8, i % 2 ? '#d9264a' : '#fff4ea', i % 2 ? '#8f1230' : '#f2c14e');
    }
  },
  'id-card'(g) {
    ink(g, '#1f6fb8', 1.6, 'M-5 -54 Q-2 -36 4 -29 M11 -54 Q10 -38 5 -29');
    both(g, '#ffffff', 'M-0.6 -29 h9.6 v13 h-9.6 Z', '#6d7a90', 0.8);
    fill(g, '#1f6fb8', 'M-0.6 -29 h9.6 v3.4 h-9.6 Z');
    dot(g, '#e0a370', 4.2, -21.6, 2); ink(g, '#8a94a6', 0.8, 'M1.4 -18 h5.6');
  },
  medal(g) {
    ink(g, '#1d5fb8', 2.6, 'M-5 -54 L4 -32 L11 -54');
    dot(g, '#a8741a', 4, -28, 5); dot(g, '#ffd35a', 4, -28.4, 4); star(g, 4, -28.4, 2.4, '#fff3c0');
  },
  ribbons(g) {
    [['#c8234a', -12], ['#f2c14e', -9.4], ['#1f7a4c', -6.8]].forEach(([c, x]) => fill(g, c, `M${x} -39 h2.4 v3.6 h-2.4 Z`));
    dot(g, '#ffd35a', -9, -32.6, 2); 
  },
  scarf(g, { accent }) {
    both(g, dark(accent, 0.12), 'M-9 -54 L-1 -48 L-2 -20 L-9 -20 Z', dark(accent, 0.6));
    both(g, accent, 'M-10.4 -54 Q2 -42 13.4 -54 L14 -48 Q2 -36 -11 -47 Z', dark(accent, 0.6));
    ink(g, light(accent, 0.5), 1.4, 'M-9 -26 h7 M-9 -23 h7');
  },
  bag(g, { bottom }) {
    ink(g, '#5a3a20', 3.6, 'M-12 -52 Q0 -30 17 -8'); ink(g, '#a8743c', 2.2, 'M-12 -52 Q0 -30 17 -8'); void bottom;
  },
  camera(g) {
    ink(g, '#2a2430', 1.8, 'M-6 -54 Q-6 -36 -1 -28 M12 -54 Q12 -38 10 -28');
    both(g, '#2f2f3a', 'M-5 -30 h18 v12 h-18 Z', '#0f0e14'); fill(g, '#2f2f3a', 'M0 -33 h7 v4 h-7 Z');
    dot(g, '#8b93a5', 4.6, -24, 5); dot(g, '#1a2a44', 4.6, -24, 3.6); dot(g, '#9ed0ff', 5.8, -25.4, 1.1);
  },
  beads(g) {
    for (let r = 0; r < 2; r++) for (let i = 0; i <= 12; i++) { const u = i / 12; dot(g, r ? '#7a3a1c' : '#a8602c', -6 + u * 17, -52 + sin(u * PI) * (18 + r * 10), 1.4); }
  },
  apron(g, { accent }) {
    both(g, accent, 'M-6 -44 H11 L12 -26 L20 -14 V12 H-20 V-14 L-8 -26 Z', dark(accent, 0.45));
    ink(g, dark(accent, 0.45), 1.6, 'M-6 -44 L-9 -55 M11 -44 L12 -55');
    ink(g, dark(accent, 0.3), 1, 'M-5 -15 h14 v9 h-14 Z');
  },
  tie(g, { accent }) {
    both(g, accent, `M${MID - 2.6} -50 h5 l-1 4 l2.6 20 l-4 5 l-4 -5 l2.6 -20 Z`, dark(accent, 0.5), 0.9);
    ink(g, light(accent, 0.5), 1.1, `M${MID - 2.4} -38 l5 -3 M${MID - 3} -31 l6 -3.4`);
  },
  necklace(g, { accent }) {
    for (let i = 0; i <= 10; i++) { const u = i / 10; dot(g, '#a8741a', -5 + u * 16, -52 + sin(u * PI) * 13, 1.9); dot(g, '#ffd35a', -5 + u * 16, -52.3 + sin(u * PI) * 13, 1.5); }
    dot(g, '#a8741a', MID - 0.6, -36.4, 3.4); dot(g, accent, MID - 0.6, -36.6, 2.4); dot(g, '#ffffff', MID, -37.4, 0.7);
  },
  sash(g, { accent, mirrored }) {
    both(g, accent, 'M-14 -56 L-5 -56 L20 -8 L20 4 Z', dark(accent, 0.45)); ink(g, light(accent, 0.6), 1.2, 'M-11.6 -54 L20 0.6 M-7 -55 L20 -5'); void mirrored;
  },
  shawl(g, { accent }) {
    both(g, accent, 'M-20 -57 L-4 -57 Q4 -42 18 -36 L20 -20 Q2 -24 -7 -36 L-9 -4 L-20 -4 Z', dark(accent, 0.5));
    ink(g, light(accent, 0.45), 1.6, 'M-5 -55 Q3 -40 20 -33 M-19 -9 h9'); ink(g, light(accent, 0.3), 0.9, 'M-16 -50 Q-12 -30 -14 -6');
  },
  binoculars(g) {
    ink(g, '#2a2430', 1.8, 'M-6 -54 Q-5 -38 0 -31 M12 -54 Q12 -40 9 -31');
    [0, 8.4].forEach((x) => { both(g, '#33333f', `M${x - 3.6} -32 h7 l1 12 h-9 Z`, '#101016'); dot(g, '#9ed0ff', x, -21, 3, 1.6); });
  },
  toolbelt(g) {
    both(g, '#8a5a30', 'M-20 -6 Q0 -1 20 -7 V-1 Q0 4 -20 0 Z', '#4a2c14'); [[-12, '#d9402c'], [-5, '#9aa5b4'], [11, '#f2c14e']].forEach(([x, c]) => { both(g, '#a8743c', `M${x - 3} -3 h6 v9 h-6 Z`, '#4a2c14', 0.8); fill(g, c, `M${x - 1.4} -12 h2.8 v9 h-2.8 Z`); });
  },
};

/** A fairy's wings, one pair on each side, beating softly. */
function drawWings(g, t) {
  const beat = 0.86 + sin(t * 7) * 0.14;
  [[-5, -beat, 0], [7, beat * 0.72, 1]].forEach(([x, k, far]) => {
    g.save();
    g.translate(x, -38);
    g.scale(k, 1);
    g.globalAlpha = far ? 0.72 : 0.9;
    both(g, '#cdeeff', 'M0 0 C10 -40 44 -56 54 -38 C60 -20 34 2 0 4 Z', '#6fa8d8', 1.2);
    both(g, '#e4d8ff', 'M0 4 C26 2 44 16 38 32 C30 46 8 30 0 8 Z', '#8f88d0', 1.2);
    ink(g, 'rgba(255,255,255,0.95)', 1.4, 'M4 -2 Q24 -32 46 -36 M4 0 Q28 -14 48 -22 M4 8 Q20 12 32 28');
    [[42, -32], [34, -18], [28, 22]].forEach(([a, b]) => dot(g, '#ffffff', a, b, 2));
    g.restore();
  });
}

/** Cloak behind the back. */
export function drawCape(g, color, drag, t, seated) {
  if (color === 'wings') {
    drawWings(g, t);
    return;
  }
  const b = sin(t * 2) * 2 + drag * 2.2;
  const y = seated ? 2 : 56;
  both(g, dark(color, 0.08), `M-10 -53 Q2 -56 12 -53 Q13 -20 ${11 + b * 0.3} ${y - 4} Q0 ${y + 5} ${-22 + b} ${y} Q-21 -14 -10 -53 Z`);
  ink(g, dark(color, 0.34), 1.1, `M-10 -46 Q-14 -8 ${-15 + b} ${y - 1} M-6 -46 Q-8 -8 ${-7 + b} ${y + 1}`);
}

/* ---------------------------------- Beards -------------------------------- */

const tache = (g, c, s = 1) => {
  fill(g, c, `M7.4 ${8.6 - s} C${4} ${6.6 - s} 0 8 ${-2.4 * s} 12.4 C2 13 5 12 7.2 10.8 C9.6 11.8 12 12.4 ${14 + s} 11.4 C13 8 10.4 ${6.8 - s} 7.4 ${8.6 - s} Z`);
};
export const BEARDS = {
  moustache: (g, h) => tache(g, h.pale ? dark(h.base, 0.12) : h.base),
  thick: (g, h) => tache(g, h.pale ? dark(h.base, 0.12) : h.base, 1.8),
  handlebar: (g, h) => {
    tache(g, h.base, 1.6);
    g.lineCap = 'round';
    ink(g, h.base, 2.4, 'M-3 12 Q-9 13.4 -9 7 M15 11.4 Q19 11.4 18.4 6');
  },
  stubble(g, h, j) {
    g.globalAlpha *= 0.34;
    fill(g, h.base, `M-13.6 -2 Q-12 12 -3 ${17 + j} Q6 ${22 + j} 12 ${16 + j} Q15.6 11 15.6 4 Q12 7 8 7 Q0 7 -4 10 Q-10 6 -11 -2 Z`);
    g.globalAlpha /= 0.34;
  },
  goatee(g, h, j) {
    tache(g, h.base, 0.6);
    both(g, h.base, `M0 ${17 + j} Q6 ${14.6 + j} 11 ${16.6 + j} Q11 ${24 + j} 6.4 ${27 + j} Q1 ${24 + j} 0 ${17 + j} Z`, h.line, 0.7);
  },
  full(g, h, j) {
    const d = `M-14.4 -9 C-15 6 -10 16 -4 ${21 + j} Q5 ${27 + j} 12 ${21 + j} C16 ${16 + j} 16.4 10 16.2 4 Q13.4 8.4 12.4 8.8 Q6.6 6.4 0.6 9.6 Q-7 8 -9.6 -9 Z`;
    both(g, h.base, d, h.line, 0.9);
    locks(g, h.shine, 0.8, [[-10, 4, -7, 13, -2, 18 + j], [13, 13, 13, 18, 10, 21 + j]]);
    tache(g, blend(h.base, h.line, 0.3), 0.8);
    fill(g, 'rgba(120,40,40,0.2)', `M2 14 Q6 ${15 + j} 10 14 Q6 ${18 + j} 2 14 Z`);
  },
  long(g, h, j) {
    const d = `M-14.4 -9 C-16 10 -12 24 -4 ${36 + j} Q3 ${46 + j} 8 ${41 + j} Q17 ${28 + j} 16.2 4 Q13.4 8.4 12.4 8.8 Q6.6 6.4 0.6 9.6 Q-7 8 -9.6 -9 Z`;
    both(g, h.base, d, h.line, 0.9);
    locks(g, dark(h.base, 0.26), 0.9, [[-10, 8, -9, 20, -1, 33 + j], [-3, 18, 0, 28, 4, 38 + j], [5, 22 + j, 7, 30 + j, 7, 38 + j], [13, 14, 14, 24, 10, 34 + j]]);
    tache(g, h.pale ? dark(h.base, 0.1) : h.base, 1);
  },
};

/* ----------------------------------- Hair --------------------------------- */

const curls = (g, h, list, r) => {
  g.fillStyle = h.line;
  list.forEach(([x, y]) => dot(g, h.line, x, y, r + 0.9));
  list.forEach(([x, y]) => dot(g, h.base, x, y, r));
  const glow = h.pale ? 0.35 : 0.7;
  g.globalAlpha *= glow;
  list.forEach(([x, y]) => dot(g, h.shine, x + r * 0.24, y - r * 0.3, r * 0.42));
  g.globalAlpha /= glow;
};
const SWEEP = 'M-20.6 6 C-24 -14 -18 -31 0 -31 C14 -31.4 20.4 -20 17.4 0 Q16.6 -10 12 -15 Q2 -11 -6 -17 Q-10 -10 -10.6 -4 Q-14 -4 -15 8 Z';

/** Hair in front, for styles this file adds. k: { h, mass, sideburn, meta } */
export const FRONT_HAIR = {
  none() {},
  bald(g) {
    fill(g, 'rgba(255,255,255,0.34)', 'M-3 -21.6 Q4 -24 9 -20 Q4 -21 -2 -18.6 Z');
  },
  balding(g, { h }) {
    both(g, h.base, 'M-16 -14 Q-21.6 -8 -18.6 3 Q-16.6 6 -14.4 4.6 Q-15 -2 -11 -4 Q-10.4 -10 -12.4 -14 Z', h.line, 0.9);
    locks(g, h.base, 1.5, [[-12, -18, 0, -26, 12, -19], [-13, -16, 0, -23, 13, -17]]);
    fill(g, 'rgba(255,255,255,0.3)', 'M0 -21.6 Q6 -23.4 10 -20 Q6 -21 1 -19 Z');
  },
  curly(g, { h }) {
    curls(g, h, [[-17, -8], [-19, -15], [-15, -22], [-9, -27], [-1, -29.4], [7, -28.6], [13.6, -24], [17, -16.4], [-10, -17], [-3, -20], [4, -20.4], [11, -18], [-14, -13], [16.4, -10]], 5.4);
  },
  buzz(g, { h, mass }) {
    mass((c) => {
      c.moveTo(-17, -4);
      c.bezierCurveTo(-20, -18, -14, -27.4, 0, -27.6);
      c.bezierCurveTo(12, -28, 18, -20, 16.2, -9);
      c.quadraticCurveTo(14, -15, 9, -16.4);
      c.quadraticCurveTo(-2, -18, -9, -13);
      c.quadraticCurveTo(-11, -8, -11.4, -3);
    }, (c) => c.ellipse(2, -23.6, 9, 1.8, 0, 0, TAU));
  },
  flat(g, { h, mass, sideburn }) {
    sideburn(4);
    mass((c) => {
      c.moveTo(-17.6, -6);
      c.lineTo(-19, -28);
      c.quadraticCurveTo(-18, -34, -11, -34.6);
      c.lineTo(13, -35.4);
      c.quadraticCurveTo(19, -34, 18.4, -27);
      c.lineTo(16.4, -9);
      c.lineTo(13.4, -15.6);
      c.lineTo(-8.4, -14.6);
      c.lineTo(-10.6, -6);
    }, (c) => c.rect(-12, -31, 26, 3));
    locks(g, h.line, 0.8, [[-8, -16, -8, -24, -7, -31], [0, -16, 0, -24, 1, -31], [8, -16, 8, -24, 9, -31]]);
  },
  mohawk(g, { h }) {
    fill(g, blend(h.base, '#c98a68', 0.45), 'M-17 -5 Q-20 -21 -8 -25.4 L12 -25 Q18 -18 16 -9 Q13 -15 6 -16.6 Q-5 -17 -9 -12 L-11 -4 Z');
    both(g, h.base, 'M-14 -16 L-21 -27 L-12 -26 L-14 -37 L-5 -30 L-3 -41 L4 -31.6 L10 -40 L12 -29.6 L20 -33 L14 -20 Q2 -25 -14 -16 Z', h.line);
  },
  'long-male'(g, { h, mass }) {
    mass((c) => {
      c.moveTo(-20, 16);
      c.bezierCurveTo(-25, -14, -18, -30.6, -1, -30.6);
      c.bezierCurveTo(14, -31, 20.4, -20, 17.6, 9);
      c.quadraticCurveTo(16.4, -6, 13, -13.4);
      c.quadraticCurveTo(8, -18, 4, -20);
      c.quadraticCurveTo(-6, -15, -10.6, -4);
      c.quadraticCurveTo(-13, 4, -12.6, 16);
    }, (c) => { c.moveTo(-17, -10); c.quadraticCurveTo(-10, -26, 3, -26); c.quadraticCurveTo(-8, -20, -14, -4); });
    locks(g, h.line, 0.9, [[4, -20, -10, -18, -15, 2]]);
  },
  bob(g, { h, mass }) {
    mass((c) => {
      c.moveTo(-20, 14);
      c.bezierCurveTo(-25.6, -10, -20, -31, 0, -31);
      c.bezierCurveTo(15, -31, 21.4, -20, 19, 8);
      c.quadraticCurveTo(17.4, 10, 15.6, 7);
      c.quadraticCurveTo(16.8, -6, 14.6, -12);
      c.quadraticCurveTo(4, -9.4, -7, -12.4);
      c.quadraticCurveTo(-11, -6, -10.6, 12);
      c.quadraticCurveTo(-14, 18, -20, 14);
    }, (c) => { c.moveTo(-14, -20); c.quadraticCurveTo(2, -27, 15, -19); c.quadraticCurveTo(2, -22, -14, -15); });
    locks(g, h.line, 0.8, [[-2, -13, -1, -17, 1, -20], [6, -12, 7, -16, 8, -19], [-14, -8, -16.6, 2, -16, 12]]);
  },
  'curly-long'(g, { h }) {
    curls(g, h, [[-20, 12], [-21, 4], [-20.6, -5], [-20, -14], [-15.6, -22], [-9, -27.4], [-1, -29.6], [7, -28.6], [13.6, -23.6], [17.6, -16], [18.4, -8], [18, 0], [-13, -14], [-7, -19], [0, -21.6], [8, -20], [13.6, -15], [-15.6, -4]], 5.2);
  },
  'double-braid'(g, k) { FRONT_HAIR.wavy(g, k); },
  wavy(g, { h, mass }) {
    mass((c) => { const p = new Path2D(SWEEP); void p; c.moveTo(-20.6, 6); c.bezierCurveTo(-24, -14, -18, -31, 0, -31); c.bezierCurveTo(14, -31.4, 20.4, -20, 17.4, 0); c.quadraticCurveTo(16.6, -10, 12, -15); c.quadraticCurveTo(2, -11, -6, -17); c.quadraticCurveTo(-10, -10, -10.6, -4); c.quadraticCurveTo(-14, -4, -15, 8); },
      (c) => { c.moveTo(-15, -18); c.quadraticCurveTo(0, -29, 14, -20); c.quadraticCurveTo(0, -24, -14, -11); });
    locks(g, h.line, 0.8, [[-6, -17, 2, -20, 12, -15]]);
  },
  quiff(g, { h, mass, sideburn }) {
    sideburn(5);
    mass((c) => {
      c.moveTo(-17.6, -4);
      c.bezierCurveTo(-21, -19, -15, -29, -2, -30);
      c.bezierCurveTo(5, -37, 18, -37, 20.6, -26);
      c.quadraticCurveTo(21, -19, 16.4, -11);
      c.quadraticCurveTo(13, -18, 6, -18.4);
      c.quadraticCurveTo(-5, -18, -9.4, -12);
      c.quadraticCurveTo(-11, -8, -11.4, -3);
    }, (c) => { c.moveTo(-8, -25); c.quadraticCurveTo(6, -35, 18, -28); c.quadraticCurveTo(8, -32, 0, -22); });
    locks(g, h.line, 0.9, [[-3, -20, 4, -28, 17, -31], [3, -19, 10, -25, 19, -27]]);
  },
  pixie(g, { h, mass }) {
    mass((c) => {
      c.moveTo(-19, 7);
      c.bezierCurveTo(-24, -12, -18, -31, 0, -31.4);
      c.bezierCurveTo(14, -32, 20.6, -22, 17.8, -3);
      c.quadraticCurveTo(17, -9, 14.4, -13);
      c.lineTo(8, -7.4);
      c.lineTo(6, -12.6);
      c.lineTo(-1, -6.6);
      c.lineTo(-3, -12.4);
      c.lineTo(-10, -5);
      c.quadraticCurveTo(-13, 2, -13.6, 10);
    }, (c) => { c.moveTo(-15, -18); c.quadraticCurveTo(0, -30, 15, -20); c.quadraticCurveTo(0, -24, -14, -11); });
    locks(g, h.line, 0.8, [[-10, -6, -6, -16, 2, -22], [-1, -7.4, 3, -15, 8, -20]]);
  },
  afro(g, { h }) {
    curls(g, h, [[-22, 2], [-26, -7], [-26, -17], [-22, -27], [-14, -35], [-4, -39.6], [7, -39.4], [16, -35], [22.6, -27], [24, -17], [21, -8], [-17, -12], [-15, -22], [-7, -29], [3, -31.6], [12, -28], [17, -19.4], [-9, -18], [0, -21.6], [9, -20]], 6.4);
  },
  spiky(g, { h, sideburn }) {
    sideburn(4);
    both(g, h.base, 'M-17.6 -4 Q-20 -12 -19 -19 L-27 -24 L-17 -26 L-19 -37 L-9 -31 L-5 -42 L1 -33 L9 -42 L11 -32 L21 -37 L18 -26 L26 -23 L18 -16 L16.6 -9 Q13 -16 7 -14 L5 -18 L0 -13 L-3 -17 L-8 -11 Q-11 -8 -11.4 -3 Z', h.line);
    locks(g, h.shine, 1.3, [[-14, -20, -12, -27, -15, -32], [-5, -22, -3, -30, -4, -37], [5, -22, 7, -30, 8, -37], [13, -20, 15, -27, 18, -32]]);
  },
  'top-knot'(g, { h, mass, sideburn }) {
    sideburn(5);
    both(g, h.base, 'M-8 -28 Q-12 -42 -1 -43 Q10 -42 6 -29 Z', h.line); locks(g, h.shine, 1.1, [[-5, -31, -6, -38, 0, -40]]);
    mass((c) => {
      c.moveTo(-17.4, -3);
      c.bezierCurveTo(-21, -18, -14, -29, 0, -29.4);
      c.bezierCurveTo(13, -29.6, 18.6, -21, 16.4, -9);
      c.quadraticCurveTo(8, -19, 0, -19);
      c.quadraticCurveTo(-8, -17, -11.4, -3);
    }, (c) => c.ellipse(2, -24, 9, 1.8, 0, 0, TAU));
    ink(g, '#d9264a', 2.2, 'M-7 -29 Q-1 -32 5 -29.6');
  },
  'twin-buns'(g, { h, mass }) {
    [[-15, -30], [13, -32]].forEach(([x, y]) => { dot(g, h.line, x, y, 8.8); dot(g, h.base, x, y, 7.9); ink(g, h.shine, 1.2, `M${x - 4} ${y - 1} q3 -5 8 -3 M${x - 3} ${y + 3} q4 -4 7 -2`); });
    mass((c) => {
      c.moveTo(-18.6, 5);
      c.bezierCurveTo(-23, -14, -17, -30.4, 0, -30.6);
      c.bezierCurveTo(14, -31, 20, -21, 17.4, -1);
      c.quadraticCurveTo(16.8, -8, 14.6, -11.6);
      c.quadraticCurveTo(4, -9, -7, -12);
      c.quadraticCurveTo(-11, -7, -12, 6);
    }, (c) => { c.moveTo(-14, -20); c.quadraticCurveTo(2, -27, 15, -19); c.quadraticCurveTo(2, -22, -14, -15); });
  },
  straight(g, { h, mass }) {
    mass((c) => {
      c.moveTo(-21, 30);
      c.bezierCurveTo(-25, -10, -20, -31, 0, -31);
      c.bezierCurveTo(15, -31, 21, -20, 18.6, 4);
      c.quadraticCurveTo(17.4, -6, 14.6, -11);
      c.quadraticCurveTo(4, -8.4, -7, -11.4);
      c.quadraticCurveTo(-11.6, -4, -11, 30);
    }, (c) => { c.moveTo(-14, -20); c.quadraticCurveTo(2, -27, 15, -19); c.quadraticCurveTo(2, -22, -14, -15); });
    locks(g, h.line, 0.8, [[-2, -12, -1, -16, 1, -20], [6, -11, 7, -15, 8, -19], [-15, -8, -17.6, 8, -17, 28]]);
  },
};

const plait = (g, h, x0, y0, n, sway, band) => {
  for (let i = n - 1; i >= 0; i--) {
    const u = i / n;
    const [x, y] = [x0 + sin(u * 2.2) * 5 + sway * u * 1.6, y0 + i * 6.4];
    const r = 5 - u * 1.8;
    dot(g, h.line, x, y, r + 0.9, r * 0.86 + 0.9);
    dot(g, i % 2 ? h.base : blend(h.base, h.shine, 0.22), x, y, r, r * 0.86, 0.5 * (i % 2 ? 1 : -1));
  }
  const [x, y] = [x0 + sin(2.2) * 5 + sway * 1.6, y0 + n * 6.4 - 2];
  dot(g, band, x, y, 3, 2);
  both(g, h.base, `M${x - 2} ${y + 1} Q${x - 4} ${y + 8} ${x} ${y + 10} Q${x + 4} ${y + 7} ${x + 2} ${y + 1} Z`, h.line, 0.8);
};
/** Hair behind, drawn over the back of the skull. Return true to leave the skull bare. */
export const BACK_HAIR = {
  none: () => true,
  bald: () => true,
  balding: () => true,
  bob: () => {},
  braid: (g, h, colors, sway) => plait(g, h, -18, 6, 7, sway, colors.accent || '#d9264a'),
  ponytail(g, h, colors, sway) {
    both(g, h.base, `M-15 -16 C-30 -22 -36 -6 ${-32 + sway} 10 Q${-30 + sway * 1.4} 22 ${-34 + sway * 1.6} 30 Q${-22 + sway} 26 ${-22 + sway * 0.6} 8 Q-22 -4 -14 -8 Z`, h.line);
    locks(g, h.shine, 1.2, [[-20, -14, -31, -8, -28 + sway, 14]]);
    dot(g, dark(colors.accent || '#d9264a', 0.4), -17, -12.6, 4, 4.4); dot(g, colors.accent || '#d9264a', -17, -12.6, 3, 3.4);
  },
  'long-male': (g, h, colors, sway) => both(g, h.deep, `M-10 -22 C-24 -20 -25 0 ${-24 + sway * 0.4} 24 Q${-18 + sway * 0.6} 30 -8 26 L0 0 Z`, h.line),
  'curly-long': (g, h) => { [[-23, 18], [-18, 24], [-11, 26], [-24, 8], [-16, 14]].forEach(([x, y]) => dot(g, h.line, x, y, 7)); [[-23, 18], [-18, 24], [-11, 26], [-24, 8], [-16, 14]].forEach(([x, y]) => dot(g, h.deep, x, y, 6.1)); },
  wavy: (g, h, colors, sway) => both(g, h.deep, `M-10 -22 C-25 -20 -26 0 ${-23 + sway * 0.4} 10 Q-29 20 ${-24 + sway} 28 Q-28 36 ${-20 + sway} 40 Q-12 38 -9 28 L-2 0 Z`, h.line),
  pixie: () => {},
  afro: (g, h) => { [[-20, 10], [-25, 0]].forEach(([x, y]) => { dot(g, h.line, x, y, 8); dot(g, h.deep, x, y, 7.2); }); },
  'twin-buns': () => {},
  'top-knot': () => {},
  straight: (g, h, colors, sway) => both(g, h.deep, `M-10 -22 C-25 -20 -25 4 ${-26 + sway * 0.5} 46 Q${-16 + sway * 0.6} 50 -8 42 L0 0 Z`, h.line),
  'double-braid': (g, h, colors, sway) => { plait(g, h, -18, 6, 6, sway, colors.accent || '#d9264a'); plait(g, h, -10, 12, 5, sway * 0.8, colors.accent || '#d9264a'); },
};
export const SWAYING = new Set(['braid', 'ponytail', 'long-male', 'wavy', 'straight', 'double-braid']);

/* ----------------------------------- Hats --------------------------------- */

const brim = (g, c, d) => both(g, c, d);
const band = (g, c, d, w = 2) => ink(g, c, w, d);

/** k: { c: main colour, c2: accent, h: hair tones, light, dark } */
export const HATS = {
  hijab(g, { c, c2 }) {
    const outer = 'M3 -29.4 C-14 -31 -22.6 -20 -21.4 -2 C-21 12 -23 22 -19 33 Q-4 42 10 37 Q21 33 20 22 Q17.6 14 18.6 2 C20 -16 16 -28 3 -29.4 Z';
    const hole = 'M4 -19.6 C-7 -20 -12.6 -11 -12 0 C-11.6 10 -5 20.6 5 21 C13 20.6 17 11 16.6 0 C16.8 -11 13 -19.6 4 -19.6 Z';
    const p = new Path2D(outer);
    p.addPath(new Path2D(hole));
    g.fillStyle = c; g.fill(p, 'evenodd');
    ink(g, lineOf(c), 1, outer); ink(g, lineOf(c), 0.9, hole);
    band(g, dark(c, 0.3), 'M-13 -14 Q-19 0 -15 14 Q-8 26 8 27 M-15 -18 Q-22 2 -18 20 Q-8 33 12 32', 1);
    band(g, light(c, 0.3), 'M-8 -24 Q2 -29 11 -23', 1.6);
    dot(g, c2, -13.4, 11, 1.8);
  },
  niqab(g, k) {
    HATS.hijab(g, k);
    both(g, dark(k.c, 0.06), 'M-12 2 Q4 -2 16.8 1.6 Q18 14 14 30 Q2 38 -10 30 Q-14 14 -12 2 Z');
    band(g, dark(k.c, 0.3), 'M-7 8 Q3 6 13 8 M-8 18 Q3 16 13 18', 0.9);
  },
  ghomta(g, { c, c2 }) {
    const d = 'M10 -30.4 C-10 -35 -25 -24 -24.6 -4 C-24 12 -28 24 -27 37 Q-16 42 -7 36 C-12 24 -14 10 -13.6 0 C-13 -14 -5 -21 10 -30.4 Z';
    both(g, c, d);
    inside(g, d, () => { band(g, c2, 'M10 -30.4 C-5 -21 -13 -14 -13.6 0 C-14 10 -12 24 -7 36', 6); [[-19, -14], [-20, 2], [-21, 18], [-10, -26]].forEach(([x, y]) => dot(g, c2, x, y, 1.4)); });
    band(g, dark(c, 0.3), 'M-3 -29 Q-20 -20 -19 6 Q-19 22 -20 36', 1);
  },
  topi(g, { c }) {
    const d = 'M-18.4 -9 C-20.6 -23 -15 -31 -1 -31.2 C13 -31.4 18.6 -24.6 17.2 -12 Q1 -18 -18.4 -9 Z';
    both(g, c, d);
    inside(g, d, () => { for (let i = 0; i < 9; i++) dot(g, dark(c, 0.2), -15 + i * 4, -15 - sin((i / 8) * PI) * 5, 1.1); band(g, dark(c, 0.2), 'M-20 -19 Q0 -27 19 -20', 1); });
  },
  'nehru-cap'(g, { c }) {
    both(g, c, 'M-19 -10 Q-16 -30 -8 -34 Q6 -39 17 -31 Q19.6 -22 17.4 -12.6 Q0 -18 -19 -10 Z');
    band(g, light(c, 0.3), 'M-9 -32 Q4 -26 17 -30', 1);
  },
  pagri(g, { c, c2 }) {
    const d = 'M-19.6 -8 C-28 -18 -22 -35 -6 -37 C10 -41 24 -31 20.4 -14 Q18 -10 14 -12 Q0 -19 -19.6 -8 Z';
    both(g, c, d);
    inside(g, d, () => ['M-22 -14 Q-4 -34 20 -30', 'M-24 -20 Q-10 -38 8 -40', 'M-20 -10 Q0 -26 22 -22', 'M-8 -14 Q8 -24 22 -16'].forEach((s) => { band(g, dark(c, 0.36), s, 1.1); band(g, light(c, 0.24), s.replace(/-(\d+) Q/, (m, n) => `-${+n + 2} Q`), 1); }));
    both(g, c2, 'M9 -27 l3.4 4.4 l-3.4 4.4 l-3.4 -4.4 Z');
  },
  'royal-pagri'(g, k) {
    HATS.pagri(g, k);
    both(g, '#fff3c4', 'M9 -28 Q3 -44 14 -54 Q15 -42 11 -28 Z', '#b98a2a');
    dot(g, '#c8234a', 9, -23, 2.6); dot(g, '#ff8a9c', 9.6, -23.8, 0.9);
  },
  crown(g, { c2 }) {
    const d = 'M-18.6 -17 L-22 -37 L-12 -28 L-6 -42 L2 -29 L10 -42 L14 -28 L22 -36 L18 -17 Q0 -24 -18.6 -17 Z';
    both(g, '#f6c544', d, '#8d5d12', 1.3);
    band(g, '#fff0ae', 'M-18 -20.6 Q0 -28 17.6 -20.6', 2);
    [[-10, -23], [1, -25.4], [11, -23.4]].forEach(([x, y], i) => { dot(g, '#7a1430', x, y, 2.8); dot(g, [c2, '#2f9f6a', '#3b82f6'][i], x, y, 2); });
    [[-22, -37], [-6, -42], [10, -42], [22, -36]].forEach(([x, y]) => dot(g, '#fff3c4', x, y, 2));
  },
  tiara(g, { c2 }) {
    both(g, '#ffe08a', 'M-13 -23 Q-8 -31 -3 -29 Q1 -40 6 -30 Q12 -31 15 -22 Q2 -30 -13 -23 Z', '#a8741a');
    dot(g, c2, 2, -31, 2.2); dot(g, '#fff', 2.6, -31.8, 0.7);
  },
  tikli(g, { c2 }) {
    band(g, '#f0bd3a', 'M4 -22 L7 -13', 1.6); band(g, '#f0bd3a', 'M4 -21 Q-10 -18 -16 -6', 1.4);
    dot(g, '#a96f10', 7.4, -11.4, 3.4); dot(g, '#ffd35a', 7.4, -11.4, 2.6); dot(g, c2, 7.4, -11.4, 1.3);
  },
  helmet(g, { c }) {
    const d = 'M-20 -12 C-21 -30 -10 -36.4 1 -36.4 C13 -36.4 20.4 -28 19 -14 Q0 -21 -20 -12 Z';
    both(g, c, d);
    both(g, light(c, 0.2), 'M-3 -36.6 Q2 -39.6 6 -36.6 Q9 -26 8 -17.4 Q3 -18 -1 -17.4 Q-3 -26 -3 -36.6 Z', dark(c, 0.5), 0.8);
    brim(g, dark(c, 0.06), 'M-22 -10.4 Q0 -20.4 20 -14.6 Q26 -12 27 -8.4 Q12 -14 -6 -12 Q-16 -10.6 -22 -7.6 Z');
    fill(g, 'rgba(255,255,255,0.4)', 'M-14 -22 Q-11 -31 -5 -33 Q-10 -26 -11 -18 Z');
  },
  'fire-helmet'(g, { c, c2 }) {
    both(g, c, 'M-19 -13 C-20 -32 -8 -38 1 -38 C13 -38 20 -30 18.6 -15 Q0 -22 -19 -13 Z');
    both(g, c2, 'M2 -34 L12 -31 L12 -20 Q7 -16 2 -21 Z', dark(c2, 0.6)); star(g, 7, -26, 3, '#c8234a');
    brim(g, dark(c, 0.12), 'M-31 -2 Q-24 -13 -6 -16 Q12 -20 24 -11 Q14 -14 -2 -11 Q-20 -8 -31 -2 Z');
    band(g, '#f2f5f8', 'M-19 -17 Q0 -26 18.6 -19', 2);
  },
  'army-cap'(g, { c }) {
    const d = 'M-19 -12 L-19.6 -29 Q0 -37 18 -29 L17.6 -14 Q0 -21 -19 -12 Z';
    both(g, c, d);
    inside(g, d, () => [['#8a8a56', -10, -26], ['#3b3a26', 2, -22], ['#8a8a56', 13, -26], ['#3b3a26', -15, -17]].forEach(([k, x, y]) => dot(g, k, x, y, 5, 3)));
    brim(g, dark(c, 0.2), 'M-2 -17 Q14 -20 26 -9 Q12 -14 -2 -12.6 Z'); star(g, 8, -26, 3, '#ffd35a');
  },
  beret(g, { c }) {
    both(g, c, 'M-19 -12 C-32 -20 -26 -34 -8 -35 C8 -38 20 -30 18.6 -17 Q2 -23 -19 -12 Z');
    band(g, dark(c, 0.5), 'M-19 -12.6 Q2 -23.4 18.4 -16.4', 3); star(g, 10, -24, 3.4, '#ffd35a');
  },
  cap(g, { c, c2 }) {
    both(g, c, 'M-18.8 -11 C-21 -28 -9 -34 1 -34 C13 -34 19.4 -26 18 -14 Q0 -20.4 -18.8 -11 Z');
    band(g, dark(c, 0.3), 'M1 -34 Q-6 -26 -7 -16 M1 -34 Q11 -27 12 -17', 0.9);
    brim(g, c2, 'M3 -18 Q18 -21.4 33 -11.4 Q34 -8 30 -8.4 Q16 -14 4 -12.6 Z'); dot(g, c2, 1, -34, 2, 1.4);
  },
  'pilot-cap'(g, { c }) {
    both(g, c, 'M-18.4 -13 C-26 -20 -24 -28 -18 -30 C-6 -37 14 -37 23 -30 C24.6 -24 20 -18 17 -14 Q0 -20 -18.4 -13 Z');
    fill(g, '#15121c', 'M-18.8 -17 Q1 -22 17.4 -17.8 L17 -11.8 Q1 -16.4 -18.4 -10.6 Z');
    band(g, '#e6b93c', 'M-18 -14 Q1 -19 17 -15', 1.8);
    fill(g, '#15121c', 'M-2.6 -13.4 Q12 -16 24 -6.6 Q12 -11 -0.6 -9.8 Z');
    both(g, '#ffd35a', 'M-2 -26 q5 -3.4 8 0 q3 -3.4 8 0 q-4 4 -8 4 q-4 0 -8 -4 Z', '#a8741a', 0.7);
  },
  chef(g) {
    both(g, '#fdfcf8', 'M-17 -17 C-30 -26 -24 -42 -12 -41 C-8 -51 10 -52 13 -42 C25 -42 28 -28 17 -19 Z', '#a9a4a0');
    both(g, '#f1eee8', 'M-18 -11.6 L-17.4 -21 Q0 -27 17.4 -21 L17.4 -13 Q0 -19.4 -18 -11.6 Z', '#a9a4a0');
    band(g, '#cfc9c2', 'M-9 -24 Q-11 -32 -9 -38 M1 -25.6 V-40 M10 -24 Q12 -32 10 -38', 1.2);
  },
  mathal(g) {
    const d = 'M-35 -6 Q-20 -30 1 -40 Q20 -31 35 -8 Q18 -17 0 -16.6 Q-18 -16 -35 -6 Z';
    both(g, '#dcb35e', d, '#7a5420', 1.2);
    inside(g, d, () => { for (let i = -6; i <= 6; i++) band(g, 'rgba(110,70,20,0.5)', `M1 -40 L${i * 6} -4`, 0.9); band(g, 'rgba(255,240,190,0.7)', 'M-24 -14 Q1 -27 25 -15 M-14 -25 Q1 -32 16 -25', 1.2); });
  },
  gamcha(g, { c2 }) {
    const d = 'M-19 -9 C-24 -22 -16 -33 -1 -33 C14 -34 21 -25 18 -13 Q0 -20 -19 -9 Z';
    both(g, c2, d);
    inside(g, d, () => { for (let i = 0; i < 7; i++) band(g, 'rgba(255,255,255,0.7)', `M${-22 + i * 7} -8 L${-14 + i * 7} -36`, 0.9); band(g, 'rgba(255,255,255,0.7)', 'M-22 -14 Q0 -26 20 -18 M-20 -22 Q0 -34 18 -26', 0.9); });
    both(g, c2, 'M-17 -10 Q-29 -10 -31 2 Q-24 3 -20 -3 Q-24 6 -20 11 Q-14 3 -14 -7 Z');
  },
  'top-hat'(g, { c, c2 }) {
    both(g, c, 'M-14 -17 L-16 -52 Q1 -58 17 -52 L14.6 -18 Q0 -23 -14 -17 Z');
    band(g, c2, 'M-14.6 -23 Q0 -29 14.8 -24', 5);
    brim(g, c, 'M-27 -12 Q-14 -24 1 -23 Q18 -23.4 27 -13 Q14 -18 0 -17.4 Q-14 -17 -27 -12 Z');
    fill(g, 'rgba(255,255,255,0.2)', 'M9 -51 L13 -52 L11.6 -28 L8.6 -28 Z');
  },
  bowler(g, { c, c2 }) {
    both(g, c, 'M-16 -16 C-18 -34 -8 -39 1 -39 C12 -39 18 -32 16.4 -17 Q0 -22 -16 -16 Z');
    band(g, c2, 'M-16 -20 Q0 -27 16.4 -21', 3.4);
    brim(g, c, 'M-27 -12 Q-14 -23 1 -22 Q18 -22.4 27 -13 Q14 -17.4 0 -16.6 Q-14 -16.4 -27 -12 Z');
  },
  'nurse-cap'(g, { c2 }) {
    both(g, '#ffffff', 'M-13 -22 L-16 -35 Q1 -41 17 -34 L14 -23 Q1 -29 -13 -22 Z', '#9aa6b8');
    fill(g, c2, 'M-0.4 -36 h3 v2.6 h2.6 v3 h-2.6 v2.6 h-3 v-2.6 h-2.6 v-3 h2.6 Z');
  },
  'wool-cap'(g, { c, c2 }) {
    both(g, c, 'M-19 -12 C-22 -29 -10 -36 1 -36 C13 -36 20 -28 18 -15 Z');
    both(g, c2, 'M-20.6 -8 L-20 -18 Q0 -26 19 -19 L18.4 -11 Q0 -18 -20.6 -8 Z');
    dot(g, lineOf(c2), 1, -39, 6); dot(g, c2, 1, -39, 5);
    for (let i = 0; i < 9; i++) band(g, dark(c2, 0.3), `M${-17 + i * 4.2} ${-10 - sin((i / 8) * PI) * 4} v-6`, 0.9);
  },
  headband(g, { c2 }) {
    both(g, c2, 'M-18.6 -13 Q0 -24 17.4 -17 L17 -11.6 Q0 -18 -18 -7.6 Z');
    both(g, c2, 'M-18 -11 L-29 -8 L-26 -2 L-18 -7 L-25 6 L-19 6 L-15 -6 Z');
  },
  mitre(g, { c, c2 }) { // magician's or fairy's pointed hat
    both(g, c, 'M-17 -17 Q-10 -42 6 -62 Q8 -40 17 -18 Q0 -25 -17 -17 Z');
    [[0, -34, 2.6], [6, -46, 2], [-7, -27, 2], [9, -28, 2]].forEach(([x, y, r]) => star(g, x, y, r, c2));
    brim(g, dark(c, 0.1), 'M-29 -10 Q-14 -24 1 -22.6 Q19 -23 29 -11 Q14 -17 0 -16.6 Q-14 -16 -29 -10 Z');
  },
  horns(g, { c2 }) {
    both(g, c2, 'M-11 -25 Q-22 -31 -20 -44 Q-10 -38 -4 -28 Z'); both(g, c2, 'M10 -27 Q20 -33 19 -45 Q9 -40 5 -29 Z');
  },
  flowers(g, { c2 }) {
    [[-17, -13], [-14, -20], [-8.4, -25], [-1.6, -27.6], [5.6, -27.4], [12, -23.6], [16, -17.4]].forEach(([x, y], i) => flower(g, x, y, 2.2, i % 2 ? '#fff8ec' : c2, '#f2b63c'));
  },
  feelers(g, { c2 }) {
    [[-7, -24, -14, -36, -16, -44], [9, -25, 16, -36, 19, -43]].forEach(([a, b, x, y, e, f]) => { band(g, '#3f7a44', `M${a} ${b} Q${x} ${y} ${e} ${f}`, 3.4); band(g, '#8fe08a', `M${a} ${b} Q${x} ${y} ${e} ${f}`, 2); dot(g, dark(c2, 0.5), e, f, 4.6); dot(g, c2, e, f, 3.7); dot(g, '#ffffff', e + 1.2, f - 1.3, 1.1); });
  },
  'cowboy-hat'(g, { c, c2 }) {
    both(g, c, 'M-15 -17 Q-18 -38 -9 -42 Q0 -37 9 -43 Q18 -39 15.4 -18 Q0 -24 -15 -17 Z');
    band(g, dark(c, 0.4), 'M0 -38 Q-2 -33 0 -28', 1.2); band(g, c2, 'M-15 -20.6 Q0 -28 15.6 -21.6', 3.4);
    brim(g, light(c, 0.06), 'M-34 -19 Q-28 -10 -16 -13 Q0 -20 16 -14 Q28 -11 35 -21 Q34 -7 20 -8 Q0 -14 -18 -6 Q-32 -7 -34 -19 Z');
  },
  'pirate-hat'(g, { c }) {
    both(g, c, 'M-28 -12 Q-24 -36 0 -42 Q24 -37 29 -14 Q0 -24 -28 -12 Z'); band(g, '#f2c14e', 'M-26 -15 Q-21 -33 0 -38.6 Q21 -34 26.4 -17', 1.8);
    dot(g, '#f8f4ea', 3, -29, 4.6, 4.2); fill(g, '#f8f4ea', 'M0.4 -27 h5.2 v4 h-5.2 Z'); dot(g, c, 1.4, -29.4, 1.3); dot(g, c, 4.8, -29.4, 1.3); ink(g, '#f8f4ea', 1.6, 'M-4 -21 L10 -25 M-4 -25.4 L10 -20.6');
  },
  graduate(g, { c, c2 }) {
    both(g, c, 'M-17.6 -10 L-17 -26 Q0 -31 16.6 -26 L16.8 -13 Q0 -19 -17.6 -10 Z'); both(g, light(c, 0.1), 'M-30 -29 L0 -40 L30 -30 L2 -20 Z');
    band(g, c2, 'M0 -30 Q-16 -28 -23 -24 L-24 -10', 1.6); both(g, c2, 'M-26 -11 h4 l1.4 8 h-6.8 Z', dark(c2, 0.5), 0.8); dot(g, c2, 0, -30, 2, 1.4);
  },
  'space-helmet'(g, { c2 }) {
    const d = 'M0 -40 C26 -40 32 -18 30 2 C28 22 16 28 0 28 C-18 28 -29 20 -30 0 C-31 -20 -24 -40 0 -40 Z';
    fill(g, 'rgba(176,222,255,0.24)', d); ink(g, '#dfe7f0', 4.4, d); ink(g, '#6a7690', 1, d);
    ink(g, 'rgba(255,255,255,0.85)', 3, 'M-22 -14 Q-20 -28 -8 -33 M14 21 Q23 15 25 5'); dot(g, c2, -30, 2, 4.4, 6.4); dot(g, dark(c2, 0.4), -30, 2, 2, 3.4);
  },
  'knight-helm'(g, { c2 }) {
    both(g, c2, 'M-4 -35 Q-18 -56 -32 -44 Q-24 -42 -25 -32 Q-16 -36 -10 -30 Z'); const d = 'M-20 12 C-25 -18 -16 -37 1 -37 C15 -37 21 -24 19 -10 L10 -12 Q0 -14 -7 -10 L-9 14 Z';
    both(g, '#b6c2d2', d, '#4a566a', 1.2); fill(g, 'rgba(255,255,255,0.5)', 'M4 -34 Q14 -31 15 -16 L11 -16 Q10 -28 2 -32 Z');
    band(g, '#6a788e', 'M-19 -12 Q0 -22 19 -14', 1.3); both(g, '#d9e1ea', 'M-11 -14 Q4 -22 20 -14 L19 -8.6 Q4 -14 -10 -8.4 Z', '#4a566a', 1); [[-15, -4], [-15, 5], [-3, -13]].forEach(([x, y]) => dot(g, '#f2f6fa', x, y, 1.2));
  },
  'ninja-hood'(g, { c, c2 }) {
    const outer = 'M3 -31 C-15 -32 -23 -19 -21.6 0 C-20 16 -12 25 4 25 C15 24 19.6 14 19 0 C20 -18 15 -30.6 3 -31 Z'; const hole = 'M-11 -8 Q4 -12 18.6 -8 L18 4.4 Q4 2 -10.6 4.6 Z';
    const p = new Path2D(outer); p.addPath(new Path2D(hole)); g.fillStyle = c; g.fill(p, 'evenodd'); ink(g, lineOf(c), 1, outer); ink(g, lineOf(c), 0.9, hole);
    both(g, c2, 'M-20 -18 Q0 -26 18.6 -19 L18.4 -12 Q0 -18 -20.8 -11 Z'); both(g, c2, 'M-19 -16 L-32 -20 L-29 -12 L-20 -12 L-31 -3 L-24 -2 L-18 -11 Z'); both(g, '#c9d2de', 'M3 -21.6 h11 v5.6 h-11 Z', '#5d6a7c', 0.8);
  },
  'party-hat'(g, { c, c2 }) {
    both(g, c, 'M-11 -24 L4 -58 L15 -25 Q2 -30 -11 -24 Z'); inside(g, 'M-11 -24 L4 -58 L15 -25 Q2 -30 -11 -24 Z', () => [[-4, -30], [5, -34], [1, -43], [9, -28], [5, -50]].forEach(([x, y], i) => dot(g, i % 2 ? '#ffffff' : c2, x, y, 2.3)));
    for (let i = 0; i < 7; i++) dot(g, c2, 4 + cos(i * 0.9) * 3.4, -58 + sin(i * 0.9) * 3.4, 2.3);
  },
  'straw-hat'(g, { c2 }) {
    both(g, '#e8c678', 'M-16 -15 C-18 -33 -8 -37 1 -37 C12 -37 18 -31 16 -16 Q0 -22 -16 -15 Z', '#8a6226'); band(g, c2, 'M-16 -18.6 Q0 -26 16.2 -19.4', 4.4);
    brim(g, '#f0d48c', 'M-33 -8 Q-16 -22 1 -21.4 Q20 -22 33 -9 Q18 -14.4 0 -14 Q-18 -13.6 -33 -8 Z'); band(g, 'rgba(140,96,30,0.5)', 'M-27 -11 Q-12 -19 1 -18.6 Q16 -19 27 -11.6 M-13 -28 Q1 -34 14 -28', 0.9);
  },
  antenna(g, { c, c2 }) {
    both(g, c, 'M-19.6 -6 C-21 -26 -13 -32 0 -32.4 C13 -32.6 19.6 -26 18 -10 Q0 -17 -19.6 -6 Z'); band(g, 'rgba(255,255,255,0.6)', 'M-12 -23 Q-4 -29 6 -28', 2); band(g, dark(c, 0.45), 'M-19 -12 Q0 -22 18 -14', 1.2);
    band(g, '#7a8698', 'M0 -32 V-46', 2.4); dot(g, dark(c2, 0.4), 0, -48, 4.8); dot(g, c2, 0, -48, 3.9); dot(g, '#ffffff', 1.3, -49.4, 1.2); both(g, c2, 'M-23 -8 h6 v11 h-6 Z');
  },
  'cat-ears'(g, { c, c2 }) {
    [[-13, -25, -19, -44, -3, -31], [6, -31, 18, -45, 17, -25]].forEach(([a, b, x, y, e, f]) => { both(g, c, `M${a} ${b} L${x} ${y} L${e} ${f} Z`); fill(g, c2, `M${a + 2.6} ${b - 2.6} L${x + (x < 0 ? 2 : -1)} ${y + 6} L${e - 1} ${f - 1} Z`); }); band(g, c, 'M-17 -18 Q0 -36 17 -20', 2.6);
  },
  'santa-cap'(g) {
    both(g, '#d9263a', 'M-18 -15 Q-16 -40 4 -41 Q26 -40 31 -16 Q22 -26 16 -22 L17 -15 Q0 -22 -18 -15 Z'); both(g, '#ffffff', 'M-21 -8 Q-22 -17 -15 -18.6 Q0 -25 17 -19.6 Q21 -16 18.6 -11 Q0 -17.6 -21 -8 Z', '#a9b2c0'); dot(g, '#a9b2c0', 31, -13, 5.2); dot(g, '#ffffff', 31, -13, 4.5);
  },
  headphones(g, { c2 }) {
    band(g, '#1f2230', 'M-17 -4 C-26 -44 24 -46 18 -12', 4.6); band(g, '#59607a', 'M-18 -12 C-22 -42 20 -44 18 -16', 1.3); both(g, c2, 'M-22 -7 Q-26 2 -22 11 L-13 11 Q-10 2 -13 -7 Z', '#1f2230', 1.3); dot(g, light(c2, 0.4), -18.4, 0, 2, 3.4);
  },
  wreath(g, { c2 }) {
    band(g, '#3d8f4a', 'M-18 -12 Q0 -30 17 -17', 3); for (let i = 0; i < 8; i++) { const a = -18 + i * 5; const y = -14 - sin((i / 7) * PI) * 11; dot(g, '#5fb85c', a - 2, y - 3, 3.6, 1.7, -0.7); dot(g, '#5fb85c', a + 2, y + 2, 3.4, 1.6, 0.6); if (i % 2) flower(g, a, y, 2, c2, '#fff3c0'); }
  },
};

/** Things on the face. */
export const FACE = {
  sunglasses(g) {
    const d = 'M-7.4 -6.6 H5.6 Q6 5 -1 5.4 Q-7.4 5 -7.4 -6.6 Z M7.4 -6.6 H16.8 Q17 5 12.4 5.4 Q7.4 5 7.4 -6.6 Z';
    fill(g, '#1a1722', d); ink(g, '#0a090e', 1.2, d); ink(g, '#1a1722', 1.8, 'M5 -5.4 H8 M-7 -5 L-14 -3');
    ink(g, 'rgba(255,255,255,0.6)', 1.4, 'M-4.6 -4 L-6 0 M10.6 -4 L9.4 0');
  },
  eyepatch(g) {
    ink(g, '#1a1520', 1.6, 'M-17 -10 Q0 -14 17 -9'); both(g, '#1a1520', 'M-6.4 -8 Q0 -10 5.6 -8 Q5.6 3 -0.4 5 Q-6.4 3 -6.4 -8 Z', '#000');
  },
  scar: (g) => ink(g, '#a8382f', 1.4, 'M-5 6 L1 13 M-4.4 10 l3 -2 M-1.6 12.4 l3 -2'),
  tilak: (g) => { ink(g, '#d8431f', 2, 'M7 -14 V-7'); ink(g, '#fff3d6', 1, 'M4.6 -14 V-8.4 M9.4 -14 V-8.4'); },
  'clown-face'(g) {
    dot(g, 'rgba(255,255,255,0.85)', 6, 12, 10, 5.4);
    ink(g, '#d8263f', 2, 'M-2 11 Q6 18 14 10.6');
    dot(g, '#8a1226', 9.4, 4, 5.2); dot(g, '#f0324c', 9.4, 4, 4.4); dot(g, '#ffb0ba', 10.8, 2.4, 1.4);
    ink(g, '#3b82f6', 1.8, 'M-0.4 -11.4 V-7.8 M11.4 -11.4 V-7.8');
  },
  mask(g, { c, c2: gold }) {
    const c2 = c === '#2c2c36' ? c : gold;
    const d = 'M-9 -9 Q4 -12.6 17 -9 L16.4 3 Q12 6 8 1.6 Q3 6 -6 4.4 Z';
    const p = new Path2D(d); p.ellipse(-0.4, -1.4, 5, 4, 0, 0, TAU); p.ellipse(11.4, -1.4, 3.8, 4, 0, 0, TAU);
    g.fillStyle = c2; g.fill(p, 'evenodd'); ink(g, dark(c2, 0.6), 1, d); ink(g, c2, 2, 'M-8 -5 L-15 -5');
  },
  'surgical-mask': (g) => { both(g, '#bfe3ee', 'M-7 5 Q4 1.6 15.6 4.6 L14.4 15 Q8 20 -2 16.4 Z', '#6f9fb0'); ink(g, '#dff2f8', 1, 'M-6 5.6 L-14 0 M-3 15 L-14 5 M-3 9 Q5 7 13.6 9 M-1.6 13 Q5 11.4 12.6 13'); },
  nosering: (g) => { g.strokeStyle = '#f0bd3a'; g.lineWidth = 1.2; g.beginPath(); g.arc(11.6, 8.4, 2.2, -1.2, 2.6); g.stroke(); },
  freckles: (g) => [[-4, 7], [-1.6, 8.6], [-5.6, 9.4], [12, 7.4], [14, 8.6]].forEach(([x, y]) => dot(g, 'rgba(150,80,40,0.55)', x, y, 0.8)),
  bindi: (g) => { dot(g, '#c8203c', 7.2, -9.6, 1.7); dot(g, '#ff8a9c', 7.6, -10.1, 0.5); },
  monocle: (g) => { ink(g, '#d9a63a', 1.7, 'M7 -1 a4.8 5.2 0 1 0 9.6 0 a4.8 5.2 0 1 0 -9.6 0'); ink(g, '#d9a63a', 0.9, 'M15 3 Q19 12 15 24'); ink(g, 'rgba(255,255,255,0.8)', 1, 'M9.6 -2 l2 -2.4'); },
  whiskers: (g) => { ink(g, '#3a2c34', 0.9, 'M-4 8 L-14 6 M-4 10 L-14 11.4 M14 8 L21 6 M14 10 L21 11.4'); fill(g, '#e0708a', 'M7.4 4.6 h4.6 l-2.3 3 Z'); },
  flag: (g) => { both(g, '#1f7a4a', 'M-6.4 5 l6 0.8 l-0.4 5 l-6 -0.8 Z', '#0f4a2c', 0.5); dot(g, '#e0303c', -3.4, 7.9, 1.5); },
  'face-paint': (g) => { ink(g, '#d8431f', 1.7, 'M-7 6 L0 8 M-7 9 L0 11 M11 8 L16 6 M11 11 L16 9'); dot(g, '#ffffff', 7, -12, 1.2); },
  steel: (g) => { ink(g, 'rgba(60,76,100,0.7)', 1, 'M-11 -8 L-9 12 M-9 14 Q4 21 14 15 M15.6 -8 L15.4 8'); [[-9, 10], [13, 12], [-8, -9]].forEach(([x, y]) => dot(g, '#5d6c84', x, y, 1.1)); },
};
void cos;
