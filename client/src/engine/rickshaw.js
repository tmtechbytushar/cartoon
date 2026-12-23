// The rickshaw a character pedals. Ground is y = 0 and the driver sits at x = 0, facing right.
// A passenger sits at x - PASSENGER, on the seat behind.
import { sprite } from './sceneArt.js';
import { lg, line, oval, path, rect, shadow } from './sceneKit.js';

export const PASSENGER = 80;
const TAU = Math.PI * 2;

function spokes(g, x, r, a) {
  g.save();
  g.translate(x, -r);
  g.rotate(a);
  g.strokeStyle = '#aab2c0';
  g.lineWidth = 0.9;
  g.beginPath();
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * Math.PI;
    g.moveTo(-Math.cos(t) * r, -Math.sin(t) * r);
    g.lineTo(Math.cos(t) * r, Math.sin(t) * r);
  }
  g.stroke();
  g.restore();
  g.strokeStyle = '#26222e';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(x, -r, r - 1.6, 0, TAU);
  g.stroke();
  g.strokeStyle = '#8d95a5';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(x, -r, r - 4.4, 0, TAU);
  g.stroke();
  oval(g, '#c7ced9', x, -r, 3.6);
}

function body(g) {
  // Folded hood behind the seat
  path(g, lg(g, -132, 0, -100, 0, '#0f5b58', '#2a9c86', '#146a66'), 'M-104 -60 C-124 -66 -136 -88 -128 -106 C-122 -112 -112 -108 -110 -98 C-108 -86 -106 -74 -98 -64 Z');
  line(g, '#f6c343', 2, [[-108, -63], [-122, -80], [-124, -104]], [[-103, -64], [-114, -82], [-116, -106]]);
  // Seat with back rest
  path(g, lg(g, 0, -102, 0, -58, '#e8506f', '#a81f45'), 'M-110 -58 Q-114 -96 -104 -104 Q-96 -106 -95 -96 L-93 -58 Z');
  rect(g, lg(g, 0, -64, 0, -52, '#3b8bd0', '#1f5f9a'), -112, -63, 56, 11, 4);
  // Painted side
  path(g, lg(g, 0, -54, 0, -22, '#e23d63', '#98183f'), 'M-118 -53 L-54 -53 L-50 -34 L-32 -30 L-32 -24 L-100 -22 Q-116 -26 -118 -53 Z');
  rect(g, '#f6c343', -114, -51, 60, 3);
  line(g, '#f6c343', 1.6, [[-100, -24.5], [-34, -26.5]]);
  [['#3fae84', -104], ['#f6c343', -88], ['#4aa3df', -72]].forEach(([c, x]) => {
    for (let k = 0; k < 6; k++) oval(g, c, x + Math.cos(k * 1.047) * 4.6, -38 + Math.sin(k * 1.047) * 4.6, 3);
    oval(g, '#fff6dd', x, -38, 2.4);
  });
  // Frame
  line(g, '#2f3b52', 4.4, [[-34, -27], [8, -24], [46, -56]], [[8, -24], [-2, -60]], [[-2, -54], [44, -62]]);
  line(g, '#2f3b52', 4, [[42, -82], [47, -58], [64, -26]]);
  line(g, '#454f64', 2, [[8, -24], [-70, -28]]);
  rect(g, '#3a2530', -14, -66, 24, 7, 3.5);
  // Handlebar, bell and lamp
  line(g, '#c7ced9', 3, [[28, -84], [42, -83], [46, -88]]);
  oval(g, '#f0c65a', 45, -86, 3.4);
  oval(g, '#e9edf2', 53, -66, 4.6, 5.4);
  // Mudguards
  g.lineWidth = 3;
  g.strokeStyle = '#f6c343';
  g.beginPath();
  g.arc(64, -26, 29, -2.5, -0.5);
  g.stroke();
}

/** angle: how far the wheels have turned; crank: pedal angle. */
export function drawRickshaw(ctx, angle, crank) {
  shadow(ctx, -18, 2, 104, 8, 0.36);
  spokes(ctx, 64, 26, angle);
  spokes(ctx, -74, 27, angle * 0.96);
  ctx.drawImage(sprite('rickshaw-ride', 260, 140, 2.4, (g) => {
    g.translate(145, 125);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    body(g);
  }), -145, -125, 260, 140);
  // Chain wheel and pedals
  ctx.save();
  ctx.translate(8, -24);
  oval(ctx, '#7d8494', 0, 0, 6);
  const [x, y] = [Math.cos(crank) * 8, Math.sin(crank) * 8];
  line(ctx, '#c7ced9', 2.4, [[-x, -y], [x, y]]);
  [[x, y], [-x, -y]].forEach(([a, b]) => rect(ctx, '#26222e', a - 5, b + 0.5, 10, 2.8, 1));
  ctx.restore();
}
