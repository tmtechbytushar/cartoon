import { propAt, renderProp, renderSceneBackground, renderSceneForegroundAndAtmosphere } from '../engine/sceneRenderer';
import { evaluateActorAtTime, renderCharacter } from '../engine/characterRenderer';
import { cameraAt, clamp, ease, elephantAt, FINALE, LOOKS, SELFIE, WISH } from './loginFilm';

const W = 960;
const H = 540;
const TAU = Math.PI * 2;
const IRIS = 0.42;
const FONT = '"Hind Siliguri", "Nirmala UI", sans-serif';
const PROPS = { cow: {}, cat: {}, elephant: {} };
const NIGHT = '#090d16';
/** The same "random" number for the same n, so every frame agrees. */
const chance = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Up quickly, a little too far, and back. */
const pop = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 1.5) * (1 - u));

function star(ctx, x, y, r, turn = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = turn + (i * TAU) / 8;
    const d = i % 2 ? r * 0.28 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fill();
}

/** Sparks that circle the farmer, then burst. */
function magic(ctx, t, x, y) {
  const build = clamp((t - 3.3) / (WISH - 3.3));
  const after = t - WISH;
  if (build <= 0 || after > 1.3) return;
  ctx.save();
  for (let i = 0; i < 34; i++) {
    const a = chance(i) * TAU + t * (after < 0 ? 5 : 1);
    const reach = after < 0 ? 105 * (1 - build * 0.55) * (0.6 + chance(i + 50) * 0.6) : 40 + 300 * ease(clamp(after)) * (0.4 + chance(i + 50));
    ctx.globalAlpha = after < 0 ? build : clamp(1.2 - after);
    ctx.fillStyle = ['#ffe9a0', '#ffffff', '#ffc83c'][i % 3];
    star(ctx, x + Math.cos(a) * reach, y + Math.sin(a) * reach * 0.95, 3 + chance(i + 90) * 7, a);
  }
  ctx.restore();
}

function flash(ctx, since, length = 0.7) {
  if (since < 0 || since > length) return;
  ctx.fillStyle = `rgba(255, 252, 240, ${(1 - since / length) ** 1.6})`;
  ctx.fillRect(-W, -H, W * 3, H * 3);
}

/** The film's last word, on the cinema's own screen. */
function title(ctx, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(180, 56, 600, 248);
  ctx.clip();
  const back = ctx.createRadialGradient(480, 180, 20, 480, 180, 360);
  back.addColorStop(0, '#3b4fb8');
  back.addColorStop(1, '#141a48');
  ctx.fillStyle = back;
  ctx.fillRect(180, 56, 600, 248);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12 + t * 0.12;
    ctx.beginPath();
    ctx.moveTo(480, 180);
    ctx.lineTo(480 + Math.cos(a) * 420, 180 + Math.sin(a) * 420);
    ctx.lineTo(480 + Math.cos(a + 0.24) * 420, 180 + Math.sin(a + 0.24) * 420);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const write = (text, y, size, color, from) => {
    const s = pop(clamp((t - from) / 0.6));
    if (!s) return;
    ctx.save();
    ctx.translate(480, y);
    ctx.scale(s, s);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.fillStyle = 'rgba(6,10,40,0.6)';
    ctx.fillText(text, 0, 4);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  write('এবার গল্পটা', 126, 44, '#ffffff', 0.35);
  write('আপনার!', 206, 88, '#ffd45c', 0.8);
  ctx.restore();
}

function confetti(ctx, t) {
  const s = t - FINALE + 0.6;
  if (s < 0) return;
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1;
    const x = 480 + side * (470 - s * (120 + chance(i) * 420)) + Math.sin(s * 5 + i) * 8;
    const y = 470 - s * (560 + chance(i + 7) * 420) + s * s * 520;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s * (3 + chance(i + 20) * 7));
    ctx.scale(1, Math.cos(s * 9 + i));
    ctx.fillStyle = ['#ffd45c', '#ff5a7a', '#4ac8ff', '#6ae08a', '#ffffff'][i % 5];
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
}

/** A space helmet. */
function helmet(ctx, x, y, r) {
  const glass = ctx.createRadialGradient(x - r * 0.32, y - r * 0.37, r * 0.1, x, y, r);
  glass.addColorStop(0, 'rgba(255,255,255,0.24)');
  glass.addColorStop(0.5, 'rgba(170,215,255,0.03)');
  glass.addColorStop(1, 'rgba(170,215,255,0.32)');
  ctx.fillStyle = glass;
  ctx.strokeStyle = 'rgba(235,246,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

/** One part of a shot in the scene's own 960x540 measure. */
function stage(ctx, shot, part, t, chars, res) {
  const scene = { id: part.scene, groundY: part.groundY };
  renderSceneBackground(ctx, scene, part.tod, t + 20, { res }, { clock: { local: t, length: 0 }, traffic: false });
  if (shot.id === 'yours') title(ctx, t);
  (part.props || []).forEach((p) => {
    const hop = shot.id === 'moon' && t > 4.1 ? Math.abs(Math.sin((t - 4.1) * 2.1)) * 46 : 0;
    renderProp(ctx, { ...p, y: p.y - hop }, PROPS, false, t);
    if (p.propId === 'cat') helmet(ctx, p.x - 7, p.y - hop - 22, 21);
  });
  const elephant = shot.id === 'elephant' ? propAt(elephantAt(t), t) : null;
  if (elephant) renderProp(ctx, elephant, PROPS, false, t);

  part.actors.forEach(([id, flipX, blocks]) => {
    const meta = chars[id];
    if (!meta) return;
    const actor = { instanceId: id, characterId: id, x: blocks[0].fromX, y: blocks[0].fromY, scale: 1.08 * (meta.defaultScale || 1), flipX, colors: LOOKS[id] || {}, blocks };
    const now = evaluateActorAtTime(actor, t);
    ctx.save();
    if (id === 'petni' && shot.id === 'ghost') {
      ctx.globalAlpha = clamp((t - 3.55) / 0.35);
      if (t < 3.55) now.action = 'hide';
    }
    if (shot.id === 'moon') {
      // Hardly any weight up here: comes down slowly, hops high
      const fall = (1 - ease(clamp(t / 0.95))) * 190;
      now.y -= t < 0.95 ? fall : t > 4.1 ? Math.abs(Math.sin((t - 4.1) * 2.6)) * 78 : 0;
    }
    if (elephant && id === 'nadia') [now.x, now.y] = [elephant.x - 34, elephant.y - 118 + Math.sin(t * 6) * (elephant.speed ? 2 : 0)];
    if (elephant && id === 'sajid' && t > 7.8) {
      const u = clamp((t - 7.8) / 0.8);
      now.x = 640 + (elephant.x + 26 - 640) * u;
      now.y = 466 + (elephant.y - 118 - 466) * u - Math.sin(u * Math.PI) * 90;
      if (u >= 1) now.autoFlip = false;
    }
    renderCharacter(ctx, actor, meta, now, t, {});
    if (shot.id === 'moon') helmet(ctx, now.x + 2, now.y - (t < 0.95 ? 116 : 99), 38);
    ctx.restore();
  });
  renderSceneForegroundAndAtmosphere(ctx, scene, part.tod, t, {});
  if (shot.id === 'king') magic(ctx, t, 430, 380);
}

/** Paints one moment of the film over the whole canvas. */
export function paintFilm(ctx, shot, time, chars, { still } = {}) {
  const { width, height } = ctx.canvas;
  const photo = shot.id === 'ghost' && time >= SELFIE;
  const t = photo ? SELFIE : time;
  const part = shot.parts.find((p) => t < (p.until ?? Infinity));
  const base = Math.max(width / W, height / H);
  const closest = Math.max(...shot.camera.map((c) => c[1]));
  // One sharpness for the whole shot: zooming must not repaint the scenery
  const res = Math.min(2, Math.max(0.35, Math.ceil(base * Math.min(closest, 1.4) * 4) / 4));

  const [zoom, cx, cy] = cameraAt(shot, t);
  const k = base * zoom;
  let shake = 0;
  if (shot.id === 'ghost') shake = Math.max(0, 1 - Math.abs(t - 3.75) / 0.45) * 7;
  if (shot.id === 'elephant' && t > 3 && t < 5) shake = Math.abs(Math.sin(t * 9)) * 2.4;
  if (still) shake = 0;
  const x = clamp(width / 2 - cx * k + Math.sin(t * 71) * shake * base, width - W * k, 0);
  const y = clamp(height / 2 - cy * k + Math.cos(t * 83) * shake * base, height - H * k, 0);

  if (!photo) {
    ctx.setTransform(k, 0, 0, k, x, y);
    stage(ctx, shot, part, t, chars, res);
    if (shot.id === 'king') flash(ctx, t - WISH);
    if (shot.id === 'yours') confetti(ctx, t);
  } else {
    // The selfie: the picture freezes and becomes a print
    const s = time - SELFIE;
    const u = ease(clamp(s / 0.5));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#e8b04a';
    ctx.fillRect(0, 0, width, height);
    const side = Math.min(width, height * 1.25);
    const [pw, ph] = [width + (side * 0.74 - width) * u, height + (side * 0.52 - height) * u];
    ctx.translate(width / 2, height / 2 - side * 0.035 * u);
    ctx.rotate(-0.07 * u);
    const rim = side * 0.026 * u;
    ctx.fillStyle = 'rgba(60,34,8,0.3)';
    ctx.fillRect(-pw / 2 - rim + 8 * u, -ph / 2 - rim + 12 * u, pw + rim * 2, ph + rim * 5);
    ctx.fillStyle = '#fffdf6';
    ctx.fillRect(-pw / 2 - rim, -ph / 2 - rim, pw + rim * 2, ph + rim * 5);
    ctx.font = `700 ${rim * 2.1}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#33211a';
    if (u > 0.05) ctx.fillText('আমি আর আমার নতুন বন্ধু', 0, ph / 2 + rim * 2.1);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-pw / 2, -ph / 2, pw, ph);
    ctx.clip();
    const f = Math.max(pw / width, ph / height);
    ctx.transform(k * f, 0, 0, k * f, (x - width / 2) * f, (y - height / 2) * f);
    stage(ctx, shot, part, t, chars, res);
    ctx.restore();
    ctx.setTransform(k, 0, 0, k, x, y);
    flash(ctx, s, 0.5);
  }

  // Cartoon iris between the shots
  const length = shot.to - shot.from;
  const open = still ? 1 : Math.min(time, length - time) / IRIS;
  if (open < 1) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = NIGHT;
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.arc(width / 2, height * 0.56, Math.max(0, ease(clamp(open))) * Math.hypot(width, height) * 0.58, 0, TAU, true);
    ctx.fill();
  }
}
