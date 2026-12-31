// The story as a list, the way a phone shows it: scenes, and in each scene who says or does what,
// one after the other. Every function takes a project and returns a new one, or null when it is
// not possible. The timeline shows the same blocks, so both can be used on one story.

import { MAX_DURATION, MIN_BLOCK, blockKey, getScenes, pasteClips, projectDuration, settle, stretchAt } from './timelineEdit.js';

const EPS = 0.011;
const MIN_KEPT = 2; // seconds a scene keeps when its last line is deleted
const NEW_SCENE = 3;
export const NARRATOR = 'কথক';
export const SILENT_ACTION = 3; // seconds of an action without words

const r2 = (n) => Math.round(n * 100) / 100;
const endOf = (c) => r2(c.startTime + c.duration);
const byStart = (a, b) => a.startTime - b.startTime;
const still = (b) => Math.abs((b.toX ?? b.fromX) - b.fromX) < 4 && Math.abs((b.toY ?? b.fromY) - b.fromY) < 4;

let idCounter = 0;
const newId = (kind) => `${kind}-${Date.now().toString(36)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

const speaks = (b) => Boolean(b.voiceClip || (b.dialogue || '').trim());
/** Something the viewer notices: words, or an action that is more than standing or being away. */
export const isLine = (b) => speaks(b) || (b.action !== 'hide' && b.action !== 'idle');

/** The narrator is heard and never seen. */
export const isVoiceOnly = (actor) => Boolean(actor.offstage || actor.name === NARRATOR);

/** Seconds a line needs. A finished voice tells it exactly. */
export function lineSeconds(text, clip = null) {
  if (clip) return r2(Math.max(1, clip.duration / (clip.mode === 'browser-tts' ? 1 : Number(clip.pitchRate) || 1) + 0.3));
  const words = (text || '').trim();
  return words ? r2(Math.min(60, Math.max(1.8, words.length / 11.5 + 0.8))) : SILENT_ACTION;
}

const allBlocks = (project) => (project.actors || []).flatMap((actor) => (actor.blocks || []).map((block) => ({ actor, block })));

/** [{ scene, lines: [{ actor, block, key }] }], everything in the order it is seen. */
export function storyOf(project) {
  const scenes = getScenes(project).map((scene) => ({ scene, lines: [] }));
  allBlocks(project)
    .filter(({ block }) => isLine(block))
    .sort((a, b) => byStart(a.block, b.block))
    .forEach(({ actor, block }) => {
      const home = scenes.filter((s) => s.scene.startTime <= block.startTime + EPS).pop() || scenes[0];
      home.lines.push({ actor, block, key: blockKey(actor.instanceId, block.id) });
    });
  return scenes;
}

const findLine = (project, key) => allBlocks(project).map((l) => ({ ...l, key: blockKey(l.actor.instanceId, l.block.id) })).find((l) => l.key === key);

const mapActor = (project, id, fn) => ({ ...project, actors: project.actors.map((a) => (a.instanceId === id ? fn(a) : a)) });

/** Standing or being away gives way to what happens between `from` and `to`. */
function makeRoom(blocks, from, to, keepId) {
  return blocks.flatMap((b) => {
    if (b.id === keepId || b.startTime >= to - EPS || endOf(b) <= from + EPS) return [b];
    if (speaks(b)) return [b];
    const parts = [];
    if (from - b.startTime >= MIN_BLOCK) parts.push({ ...b, duration: r2(from - b.startTime) });
    if (endOf(b) - to >= MIN_BLOCK) parts.push({ ...b, ...(parts.length ? { id: newId('blk') } : {}), startTime: r2(to), duration: r2(endOf(b) - to) });
    return parts;
  });
}

/** Where someone stands at `time`, seen from the blocks before it. */
function spotAt(actor, time) {
  const before = [...(actor.blocks || [])]
    .sort(byStart)
    .filter((b) => b.startTime < time - EPS || (!isLine(b) && b.startTime < time + EPS))
    .pop();
  return { x: before?.toX ?? before?.fromX ?? actor.x, y: before?.toY ?? before?.fromY ?? actor.y };
}

const hasLines = (project) => allBlocks(project).some(({ block }) => isLine(block));

/** When the last thing happens. A new scene without lines yet counts with a moment of its own. */
export function contentEnd(project) {
  const last = getScenes(project).at(-1);
  const end = allBlocks(project).reduce((m, { block }) => (isLine(block) ? Math.max(m, endOf(block)) : m), 0);
  return end > last.startTime + EPS ? end : last.startTime + NEW_SCENE;
}

/** Seconds at the end in which nothing happens any more. A video is never shorter than five. */
export const emptyTail = (project) => Math.max(0, r2(projectDuration(project) - Math.max(5, contentEnd(project))));

/** Ends the video with the story. Without lines in it, it stays as it is. */
export function fitToStory(project) {
  if (!hasLines(project) && getScenes(project).length < 2) return project;
  const duration = Math.min(MAX_DURATION, Math.max(5, Math.ceil(contentEnd(project) + 0.4)));
  const scenes = getScenes(project);
  const last = scenes[scenes.length - 1];
  scenes[scenes.length - 1] = { ...last, duration: r2(duration - last.startTime) };
  // Someone who stands or is away until the old end does not make the video longer again
  const actors = (project.actors || []).map((a) => ({
    ...a,
    blocks: (a.blocks || []).flatMap((b) => {
      if (speaks(b) || endOf(b) <= duration + EPS) return [b];
      return duration - b.startTime >= MIN_BLOCK ? [{ ...b, duration: r2(duration - b.startTime) }] : [];
    }),
  }));
  return { ...project, duration, sceneClips: scenes, actors };
}

/** A story that was started on the phone is always just as long as what happens in it. */
const settled = (project) => {
  if (!project) return null;
  const done = settledLength(project);
  return done && tieProps(done);
};

/** Things that belong to one scene are there as long as the scene is. */
export function tieProps(project) {
  if (!(project.props || []).some((p) => p.inScene)) return project;
  const scenes = new Map(getScenes(project).map((c) => [c.id, c]));
  return {
    ...project,
    props: project.props.map((p) => {
      const home = p.inScene && scenes.get(p.inScene);
      if (!home || (p.startTime === home.startTime && p.endTime === r2(endOf(home)))) return p;
      return { ...p, startTime: home.startTime, endTime: r2(endOf(home)) };
    }),
  };
}

const settledLength = (project) => {
  const next = untangled(project);
  const end = allBlocks(next).reduce((m, { block }) => Math.max(m, endOf(block)), projectDuration(next));
  if (end > MAX_DURATION + 1) return null;
  return next.autoLength ? fitToStory(next) : { ...next, duration: Math.min(MAX_DURATION, Math.ceil(end - EPS)) };
};

/** Where people talk at the same time a step can put one person in two places: the later one waits. */
function untangled(project) {
  const crossed = (blocks) => {
    const s = [...blocks].sort(byStart);
    return s.some((b, i) => s[i + 1] && endOf(b) > s[i + 1].startTime + EPS);
  };
  if (!(project.actors || []).some((a) => crossed(a.blocks || []))) return project;
  return { ...project, actors: project.actors.map((a) => (crossed(a.blocks || []) ? { ...a, blocks: settle(a.blocks) } : a)) };
}

/** Puts one new block at `start`; what comes later moves on as far as needed. */
function insertAt(project, actorId, start, block, until) {
  const nextLine = allBlocks(project)
    .filter(({ block: b }) => isLine(b) && b.startTime >= start - EPS)
    .reduce((m, { block: b }) => Math.min(m, b.startTime), Infinity);
  const room = Math.max(0, Math.min(nextLine, until) - start);
  const more = r2(block.duration - room);
  const end = projectDuration(project);
  let next = project;
  if (more > 0) {
    if (Math.max(end, start) + more > MAX_DURATION + EPS) return null;
    // At the very end of the video there is nothing to move, it only gets longer
    next = start >= end - EPS ? { ...project, duration: Math.ceil(start + block.duration) } : stretchAt(project, start, more);
  }
  next = mapActor(next, actorId, (a) => ({ ...a, blocks: [...makeRoom(a.blocks || [], start, start + block.duration), { ...block, startTime: r2(start) }].sort(byStart) }));
  const needed = Math.ceil(start + block.duration - EPS);
  return needed > projectDuration(next) ? { ...next, duration: Math.min(MAX_DURATION, needed) } : next;
}

/**
 * Adds a line or an action. `sceneId` is the scene clip it goes to the end of (the last one if left
 * out), `afterKey` a line it follows. Returns { project, key }.
 */
export function addLine(project, { actorId, text = '', action, voiceClip = null, sceneId = null, afterKey = null, seconds = null }) {
  const actor = (project.actors || []).find((a) => a.instanceId === actorId);
  if (!actor || actor.locked) return null;
  const story = storyOf(project);
  const after = afterKey ? story.flatMap((s) => s.lines).find((l) => l.key === afterKey) : null;
  const home = (after && story.find((s) => s.lines.includes(after))) || story.find((s) => s.scene.id === sceneId) || story.at(-1);
  const isLast = home === story.at(-1);
  let start = after ? endOf(after.block) : home.lines.reduce((m, l) => Math.max(m, endOf(l.block)), home.scene.startTime);
  if (!isLast) start = Math.min(start, endOf(home.scene));
  // Nobody says two things at once
  const busy = (actor.blocks || []).find((b) => speaks(b) && b.startTime < start - EPS && endOf(b) > start + EPS);
  if (busy) start = endOf(busy);

  const isNarrator = isVoiceOnly(actor);
  const spot = spotAt(actor, start);
  const block = {
    id: newId('blk'),
    action: isNarrator ? 'hide' : action || 'talk',
    expression: 'auto',
    startTime: r2(start),
    duration: seconds || lineSeconds(text, voiceClip),
    fromX: spot.x,
    fromY: spot.y,
    toX: spot.x,
    toY: spot.y,
    dialogue: text.trim(),
    voiceClip,
  };
  // Whoever speaks is there, also when the scene was without them until now
  const base = !isNarrator && !isInScene(project, actor, home.scene) ? setInScene(project, actorId, home.scene.id, true) || project : project;
  const next = insertAt(base, actorId, start, block, isLast ? Infinity : endOf(home.scene));
  return next ? { project: settled(next), key: blockKey(actorId, block.id) } : null;
}

/** Changes a line. When it now takes longer the rest moves on, when shorter the rest closes up. */
export function changeLine(project, key, patch) {
  const line = findLine(project, key);
  if (!line || line.actor.locked) return null;
  const { actor, block } = line;
  const changed = { ...block, ...patch };
  const retimed = 'dialogue' in patch || 'voiceClip' in patch;
  const wanted = patch.duration ?? (retimed && speaks(changed) ? lineSeconds(changed.dialogue, changed.voiceClip) : block.duration);
  const more = r2(wanted - block.duration);
  let next = mapActor(project, actor.instanceId, (a) => ({ ...a, blocks: a.blocks.map((b) => (b.id === block.id ? { ...changed, duration: block.duration } : b)) }));
  if (more > EPS) {
    const story = storyOf(project);
    const home = story.find((s) => s.lines.some((l) => l.key === key)) || story.at(-1);
    const end = endOf(block);
    const nextLine = allBlocks(project)
      .filter(({ block: b }) => b.id !== block.id && isLine(b) && b.startTime >= end - EPS)
      .reduce((m, { block: b }) => Math.min(m, b.startTime), Infinity);
    const until = Math.min(nextLine, home === story.at(-1) ? Infinity : endOf(home.scene));
    const push = r2(more - Math.max(0, until - end));
    if (projectDuration(next) + Math.max(0, push) > MAX_DURATION + EPS) return null;
    if (push > 0 && end < projectDuration(next) - EPS) next = stretchAt(next, end, push);
    next = mapActor(next, actor.instanceId, (a) => ({
      ...a,
      blocks: makeRoom(a.blocks, end, end + more, block.id).map((b) => (b.id === block.id ? { ...b, duration: r2(wanted) } : b)),
    }));
    const needed = Math.ceil(end + more - EPS);
    if (needed > projectDuration(next)) next = { ...next, duration: Math.min(MAX_DURATION, needed) };
  } else if (more < -EPS) {
    const end = r2(block.startTime + wanted);
    next = mapActor(next, actor.instanceId, (a) => ({ ...a, blocks: a.blocks.map((b) => (b.id === block.id ? { ...b, duration: r2(wanted) } : b)) }));
    next = closeUp(next, end, endOf(block));
  }
  return settled(next);
}

/** Takes the time between `from` and `to` out of the story, as far as nothing happens in it. */
function closeUp(project, from, to) {
  const lines = allBlocks(project).map(({ block }) => block).filter(isLine).sort(byStart);
  let a = from;
  let b = to;
  for (const l of lines) {
    if (l.startTime <= a + EPS) a = Math.min(b, Math.max(a, endOf(l)));
    else b = Math.min(b, l.startTime);
  }
  const scenes = getScenes(project);
  const home = scenes.filter((c) => c.startTime <= from + EPS).pop();
  // The scene itself stays, also when nothing is left in it
  b = Math.min(b, endOf(home));
  const cut = r2(Math.min(b - a, home.duration - MIN_KEPT));
  if (cut <= EPS) return project;
  const end = a + cut;
  const at = (t) => (t <= a ? t : t >= end ? r2(t - cut) : r2(a));
  const clip = (c) => {
    const startTime = at(c.startTime);
    return { ...c, startTime, duration: r2(at(endOf(c)) - startTime) };
  };
  return {
    ...project,
    duration: Math.max(5, projectDuration(project) - cut),
    sceneClips: scenes.map(clip),
    actors: project.actors.map((x) => ({ ...x, blocks: (x.blocks || []).map(clip).filter((k) => k.duration >= 0.05) })),
    props: (project.props || []).map((p) => {
      const moved = { ...p };
      for (const k of ['startTime', 'endTime', 'moveStart', 'moveEnd']) if (p[k] !== undefined && p[k] !== null) moved[k] = at(Number(p[k]));
      return moved;
    }),
  };
}

/** Deletes a line and closes the gap it leaves. */
export function removeLine(project, key) {
  const line = findLine(project, key);
  if (!line || line.actor.locked) return null;
  const { actor, block } = line;
  const sorted = [...actor.blocks].sort(byStart);
  const i = sorted.findIndex((b) => b.id === block.id);
  // Someone who walked away in this line now stands where the walk began
  const shift = { x: (block.toX ?? block.fromX) - block.fromX, y: (block.toY ?? block.fromY) - block.fromY };
  const next = mapActor(project, actor.instanceId, (a) => ({
    ...a,
    blocks: still(block) ? a.blocks.filter((b) => b.id !== block.id) : [...sorted.slice(0, i), ...followOn(project, sorted.slice(i + 1), { x: block.toX, y: block.toY }, { x: block.toX - shift.x, y: block.toY - shift.y }, block)],
  }));
  return settled(closeUp(next, block.startTime, endOf(block)));
}

const sceneAt = (project, time) => getScenes(project).filter((c) => c.startTime <= time + EPS).pop()?.id;
const isAt = (x, y, p) => Math.abs((x ?? p.x) - p.x) < 4 && Math.abs((y ?? p.y) - p.y) < 4;

/** Blocks that go on from the spot `old` in the same scene now go on from `now`. */
function followOn(project, blocks, old, now, from) {
  const scene = sceneAt(project, from.startTime);
  let going = true;
  return blocks.map((b) => {
    if (!going || sceneAt(project, b.startTime) !== scene) return b;
    if (!isAt(b.fromX, b.fromY, old)) {
      going = false;
      return b;
    }
    if (still(b)) return { ...b, fromX: now.x, fromY: now.y, toX: now.x, toY: now.y };
    going = false;
    return { ...b, fromX: now.x, fromY: now.y };
  });
}

/** The same, looking back: whoever arrives at the spot `old` now arrives at `now`. */
function leadTo(project, blocks, old, now, from) {
  const scene = sceneAt(project, from.startTime);
  let going = true;
  return [...blocks]
    .reverse()
    .map((b) => {
      if (!going || sceneAt(project, b.startTime) !== scene) return b;
      if (!isAt(b.toX ?? b.fromX, b.toY ?? b.fromY, old)) {
        going = false;
        return b;
      }
      if (still(b)) return { ...b, fromX: now.x, fromY: now.y, toX: now.x, toY: now.y };
      going = false;
      return { ...b, toX: now.x, toY: now.y };
    })
    .reverse();
}

/**
 * Someone is pulled to another spot at `time`. They stand there for as long as they stood on the old
 * one in this scene, so nobody jumps from one line to the next.
 */
export function putActor(project, actorId, time, x, y) {
  return mapActor(project, actorId, (a) => {
    const blocks = [...(a.blocks || [])].sort(byStart);
    const now = { x, y };
    if (blocks.length === 0) return { ...a, x, y };
    let i = blocks.findIndex((b) => time >= b.startTime && time < b.startTime + b.duration);
    const active = i >= 0;
    if (!active) i = Math.max(0, blocks.filter((b) => b.startTime + b.duration <= time).length - 1);
    const b = blocks[i];
    // Before the first block people stand where it begins, after one where it ends
    const arrives = !active && b.startTime + b.duration <= time;
    if (still(b)) {
      const old = { x: b.fromX, y: b.fromY };
      return {
        ...a, x, y,
        blocks: [...leadTo(project, blocks.slice(0, i), old, now, b), { ...b, fromX: x, fromY: y, toX: x, toY: y }, ...followOn(project, blocks.slice(i + 1), old, now, b)],
      };
    }
    if (arrives) {
      const old = { x: b.toX, y: b.toY };
      return { ...a, x, y, blocks: [...blocks.slice(0, i), { ...b, toX: x, toY: y }, ...followOn(project, blocks.slice(i + 1), old, now, b)] };
    }
    const old = { x: b.fromX, y: b.fromY };
    return { ...a, x, y, blocks: [...leadTo(project, blocks.slice(0, i), old, now, b), { ...b, fromX: x, fromY: y }, ...blocks.slice(i + 1)] };
  });
}

/** Where a walk ends. What the person does next in this scene goes on from there. */
export function sendTo(project, key, x) {
  const line = findLine(project, key);
  if (!line || line.actor.locked) return null;
  const { actor, block } = line;
  return mapActor(project, actor.instanceId, (a) => {
    const blocks = [...a.blocks].sort(byStart);
    const i = blocks.findIndex((b) => b.id === block.id);
    const y = block.toY ?? block.fromY;
    const old = { x: block.toX ?? block.fromX, y };
    return { ...a, blocks: [...blocks.slice(0, i), { ...block, toX: x, toY: y }, ...followOn(project, blocks.slice(i + 1), old, { x, y }, block)] };
  });
}

/** Moves a line one place up (-1) or down (1), also over the border to the scene before or after. */
export function moveLine(project, key, dir) {
  const story = storyOf(project);
  const s = story.findIndex((x) => x.lines.some((l) => l.key === key));
  if (s < 0) return null;
  const { scene, lines } = story[s];
  const i = lines.findIndex((l) => l.key === key);
  const line = lines[i];
  const other = lines[i + dir];

  if (!other) {
    // Over the border: the line keeps its time and the border goes to its other side
    const next = story[s + dir];
    if (!next) return null;
    const { block } = line;
    let border = dir < 0 ? endOf(block) : block.startTime;
    let base = project;
    const [first, second] = dir < 0 ? [next.scene, scene] : [scene, next.scene];
    if (dir < 0 && endOf(second) - border < MIN_KEPT) base = second === story.at(-1).scene ? { ...project, duration: Math.min(MAX_DURATION, Math.ceil(border + NEW_SCENE)) } : stretchAt(project, border, MIN_KEPT);
    if (dir > 0 && border - first.startTime < MIN_KEPT) {
      base = stretchAt(project, border, MIN_KEPT);
      border = r2(border + MIN_KEPT);
    }
    const sceneClips = getScenes(base).map((c) => {
      if (c.id === first.id) return { ...c, duration: r2(border - c.startTime) };
      if (c.id === second.id) return { ...c, startTime: border, duration: r2(endOf(c) - border) };
      return c;
    });
    return settled({ ...base, sceneClips });
  }

  const [a, b] = dir < 0 ? [other, line] : [line, other]; // a is first now, b second
  if (a.actor.locked || b.actor.locked) return null;
  const start = a.block.startTime;
  const gap = Math.max(0, r2(b.block.startTime - endOf(a.block)));
  const second = r2(start + b.block.duration + gap);
  const longer = r2(second + a.block.duration - Math.max(endOf(a.block), endOf(b.block)));
  if (projectDuration(project) + Math.max(0, longer) > MAX_DURATION + EPS) return null;
  const last = Math.max(endOf(a.block), endOf(b.block));
  let next = longer > EPS && last < projectDuration(project) - EPS ? stretchAt(project, last, longer) : project;
  const put = (p, l, startTime, spot) =>
    mapActor(p, l.actor.instanceId, (x) => ({
      ...x,
      blocks: [
        ...makeRoom(x.blocks.filter((k) => k.id !== l.block.id), startTime, startTime + l.block.duration),
        { ...l.block, startTime: r2(startTime), ...spot },
      ].sort(byStart),
    }));
  // One person doing both: the way they walk stays joined
  let [spotA, spotB] = [{}, {}];
  if (a.actor === b.actor) {
    const way = (k) => ({ x: (k.toX ?? k.fromX) - k.fromX, y: (k.toY ?? k.fromY) - k.fromY });
    const [wa, wb] = [way(a.block), way(b.block)];
    const from = { x: a.block.fromX, y: a.block.fromY };
    const mid = { x: from.x + wb.x, y: from.y + wb.y };
    spotB = { fromX: from.x, fromY: from.y, toX: mid.x, toY: mid.y };
    spotA = { fromX: mid.x, fromY: mid.y, toX: mid.x + wa.x, toY: mid.y + wa.y };
  }
  next = put(next, b, start, spotB);
  next = put(next, { ...a, block: a.block }, second, spotA);
  const needed = Math.ceil(second + a.block.duration - EPS);
  if (needed > projectDuration(next)) next = { ...next, duration: needed };
  return settled(next);
}

/** Lets someone else say a line, from the place where that person stands. */
export function giveLine(project, key, actorId) {
  const line = findLine(project, key);
  const to = project.actors.find((a) => a.instanceId === actorId);
  if (!line || !to || to === line.actor || line.actor.locked || to.locked) return null;
  const { block, actor } = line;
  if ((to.blocks || []).some((b) => speaks(b) && b.startTime < endOf(block) - EPS && endOf(b) > block.startTime + EPS)) return null;
  const spot = spotAt(to, block.startTime);
  const toNarrator = isVoiceOnly(to);
  const action = toNarrator ? 'hide' : block.action === 'hide' ? 'talk' : block.action;
  // A voice belongs to a person: a recorded one stays, a made one is made again
  const voiceClip = block.voiceClip?.mode === 'recorded-audio' ? block.voiceClip : null;
  const moved = { ...block, action, voiceClip, fromX: spot.x, fromY: spot.y, toX: spot.x + (block.toX ?? block.fromX) - block.fromX, toY: spot.y };
  const without = mapActor(project, actor.instanceId, (a) => ({ ...a, blocks: a.blocks.filter((b) => b.id !== block.id) }));
  const next = mapActor(without, actorId, (a) => ({ ...a, blocks: [...makeRoom(a.blocks || [], block.startTime, endOf(block)), moved].sort(byStart) }));
  return { project: settled(next), key: blockKey(actorId, block.id) };
}

// ---------------------------------------------------------------- scenes

/** A new scene right behind another one (or at the end). It takes the empty end of the video first. */
export function addScene(project, sceneId, afterId = null) {
  const scenes = getScenes(project);
  const last = scenes[scenes.length - 1];
  const behind = scenes.find((c) => c.id === afterId) || last;
  const clip = { id: newId('sc-clip'), sceneId, timeOfDay: behind.timeOfDay };
  if (!clip.timeOfDay) delete clip.timeOfDay;
  if (behind === last) {
    const total = projectDuration(project);
    const start = project.autoLength || hasLines(project) ? Math.min(total, Math.ceil(contentEnd(project) + 0.4)) : total;
    if (start + NEW_SCENE > MAX_DURATION) return null;
    const kept = scenes.map((c) => (c === last ? { ...c, duration: r2(start - c.startTime) } : c));
    return {
      project: { ...project, duration: Math.ceil(start + NEW_SCENE), sceneId: kept[0].sceneId, sceneClips: [...kept, { ...clip, startTime: start, duration: r2(Math.ceil(start + NEW_SCENE) - start) }] },
      id: clip.id,
    };
  }
  const made = pasteClips(project, { scenes: [{ ...clip, startTime: 0, duration: NEW_SCENE }], blocks: [] }, behind.startTime);
  return made && { project: made.project, id: made.keys[0].slice(2) };
}

/** Deletes a scene with everything that is said and done in it. */
export function removeScene(project, id) {
  const scenes = getScenes(project);
  const i = scenes.findIndex((c) => c.id === id);
  if (i < 0 || scenes.length < 2) return null;
  const { startTime: from } = scenes[i];
  const to = endOf(scenes[i]);
  const cut = r2(to - from);
  const move = (t) => (t <= from ? t : t >= to - EPS ? r2(t - cut) : from);
  const kept = scenes.filter((c) => c.id !== id).map((c) => ({ ...c, startTime: move(c.startTime) }));
  return settled({
    ...project,
    sceneClips: kept,
    sceneId: kept[0].sceneId,
    duration: Math.max(5, projectDuration(project) - cut),
    actors: (project.actors || []).map((a) => ({
      ...a,
      blocks: settle(
        (a.blocks || [])
          .filter((b) => !(isLine(b) && b.startTime >= from - EPS && b.startTime < to - EPS))
          .map((b) => ({ ...b, startTime: move(b.startTime), duration: isLine(b) ? b.duration : r2(move(endOf(b)) - move(b.startTime)) }))
          .filter((b) => b.duration >= 0.05)
      ),
    })),
    props: (project.props || [])
      .filter((p) => !(p.startTime >= from - EPS && p.endTime <= to + EPS))
      .map((p) => {
        const moved = { ...p };
        for (const k of ['startTime', 'endTime', 'moveStart', 'moveEnd']) if (p[k] !== undefined && p[k] !== null) moved[k] = move(Number(p[k]));
        return moved;
      }),
  });
}

/** Whether someone is on the stage in a scene at all. */
export function isInScene(project, actor, scene) {
  if (isVoiceOnly(actor)) return false;
  const blocks = [...(actor.blocks || [])].sort(byStart);
  const here = blocks.filter((b) => b.startTime < endOf(scene) - EPS && endOf(b) > scene.startTime + EPS);
  if (here.some((b) => b.action !== 'hide')) return true;
  const before = blocks.filter((b) => endOf(b) <= scene.startTime + EPS).pop();
  if (here.length === 0) return before ? before.action !== 'hide' : true;
  // Away from some moment on: seen until then, unless away before that too
  return here[0].startTime > scene.startTime + 0.1 && before?.action !== 'hide';
}

const quiet = (action, startTime, duration, spot) => ({
  id: newId('blk'), action, expression: 'neutral', startTime: r2(startTime), duration: r2(duration),
  fromX: spot.x, fromY: spot.y, toX: spot.x, toY: spot.y, dialogue: '', voiceClip: null,
});

/** Brings someone into a scene or takes them out. Null when they have something to say or do in it. */
export function setInScene(project, actorId, id, on) {
  const scenes = getScenes(project);
  const i = scenes.findIndex((c) => c.id === id);
  const actor = project.actors.find((a) => a.instanceId === actorId);
  if (i < 0 || !actor || actor.locked) return null;
  const scene = scenes[i];
  const next = scenes[i + 1];
  const nextIn = next && isInScene(project, actor, next);
  const [from, to] = [scene.startTime, endOf(scene)];
  const lines = (actor.blocks || []).filter(isLine);
  const here = lines.filter((b) => b.startTime < to - EPS && endOf(b) > from + EPS).sort(byStart);
  if (!on && here.some((b) => b.startTime >= from - EPS && b.action !== 'hide')) return null;
  const spot = spotAt(actor, from);

  // Standing around and being away is cut out of the scene and written anew
  const blocks = [...makeRoom((actor.blocks || []).filter((b) => !isLine(b)), from, to), ...lines];
  const free = (t) => blocks.reduce((m, b) => (b.startTime >= t - EPS ? Math.min(m, b.startTime) : m), Infinity) - t;
  if (on) {
    if (free(from) >= MIN_BLOCK) blocks.push(quiet('idle', from, Math.min(1, free(from), to - from), spot));
  } else {
    let t = from;
    for (const h of here) {
      if (h.startTime - t >= MIN_BLOCK) blocks.push(quiet('hide', t, h.startTime - t, spot));
      t = Math.max(t, endOf(h));
    }
    if (to - t >= MIN_BLOCK) blocks.push(quiet('hide', t, to - t, spot));
  }
  // The scene after this one stays as it was
  if (next && free(to) >= MIN_BLOCK && !blocks.some((b) => b.startTime < to - EPS && endOf(b) > to + EPS)) {
    if (nextIn) blocks.push(quiet('idle', to, Math.min(1, free(to), next.duration), spot));
    else blocks.push(quiet('hide', to, Math.min(free(to), next.duration), spot));
  }
  return mapActor(project, actorId, (a) => ({ ...a, blocks: blocks.sort(byStart) }));
}

/** The first blocks of someone who joins in a scene: not there in the scenes before it. */
export function joinIn(project, id, spot) {
  const scene = getScenes(project).find((c) => c.id === id);
  if (!scene || scene.startTime < MIN_BLOCK) return [];
  return [quiet('hide', 0, scene.startTime, spot), quiet('idle', scene.startTime, 1, spot)];
}
