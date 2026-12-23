// Body poses. Every action returns joint targets (hip, feet, wrists) that the
// renderer turns into limbs, so any two poses can be blended and feet stay planted.

const TAU = Math.PI * 2;
const { sin, cos, abs, max, min, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

export const UPPER_ARM = 24;
export const FOREARM = 22;
const THIGH = 26.5;
const SHIN = 25.5;

/** Two-bone solve. side +1 / -1 picks which way the middle joint points. */
export function solveJoint(ax, ay, bx, by, l1, l2, side) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = clamp(Math.hypot(dx, dy), 0.01, l1 + l2 - 0.05);
  const along = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1);
  const h = Math.sqrt(max(0, l1 * l1 - along * along)) * side;
  const ux = dx / Math.hypot(dx, dy || 0.001);
  const uy = dy / Math.hypot(dx, dy || 0.001);
  return { x: ax + ux * along - uy * h, y: ay + uy * along + ux * h };
}

export const solveKnee = (hx, hy, ax, ay) => solveJoint(hx, hy, ax, ay, THIGH, SHIN, -1);

const hand = (x, y, bend = 1, shape = 'relax', turn = 0) => ({ x, y, bend, shape, turn });
const foot = (x, y = -1, pitch = 0) => ({ x, y, pitch });

/** Step cycle. The stance foot moves back at exactly the travelling speed, so it never slides. */
function gait(phase, reach, stance, lift) {
  const p = ((phase % 1) + 1) % 1;
  if (p < stance) {
    const u = p / stance;
    const heelOff = smooth((u - 0.62) / 0.38) * 0.55;
    const strike = (1 - smooth(u / 0.18)) * -0.28;
    return foot(reach - 2 * reach * u, -1 - heelOff * 8, heelOff + strike);
  }
  const u = (p - stance) / (1 - stance);
  return foot(
    mix(-reach, reach, smooth(u)),
    -1 - 4.4 * (1 - u) - sin(u * PI) * lift,
    mix(0.55, -0.28, smooth(u * 1.15))
  );
}

/**
 * @param c { g: ambient clock, lt: seconds into the action, speed, isFemale, talking, seed }
 */
function poseFor(action, c) {
  const { g, lt, seed, isFemale } = c;
  const sx = isFemale ? 9 : 10.5; // shoulder half width
  const breath = sin(g * 2.1 + seed);
  const slow = sin(g * 0.7 + seed);
  const p = {
    hipX: slow * 0.7,
    hipY: -51.6,
    rise: breath * 0.7,
    lean: 0.012 + breath * 0.006,
    head: sin(g * 0.9 + seed * 2) * 0.025,
    headX: 0,
    near: hand(-sx - 2.2, 0.4 + breath * 0.4, 0.62),
    far: hand(sx + 2.8, -0.4 + breath * 0.4, 0.5),
    nearFoot: foot(-6.5, 0),
    farFoot: foot(5.5, -2.2),
    lookX: sin(g * 0.37 + seed) * 0.5,
    lookY: 0,
    lids: 0,
    drag: sin(g * 1.7 + seed) * 0.8,
    roll: 0,
    farOver: false,
    seated: 0,
  };
  const swing = (a, len = 43.5) => [sin(a) * len, cos(a) * len];

  switch (action) {
    case 'walk':
    case 'sneak':
    case 'run': {
      const run = action === 'run';
      const v = max(12, c.speed || (run ? 190 : action === 'sneak' ? 40 : 66));
      const stance = run ? 0.36 : 0.6;
      const k = stance / 2;
      const want = run ? clamp(14 + v * 0.045, 16, 27) : clamp(9 + v * 0.09, 10, 19);
      const T = clamp(want / (k * v), run ? 0.4 : 0.56, run ? 0.72 : 1.35);
      const reach = min(run ? 28 : 21, k * v * T);
      const ph = lt / T;
      const lift = run ? 15 : action === 'sneak' ? 8 : 5;
      const n = gait(ph, reach, stance, lift);
      const f = gait(ph + 0.5, reach, stance, lift);
      p.nearFoot = foot(n.x - 1.5, n.y + 0.8, n.pitch);
      p.farFoot = foot(f.x + 1.5, f.y - 1.6, f.pitch);
      const wave = cos(ph * TAU);
      const bob = cos(ph * TAU * 2);
      p.rise = 0;
      p.hipX = 0;
      p.lookX = 0.5;
      if (run) {
        p.hipY = -47.5 - max(0, -bob) * 5 + max(0, bob) * 1.5;
        p.lean = 0.2;
        p.head = -0.12 + bob * 0.02;
        const a = -wave * 0.95;
        p.near = hand(-sx + sin(a) * 25 + 8, -44 + cos(a) * 25 + (a > 0 ? -8 : 4), 1, 'fist');
        p.far = hand(sx - sin(a) * 25 + 8, -44 + cos(a) * 25 + (a < 0 ? -8 : 4), 1, 'fist');
        p.drag = -4.5 + bob;
      } else if (action === 'sneak') {
        p.hipY = -42 + bob * 0.8;
        p.lean = 0.3;
        p.head = -0.2 + sin(lt * 1.6) * 0.08;
        p.near = hand(12 + wave * 2, -27 - wave * 2, 1, 'relax', -0.5);
        p.far = hand(24 - wave * 2, -31 + wave * 2, 1, 'relax', -0.5);
        p.lookX = sin(lt * 1.6);
      } else {
        p.hipY = -49.4 + bob * 1.15;
        p.lean = 0.045 + bob * 0.01;
        p.head = -0.02 - bob * 0.016;
        const amp = clamp(reach / 34, 0.25, 0.55);
        const [nx, ny] = swing(-wave * amp + 0.06);
        const [fx, fy] = swing(wave * amp + 0.06);
        p.near = hand(-sx + nx, -44 + ny - max(0, nx) * 0.12, 1);
        p.far = hand(sx + fx, -44 + fy - max(0, fx) * 0.12, 1);
        p.drag = -2 - bob * 0.8;
      }
      break;
    }
    case 'jump': {
      const T = 1.25;
      const u = ((lt / T) % 1 + 1) % 1;
      const crouch = u < 0.24 ? sin((u / 0.24) * PI) : u > 0.76 ? sin(((u - 0.76) / 0.24) * PI) * 0.8 : 0;
      const air = u >= 0.2 && u <= 0.8 ? sin(((u - 0.2) / 0.6) * PI) : 0;
      const h = air * 38;
      p.rise = 0;
      p.hipY = -51 + crouch * 13 - h;
      p.lean = crouch * 0.22 - air * 0.04;
      p.head = -crouch * 0.12 - air * 0.06;
      p.nearFoot = foot(-6 - air * 7, 0 - h - air * 9, air * 0.65);
      p.farFoot = foot(6 + air * 6, -2 - h - air * 13, air * 0.35);
      p.near = hand(mix(-sx - 8, -sx - 15, air), mix(-4, -76, air) , mix(1, -1, smooth(air * 1.4)), 'open');
      p.far = hand(mix(sx + 2, sx + 18, air), mix(-6, -80, air), 1, 'open');
      p.drag = air * 3 - crouch * 2;
      p.air = h;
      break;
    }
    case 'dance': {
      const b = lt * 1.7 * PI; // beat
      const side = sin(b);
      const hop = abs(cos(b));
      p.hipX = side * 6;
      p.hipY = -48.4 + hop * 2.2 - 1.6;
      p.lean = -side * 0.09;
      p.head = side * 0.13;
      p.rise = 0;
      p.nearFoot = foot(-8 - max(0, -side) * 2, min(0, side) * 0 - max(0, side) * 5, max(0, side) * 0.6);
      p.farFoot = foot(8 + max(0, side) * 2, -2 - max(0, -side) * 5, max(0, -side) * 0.6);
      const w = smooth((side + 1) / 2);
      p.near = hand(mix(-sx - 12, -sx - 16, w), mix(-20, -78, w), mix(1, -1, smooth(w * 1.3)), 'open', sin(b * 2) * 0.35);
      p.far = hand(mix(sx + 16, sx + 17, w), mix(-82, -26, w), 1, 'open', sin(b * 2) * 0.35);
      p.drag = side * 4;
      p.lookX = side * 0.8;
      break;
    }
    case 'happy': {
      const u = (lt * 1.5) % 1;
      const h = max(0, sin(u * PI * 1.35)) * 11;
      const squat = u > 0.74 ? sin(((u - 0.74) / 0.26) * PI) * 4 : 0;
      p.hipY = -51 - h + squat;
      p.rise = 0;
      p.nearFoot = foot(-7, -h, (h / 11) * 0.45);
      p.farFoot = foot(7, -2 - h, (h / 11) * 0.45);
      const s = sin(lt * 9) * 2.5;
      p.near = hand(-sx - 15 + s, -78, -1, 'open');
      p.far = hand(sx + 17 + s, -80, 1, 'open');
      p.head = -0.07 + sin(lt * 4.7) * 0.05;
      p.drag = h * 0.25;
      break;
    }
    case 'laugh': {
      const s = abs(sin(g * 9));
      p.rise = -s * 1.8;
      p.lean = -0.1 + sin(g * 1.7) * 0.03;
      p.head = -0.17 + s * 0.05;
      p.near = hand(5, -20 + s, 1, 'open', -0.5);
      p.far = hand(sx + 13, -26 - s * 3, 1, 'open');
      p.lids = 1;
      break;
    }
    case 'cry': {
      const s = abs(sin(g * 5.5));
      p.rise = 1.2 - s * 1.4;
      p.lean = 0.12;
      p.head = 0.2 + s * 0.03;
      p.near = hand(-1 + sin(g * 3) * 1.2, -58, 1, 'fist', -0.25);
      p.far = hand(sx + 5, -8, 1);
      p.lids = 0.55;
      p.lookY = 0.6;
      break;
    }
    case 'sad':
      p.lean = 0.1;
      p.rise = 1.4 + breath * 0.6;
      p.head = 0.2 + slow * 0.03;
      p.near = hand(-sx + 1.5, -1, 0.8);
      p.far = hand(sx + 4.5, -1.5, 0.8);
      p.lids = 0.34;
      p.lookX = 0.3;
      p.lookY = 0.9;
      break;
    case 'angry': {
      const s = sin(g * 11);
      p.lean = 0.07;
      p.head = 0.05 + s * 0.018;
      p.near = hand(-sx - 4.5, -11, 1, 'fist', 1.9);
      p.far = hand(sx + 21, -50 + max(0, s) * 5, 1, 'point', max(0, s) * -0.25);
      p.lids = 0.12;
      p.lookX = 0.7;
      break;
    }
    case 'talk': {
      const a = sin(g * 2.3 + seed);
      const b = sin(g * 3.7 + seed * 1.7);
      const lead = smooth((sin(g * 0.62 + seed) + 1) / 2);
      p.lean = 0.025 + a * 0.014;
      p.head = b * 0.035 + a * 0.02;
      p.near = hand(mix(4, 9, lead) + a * 4, mix(-19, -31, lead) + b * 4, 1, 'open', -0.35 + b * 0.25);
      p.far = hand(sx + 13 + b * 3, mix(-31, -20, lead) + a * 4, 1, 'open', -0.3 - a * 0.25);
      p.lookX = 0.5;
      break;
    }
    case 'teach': {
      const a = sin(g * 1.9);
      p.far = hand(sx + 24 + a * 2, -62 + a * 5, 1, 'point');
      p.near = hand(6, -21 + sin(g * 2.6) * 2, 1, 'open', -0.4);
      p.head = 0.02 + sin(g * 2.6) * 0.035;
      p.lean = 0.02;
      p.lookX = sin(g * 0.8) * 0.8;
      break;
    }
    case 'wave': {
      const w = sin(g * 7.5);
      p.far = hand(sx + 18 + w * 4, -76 - abs(w), 1, 'open', w * 0.3);
      p.head = -0.05 + w * 0.02;
      p.lean = -0.015;
      break;
    }
    case 'phone':
      p.near = hand(-16.5, -61, -0.9, 'phone', 0.55);
      p.far = hand(sx + 11 + sin(g * 2.1) * 4, -27 + sin(g * 3.1) * 4, 1, 'open', -0.3);
      p.head = -0.05 + sin(g * 2.4) * 0.03;
      p.lookX = sin(g * 0.9) * 0.9;
      break;
    case 'drink-tea': {
      const u = (g / 4.2) % 1;
      const s = smooth((u - 0.12) / 0.2) - smooth((u - 0.62) / 0.2);
      p.far = { ...hand(mix(26, 21, s), mix(-28, -54, s), 1, 'cup'), abs: mix(3.1, 2.65, s) };
      p.farOver = true;
      p.sip = s;
      p.head = 0.03 - smooth((u - 0.36) / 0.12) * smooth((0.66 - u) / 0.1) * 0.13;
      p.lids = s * 0.35;
      break;
    }
    case 'clap': {
      const o = abs(sin(g * 6.5));
      p.near = { ...hand(12 - o * 3, -30 - o, 1, 'flat'), abs: -2.35 };
      p.far = { ...hand(17 + o * 8, -32 - o, 1, 'flat'), abs: -2.6 + o * 0.3 };
      p.farOver = true;
      p.clap = 1 - o;
      p.head = sin(g * 3.2) * 0.05;
      break;
    }
    case 'think':
      p.near = { ...hand(5.5, -47 + breath * 0.4, 1, 'point'), abs: PI - 0.35 };
      p.far = hand(-1, -21, 1, 'relax', -0.2);
      p.head = -0.06 + sin(g * 0.8) * 0.04;
      p.lean = -0.02;
      p.lookX = 0.7;
      p.lookY = -0.9;
      break;
    case 'salute':
      p.far = { ...hand(sx + 16, -72, 1, 'flat'), abs: 2.3 };
      p.near = hand(-sx - 1.5, -0.5, 0.4, 'flat');
      p.nearFoot = foot(-3.5, 0);
      p.farFoot = foot(3, -2);
      p.lean = -0.01;
      p.head = 0.02;
      p.lookX = 0.4;
      break;
    case 'shocked': {
      const s = sin(g * 17) * 0.8;
      p.lean = -0.09;
      p.head = -0.07;
      p.hipX = -2;
      p.near = hand(-sx - 13 + s, -58, -1, 'open');
      p.far = hand(sx + 17 - s, -60, 1, 'open');
      p.lids = -0.2;
      p.lookX = 0.4;
      break;
    }
    case 'sleep':
      p.roll = 1;
      p.rise = sin(g * 1.4) * 0.9;
      p.head = 0.06;
      p.lids = 1;
      p.near = hand(4, -19 + sin(g * 1.4) * 0.8, 1, 'relax', -0.4);
      p.far = hand(sx + 1, -2, 0.7);
      p.nearFoot = foot(-5, 0, 0.25);
      p.farFoot = foot(5, -1, 0.25);
      p.hipX = 0;
      p.lean = 0;
      p.drag = 0;
      break;
    case 'sit':
    case 'sit-talk': {
      p.seated = 1;
      p.hipX = 0;
      p.hipY = -28.4;
      p.lean = 0.03 + breath * 0.005;
      p.nearFoot = foot(23.5, 0);
      p.farFoot = foot(29.5, -3);
      p.near = hand(13.5, -7, 1, 'relax', -0.75);
      p.far = hand(23, -8.5, 1, 'relax', -0.7);
      p.drag = slow * 0.4;
      if (action === 'sit-talk' || c.talking) {
        const a = sin(g * 2.2 + seed);
        const b = sin(g * 3.5 + seed);
        p.far = hand(sx + 14 + b * 3, -27 + a * 5, 1, 'open', -0.3 - a * 0.25);
        p.near = hand(11 + a * 3, -14 + b * 3, 1, 'open', -0.5 + b * 0.2);
        p.head = b * 0.035 + a * 0.02;
        p.lean = 0.045 + a * 0.012;
      }
      break;
    }
    default:
      break;
  }
  return p;
}

/** Joint positions in torso space (origin at the hip, before the lean is applied). */
function resolveArm(h, x, y) {
  const reach = UPPER_ARM + FOREARM - 0.4;
  const dx = h.x - x;
  const dy = h.y - y;
  const d = Math.hypot(dx, dy) || 0.01;
  const k = d > reach ? reach / d : 1;
  const wx = x + dx * k;
  const wy = y + dy * k;
  const full = solveJoint(x, y, wx, wy, UPPER_ARM, FOREARM, h.bend < 0 ? -1 : 1);
  // Between two elbow directions the arm swings through the viewing axis
  const along = ((full.x - x) * dx + (full.y - y) * dy) / d;
  const mx = x + (dx / d) * along;
  const my = y + (dy / d) * along;
  const e = { x: mix(mx, full.x, abs(h.bend)), y: mix(my, full.y, abs(h.bend)) };
  const dir = h.abs ?? Math.atan2(wy - e.y, wx - e.x) - PI / 2 + (h.turn || 0);
  return { sx: x, sy: y, ex: e.x, ey: e.y, wx, wy, dir, shape: h.shape };
}

const NUM = ['hipX', 'hipY', 'rise', 'lean', 'head', 'headX', 'lookX', 'lookY', 'lids', 'drag', 'roll', 'seated'];

function blendArm(a, b, t) {
  const out = { shape: t < 0.5 ? a.shape : b.shape };
  ['sx', 'sy', 'ex', 'ey', 'wx', 'wy'].forEach((k) => (out[k] = mix(a[k], b[k], t)));
  let d = (b.dir - a.dir) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  out.dir = a.dir + d * t;
  return out;
}

function finish(action, c) {
  const p = poseFor(action, c);
  const sx = c.isFemale ? 9 : 10.3;
  p.nearArm = resolveArm(p.near, -sx, -44);
  p.farArm = resolveArm(p.far, sx, -44.4);
  return p;
}

/** Final pose for this moment, eased from the previous action. */
export function computePose(action, c, prev, since) {
  const cur = finish(action, c);
  if (!prev || prev === action || !(since < 0.32)) return cur;
  const t = smooth(since / 0.32);
  const old = finish(prev, { ...c, lt: (c.prevDuration || 0) + since, speed: c.prevSpeed || 0 });
  const out = { ...cur };
  NUM.forEach((k) => (out[k] = mix(old[k], cur[k], t)));
  ['nearFoot', 'farFoot'].forEach((k) => {
    out[k] = foot(
      mix(old[k].x, cur[k].x, t),
      mix(old[k].y, cur[k].y, t) - (abs(old[k].x - cur[k].x) > 6 ? sin(t * PI) * 4 : 0),
      mix(old[k].pitch, cur[k].pitch, t)
    );
  });
  out.nearArm = blendArm(old.nearArm, cur.nearArm, t);
  out.farArm = blendArm(old.farArm, cur.farArm, t);
  out.farOver = t < 0.5 ? old.farOver : cur.farOver;
  if (t < 0.5) out.clap = 0;
  return out;
}
