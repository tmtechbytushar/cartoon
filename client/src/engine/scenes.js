// Draws one scene: sky, cached far picture, live middle, cached place, live front.

import { collectRoom, sceneLayer, sprite, tintLayer, paintBananaStem, paintBananaTree, paintPalmStem, paintPalmCrown } from './sceneArt.js';
import { W, H, setShade, bigTree, collectTufts } from './sceneKit.js';
import { drawClouds, drawSky } from './skyArt.js';
import { cloudShadows, fallingLeaves, liveTufts, lightShafts } from './sceneLife.js';
import { ROOMS, curtains, lamps, plants, rainOutside, sunbeams, windowView } from './roomLife.js';
import { isPhone } from './stageScale.js';
import { OUTDOOR } from './scenesOutdoor.js';
import { OUTDOOR2 } from './scenesOutdoor2.js';
import { INDOOR as INDOOR1 } from './scenesIndoor.js';
import { INDOOR2 } from './scenesIndoor2.js';
import { OUTDOOR3 } from './scenesOutdoor3.js';
import { INDOOR3 } from './scenesIndoor3.js';
import { OUTDOOR4 } from './scenesOutdoor4.js';
import { OUTDOOR5 } from './scenesOutdoor5.js';
import { INDOOR4 } from './scenesIndoor4.js';
import { INDOOR5 } from './scenesIndoor5.js';

const INDOOR = { ...INDOOR1, ...INDOOR2, ...INDOOR3, ...INDOOR4, ...INDOOR5 };
export const SCENES = { ...OUTDOOR, ...OUTDOOR2, ...OUTDOOR3, ...OUTDOOR4, ...OUTDOOR5, ...INDOOR };
export const isIndoor = (id) => id in INDOOR;
/** Rooms that show the rain outside, where it must not fall on the floor. */
const rainsOutside = new Set(Object.keys(INDOOR).filter((id) => INDOOR[id].far));
export const hasView = (id) => rainsOutside.has(id);

/**
 * A tree in parts: the stem leans with the wind while the leaves swing around it, each half in its own time.
 * Every part: [how to paint it, width, height, x and y of its foot or pivot in the picture]
 */
const broad = (s, seed) => {
  const leafy = (half) => (g) => bigTree(g, 0, 110 * s, s, 'green', seed, half);
  return {
    pivot: [0, -110 * s],
    turn: 0.013,
    still: [(g) => bigTree(g, 0, 0, s, 'green', seed, 'trunk'), 200 * s, 194 * s, 100 * s, 176 * s],
    back: [leafy('back'), 232 * s, 168 * s, 116 * s, 144 * s],
    front: [leafy('front'), 212 * s, 104 * s, 106 * s, 88 * s],
  };
};
const TREES = {
  palm: {
    pivot: [12, -170],
    turn: 0.032,
    still: [(g) => paintPalmStem(g, -12), 112, 192, 74, 182],
    back: [(g) => paintPalmCrown(g, false), 250, 220, 125, 108],
    front: [(g) => paintPalmCrown(g, true), 250, 220, 125, 108],
  },
  banana: {
    pivot: [0, 0],
    turn: 0.012,
    still: [paintBananaStem, 110, 16, 60, 8],
    back: [(g) => paintBananaTree(g, -20, 0, 0.8), 140, 136, 90, 130],
    front: [(g) => paintBananaTree(g, 14, 2, 1), 166, 164, 70, 156],
  },
  big: broad(1, 4),
  small: broad(0.72, 9),
};
function tree(ctx, kind, x, y, s, flip, t, tod, sharp) {
  const name = TREES[kind] ? kind : 'small';
  const { pivot, turn, ...parts } = TREES[name];
  const res = Math.min(3, Math.max(0.5, Math.ceil(s * sharp * 2) / 2));
  const put = (key) => {
    const [paint, w, h, ox, oy] = parts[key];
    const img = sprite(`tree3|${name}|${key}|${tod}|${res}`, w, h, res, (g) => {
      g.save();
      g.translate(ox, oy);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      paint(g);
      g.restore();
      tintLayer(g, tod);
    });
    ctx.drawImage(img, -ox, -oy, w, h);
  };
  // Gusts travel over the stage from left to right
  const gust = 0.75 + 0.55 * Math.sin(t * 0.45 - x * 0.004);
  const lean = (Math.sin(t * 1.3 + x * 0.02) * 0.012 + Math.sin(t * 2.9 + x) * 0.003) * gust;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);
  ctx.transform(1, 0, lean, 1, 0, 0);
  put('still');
  ctx.translate(...pivot);
  [['back', 0], ['front', 1.1]].forEach(([key, late]) => {
    ctx.save();
    ctx.rotate((Math.sin(t * 1.7 + x * 0.02 - late) + 0.35 * Math.sin(t * 3.7 + x - late)) * turn * gust);
    put(key);
    ctx.restore();
  });
  ctx.restore();
}

function shadeFor(tod, indoor) {
  const m = indoor ? null : { night: [0.48, 0.55, 0.79], sunset: [1, 0.81, 0.65] }[tod];
  if (!m) return (h) => h;
  return (h) => {
    const n = parseInt(h.slice(1), 16);
    const c = (Math.round((n >> 16) * m[0]) << 16) + (Math.round(((n >> 8) & 255) * m[1]) << 8) + Math.round((n & 255) * m[2]);
    return `#${(c + (1 << 24)).toString(16).slice(1)}`;
  };
}

/** Returns false when the scene id is unknown. */
export function drawScene(ctx, id, tod, t, cfg, vehicle) {
  const s = SCENES[id];
  if (!s) return false;
  const indoor = id in INDOOR;
  const m = ctx.getTransform();
  // A moving camera asks for one sharpness, so that zooming does not repaint everything
  const res = cfg.res || Math.min(isPhone() ? 2 : 3, Math.max(0.35, Math.ceil(Math.hypot(m.a, m.b) * 4) / 4));
  const trees = [];
  const k = {
    t,
    tod,
    cfg,
    vehicle,
    night: tod === 'night',
    sign: (cfg.customSignText || '').trim(),
    extra: cfg.extraDetails !== false,
    furn: cfg.showFurniture !== false,
    wild: cfg.showWildlife !== false,
    sun: [s.sun?.[0] ?? 790, s.sun?.[1] ?? 88],
    shade: shadeFor(tod, indoor),
    tree: (kind, x, y, size, flip = 1) => {
      if (kind !== 'palm' && kind !== 'banana') trees.push([x, y, kind === 'big' ? size : size * 0.72]);
      tree(ctx, kind, x, y, size, flip, t, tod, res);
    },
    sprite: (key, w, h, paint, x, y, lamps) => {
      const img = sprite(`${key}|${tod}|${res}`, w, h, res, (g) => {
        g.save();
        paint(g);
        g.restore();
        tintLayer(g, tod);
      });
      ctx.drawImage(img, x, y, w, h);
      if (lamps) lamps(ctx);
    },
  };
  // Text painted before the web font arrives must be painted again
  const font = !document.fonts || document.fonts.check('700 16px "Hind Siliguri"', 'ক') ? 1 : 0;
  const key = `${id}|${tod}|${res}|${k.sign}|${+k.extra}${+k.furn}${font}`;
  const flat = indoor && !s.far;
  setShade(k.shade);

  if (!flat) {
    // There is no air on the moon: always a black sky, never a cloud
    drawSky(ctx, id, s, s.space ? 'night' : tod, Math.min(1.5, res), t);
    if (!s.space) drawClouds(ctx, id, s, tod, t, cfg.cloudSpeed ?? 1, Math.min(1.5, res));
  }
  if (s.far) ctx.drawImage(sceneLayer(`far|${key}`, res, tod, false, (g) => s.far(g, k)), 0, 0, W, H);
  s.mid?.(ctx, k);
  if (indoor && s.far && cfg.weather === 'rain') rainOutside(ctx, 0, 0, W, H * 0.76, t);
  const near = sceneLayer(`near|${key}`, res, tod, indoor, (g) => {
    // Grass at the front is left out of the picture, it moves in the wind
    const paint = () => {
      g.canvas.tufts = collectTufts(() => s.near(g, k));
    };
    // In a room the windows, plants and lamps are left out too
    g.canvas.room = indoor ? collectRoom(paint) : paint();
  }, s.lights && ((g) => s.lights(g, k)));
  const { room } = near;
  if (room?.windows.length) rainsOutside.add(id);
  room?.windows.forEach((w) => windowView(ctx, w, k, res));
  ctx.drawImage(near, 0, 0, W, H);
  if (room) {
    room.windows.forEach((w) => curtains(ctx, w, k, res));
    plants(ctx, room.plants, k, res);
    lamps(ctx, room.lamps, k);
  }
  const open = !flat && !s.space && !indoor;
  if (open) {
    cloudShadows(ctx, id, tod, t, cfg.cloudSpeed ?? 1);
    liveTufts(ctx, near.tufts, tod, t, res);
  }
  // Where the road runs behind the furniture, the traffic comes first
  cfg.traffic?.();
  s.live?.(ctx, k);
  if (room) {
    if (k.extra) ROOMS[id]?.live(ctx, k);
    sunbeams(ctx, room.windows, k);
  }
  if (open && k.extra) {
    fallingLeaves(ctx, trees, tod, t);
    if (!s.spooky) lightShafts(ctx, k.sun, tod, t);
  }
  return true;
}
