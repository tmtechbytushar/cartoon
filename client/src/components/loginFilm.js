import { LOGIN_VOICES as V } from './loginVoices';

/**
 * The short film of the sign-in page, played live by the studio's own drawing code.
 * Times are seconds from the start of a shot; the sound (see loginVoices) is one file for the whole film.
 */
const act = (action, from, to, x, y, extra = {}) => ({
  id: `${action}${from}`, action, startTime: from, duration: to - from, fromX: x, toX: extra.toX ?? x, fromY: y, toY: y, expression: 'happy', dialogue: '', ...extra,
});
/** A spoken line, as long as its voice. */
const say = (shotFrom, id, x, y, extra = {}) =>
  act(extra.action || 'talk', V[id].at - shotFrom, V[id].at - shotFrom + V[id].duration + 0.1, x, y, { dialogue: ' ', voiceClip: V[id], ...extra });

export const WISH = 4.5; // the farmer turns into a king
export const SELFIE = 8.7;
export const FINALE = 7.44;
/** The king is still our farmer: same skin, same black hair. */
export const LOOKS = { raja: { hair: '#1f1b18', skin: '#d99b66' } };

export const SHOTS = [
  {
    id: 'king', label: 'কৃষক থেকে রাজা', from: 0, to: 9, still: 6.2,
    // Seconds, zoom, and the point of the scene to look at
    camera: [[0, 1.12, 470, 320], [1, 1.2, 465, 330], [4.4, 1.75, 440, 340], [4.6, 1.75, 440, 330], [5.6, 1.3, 460, 330], [9, 1.02, 480, 300]],
    parts: [
      {
        until: WISH, scene: 'shorshe-khet', groundY: 440, tod: 'day',
        props: [{ propId: 'cow', x: 610, y: 440, scale: 1.05, flipX: true }],
        actors: [['rahim', false, [act('think', 0, 0.9, 430, 446, { expression: 'sad' }), say(0, 'rahim', 430, 446, { expression: 'sad' }), act('shocked', 3.85, 4.6, 430, 446, { expression: 'surprised' })]]],
      },
      {
        scene: 'rajprasad', groundY: 450, tod: 'day',
        props: [{ propId: 'cow', x: 610, y: 440, scale: 1.05, flipX: true }],
        actors: [
          ['chowkidar', false, [act('salute', 4, 9, 262, 440, { expression: 'neutral' })]],
          ['rani', true, [act('clap', 4, 9, 742, 446)]],
          ['raja', false, [act('shocked', 4, 5, 430, 452, { expression: 'surprised' }), say(0, 'raja', 430, 452), act('dance', 7.8, 9, 430, 452)]],
        ],
      },
    ],
  },
  {
    id: 'ghost', label: 'ভূতের সেলফি', from: 9, to: 19, still: 8.72,
    camera: [[0, 1.1, 400, 310], [1.5, 1.45, 420, 350], [3.4, 1.55, 430, 350], [3.75, 1.2, 500, 330], [7.6, 1.4, 500, 345], [8.7, 1.6, 490, 345]],
    parts: [{
      scene: 'bhuter-ghor', groundY: 446, tod: 'night',
      actors: [
        ['arafat', false, [
          act('sneak', 0, 1.45, 300, 450, { toX: 425, expression: 'surprised' }), say(9, 'arafat', 425, 450, { expression: 'surprised' }),
          act('scared', 2.86, 5.6, 425, 450, { expression: 'surprised' }), act('idle', 5.6, 8, 425, 450, { expression: 'surprised' }), act('wave', 8, 11, 425, 450),
        ]],
        ['petni', true, [act('idle', 0, 4.3, 560, 450, { expression: 'surprised' }), say(9, 'petni', 560, 450), act('wave', 8.36, 11, 535, 450)]],
      ],
    }],
  },
  {
    id: 'moon', label: 'চাঁদ থেকে ফোন', from: 19, to: 25.3, still: 2,
    camera: [[0, 1, 480, 270], [1, 1.25, 460, 330], [4, 1.6, 450, 345], [6.3, 1.05, 480, 300]],
    parts: [{
      scene: 'chander-desh', groundY: 450, tod: 'day',
      props: [{ propId: 'cat', x: 560, y: 446, scale: 1.1, flipX: true }],
      actors: [['tutul', false, [act('jump', 0, 0.95, 430, 456), say(19, 'tutul', 430, 456, { action: 'phone' }), act('dance', 4.1, 7, 430, 456)]]],
    }],
  },
  {
    id: 'elephant', label: 'হাতিতে চড়ে অফিস', from: 25.3, to: 35.5, still: 6,
    camera: [[0, 1.2, 600, 340], [3, 1.55, 620, 360], [3.5, 1.05, 480, 300], [5.2, 1.25, 470, 320], [7.8, 1.3, 480, 320], [8.6, 1.02, 500, 300]],
    parts: [{
      scene: 'abasik', groundY: 452, tod: 'day',
      actors: [
        ['nadia', false, [act('sit', 0, 5, 0, 0), { ...say(25.3, 'nadia', 0, 0), action: 'sit-talk' }, act('sit', 7.9, 12, 0, 0)]],
        ['sajid', true, [
          act('idle', 0, 0.6, 640, 466, { expression: 'angry' }), say(25.3, 'sajid', 640, 466, { expression: 'angry' }), act('shocked', 3.4, 5.2, 640, 466, { expression: 'surprised' }),
          act('idle', 5.2, 7.7, 640, 466), act('jump', 7.7, 8.6, 640, 466), act('sit', 8.6, 12, 640, 466),
        ]],
      ],
    }],
  },
  {
    id: 'yours', label: 'এবার আপনার পালা', from: 35.5, to: 44, still: 7.9,
    camera: [[0, 1.45, 480, 200], [2.2, 1.35, 480, 240], [4.6, 1.02, 480, 290], [8.5, 1.1, 480, 280]],
    parts: [{
      scene: 'cinema-hall', groundY: 448, tod: 'day',
      actors: [
        ['sajid', false, 170, 'clap'], ['arafat', false, 262, 'dance'], ['petni', false, 352, 'wave'], ['raja', false, 446, 'dance'],
        ['tutul', false, 526, 'jump'], ['rahim', true, 606, 'clap'], ['nadia', true, 698, 'wave'], ['joker', true, 792, 'dance'],
      ].map(([id, flip, x, action], i) => [id, flip, [act('idle', 0, 0.6 + (i % 4) * 0.2, x, 452), act(action, 0.6 + (i % 4) * 0.2, 12, x, 452)]]),
    }],
  },
];

export const FILM_LENGTH = SHOTS[SHOTS.length - 1].to;

/** What is said, for reading along. */
export const LINES = [
  ['rahim', 'রহিম', 'ইশ! আমিও যদি একদিন রাজা হতে পারতাম!'],
  ['raja', 'রাজা', 'আরে বাহ্! আমি তো সত্যি সত্যিই রাজা!'],
  ['arafat', 'আরাফাত', 'কে? কে ওখানে?'],
  ['petni', 'পেত্নি', 'ভয় পেয়ো না! আমি তো শুধু একটা সেলফি তুলতে এসেছি।'],
  ['tutul', 'টুটুল', 'হ্যালো আম্মু! রাতে ভাত খাব না, আমি এখন চাঁদে!'],
  ['sajid', 'সাজিদ', 'অফিসের দেরি হয়ে গেল, একটা গাড়িও নেই!'],
  ['nadia', 'নাদিয়া', 'চিন্তা নেই, উঠে পড়ো! আজ হাতিতে চড়ে অফিস!'],
  ['narrator', '', 'রাজা, ভূত, চাঁদ কিংবা হাতি! গল্পটা আপনার, বানাবেনও আপনি। আজই শুরু করুন।'],
].map(([id, who, text]) => ({ who, text, at: V[id].at - 0.1, end: V[id].at + V[id].duration }));

const ease = (u) => u * u * (3 - 2 * u);
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/** Zoom and look-at point at a moment of a shot. */
export function cameraAt(shot, t) {
  const keys = shot.camera;
  const i = keys.findIndex((k) => k[0] > t);
  if (i < 0) return keys[keys.length - 1].slice(1);
  if (i === 0) return keys[0].slice(1);
  const [a, b] = [keys[i - 1], keys[i]];
  const u = ease((t - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * u);
}

/** Where the elephant is: it walks in, waits, then trots off with both riders. */
export function elephantAt(t) {
  const base = { propId: 'elephant', y: 462, scale: 1.75 };
  const leg = t < 7.8 ? { x: -190, moveX: 400, moveStart: 2.9, moveEnd: 5 } : { x: 400, moveX: 760, moveStart: 8.8, moveEnd: 10.4 };
  return { ...base, ...leg, moveY: base.y };
}

export { clamp, ease };
