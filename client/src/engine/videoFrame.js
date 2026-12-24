// The shape of the video: 16:9, 9:16, 4:5 or 1:1. Scenes stay 960x540; other shapes show
// a part of them that follows the people, or the whole scene over a blurred backdrop.

const STAGE_W = 960;
const STAGE_H = 540;

/** w, h: size of the finished picture in units; Full HD is twice that. */
export const FRAMES = [
  { id: '16:9', w: 960, h: 540, name: 'চওড়া', use: 'YouTube, টিভি' },
  { id: '9:16', w: 540, h: 960, name: 'ফোনের মতো লম্বা', use: 'Shorts, Reels, TikTok' },
  { id: '4:5', w: 540, h: 675, name: 'একটু লম্বা', use: 'Facebook, Instagram পোস্ট' },
  { id: '1:1', w: 540, h: 540, name: 'চারকোনা', use: 'Facebook, Instagram পোস্ট' },
];

export const frameOf = (project) => FRAMES.find((f) => f.id === project?.frame) || FRAMES[0];

const STORE = 'toongram_video_frame';
/** The shape and camera chosen last; new stories start with them. */
export function savedFrame() {
  try {
    const { frame, frameFit } = JSON.parse(localStorage.getItem(STORE)) || {};
    if (FRAMES.some((f) => f.id === frame)) return { frame, frameFit: frameFit === 'whole' ? 'whole' : 'follow' };
  } catch {}
  return {};
}
export function saveFrame(choice) {
  try {
    localStorage.setItem(STORE, JSON.stringify(choice));
  } catch {}
}

/**
 * Where the stage lies in the picture: scale, and the place of its top left corner in frame units.
 * `left`: first stage column that is shown when the camera follows the people.
 */
export function placeStage(frame, fit, left) {
  if (fit === 'whole' && frame.id !== '16:9') {
    const k = frame.w / STAGE_W;
    return { k, x: 0, y: (frame.h - STAGE_H * k) * 0.44, whole: true };
  }
  const k = frame.h / STAGE_H;
  return { k, x: -left * k, y: 0, whole: false };
}

const STEP = 0.1; // seconds between two looks at the scene
const GLIDE = 0.8; // the camera needs about this long from one place to the next
const EDGE = 58; // half a person

/**
 * A camera that keeps the ones who matter in the picture. The same moment always gives the same place,
 * so the preview, a jump on the timeline and the finished video agree.
 *   peopleAt(t): [{ x, speaking, moving }] in stage units, only those who can be seen
 *   sceneAt(t): { start, end } of the scene clip: the camera never glides across a cut
 */
export function createCamera({ width, peopleAt, sceneAt }) {
  const known = new Map();
  const max = STAGE_W - width;
  const speaks = (t) => peopleAt(t).filter((p) => p.speaking).map((p) => p.key);

  const lookAt = (n) => {
    if (known.has(n)) return known.get(n);
    const t = n * STEP;
    const scene = sceneAt(t);
    const people = peopleAt(t).filter((p) => p.x > -10 && p.x < STAGE_W + 10).sort((a, b) => a.x - b.x);
    let center = STAGE_W / 2;
    if (people.length > 0) {
      const inScene = (s) => s >= scene.start && s < scene.end;
      const near = new Set([-1.6, -0.8, 0.8].map((d) => t + d).filter(inScene).flatMap(speaks));
      const weigh = (p) => (p.speaking ? 12 : near.has(p.key) ? 4 : 1) + (p.moving ? 1.5 : 0);
      let best = -1;
      for (let i = 0; i < people.length; i++) {
        let sum = 0;
        for (let j = i; j < people.length && (j === i || people[j].x - people[i].x <= width - 2 * EDGE); j++) {
          sum += weigh(people[j]);
          if (sum > best + 0.01) {
            best = sum;
            center = (people[i].x + people[j].x) / 2;
          }
        }
      }
    }
    const left = Math.max(0, Math.min(max, center - width / 2));
    if (known.size > 20000) known.clear();
    known.set(n, left);
    return left;
  };

  return (t) => {
    if (max <= 0) return 0;
    const { start, end } = sceneAt(t);
    const first = Math.ceil(start / STEP - 1e-6);
    const last = Math.max(first, Math.ceil(end / STEP - 1e-6) - 1);
    let sum = 0;
    let weight = 0;
    for (let n = Math.ceil((t - GLIDE) / STEP); n * STEP <= t + GLIDE; n++) {
      const w = 1 - Math.abs(n * STEP - t) / GLIDE;
      if (w <= 0) continue;
      sum += w * lookAt(Math.max(first, Math.min(last, n)));
      weight += w;
    }
    return weight ? sum / weight : lookAt(first);
  };
}

let small = null;
/** Fills what the whole scene leaves empty with a dark, blurred copy of it. Call after the stage is drawn. */
export function drawBackdrop(ctx, frame, place, px) {
  small ??= document.createElement('canvas');
  small.width = 40;
  small.height = 24;
  const s = small.getContext('2d');
  s.imageSmoothingEnabled = true;
  s.drawImage(ctx.canvas, 0, place.y * px, frame.w * px, STAGE_H * place.k * px, 0, 0, 40, 24);
  s.fillStyle = 'rgba(8, 12, 24, 0.5)';
  s.fillRect(0, 0, 40, 24);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const cover = Math.max(frame.w / 40, frame.h / 24) * 1.06;
  ctx.drawImage(small, (frame.w - 40 * cover) / 2, (frame.h - 24 * cover) / 2, 40 * cover, 24 * cover);
  ctx.restore();
}

/** Size and place of the subtitles for a picture. */
export function subtitleStyle(frame, place) {
  if (frame.id === '16:9') return { font: 16.5, line: 23, width: 780, box: 860, words: 14, rows: 2, bottom: STAGE_H - 16 };
  const tall = frame.id === '9:16';
  const size = tall ? 24 : 20;
  const style = { font: size, line: Math.round(size * 1.38), width: frame.w - 74, box: frame.w - 28, words: 8, rows: 3, bottom: frame.h - (tall ? 40 : 16) };
  // Below the picture when there is room for it
  const under = place.y + STAGE_H * place.k;
  if (place.whole && frame.h - under > 110) return { ...style, top: under + 18 };
  return style;
}
