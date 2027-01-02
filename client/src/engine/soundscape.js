/** Which sounds belong to a moment of a scene, and the player that follows the picture. */
import { make, RATE } from './soundKit.js';
import { propAt, STAGE_WIDTH, vehiclesAt } from './sceneRenderer.js';
import { CRIES } from './animals.js';

/** Steady sounds of a place. `night` replaces the whole set after dark. */
const PLACES = {
  outdoor: { day: { birds: 0.2, wind: 0.05 }, night: { crickets: 0.2, wind: 0.08 } },
  water: { day: { water: 0.2, birds: 0.14 }, night: { water: 0.2, crickets: 0.16 } },
  sea: { day: { waves: 0.4 }, night: { waves: 0.4 } },
  falls: { day: { waterfall: 0.4, birds: 0.14 }, night: { waterfall: 0.4, crickets: 0.12 } },
  people: { day: { crowd: 0.2, birds: 0.06 }, night: { crowd: 0.14, crickets: 0.1 } },
  children: { day: { children: 0.16, birds: 0.14 }, night: { crickets: 0.2 } },
  street: { day: { city: 0.4, crowd: 0.09 }, night: { city: 0.24, crickets: 0.07 } },
  road: { day: { city: 0.3, birds: 0.08 }, night: { city: 0.2, crickets: 0.14 } },
  windy: { day: { wind: 0.3 }, night: { wind: 0.34 } },
  space: { day: { room: 0.16 }, night: { room: 0.16 } },
  room: { day: { room: 0.12 }, night: { room: 0.1, clock: 0.12, crickets: 0.05 } },
  busyRoom: { day: { room: 0.12, crowd: 0.1 }, night: { room: 0.12, crowd: 0.06 } },
  classroom: { day: { room: 0.1, children: 0.08 }, night: { room: 0.1, clock: 0.12 } },
  haunted: { day: { drone: 0.4, wind: 0.22 }, night: { drone: 0.5, wind: 0.26, crickets: 0.05 } },
  hauntedRoom: { day: { drone: 0.42, wind: 0.12, clock: 0.2 }, night: { drone: 0.5, wind: 0.16, clock: 0.22 } },
};
const PLACE_OF = {
  river: 'water', 'haor-bridge': 'water', 'pukur-ghat': 'water', 'launch-ghat': 'water', 'sea-beach': 'sea', jhorna: 'falls',
  bazar: 'people', 'eid-mela': 'people', 'wedding-stage': 'people', 'mosque-eidgah': 'outdoor', bosti: 'people', 'bus-stand': 'people', 'railway-station': 'people',
  playground: 'children', 'school-yard': 'children', park: 'children', classroom: 'classroom',
  town: 'street', 'rickshaw-street': 'street', airport: 'street', highway: 'road', rooftop: 'road',
  'living-room': 'room', bedroom: 'room', kitchen: 'room', library: 'room', 'gramer-ghor': 'room', 'jail-cell': 'room', 'tv-studio': 'room', 'mudi-dokan': 'room', 'train-kamra': 'room',
  hospital: 'busyRoom', office: 'busyRoom', restaurant: 'busyRoom', courtroom: 'busyRoom', thana: 'busyRoom', bank: 'busyRoom',
  'padma-char': 'water', 'bonya-gram': 'water', 'shapla-bil': 'water', kashbon: 'water', 'nirjon-dwip': 'sea', 'somudro-bondor': 'sea',
  stadium: 'people', 'shahid-minar': 'people', 'metro-station': 'people', circus: 'people', chiriakhana: 'children', bishwobidyaloy: 'children', 'cha-dokan': 'people',
  'petrol-pump': 'road', nirman: 'road', abasik: 'road', 'chander-desh': 'space', morubhumi: 'windy', 'borofer-desh': 'windy',
  'masjid-vitor': 'room', rajdorbar: 'room', 'operation-theatre': 'room', 'cinema-hall': 'room', 'science-lab': 'room', bathroom: 'room', 'kids-room': 'room', 'khabar-ghor': 'room', 'podcast-studio': 'room', jadughor: 'room', guha: 'room', mohakashjan: 'room', gudam: 'room', 'biman-vitor': 'room',
  pharmacy: 'busyRoom', gym: 'busyRoom', salon: 'busyRoom', garments: 'busyRoom', 'computer-lab': 'busyRoom', 'bus-vitor': 'busyRoom', 'hotel-lobby': 'busyRoom', 'shopping-mall': 'busyRoom', 'saree-dokan': 'busyRoom', 'gohona-dokan': 'busyRoom', garage: 'busyRoom',
  'macher-gher': 'water', 'kheya-ghat': 'water', 'hash-khamar': 'water', ratargul: 'water', 'nouka-baich': 'water', 'jhulonto-setu': 'water', 'jele-polli': 'sea', 'marine-drive': 'sea', 'saint-martin': 'sea', batighor: 'sea', 'jolodossu-jahaj': 'sea', 'padma-setu': 'sea', jaflong: 'falls',
  'dhan-marai': 'people', 'new-market': 'people', 'boi-mela': 'people', 'boishakhi-mela': 'people', concert: 'people', 'football-math': 'people', 'macher-bazar': 'people', 'gorur-hat': 'people', 'shooting-spot': 'people', 'fuchka-corner': 'people', 'shishu-park': 'children', 'school-gate': 'children',
  flyover: 'street', 'cafe-bahir': 'street', 'bhobissot-shohor': 'street', 'fire-station': 'road', 'chhad-bagan': 'road', 'krishnochura-poth': 'road', sajek: 'windy', agneogiri: 'windy', 'megher-desh': 'windy', 'mongol-groho': 'windy', 'borof-prasad': 'windy', 'cowboy-shohor': 'windy',
  'boithok-khana': 'room', 'adhunik-flat': 'room', baranda: 'room', 'porar-ghor': 'room', 'porikkha-hall': 'room', 'dat-er-daktar': 'room', 'daktar-chamber': 'room', 'boi-dokan': 'room', 'khelna-dokan': 'room', 'jutar-dokan': 'room', 'phuler-dokan': 'room', 'darji-dokan': 'room', 'meeting-room': 'room', 'gaaner-studio': 'room', 'nacher-ghor': 'room', 'chobi-studio': 'room', 'basor-ghor': 'room', 'mess-ghor': 'room', 'launch-cabin': 'room', 'matir-rannaghor': 'room', 'goyenda-office': 'room', 'gopon-ghanti': 'room', dubojahaj: 'room', 'jadukorer-ghor': 'room', 'somudrer-tola': 'room',
  'shikkhok-kokkho': 'busyRoom', 'mishtir-dokan': 'busyRoom', 'mobile-dokan': 'busyRoom', 'bhater-hotel': 'busyRoom', 'coffee-shop': 'busyRoom', bakery: 'busyRoom', 'super-shop': 'busyRoom', 'fast-food': 'busyRoom', 'call-center': 'busyRoom', 'community-center': 'busyRoom', 'metro-vitor': 'busyRoom', kindergarten: 'classroom', madrasa: 'classroom',
  'haunted-bari': 'haunted', koborsthan: 'haunted', 'bhuter-ghor': 'hauntedRoom',
};
const INDOOR = new Set(['room', 'busyRoom', 'classroom', 'hauntedRoom']);

/** Sounds that happen now and then: [first, every, name, loudness, left (-1) to right (1)] */
const EVENTS = {
  haunted: [[1.2, 17, 'owl', 0.3, -0.5], [6.5, 19, 'wail', 0.32, 0.5], [12, 21, 'creak', 0.3, 0.7]],
  hauntedRoom: [[0.7, 15, 'creak', 0.42, 0.6], [4.7, 17, 'heartbeat', 0.6, 0], [10, 19, 'wail', 0.28, -0.6]],
  'rickshaw-street': [[0.8, 9, 'bell', 0.16, -0.5], [4.6, 13, 'cngHorn', 0.16, 0.6]],
  bazar: [[3, 16, 'bell', 0.1, 0.6]],
  'bus-stand': [[1.5, 14, 'busHorn', 0.26, 0.5], [6, 17, 'brakes', 0.2, 0.4]],
  'launch-ghat': [[1.5, 24, 'shipHorn', 0.4, 0.3]],
  'school-yard': [[0.8, 40, 'schoolBell', 0.2, 0.2]],
  'school-gate': [[0.8, 40, 'schoolBell', 0.2, 0.2]],
  'launch-cabin': [[2, 28, 'shipHorn', 0.24, 0.3]],
  'kheya-ghat': [[3, 30, 'shipHorn', 0.16, 0.5]],
  'train-kamra': [[2.5, 26, 'whistle', 0.18, -0.4]],
};

const HORN = { bus: 'busHorn', truck: 'truckHorn', micro: 'carHorn', cng: 'cngHorn', train: 'whistle' };
const LOUD = { bus: 1.05, truck: 1.15, micro: 0.75, cng: 0.75, train: 1.1 };
const LENGTH = { train: 1360 };

const placeOf = (sceneId) => PLACE_OF[sceneId] || 'outdoor';
export const isScary = (sceneId, timeOfDay, settings = {}) =>
  placeOf(sceneId).startsWith('haunted') || (timeOfDay === 'night' && settings.weather === 'fog') || settings.vehicleLook === 'ghost';

/** The steady sounds and their loudness: { birds: 0.2, ... } */
export function bedOf(sceneId, timeOfDay = 'day', settings = {}) {
  const place = placeOf(sceneId);
  const indoor = INDOOR.has(place);
  const bed = { ...PLACES[place][timeOfDay === 'night' ? 'night' : 'day'] };
  const put = (name, v) => { bed[name] = Math.max(bed[name] || 0, v); };
  if (sceneId === 'train-kamra') put('train', 0.5);
  if (sceneId === 'bus-stand' || sceneId === 'bus-vitor') put('bus', 0.22);
  if (sceneId === 'biman-vitor') put('jet', 0.16);
  if (sceneId === 'bathroom') put('water', 0.2);
  if (sceneId === 'metro-station') put('train', 0.16);
  if (sceneId === 'airport') put('jet', 0.16);
  if (sceneId === 'metro-vitor') put('train', 0.34);
  if (sceneId === 'dubojahaj' || sceneId === 'somudrer-tola' || sceneId === 'launch-cabin') put('water', 0.16);
  if (settings.weather === 'rain') {
    put('rain', indoor ? 0.16 : 0.4);
    delete bed.birds;
    delete bed.crickets;
  }
  if (!indoor && !place.startsWith('haunted') && isScary(sceneId, timeOfDay, settings)) {
    // A foggy night: nobody around
    delete bed.crowd;
    put('drone', 0.32);
    put('wind', 0.2);
  }
  return bed;
}

export function eventsOf(sceneId, settings = {}) {
  const list = [...(EVENTS[placeOf(sceneId)] || []), ...(EVENTS[sceneId] || [])];
  if (settings.weather === 'rain') list.push([3, 15, 'thunder', 0.5, 0.2]);
  return list;
}

/** How loud a vehicle is and from which side, by where it is on the road. */
export function vehicleSound({ kind, x, moving, parked }) {
  const tail = x - (LENGTH[kind] || 0);
  const near = tail > STAGE_WIDTH / 2 ? tail : x < STAGE_WIDTH / 2 ? x : STAGE_WIDTH / 2;
  const off = (near - STAGE_WIDTH / 2) / 480;
  return {
    gain: parked ? 0 : LOUD[kind] * Math.exp(-off * off * 1.1) * (moving ? 0.62 : 0.24),
    pan: Math.max(-0.8, Math.min(0.8, off * 0.7)),
    rate: moving ? 1.14 : 0.8,
    seen: x > -40 && tail < STAGE_WIDTH + 40,
  };
}

/** Frights in a story: when somebody is startled or scared in an eerie place. */
export function frightsOf(project, clipAt) {
  const out = [];
  (project?.actors || []).forEach((a) => (a.hidden ? [] : a.blocks || []).forEach((b) => {
    if (b.action !== 'scared' && b.action !== 'shocked') return;
    const clip = clipAt(b.startTime);
    if (clip && isScary(clip.sceneId, clip.timeOfDay, clip.sceneSettings)) out.push(b.startTime);
  }));
  // One sting is enough when several people jump together
  return out.sort((a, b) => a - b).filter((t, i, l) => i === 0 || t - l[i - 1] > 6);
}

/** The animals that can be heard now: [{ name, first, every, pan, loud }]. One of each kind is enough. */
export function animalsHeard(props = [], time = 0) {
  const heard = new Map();
  props.forEach((p) => {
    const cry = CRIES[p.propId];
    if (!cry || p.quiet || heard.has(cry[0]) || time < (p.startTime ?? 0) || time >= (p.endTime ?? Infinity)) return;
    const from = Math.max(p.startTime ?? 0, p.moveX === undefined ? 0 : (p.moveStart ?? 0) - 1);
    const pan = ((propAt(p, time).x - STAGE_WIDTH / 2) / STAGE_WIDTH) * 1.2;
    heard.set(cry[0], { name: cry[0], first: from + 0.8 + heard.size * 1.7, every: cry[1], pan: Math.max(-0.8, Math.min(0.8, pan)), loud: Math.min(0.42, 0.26 * Math.sqrt(p.scale || 1)) });
  });
  return [...heard.values()].slice(0, 5);
}

const buffers = new Map(); // name -> AudioBuffer, or null while it is being made
let worker;

function keep(name, data) {
  const buffer = new AudioBuffer({ length: data.length, sampleRate: RATE });
  buffer.copyToChannel(data, 0);
  buffers.set(name, buffer);
}

/** The sound, or null when it is not ready yet. */
function bufferOf(name) {
  if (buffers.has(name)) return buffers.get(name);
  buffers.set(name, null);
  if (worker === undefined) {
    try {
      worker = new Worker(new URL('./soundWorker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => keep(data.name, data.data);
      worker.onerror = () => {
        // Older browsers: make them here, one at a time
        worker = null;
        [...buffers].filter(([, b]) => !b).forEach(([n], i) => setTimeout(() => keep(n, make(n).data), i * 60));
      };
    } catch {
      worker = null;
    }
  }
  if (worker) worker.postMessage(name);
  else setTimeout(() => keep(name, make(name).data), 0);
  return null;
}

/** Every sound a list of scenes may need: [{ sceneId, timeOfDay, sceneSettings }] */
export function soundsNeeded(clips, props = []) {
  const names = new Set(['sting']);
  props.forEach((p) => !p.quiet && CRIES[p.propId] && names.add(CRIES[p.propId][0]));
  clips.forEach(({ sceneId, timeOfDay, sceneSettings = {} }) => {
    Object.keys(bedOf(sceneId, timeOfDay, sceneSettings)).forEach((n) => names.add(n));
    eventsOf(sceneId, sceneSettings).forEach(([, , n]) => names.add(n));
    vehiclesAt({ id: sceneId }, sceneSettings, { local: 0, length: 0 }).forEach((v) => [v.kind, HORN[v.kind], 'brakes'].forEach((n) => names.add(n)));
  });
  return [...names];
}

/** Has the sounds made ahead of time. Resolves when all are there, or after `patience` ms. */
export function prepareSounds(clips, props = [], patience = 8000) {
  const names = soundsNeeded(clips, props);
  const since = performance.now();
  return new Promise((done) => {
    const look = () => {
      if (names.map(bufferOf).every(Boolean) || performance.now() - since > patience) done();
      else setTimeout(look, 40);
    };
    look();
  });
}

const crossed = (from, to, at) => from < at && at <= to;

/**
 * Plays the sounds of a scene. Call update() with every picture; it follows seeking and scene changes.
 * With `speaking` the effects step back, so that the voice stays clear.
 */
export function createSoundscape(audioCtx, destination, volume = 1.5) {
  const out = audioCtx.createGain();
  out.gain.value = 0;
  out.connect(destination);
  const loops = new Map();
  const shots = new Set();
  const seen = new Map();
  let lastAt = -1;
  let lastLocal = null;
  let lastScene = '';
  let lastTime = 0;

  const place = (pan) => {
    const gain = audioCtx.createGain();
    if (!audioCtx.createStereoPanner) {
      gain.connect(out);
      return { gain, panner: null };
    }
    const panner = audioCtx.createStereoPanner();
    panner.pan.value = pan;
    gain.connect(panner);
    panner.connect(out);
    return { gain, panner };
  };

  const playOnce = (name, loud, pan = 0) => {
    const buffer = bufferOf(name);
    if (!buffer) return;
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    const { gain, panner } = place(pan);
    gain.gain.value = loud;
    source.connect(gain);
    source.onended = () => {
      shots.delete(source);
      gain.disconnect();
      panner?.disconnect();
    };
    shots.add(source);
    source.start();
  };

  const setLoop = (key, name, loud, pan, rate) => {
    let l = loops.get(key);
    if (!l) {
      const buffer = loud >= 0.004 && bufferOf(name);
      if (!buffer) return;
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      l = { source, ...place(pan) };
      l.gain.gain.value = 0;
      source.connect(l.gain);
      source.start();
      loops.set(key, l);
    }
    const now = audioCtx.currentTime;
    l.gain.gain.setTargetAtTime(loud, now, 0.18);
    l.panner?.pan.setTargetAtTime(pan, now, 0.15);
    l.source.playbackRate.setTargetAtTime(rate, now, 0.25);
    l.quietSince = loud < 0.004 ? l.quietSince || now : 0;
    // A sound that is long gone costs nothing any more
    if (l.quietSince && now - l.quietSince > 1.5) {
      l.source.stop();
      l.gain.disconnect();
      l.panner?.disconnect();
      loops.delete(key);
    }
  };

  return {
    update({ scene, timeOfDay, settings = {}, local, length = 0, time = local, speaking = false, frights = [], props = [] }) {
      const now = audioCtx.currentTime;
      if (now - lastAt < 0.06 && lastAt >= 0) return;
      const id = scene?.id || 'village';
      // Seeking or a loop back to the start: do not replay everything in between
      const jumped = lastLocal === null || id !== lastScene || local < lastLocal || local - lastLocal > 1;
      const from = jumped ? local - 0.05 : lastLocal;
      const timeFrom = time < lastTime || time - lastTime > 1 ? time - 0.05 : lastTime;
      if (jumped) seen.clear();
      lastAt = now;
      out.gain.setTargetAtTime(volume * (speaking ? 0.6 : 1), now, speaking ? 0.08 : 0.35);

      const wanted = new Map();
      Object.entries(bedOf(id, timeOfDay, settings)).forEach(([name, loud]) => wanted.set(name, [name, loud, 0, 1]));
      vehiclesAt(scene, settings, { local, length }).forEach((v, i) => {
        const s = vehicleSound(v);
        const key = `v${i}-${v.kind}`;
        wanted.set(key, [v.kind, s.gain, s.pan, s.rate]);
        const before = seen.get(key);
        // The horn as it drives in, and when it sets off again. Not each time round, that would be tiring
        const drivesIn = s.seen && before && !before.seen && v.moving;
        const setsOff = before && !before.moving && v.moving;
        const count = (before?.count || 0) + (drivesIn ? 1 : 0);
        if ((drivesIn && count % 2 === 1) || setsOff || (!before && s.seen && v.moving && local < 0.4)) playOnce(HORN[v.kind], v.kind === 'train' ? 0.3 : 0.28, s.pan);
        if (before?.moving && !v.moving && s.seen && v.kind !== 'cng') playOnce('brakes', 0.22, s.pan);
        seen.set(key, { seen: s.seen, moving: v.moving, count });
      });
      loops.forEach((l, key) => wanted.has(key) || wanted.set(key, [null, 0, 0, 1]));
      wanted.forEach(([name, loud, pan, rate], key) => setLoop(key, name, loud, pan, rate));

      eventsOf(id, settings).forEach(([first, every, name, loud, pan]) => {
        const at = first + Math.max(0, Math.floor((local - first) / every)) * every;
        // Nothing starts that the end of the scene would cut off
        if (crossed(from, local, at) && (!length || at < length - 1)) playOnce(name, loud, pan);
      });
      animalsHeard(props, time).forEach(({ name, first, every, pan, loud }) => {
        const at = first + Math.max(0, Math.floor((time - first) / every)) * every;
        if (crossed(timeFrom, time, at)) playOnce(name, loud, pan);
      });
      if (frights.some((at) => crossed(timeFrom, time, at))) playOnce('sting', 0.42);
      lastLocal = local;
      lastScene = id;
      lastTime = time;
    },
    /** Falls silent; update() starts it again. */
    stop() {
      const now = audioCtx.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.value = 0;
      loops.forEach((l) => {
        l.source.stop();
        l.gain.disconnect();
        l.panner?.disconnect();
      });
      loops.clear();
      shots.forEach((s) => s.stop());
      seen.clear();
      lastLocal = null;
      lastAt = -1;
    },
    get active() {
      return lastLocal !== null;
    },
  };
}
