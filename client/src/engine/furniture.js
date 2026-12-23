// Benches, chairs and tables. Seat top = floorY - 25, table top = floorY - 48,
// which is where seated characters expect them.

import { lg, rect, poly, line, oval, shadow } from './sceneKit.js';
import { light, dark } from './characterArt.js';

function plank(g, x, y, w, h, col, r = 2.5) {
  rect(g, lg(g, 0, y, 0, y + h, light(col, 0.22), col, dark(col, 0.24)), x, y, w, h, r);
  rect(g, 'rgba(255,236,205,0.4)', x + 1.5, y + 0.6, w - 3, 1.3, 0.6);
}

export function drawProBench(g, cx, floorY, width = 165, opts = {}) {
  const { hasBackrest = true, hasArmrests = true, woodMain = '#92400e', woodLight = '#b45309', ironFrame = false } = opts;
  const h = width / 2;
  const leg = ironFrame ? '#353d50' : dark(woodMain, 0.35);
  g.save();
  g.translate(cx, floorY);
  shadow(g, 0, 2, h + 12, 7, 0.3);
  const inset = h - 13;
  if (hasBackrest) {
    [-inset, inset - 5, ...(width > 135 ? [-2.5] : [])].forEach((x) => rect(g, leg, x, -64, 5.5, 44, 1.5));
    [-64, -51.5, -39].forEach((y) => plank(g, -h + 2, y, width - 4, 9.5, woodMain));
  }
  [-inset + 7, inset - 13].forEach((x) => rect(g, dark(leg, 0.2), x, -22, 5.5, 20));
  rect(g, dark(leg, 0.1), -inset, -11, inset * 2, 3);
  [-inset - 3, inset - 3].forEach((x) => rect(g, lg(g, x, 0, x + 7, 0, dark(leg, 0.1), light(leg, 0.18)), x, -22, 7, 24, 1.5));
  plank(g, -h, -27, width, 5, woodLight);
  plank(g, -h - 1, -22.4, width + 2, 5.4, woodMain);
  rect(g, 'rgba(24,12,30,0.3)', -h + 6, -17, width - 12, 3);
  if (hasArmrests && hasBackrest)
    [-h + 1, h - 8].forEach((x) => {
      rect(g, leg, x + 1, -42, 5, 18);
      plank(g, x - 3, -45, 13, 5, woodLight);
    });
  g.restore();
}

export function drawProChair(g, cx, floorY, opts = {}) {
  const { facing = 'right', woodCol = '#78350f', cushionCol = '#dc2626', modern = false } = opts;
  g.save();
  g.translate(cx, floorY);
  shadow(g, 0, 2, 27, 6, 0.3);
  if (facing === 'front') {
    [-16, 11].forEach((x) => rect(g, dark(woodCol, 0.15), x, -72, 5, 74, 2));
    plank(g, -17, -74, 34, 12, woodCol, 5);
    rect(g, cushionCol, -11, -60, 22, 30, 5);
    plank(g, -19, -25, 38, 6, woodCol);
    rect(g, lg(g, 0, -31, 0, -24, light(cushionCol, 0.3), cushionCol), -18, -30, 36, 7, 3.5);
    g.restore();
    return;
  }
  if (facing === 'left') g.scale(-1, 1);
  if (modern) {
    line(g, '#2b3346', 4, [[-18, 0], [0, -6], [18, 0]], [[0, -6], [0, -22]]);
    [-17, 0, 17].forEach((x) => oval(g, '#171c28', x, 1, 3));
    g.lineCap = 'round';
    line(g, '#2b3346', 5, [[-9, -23], [-19, -34], [-18, -56]]);
    rect(g, lg(g, -25, 0, -11, 0, dark(cushionCol, 0.25), light(cushionCol, 0.16)), -25, -78, 13, 46, 6.5);
    line(g, '#2b3346', 4, [[-14, -42], [8, -42], [8, -25]]);
    rect(g, '#2b3346', -18, -23, 38, 5, 2.5);
  } else {
    rect(g, dark(woodCol, 0.3), 8, -20, 4.5, 19);
    poly(g, lg(g, -20, 0, -10, 0, dark(woodCol, 0.2), light(woodCol, 0.12)), [[-20, -74], [-14, -74], [-10.5, 2], [-16, 2]]);
    rect(g, lg(g, 12, 0, 18, 0, woodCol, light(woodCol, 0.2)), 12.5, -21, 5.2, 23, 1.5);
    rect(g, dark(woodCol, 0.12), -14, -10, 28, 3);
    rect(g, lg(g, -23, 0, -10, 0, dark(cushionCol, 0.2), light(cushionCol, 0.16)), -18, -70, 7, 34, 3.5);
    plank(g, -19, -24, 38, 6, woodCol);
  }
  rect(g, lg(g, 0, -31, 0, -23, light(cushionCol, 0.32), cushionCol), -17, -30, 36, 7.5, 3.7);
  g.restore();
}

function cup(g, x, y, t, i) {
  oval(g, '#e9dfcf', x, y, 8, 2);
  poly(g, '#fffaf0', [[x - 5, y - 9], [x + 5, y - 9], [x + 3.4, y - 1], [x - 3.4, y - 1]]);
  oval(g, '#9a5a2c', x, y - 9, 4.4, 1.3);
  g.strokeStyle = '#fffaf0';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(x + 6, y - 5.5, 2.4, -1.4, 1.4);
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 1.5;
  g.beginPath();
  const s = Math.sin(t * 3 + i * 2) * 2.4;
  g.moveTo(x, y - 12);
  g.bezierCurveTo(x + s, y - 17, x - s, y - 21, x + s * 0.5, y - 27);
  g.stroke();
}

export function drawProTable(g, cx, floorY, width = 112, opts = {}) {
  const { topCol = '#b45309', edgeCol = '#78350f', clothCol = null, pedestal = false, items = 'none', t = 0 } = opts;
  const h = width / 2;
  g.save();
  g.translate(cx, floorY);
  shadow(g, 0, 2, h * 0.96, 7, 0.3);
  if (pedestal) {
    rect(g, lg(g, -6, 0, 6, 0, dark(edgeCol, 0.25), light(edgeCol, 0.2)), -5, -42, 10, 42);
    poly(g, dark(edgeCol, 0.1), [[-26, 2], [-7, -7], [7, -7], [26, 2]]);
  } else {
    [-h + 14, h - 19].forEach((x) => rect(g, dark(edgeCol, 0.35), x, -42, 5, 40));
    [-h + 5, h - 12].forEach((x) => rect(g, lg(g, x, 0, x + 7, 0, dark(edgeCol, 0.15), light(edgeCol, 0.14)), x, -42, 7, 44, 1.5));
    rect(g, dark(edgeCol, 0.08), -h + 5, -42, width - 10, 8);
  }
  if (clothCol) {
    const n = Math.max(4, Math.round(width / 18));
    g.fillStyle = lg(g, 0, -48, 0, -20, clothCol, dark(clothCol, 0.2));
    g.beginPath();
    g.moveTo(-h, -47);
    g.lineTo(h, -47);
    for (let i = 0; i < n; i++) {
      const a = h - (width / n) * i;
      const b = a - width / n;
      if (!i) g.lineTo(a + 1, -26);
      g.quadraticCurveTo((a + b) / 2, -17, b, -26);
    }
    g.fill();
    rect(g, 'rgba(255,255,255,0.75)', -h, -31, width, 2.4);
    rect(g, light(clothCol, 0.25), -h - 1, -50, width + 2, 5, 2.5);
  } else plank(g, -h, -49, width, 7.5, topCol, 3);
  const y = -49;
  if (items === 'tea') {
    cup(g, -width * 0.27, y, t, 0);
    cup(g, width * 0.22, y, t, 1);
    if (width > 80) {
      oval(g, '#d5dde3', 0, y, 13, 2.6);
      [[-5, '#dca055'], [1, '#c98a41'], [6, '#e4b06a']].forEach(([x, c]) => oval(g, c, x, y - 3, 4.4, 2.5));
    }
  } else if (items === 'cafe') {
    [-width * 0.29, width * 0.29].forEach((x) => {
      oval(g, '#ffffff', x, y - 1, 15, 3);
      oval(g, '#e7a63e', x, y - 4, 9, 4);
      oval(g, '#8f4a22', x + 2, y - 6, 3.6, 2.2);
      rect(g, 'rgba(214,238,246,0.85)', x + (x < 0 ? 18 : -25), y - 14, 7, 14, 1.5);
    });
    rect(g, '#f4f6f8', -4, y - 13, 8, 13, 3);
    [[-4, -21, '#ef5a78'], [4, -22, '#f7c04a'], [0, -26, '#ef5a78']].forEach(([x, dy, c]) => oval(g, c, x, y + dy + 4, 4.2));
  } else if (items === 'books') {
    [['#2f6fb5', 0], ['#e0a336', 1], ['#c2453f', 2]].forEach(([c, i]) => {
      rect(g, c, -width * 0.32 + i * 1.5, y - 5 - i * 5, 27 - i * 2, 4.8, 1);
      rect(g, '#fff8e6', -width * 0.32 + 2 + i * 1.5, y - 3.8 - i * 5, 24 - i * 2, 2);
    });
    rect(g, '#f4b63e', width * 0.16, y - 9, 6, 9, 1);
    line(g, '#3f8fd6', 1.6, [[width * 0.16 + 2, y - 8], [width * 0.16, y - 17]]);
    line(g, '#d6453f', 1.6, [[width * 0.16 + 4, y - 8], [width * 0.16 + 7, y - 16]]);
  }
  g.restore();
}
