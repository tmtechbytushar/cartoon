// Editing operations of the timeline. Every function takes a project and returns a new
// one, or null when the edit is not possible; nothing here touches React or the DOM.
//
// Two kinds of clips: scene clips (the main track, always without gaps) and the action
// blocks of each character (free placement, never on top of each other).
// A selection key is "s:<sceneClipId>" or "b:<actorId>:<blockId>".

export const MAX_DURATION = 20 * 60;
export const MIN_SCENE = 0.5;
export const MIN_BLOCK = 0.3;

const EPS = 0.011;
const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const endOf = (c) => r2(c.startTime + c.duration);
const byStart = (a, b) => a.startTime - b.startTime;

let idCounter = 0;
const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const sceneKey = (id) => `s:${id}`;
export const blockKey = (actorId, id) => `b:${actorId}:${id}`;
export function parseKey(key) {
  if (key.startsWith('s:')) return { kind: 'scene', id: key.slice(2) };
  const cut = key.lastIndexOf(':');
  return { kind: 'block', actorId: key.slice(2, cut), id: key.slice(cut + 1) };
}

export function projectDuration(project) {
  return clamp(Number(project?.duration) || 12, 5, MAX_DURATION);
}

/** Scene clips as they are really shown: sorted, from 0, no gaps, up to the end of the video. */
export function getScenes(project) {
  const total = projectDuration(project);
  const raw =
    Array.isArray(project?.sceneClips) && project.sceneClips.length > 0
      ? project.sceneClips
      : [{ id: 'sc-clip-main', sceneId: project?.sceneId || 'village', startTime: 0, duration: total }];
  const sorted = raw
    .map((c) => ({ ...c, startTime: Number(c.startTime) || 0, duration: Number(c.duration) || 5 }))
    .sort(byStart);
  const shown = sorted.filter((c, i) => i === sorted.length - 1 || sorted[i + 1].startTime - c.startTime > 0.04);
  return shown.map((c, i) => {
    const startTime = i === 0 ? 0 : r2(c.startTime);
    const next = shown[i + 1];
    const end = next ? next.startTime : Math.max(endOf(c), total);
    return { ...c, startTime, duration: r2(end - startTime) };
  });
}

const pack = (scenes) => {
  let t = 0;
  return scenes.map((c) => {
    const placed = { ...c, startTime: r2(t) };
    t = r2(t + c.duration);
    return placed;
  });
};

const blocksEnd = (actors) =>
  (actors || []).reduce((m, a) => (a.blocks || []).reduce((n, b) => Math.max(n, endOf(b)), m), 0);

const hasSpeech = (b) => Boolean(b.voiceClip || (b.dialogue || '').trim());

const cutTail = (b, end) => ({ ...b, duration: r2(end - b.startTime) });

/** After scenes moved: silent actions give way to what follows, spoken ones push it along. */
export function settle(blocks) {
  const out = [];
  for (const b of [...blocks].sort(byStart)) {
    const prev = out[out.length - 1];
    if (prev && endOf(prev) > b.startTime + EPS) {
      if (!hasSpeech(prev) && b.startTime - prev.startTime >= MIN_BLOCK) out[out.length - 1] = cutTail(prev, b.startTime);
      else if (!hasSpeech(prev)) out.pop();
      else {
        out.push({ ...b, startTime: endOf(prev) });
        continue;
      }
    }
    out.push(b);
  }
  return out;
}

/** Puts new scenes in the project. With link on, each character block follows the scene it starts in. */
function withScenes(project, before, after, link) {
  const next = pack(after);
  const byId = new Map(next.map((c) => [c.id, c]));
  let actors = project.actors;
  if (link) {
    actors = (project.actors || []).map((a) => {
      if (a.locked) return a;
      let moved = false;
      const blocks = (a.blocks || []).map((b) => {
        const from = before.filter((c) => c.startTime <= b.startTime + EPS).pop();
        const to = from && byId.get(from.id);
        const delta = to ? r2(to.startTime - from.startTime) : 0;
        if (!delta) return b;
        moved = true;
        return { ...b, startTime: r2(b.startTime + delta) };
      });
      return moved ? { ...a, blocks: settle(blocks) } : a;
    });
  }
  const end = Math.max(endOf(next[next.length - 1]), blocksEnd(actors));
  if (end > MAX_DURATION + EPS) return null;
  return { ...project, sceneClips: next, sceneId: next[0].sceneId, actors, duration: Math.max(5, Math.ceil(end - EPS)) };
}

const mapActor = (project, actorId, fn) => ({
  ...project,
  actors: (project.actors || []).map((a) => (a.instanceId === actorId ? fn(a) : a)),
});

/** Grows the video when a block now ends after it; null when that is past the limit. */
function fitBlocks(project) {
  const end = blocksEnd(project.actors);
  if (end > MAX_DURATION + EPS) return null;
  return end > projectDuration(project) ? { ...project, duration: Math.ceil(end - EPS) } : project;
}

const findBlock = (project, actorId, id) => {
  const actor = (project.actors || []).find((a) => a.instanceId === actorId);
  return { actor, block: actor?.blocks?.find((b) => b.id === id) };
};

/** Drops `moved` between `others`: it takes the nearer side of a clip it lands on, later clips make room. */
function place(others, moved) {
  const rest = [...others].sort(byStart);
  const group = [...moved].sort(byStart);
  let start = group[0].startTime;
  const hit = rest.find((o) => start > o.startTime + EPS && start < endOf(o) - EPS);
  if (hit) start = start > hit.startTime + hit.duration / 2 ? endOf(hit) : hit.startTime;
  const shift = start - group[0].startTime;
  const placed = group.map((b) => ({ ...b, startTime: r2(b.startTime + shift) }));
  const out = [...rest.filter((o) => o.startTime < start - EPS), ...placed];
  for (const o of rest.filter((x) => x.startTime >= start - EPS)) {
    let t = o.startTime;
    for (const p of [...out].sort(byStart)) if (t < endOf(p) - EPS && t + o.duration > p.startTime + EPS) t = endOf(p);
    out.push(t === o.startTime ? o : { ...o, startTime: r2(t) });
  }
  return out.sort(byStart);
}

// ---------------------------------------------------------------- moving

/** Moves blocks by `dt`; a single block can go to another character with `toActorId`. */
export function moveBlocks(project, keys, dt, toActorId = null) {
  const refs = keys.map(parseKey).filter((k) => k.kind === 'block');
  if (refs.length === 0) return null;

  if (toActorId && refs.length === 1 && toActorId !== refs[0].actorId) {
    const { actor, block } = findBlock(project, refs[0].actorId, refs[0].id);
    const target = (project.actors || []).find((a) => a.instanceId === toActorId);
    if (!block || !target || actor.locked || target.locked) return null;
    // Same movement, but from where the other character stands
    const dx = (block.toX ?? block.fromX ?? 0) - (block.fromX ?? 0);
    const dy = (block.toY ?? block.fromY ?? 0) - (block.fromY ?? 0);
    const moved = {
      ...block,
      startTime: r2(Math.max(0, block.startTime + dt)),
      fromX: target.x,
      fromY: target.y,
      toX: target.x + dx,
      toY: target.y + dy,
    };
    const without = mapActor(project, actor.instanceId, (a) => ({ ...a, blocks: a.blocks.filter((b) => b.id !== block.id) }));
    return fitBlocks(mapActor(without, toActorId, (a) => ({ ...a, blocks: place(a.blocks || [], [moved]) })));
  }

  const ids = new Set(refs.map((k) => `${k.actorId}:${k.id}`));
  const isMoved = (a, b) => ids.has(`${a.instanceId}:${b.id}`);
  const starts = (project.actors || []).flatMap((a) =>
    a.locked ? [] : (a.blocks || []).filter((b) => isMoved(a, b)).map((b) => b.startTime)
  );
  if (starts.length === 0) return null;
  const delta = Math.max(dt, -Math.min(...starts));
  const actors = project.actors.map((a) => {
    const moved = a.locked ? [] : (a.blocks || []).filter((b) => isMoved(a, b));
    if (moved.length === 0) return a;
    const others = a.blocks.filter((b) => !isMoved(a, b));
    return { ...a, blocks: place(others, moved.map((b) => ({ ...b, startTime: r2(b.startTime + delta) }))) };
  });
  return fitBlocks({ ...project, actors });
}

/** Where a dragged scene goes: before the first scene whose middle is right of `center`. */
export function sceneIndexAt(project, id, center) {
  const rest = getScenes(project).filter((c) => c.id !== id);
  const packed = pack(rest);
  const i = packed.findIndex((c) => center < c.startTime + c.duration / 2);
  return i < 0 ? packed.length : i;
}

export function reorderScene(project, id, index, { link = true } = {}) {
  const before = getScenes(project);
  const from = before.findIndex((c) => c.id === id);
  if (from < 0 || from === index) return null;
  const after = before.filter((c) => c.id !== id);
  after.splice(index, 0, before[from]);
  return withScenes(project, before, after, link);
}

// ---------------------------------------------------------------- trimming

/** Left edge: moves the border with the scene before it, so nothing else shifts. */
export function trimSceneStart(project, id, time) {
  const scenes = getScenes(project);
  const i = scenes.findIndex((c) => c.id === id);
  if (i < 1) return null;
  const prev = scenes[i - 1];
  const t = r2(clamp(time, prev.startTime + MIN_SCENE, endOf(scenes[i]) - MIN_SCENE));
  scenes[i] = { ...scenes[i], startTime: t, duration: r2(endOf(scenes[i]) - t) };
  scenes[i - 1] = { ...prev, duration: r2(t - prev.startTime) };
  return { ...project, sceneClips: scenes, sceneId: scenes[0].sceneId };
}

/** Right edge: the scenes after it close up or make room. Speech in a linked scene is never cut. */
export function trimSceneEnd(project, id, time, { link = true } = {}) {
  const before = getScenes(project);
  const i = before.findIndex((c) => c.id === id);
  if (i < 0) return null;
  const clip = before[i];
  const others = before.reduce((m, c) => m + c.duration, 0) - clip.duration;
  let end = clamp(time, clip.startTime + MIN_SCENE, clip.startTime + MAX_DURATION - others);
  let base = project;
  if (link && end < endOf(clip)) {
    const inside = (b) => b.startTime >= clip.startTime - EPS && b.startTime < endOf(clip) - EPS;
    const speechEnd = (project.actors || [])
      .flatMap((a) => (a.locked ? [] : a.blocks || []))
      .filter((b) => inside(b) && hasSpeech(b))
      .reduce((m, b) => Math.max(m, endOf(b)), 0);
    end = Math.min(endOf(clip), Math.max(end, speechEnd));
    base = {
      ...project,
      actors: (project.actors || []).map((a) =>
        a.locked
          ? a
          : {
              ...a,
              blocks: (a.blocks || []).flatMap((b) => {
                if (!inside(b) || endOf(b) <= end + EPS) return [b];
                return end - b.startTime >= MIN_BLOCK ? [cutTail(b, end)] : [];
              }),
            }
      ),
    };
  }
  const after = before.map((c) => (c.id === id ? { ...c, duration: r2(end - c.startTime) } : c));
  return withScenes(base, before, after, link);
}

const cutHead = (b, dt) => ({
  ...b,
  startTime: r2(b.startTime + dt),
  duration: r2(b.duration - dt),
  // The voice stays where it was in time: trimStart is how much of it is skipped
  ...(b.voiceClip ? { voiceClip: { ...b.voiceClip, trimStart: r2((Number(b.voiceClip.trimStart) || 0) + dt) } } : {}),
});

export function trimBlock(project, actorId, id, edge, time) {
  const { actor, block } = findBlock(project, actorId, id);
  if (!block || actor.locked) return null;
  const others = actor.blocks.filter((b) => b.id !== id);
  let next;
  if (edge === 'start') {
    const floor = others.reduce((m, o) => (o.startTime < block.startTime ? Math.max(m, endOf(o)) : m), 0);
    const t = clamp(time, Math.min(floor, block.startTime), endOf(block) - MIN_BLOCK);
    next = cutHead(block, r2(t - block.startTime));
  } else {
    const ceil = others.reduce((m, o) => (o.startTime > block.startTime ? Math.min(m, o.startTime) : m), MAX_DURATION);
    const t = clamp(time, block.startTime + MIN_BLOCK, Math.max(ceil, endOf(block)));
    next = cutTail(block, t);
  }
  return fitBlocks(
    mapActor(project, actorId, (a) => ({ ...a, blocks: a.blocks.map((b) => (b.id === id ? next : b)) }))
  );
}

// ---------------------------------------------------------------- cutting

function splitWords(text, ratio) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return [text || '', ''];
  const n = clamp(Math.round(words.length * ratio), 1, words.length - 1);
  return [words.slice(0, n).join(' '), words.slice(n).join(' ')];
}

function splitBlock(b, time) {
  const cut = r2(time - b.startTime);
  const p = cut / b.duration;
  const fromX = b.fromX;
  const mid = (a, z) => (a === undefined ? a : Math.round(a + ((z ?? a) - a) * p));
  const midX = mid(fromX, b.toX);
  const midY = mid(b.fromY, b.toY);
  const clip = b.voiceClip;
  const spoken = clip ? (Number(clip.duration) || b.duration) / (clip.mode === 'browser-tts' ? 1 : Number(clip.pitchRate) || 1) : b.duration;
  const played = cut + (Number(clip?.trimStart) || 0);
  const voiceLeft = clip && spoken - played > 0.08;
  const [first, second] = clip && !voiceLeft ? [b.dialogue, ''] : splitWords(b.dialogue, clamp(clip ? played / spoken : p, 0, 1));
  const tail = cutHead(b, cut);
  return [
    { ...b, duration: cut, toX: midX, toY: midY, dialogue: first },
    {
      ...tail,
      id: newId('blk'),
      fromX: midX,
      fromY: midY,
      dialogue: second,
      voiceClip: voiceLeft ? { ...tail.voiceClip, id: newId('cut') } : null,
    },
  ];
}

/** Cuts the selected clips at `time`, or everything under it when nothing is selected. */
export function splitAt(project, keys, time) {
  const wanted = new Set(keys);
  const pick = (key) => wanted.size === 0 || wanted.has(key);
  const under = (c, min) => time - c.startTime >= min - EPS && endOf(c) - time >= min - EPS;
  const newKeys = [];

  let scenes = getScenes(project);
  const hit = scenes.find((c) => pick(sceneKey(c.id)) && under(c, MIN_SCENE));
  if (hit) {
    const second = { ...hit, id: newId('sc-clip'), startTime: r2(time), duration: r2(endOf(hit) - time) };
    scenes = scenes.flatMap((c) => (c === hit ? [{ ...hit, duration: r2(time - hit.startTime) }, second] : [c]));
    newKeys.push(sceneKey(second.id));
  }
  const actors = (project.actors || []).map((a) => {
    if (a.locked) return a;
    const target = (a.blocks || []).find((b) => pick(blockKey(a.instanceId, b.id)) && under(b, MIN_BLOCK));
    if (!target) return a;
    const parts = splitBlock(target, time);
    newKeys.push(blockKey(a.instanceId, parts[1].id));
    return { ...a, blocks: a.blocks.flatMap((b) => (b === target ? parts : [b])) };
  });
  if (newKeys.length === 0) return null;
  return { project: { ...project, ...(hit ? { sceneClips: scenes } : {}), actors }, keys: newKeys };
}

// ---------------------------------------------------------------- delete, copy, paste

/** With link on, the scene before (or after) fills a deleted scene, so speech keeps its time. */
export function removeClips(project, keys, { link = true } = {}) {
  const wanted = new Set(keys);
  const actors = (project.actors || []).map((a) => {
    if (a.locked) return a;
    const blocks = (a.blocks || []).filter((b) => !wanted.has(blockKey(a.instanceId, b.id)));
    return blocks.length === (a.blocks || []).length ? a : { ...a, blocks };
  });
  const blocksChanged = actors.some((a, i) => a !== project.actors[i]);
  const before = getScenes(project);
  const kept = before.filter((c) => !wanted.has(sceneKey(c.id)));
  if (kept.length === before.length) return blocksChanged ? { ...project, actors } : null;
  if (kept.length === 0) return blocksChanged ? { ...project, actors } : null;
  if (!link) return withScenes({ ...project, actors }, before, kept, false);
  const total = endOf(before[before.length - 1]);
  const filled = kept.map((c, i) => {
    const startTime = i === 0 ? 0 : c.startTime;
    return { ...c, startTime, duration: r2((kept[i + 1]?.startTime ?? total) - startTime) };
  });
  return { ...project, actors, sceneClips: filled, sceneId: filled[0].sceneId };
}

export function copyClips(project, keys) {
  const wanted = new Set(keys);
  const blocks = (project.actors || []).flatMap((a) =>
    (a.blocks || []).filter((b) => wanted.has(blockKey(a.instanceId, b.id))).map((block) => ({ actorId: a.instanceId, block }))
  );
  const scenes = getScenes(project).filter((c) => wanted.has(sceneKey(c.id)));
  return blocks.length + scenes.length > 0 ? { blocks, scenes } : null;
}

/**
 * Pastes at `time`. Scenes go after the scene that is there; blocks go to their own character,
 * or to `actorId` when they all come from one character.
 */
export function pasteClips(project, clips, time, { link = true, actorId = null } = {}) {
  if (!clips) return null;
  let next = project;
  const newKeys = [];
  if (clips.scenes.length > 0) {
    const before = getScenes(project);
    const at = before.filter((c) => c.startTime <= time + EPS).length;
    const copies = clips.scenes.map((c) => ({ ...c, id: newId('sc-clip') }));
    const after = [...before];
    after.splice(at, 0, ...copies);
    next = withScenes(next, before, after, link);
    if (!next) return null;
    copies.forEach((c) => newKeys.push(sceneKey(c.id)));
  }
  if (clips.blocks.length > 0) {
    const first = Math.min(...clips.blocks.map((c) => c.block.startTime));
    const oneSource = new Set(clips.blocks.map((c) => c.actorId)).size === 1;
    const byActor = new Map();
    for (const { actorId: from, block } of clips.blocks) {
      const target = (oneSource && actorId) || from;
      const copy = {
        ...block,
        id: newId('blk'),
        startTime: r2(Math.max(0, time) + block.startTime - first),
        voiceClip: block.voiceClip ? { ...block.voiceClip } : null,
      };
      byActor.set(target, [...(byActor.get(target) || []), copy]);
    }
    for (const [target, copies] of byActor) {
      const actor = (next.actors || []).find((a) => a.instanceId === target);
      if (!actor || actor.locked) continue;
      next = mapActor(next, target, (a) => ({ ...a, blocks: place(a.blocks || [], copies) }));
      copies.forEach((c) => newKeys.push(blockKey(target, c.id)));
    }
    next = fitBlocks(next);
  }
  return next && newKeys.length > 0 ? { project: next, keys: newKeys } : null;
}

/** Copies the clips to right behind themselves. */
export function duplicateClips(project, keys, opts = {}) {
  const clips = copyClips(project, keys);
  if (!clips) return null;
  if (clips.scenes.length > 0) {
    const last = clips.scenes[clips.scenes.length - 1];
    return pasteClips(project, { scenes: clips.scenes, blocks: [] }, last.startTime, opts);
  }
  const end = Math.max(...clips.blocks.map((c) => endOf(c.block)));
  return pasteClips(project, clips, end, opts);
}

// ---------------------------------------------------------------- length, snapping

/** A longer video lets the last scene run on; a shorter one just ends earlier. */
export function setLength(project, seconds) {
  // From now on the length is chosen, not taken from the story
  return { ...project, ...(project.autoLength ? { autoLength: false } : {}), duration: clamp(Number(seconds) || 12, 5, MAX_DURATION) };
}

/** Every time a dragged edge can stick to. */
export function snapTimes(project, movingKeys, playheadTime) {
  const moving = new Set(movingKeys);
  const times = [0, playheadTime, projectDuration(project)];
  getScenes(project).forEach((c) => {
    if (!moving.has(sceneKey(c.id))) times.push(c.startTime, endOf(c));
  });
  (project.actors || []).forEach((a) =>
    (a.blocks || []).forEach((b) => {
      if (!moving.has(blockKey(a.instanceId, b.id))) times.push(b.startTime, endOf(b));
    })
  );
  return [...new Set(times.map(r2))];
}

/** The smallest shift that puts one of `edges` on a snap time, with that time for the guide line. */
export function snapShift(edges, times, tolerance) {
  let best = { shift: 0, at: null };
  let distance = tolerance;
  for (const e of edges) {
    for (const t of times) {
      const d = Math.abs(t - e);
      if (d <= distance) {
        distance = d;
        best = { shift: t - e, at: t };
      }
    }
  }
  return best;
}

/** More time at one moment: what is going on there lasts longer on every track, the rest moves along. */
export function stretchAt(project, time, extra) {
  const dt = r2(Math.min(extra, MAX_DURATION - projectDuration(project)));
  if (dt <= 0) return project;
  const later = (v) => (Number(v) >= time ? r2(Number(v) + dt) : v);
  const clip = (c) => {
    if (c.startTime >= time) return { ...c, startTime: r2(c.startTime + dt) };
    return endOf(c) > time ? { ...c, duration: r2(c.duration + dt) } : c;
  };
  return {
    ...project,
    duration: r2(projectDuration(project) + dt),
    sceneClips: getScenes(project).map(clip),
    actors: (project.actors || []).map((a) => ({ ...a, blocks: (a.blocks || []).map(clip) })),
    props: (project.props || []).map((p) => {
      const moved = { ...p };
      for (const k of ['startTime', 'endTime', 'moveStart', 'moveEnd']) if (p[k] !== undefined && p[k] !== null) moved[k] = later(p[k]);
      return moved;
    }),
  };
}

/** The first free place of at least a second at or after `at`: { start, room }. After the last block there is no limit. */
export function freeSpot(blocks, at) {
  let start = Math.max(0, Number(at) || 0);
  for (const b of [...blocks].sort((x, y) => x.startTime - y.startTime)) {
    if (b.startTime + b.duration <= start) continue;
    if (b.startTime - start >= 1) return { start: Number(start.toFixed(2)), room: Number((b.startTime - start).toFixed(2)) };
    start = b.startTime + b.duration;
  }
  return { start: Number(start.toFixed(2)), room: Infinity };
}
