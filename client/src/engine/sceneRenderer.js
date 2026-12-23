// Scene entry points: background, road vehicles, weather, colour mood and props.

import { paintGrade } from './sceneArt.js';
import { drawScene, isIndoor } from './scenes.js';
import { lg, oval, path, line, rect, glow, tuft } from './sceneKit.js';
import { drawProBench, drawProChair, drawProTable } from './furniture.js';
import { drawBus, drawCng, drawMicro, drawTruck, drawTrain } from './vehicles.js';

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
  return { 'railway-station': 'train', town: 'road-mix', 'rickshaw-street': 'cng' }[id] || 'none';
}

const ROAD_Y = { town: 438, village: 430, bazar: 412, 'rickshaw-street': 436, forest: 416, airport: 390 };

function drawVehicles(ctx, scene, type, tod, t, cfg) {
  const id = scene?.id || 'village';
  // The station draws its train on the tracks, behind the platform
  if (type === 'none' || (id === 'railway-station' && type === 'train')) return;
  const go = cfg.vehicleMotion !== 'stopped';
  const y = ROAD_Y[id] ?? (scene?.groundY || 436) - 12;
  const pass = (speed, start, w) => ((t * speed + start) % (STAGE_WIDTH + w)) - w / 2;
  if (type === 'train') {
    const ty = Math.min(396, y - 20);
    rect(ctx, '#8d8078', 0, ty - 6, STAGE_WIDTH, 14);
    for (let x = 0; x < STAGE_WIDTH; x += 24) rect(ctx, '#5f4433', x, ty - 1, 13, 7);
    rect(ctx, '#d5dbe2', 0, ty - 2, STAGE_WIDTH, 2.4);
    drawTrain(ctx, go ? (t * 145) % (STAGE_WIDTH + 1700) : 900, ty, t, go, tod);
  } else if (type === 'micro') drawMicro(ctx, go ? pass(110, 200, 420) : 735, y, t, go, tod, 1, 0.92);
  else if (type === 'cng') drawCng(ctx, go ? pass(96, 160, 360) : 700, y, t, go, tod, 1, 0.95);
  else if (type === 'bus') drawBus(ctx, go ? pass(95, 120, 560) : 690, y, t, go, tod, 1, 0.9);
  else if (type === 'truck') drawTruck(ctx, go ? pass(88, 260, 540) : 710, y, t, go, tod, 1, 0.86);
  else if (type === 'road-mix') {
    drawBus(ctx, go ? STAGE_WIDTH - pass(82, 130, 760) : 250, y - 8, t, go, tod, go ? -1 : 1, 0.86);
    drawCng(ctx, go ? pass(112, 300, 620) : 770, y + 8, t, go, tod, go ? 1 : -1, 0.95);
  }
}

const TIMES = ['day', 'sunset', 'night'];

export function renderSceneBackground(ctx, scene, timeOfDay = 'day', t = 0, sceneSettings = {}) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}) };
  const tod = TIMES.includes(timeOfDay) ? timeOfDay : 'day';
  const vehicle = resolveVehicle(scene?.id, cfg.vehicleType);
  ctx.save();
  if (!drawScene(ctx, scene?.id, tod, t, cfg, vehicle)) drawScene(ctx, 'village', tod, t, cfg, vehicle);
  ctx.restore();
  ctx.save();
  drawVehicles(ctx, scene, vehicle, tod, t, cfg);
  ctx.restore();
}

const FRONT = { 'sea-beach': 'shells', 'wedding-stage': 'lamps', 'haunted-bari': 'dark' };
const PAVED = ['town', 'railway-station', 'rooftop', 'launch-ghat', 'rickshaw-street', 'haor-bridge', 'bazar', 'eid-mela'];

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
  const night = tod === 'night' || kind === 'dark';
  for (let i = 0; i < 17; i++) {
    const x = i * 60 + ((i * 37) % 23);
    const s = Math.sin(t * 1.7 + x * 0.03) * 0.05;
    ctx.save();
    ctx.translate(x, 546);
    ctx.transform(1, 0, s, 1, 0, 0);
    ctx.globalAlpha = 0.96;
    tuft(ctx, 0, 0, 1.15 + (i % 3) * 0.32, night ? 'deep' : 'green', i + 1);
    ctx.restore();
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

  // 2. Weather & Particle Atmosphere
  if (cfg.weather === 'rain') {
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
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 73 + t * 220) % (STAGE_WIDTH + 80)) - 40;
      const ry = ((i * 97 + t * 620) % STAGE_HEIGHT);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 22);
      ctx.stroke();

      // Ground raindrop splash ripples
      if (i < 16) {
        const spX = (i * 63 + 30) % STAGE_WIDTH;
        const spY = 445 + (i % 4) * 20;
        const r = ((t * 3 + i * 0.4) % 1) * 12;
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.45 * (1 - r / 12)})`;
        ctx.beginPath();
        ctx.ellipse(spX, spY, r, r * 0.32, 0, 0, Math.PI * 2);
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

export function renderProp(ctx, propInstance, catalogMap, isSelected = false) {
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
    const bw = propInstance.propId === 'wooden-bench' ? 164 : propInstance.propId === 'wooden-table' ? 120 : 54;
    const bh = propInstance.propId?.startsWith('wooden-') ? 72 : 46;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-bw / 2, -bh + 18, bw, bh);
  }
  ctx.restore();
}

export { STAGE_WIDTH, STAGE_HEIGHT };
