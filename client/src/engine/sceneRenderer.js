// Scene entry points: background, road vehicles, weather, colour mood and props.

import { paintGrade } from './sceneArt.js';
import { drawScene, hasView, isIndoor } from './scenes.js';
import { lg, oval, path, line, rect, glow, smoke } from './sceneKit.js';
import { airSpecks, windTuft } from './sceneLife.js';
import { drawProBench, drawProChair, drawProTable } from './furniture.js';
import { drawBus, drawCng, drawMicro, drawTruck, drawTrain, travel } from './vehicles.js';
import { HAS_LETTERS, ITEMS, drawItem, itemBox } from './items.js';

const STAGE_WIDTH = 960;
const STAGE_HEIGHT = 540;

export const DEFAULT_SCENE_SETTINGS = {
  weather: 'clear', // 'clear' | 'rain' | 'fog' | 'fireflies' | 'petals'
  moodTint: 'none', // 'none' | 'warm' | 'cool' | 'vintage' | 'vibrant'
  customSignText: '',
  cameraZoom: 1.0,
  cameraPanX: 0,
  showForeground: true,
  showWildlife: true,
  extraDetails: true,
  showFurniture: true,
  vehicleType: 'auto', // 'auto' | 'none' | 'micro' | 'bus' | 'truck' | 'train' | 'road-mix'
  vehicleMotion: 'moving', // 'moving' | 'stopped'
  cloudSpeed: 1.0,
};

function resolveVehicle(id, type) {
  if (type && type !== 'auto') return type;
  return { 'railway-station': 'train', town: 'road-mix', 'rickshaw-street': 'cng', highway: 'road-mix', 'marine-drive': 'micro', flyover: 'road-mix' }[id] || 'none';
}

// Wheels of the traffic, on the far lane so that people have room in front
const ROAD_Y = { town: 436, village: 432, bazar: 408, 'rickshaw-street': 440, forest: 414, airport: 390, 'paddy-field': 434, highway: 438, abasik: 440 };
const BEHIND_FURNITURE = new Set(['bazar']);

/** How far down the stage the traffic runs, to draw people behind or in front of it. Null: part of the scene. */
export function trafficDepth(scene, sceneSettings = {}) {
  const id = scene?.id || 'village';
  const type = resolveVehicle(id, sceneSettings.vehicleType);
  if (type === 'none' || BEHIND_FURNITURE.has(id) || (id === 'railway-station' && type === 'train')) return null;
  return ROAD_Y[id] ?? (scene?.groundY || 436) - 14;
}

export function renderTraffic(ctx, scene, timeOfDay, t, sceneSettings, clock) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}), clock: clock || { local: t + 5, length: 0 } };
  const id = scene?.id || 'village';
  ctx.save();
  drawVehicles(ctx, scene, resolveVehicle(id, cfg.vehicleType), TIMES.includes(timeOfDay) ? timeOfDay : 'day', t, cfg);
  ctx.restore();
}

// kind: [width, scale, speed, where it stops]
const ROAD = { micro: [300, 0.84, 170, 745], cng: [210, 0.88, 140, 730], bus: [440, 0.82, 150, 690], truck: [400, 0.8, 130, 700] };
const DRAW = { micro: drawMicro, cng: drawCng, bus: drawBus, truck: drawTruck };
export const TRAIN_RUN = { rest: 900, enter: -30, exit: STAGE_WIDTH + 1360, speed: 330, gap: 500 };

/** Where the scene's vehicles are at this moment. The picture and the engine sounds both follow this. */
export function vehiclesAt(scene, sceneSettings, clock) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}), clock };
  const type = resolveVehicle(scene?.id || 'village', cfg.vehicleType);
  const parked = cfg.vehicleMotion === 'stopped' && type !== 'jam';
  const one = (kind, rest) => {
    const [w, scale, speed, stop] = ROAD[kind];
    return { kind, scale, dir: 1, dy: 0, width: w, parked, ...travel(cfg, { rest: rest ?? stop, enter: -w * 0.6, exit: STAGE_WIDTH + w * 0.6, speed }) };
  };
  if (type === 'train') return [{ kind: 'train', parked, ...travel(cfg, TRAIN_RUN) }];
  // Traffic jam: everybody waits behind each other
  if (type === 'jam') return [{ kind: 'cng', scale: 0.88, dir: 1, dy: 0, x: 965, moving: false }, one('micro', 770)];
  if (ROAD[type]) return [one(type)];
  if (type !== 'road-mix') return [];
  const list = [
    { kind: 'bus', scale: 0.78, dir: -1, dy: -8, parked, ...travel(cfg, { rest: 250, enter: STAGE_WIDTH + 200, exit: -260, speed: 165, gap: 420 }) },
    // Autorickshaws keep off the highway, trucks do not
    scene?.id === 'highway'
      ? { kind: 'truck', scale: 0.8, dir: 1, dy: 6, parked, ...travel(cfg, { rest: 770, enter: -250, exit: STAGE_WIDTH + 250, speed: 180, gap: 260, delay: 1.4 }) }
      : { kind: 'cng', scale: 0.84, dir: 1, dy: 6, parked, ...travel(cfg, { rest: 770, enter: -110, exit: STAGE_WIDTH + 120, speed: 190, gap: 260, delay: 2.2 }) },
  ];
  if (cfg.vehicleMotion !== 'stopped') list.push({ kind: 'micro', scale: 0.8, dir: 1, dy: 6, parked, ...travel(cfg, { rest: 480, enter: -160, exit: STAGE_WIDTH + 170, speed: 215, gap: 900, delay: 6.4 }) });
  return list;
}

function drawVehicles(ctx, scene, type, tod, t, cfg) {
  const id = scene?.id || 'village';
  // The station draws its train on the tracks, behind the platform
  if (type === 'none' || (id === 'railway-station' && type === 'train')) return;
  const y = ROAD_Y[id] ?? (scene?.groundY || 436) - 14;
  vehiclesAt(scene, cfg, cfg.clock).forEach(({ kind, x, moving, scale, dir, dy, width }) => {
    if (kind === 'train') {
      const ty = Math.min(396, y - 20);
      rect(ctx, '#8d8078', 0, ty - 6, STAGE_WIDTH, 14);
      for (let sx = 0; sx < STAGE_WIDTH; sx += 24) rect(ctx, '#5f4433', sx, ty - 1, 13, 7);
      rect(ctx, '#d5dbe2', 0, ty - 2, STAGE_WIDTH, 2.4);
      drawTrain(ctx, x, ty, t, moving, tod, cfg.vehicleLook === 'ghost');
      return;
    }
    DRAW[kind](ctx, x, y + dy, t, moving, tod, dir, scale);
    if (cfg.vehicleLook === 'broken' && !moving && width) {
      // Steam from the bonnet
      smoke(ctx, x + width * 0.36, y - 62 * scale, t, 7);
      smoke(ctx, x + width * 0.42, y - 58 * scale, t + 0.7, 5);
    }
  });
}

const TIMES = ['day', 'sunset', 'night'];

/** clock: { local, length } seconds into the scene clip and its length. traffic: false when the caller draws it. */
export function renderSceneBackground(ctx, scene, timeOfDay = 'day', t = 0, sceneSettings = {}, { clock, traffic = true } = {}) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}), clock: clock || { local: t + 5, length: 0 } };
  const id = scene?.id || 'village';
  const tod = TIMES.includes(timeOfDay) ? timeOfDay : 'day';
  const vehicle = resolveVehicle(id, cfg.vehicleType);
  if (BEHIND_FURNITURE.has(id)) cfg.traffic = () => drawVehicles(ctx, scene, vehicle, tod, t, cfg);
  ctx.save();
  if (!drawScene(ctx, scene?.id, tod, t, cfg, vehicle)) drawScene(ctx, 'village', tod, t, cfg, vehicle);
  ctx.restore();
  if (traffic && !cfg.traffic) renderTraffic(ctx, scene, tod, t, cfg, cfg.clock);
}

const FRONT = { 'sea-beach': 'shells', 'wedding-stage': 'lamps', 'haunted-bari': 'dark', koborsthan: 'dark', 'saint-martin': 'shells' };
const PAVED = ['town', 'railway-station', 'rooftop', 'launch-ghat', 'rickshaw-street', 'haor-bridge', 'bazar', 'eid-mela', 'uthan', 'highway', 'bus-stand', 'bosti', 'metro-station', 'petrol-pump', 'nirman', 'somudro-bondor', 'itvata', 'shahid-minar', 'smriti-soudho', 'mandir', 'abasik', 'rajprasad', 'morubhumi', 'borofer-desh', 'chander-desh', 'circus', 'padma-char', 'nirjon-dwip', 'bonya-gram', 'cha-dokan',
  'goyal-ghor', 'kumor-para', 'kamar-shala', 'tat-polli', 'dhan-marai', 'kheya-ghat', 'jele-polli', 'marine-drive', 'batighor', 'jaflong', 'ratargul', 'sajek', 'jhulonto-setu', 'agneogiri', 'krishnochura-poth', 'padma-setu', 'flyover', 'new-market', 'boi-mela', 'boishakhi-mela', 'concert', 'shooting-spot', 'macher-bazar', 'gorur-hat', 'school-gate', 'cafe-bahir', 'fuchka-corner',
  'lalbagh-kella', 'ahsan-monjil', 'songshod-bhaban', 'purono-bihar', 'fire-station', 'nouka-baich', 'chhad-bagan', 'megher-desh', 'mishtir-desh', 'mongol-groho', 'borof-prasad', 'jolodossu-jahaj', 'bhobissot-shohor', 'cowboy-shohor'];

function drawForeground(ctx, id, tod, t) {
  const kind = FRONT[id];
  if (kind === 'lamps') {
    [95, 260, 700, 865].forEach((x, i) => {
      glow(ctx, x, 508, 46, '255,200,110', 0.5);
      path(ctx, lg(ctx, x - 20, 0, x + 20, 0, '#9a6a1f', '#ffe08a', '#a87426'), `M${x - 22} 518 Q${x} 512 ${x + 22} 518 Q${x + 14} 534 ${x} 534 Q${x - 14} 534 ${x - 22} 518 Z`);
      const s = Math.sin(t * 9 + i * 2) * 1.6;
      path(ctx, '#ff9a3c', `M${x - 6} 516 Q${x - 8 + s} 502 ${x + s} 492 Q${x + 8 + s} 504 ${x + 6} 516 Z`);
      path(ctx, '#fff3b8', `M${x - 3} 516 Q${x - 3 + s} 507 ${x + s * 0.7} 501 Q${x + 4} 508 ${x + 3} 516 Z`);
    });
    return;
  }
  if (kind === 'shells') {
    [[120, 516, '#f7b9a8'], [340, 526, '#fff0d8'], [670, 520, '#f3a17c'], [840, 528, '#f4e3ee']].forEach(([x, y, c]) => {
      oval(ctx, 'rgba(110,70,30,0.3)', x + 2, y + 1, 11, 3);
      path(ctx, c, `M${x} ${y} L${x - 11} ${y - 6} Q${x - 8} ${y - 15} ${x} ${y - 15} Q${x + 8} ${y - 15} ${x + 11} ${y - 6} Z`);
      line(ctx, 'rgba(130,60,50,0.4)', 1, [[x, y], [x - 6, y - 12]], [[x, y], [x, y - 14]], [[x, y], [x + 6, y - 12]]);
    });
    return;
  }
  if (isIndoor(id) || PAVED.includes(id)) return;
  const tone = tod === 'night' || kind === 'dark' ? 'deep' : 'green';
  const res = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
  for (let i = 0; i < 17; i++) {
    const x = i * 60 + ((i * 37) % 23);
    windTuft(ctx, x - 26, 548, 0.95 + (i % 4) * 0.2, 'deep', i + 5, tod, t + 0.4, res);
    windTuft(ctx, x, 546, 1.15 + (i % 3) * 0.32, tone, i + 1, tod, t, res);
  }
}

/**
 * Renders Foreground Parallax Depth, Weather Particles (Rain / Fog / Fireflies / Petals) & Cinema Mood Grading
 * Drawn AFTER characters for true multi-layer 2.5D cinema look!
 */
export function renderSceneForegroundAndAtmosphere(
  ctx,
  scene,
  timeOfDay = 'day',
  t = 0,
  sceneSettings = {}
) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}) };
  const id = scene?.id || 'village';

  // 1. Something close to the camera, out of the way of the characters
  if (cfg.showForeground) drawForeground(ctx, id, timeOfDay, t);
  if (cfg.extraDetails !== false && cfg.weather === 'clear') airSpecks(ctx, id, timeOfDay, t, isIndoor(id));

  // 2. Weather & Particle Atmosphere
  if (cfg.weather === 'rain' && !hasView(id)) {
    ctx.save();
    if (!isIndoor(id)) {
      // Overcast light: dulls the sun and the blue sky, most at the top
      const dull = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
      dull.addColorStop(0, 'rgba(71, 85, 105, 0.72)');
      dull.addColorStop(0.5, 'rgba(71, 85, 105, 0.34)');
      dull.addColorStop(1, 'rgba(51, 65, 85, 0.24)');
      ctx.fillStyle = dull;
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    }
    // Far, middle and near drops: [how many, length, width, speed, strength]
    ctx.lineCap = 'round';
    [[90, 11, 0.8, 520, 0.32], [60, 19, 1.3, 700, 0.44], [26, 34, 2, 940, 0.5]].forEach(([n, len, width, speed, a], row) => {
      ctx.strokeStyle = `rgba(206, 234, 252, ${a})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const ry = ((i * 97 + row * 41 + t * speed * (0.94 + (i % 5) * 0.03)) % (STAGE_HEIGHT + 60)) - 40;
        const rx = ((i * 173 + row * 59 - ry * 0.3 + STAGE_WIDTH * 2) % (STAGE_WIDTH + 80)) - 40;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - len * 0.3, ry + len);
      }
      ctx.stroke();
    });
    if (!isIndoor(id)) {
      // Rings and small crowns where the drops land
      for (let i = 0; i < 30; i++) {
        const life = t * 1.9 + i * 0.37;
        const u = life % 1;
        const spX = (i * 137 + Math.floor(life) * 211) % STAGE_WIDTH;
        const spY = 428 + ((i * 29 + Math.floor(life) * 17) % 104);
        const q = 0.6 + (spY - 428) / 130;
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.55 * (1 - u)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(spX, spY, 2 + u * 13 * q, (2 + u * 13 * q) * 0.32, 0, 0, Math.PI * 2);
        if (u < 0.4) [-1, 0, 1].forEach((d) => {
          ctx.moveTo(spX + d * 3 * q, spY - 1);
          ctx.lineTo(spX + d * (3 + u * 12) * q, spY - (4 + Math.sin(u * 7.8) * 7) * q);
        });
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (cfg.weather === 'fog') {
    for (let b = 0; b < 3; b++) {
      const fx = ((t * (14 + b * 5) + b * 310) % (STAGE_WIDTH + 400)) - 200;
      const fy = 300 + b * 75;
      const grad = ctx.createRadialGradient(fx, fy, 20, fx, fy, 260);
      grad.addColorStop(0, 'rgba(241, 245, 249, 0.26)');
      grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 180, STAGE_WIDTH, 360);
    }
  } else if (cfg.weather === 'fireflies') {
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const fx = (i * 89 + Math.sin(t * 1.4 + i) * 45 + STAGE_WIDTH) % STAGE_WIDTH;
      const fy = 150 + ((i * 53) % 340) + Math.cos(t * 1.8 + i) * 24;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.5 + i * 1.7));
      // Stacked soft discs: shadowBlur is too slow on phones
      ctx.fillStyle = '#fde047';
      [[9, 0.1], [5.5, 0.22], [2.8, 1]].forEach(([r, a]) => {
        ctx.globalAlpha = glow * a;
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  } else if (cfg.weather === 'petals') {
    const pCols = ['#fb7185', '#facc15', '#f472b6', '#fdba74'];
    for (let i = 0; i < 28; i++) {
      const px = ((i * 67 + t * 42 + Math.sin(t * 2 + i) * 28) % (STAGE_WIDTH + 40)) - 20;
      const py = (i * 83 + t * 75) % STAGE_HEIGHT;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 2 + i);
      ctx.fillStyle = pCols[i % pCols.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Light, night/sunset colour and vignette over the whole frame
  paintGrade(ctx, timeOfDay, isIndoor(id));

  // 3. Cinema Mood Color Grading Overlay
  if (cfg.moodTint === 'warm') {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.11)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (cfg.moodTint === 'cool') {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (cfg.moodTint === 'vintage') {
    ctx.fillStyle = 'rgba(180, 130, 70, 0.18)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (cfg.moodTint === 'vibrant') {
    ctx.fillStyle = 'rgba(236, 72, 153, 0.06)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }
}

const WOODEN_BOX = {
  'wooden-chair': { l: -27, t: -54, r: 27, b: 18 },
  'wooden-table': { l: -60, t: -54, r: 60, b: 18 },
  'wooden-bench': { l: -82, t: -54, r: 82, b: 18 },
};

/**
 * Where a prop is at a moment. Animals may go from their place to moveX, moveY between moveStart and moveEnd,
 * once or back and forth. Gives { x, y, flipX, speed, dist }.
 */
export function propAt(p, time = 0) {
  if (p.moveX === undefined || !ITEMS[p.propId]?.animal) return p;
  const from = p.moveStart ?? p.startTime ?? 0;
  const span = Math.max(0.3, (p.moveEnd ?? from + 4) - from);
  const [dx, dy] = [p.moveX - p.x, (p.moveY ?? p.y) - p.y];
  const way = Math.hypot(dx, dy);
  if (way < 3 || time < from) return p;
  const laps = (time - from) / span;
  const back = p.moveLoop && Math.floor(laps) % 2 === 1;
  const u = p.moveLoop ? laps % 1 : Math.min(1, laps);
  const k = back ? 1 - u : u;
  const left = dx === 0 ? Boolean(p.flipX) : dx < 0;
  const size = p.scale || 1;
  return {
    ...p,
    x: p.x + dx * k,
    y: p.y + dy * k,
    flipX: back ? !left : left,
    speed: p.moveLoop || laps < 1 ? way / span / size : 0,
    dist: ((p.moveLoop ? laps : u) * way) / size,
  };
}

/** Birds and butterflies keep to the air on their way, and wherever there is no ground under them. */
const inAir = (p) => Boolean(ITEMS[p.propId]?.air) && (p.speed > 3 || (p.y < 380 && ['butterfly', 'bat', 'eagle'].includes(p.propId)));

/** Area a prop covers around its x, y. */
export function propBox({ propId, scale = 1, flipX }) {
  let b = WOODEN_BOX[propId] || { l: -27, t: -28, r: 27, b: 18 };
  if (ITEMS[propId]) {
    const i = itemBox(propId);
    const dy = 14 - (ITEMS[propId].h || 0);
    b = { l: i.l, t: i.t + dy, r: i.r, b: i.b + dy };
    if (flipX && !HAS_LETTERS.has(propId)) b = { ...b, l: -i.r, r: -i.l };
  }
  return { l: b.l * scale, t: b.t * scale, r: b.r * scale, b: b.b * scale };
}

export function renderProp(ctx, propInstance, catalogMap, isSelected = false, time = performance.now() / 1000) {
  const meta = catalogMap[propInstance.propId];
  if (!meta) return;
  const { x, y, scale = 1 } = propInstance;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (propInstance.propId === 'wooden-chair') {
    drawProChair(ctx, 0, 12, {
      facing: propInstance.flipX ? 'left' : 'right',
      woodCol: '#78350f',
      cushionCol: '#dc2626',
    });
  } else if (propInstance.propId === 'wooden-table') {
    drawProTable(ctx, 0, 14, 108, {
      topCol: '#b45309',
      edgeCol: '#78350f',
      items: 'none',
    });
  } else if (propInstance.propId === 'wooden-bench') {
    drawProBench(ctx, 0, 12, 152, {
      hasBackrest: true,
      woodMain: '#92400e',
      woodLight: '#b45309',
    });
  } else if (ITEMS[propInstance.propId]) {
    const { h = 0, w } = ITEMS[propInstance.propId];
    const air = inAir(propInstance);
    if (propInstance.propId !== 'papers' && !air && !(ITEMS[propInstance.propId].air && propInstance.y < 380)) {
      ctx.fillStyle = 'rgba(24,14,40,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 14, propInstance.propId === 'tin-sheet' ? 40 : w || 19, w > 40 ? 6.4 : 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(0, 14 - h);
    if (propInstance.flipX && !HAS_LETTERS.has(propInstance.propId)) ctx.scale(-1, 1);
    drawItem(ctx, propInstance.propId, time, { speed: propInstance.speed, dist: propInstance.dist, air });
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b'; // solid, or the emoji itself turns see-through
    ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.emoji, 0, 0);
  }

  if (isSelected) {
    const b = propBox({ ...propInstance, scale: 1 });
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(b.l - 4, b.t - 4, b.r - b.l + 8, b.b - b.t + 8);
  }
  ctx.restore();
}

export { STAGE_WIDTH, STAGE_HEIGHT };
