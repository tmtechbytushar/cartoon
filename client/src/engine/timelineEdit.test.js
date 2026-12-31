import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './timelineEdit.js';

const blk = (id, startTime, duration, extra = {}) => ({ id, action: 'talk', startTime, duration, fromX: 100, fromY: 400, toX: 100, toY: 400, dialogue: '', voiceClip: null, ...extra });
const voice = (duration, extra = {}) => ({ id: 'v', mode: 'ai-voice', audioUrl: 'x', duration, pitchRate: 1, ...extra });
const make = () => ({
  duration: 20,
  sceneId: 'a',
  sceneClips: [
    { id: 's1', sceneId: 'a', startTime: 0, duration: 8 },
    { id: 's2', sceneId: 'b', startTime: 8, duration: 6 },
    { id: 's3', sceneId: 'c', startTime: 14, duration: 6 },
  ],
  actors: [
    { instanceId: 'A', x: 100, y: 400, blocks: [blk('1', 0, 4), blk('2', 4, 4, { dialogue: 'ek dui tin char', voiceClip: voice(4) }), blk('3', 9, 3), blk('4', 15, 4, { dialogue: 'shesh' })] },
    { instanceId: 'B', x: 700, y: 400, blocks: [blk('5', 2, 5)] },
  ],
});
const times = (p, actor = 0) => p.actors[actor].blocks.map((b) => [b.id, b.startTime, b.duration]);
const scenes = (p) => p.sceneClips.map((c) => [c.id, c.startTime, c.duration]);
const noOverlap = (p) =>
  p.actors.forEach((a) => {
    const s = [...a.blocks].sort((x, y) => x.startTime - y.startTime);
    s.forEach((b, i) => assert.ok(!s[i + 1] || b.startTime + b.duration <= s[i + 1].startTime + 0.02, JSON.stringify(s)));
  });

test('scenes are read without gaps, up to the end of the video', () => {
  const p = { ...make(), sceneClips: [{ id: 'x', startTime: 1, duration: 3 }, { id: 'y', startTime: 6, duration: 4 }] };
  assert.deepEqual(T.getScenes(p).map((c) => [c.startTime, c.duration]), [[0, 6], [6, 14]]);
  assert.equal(T.getScenes({ duration: 9 })[0].duration, 9);
});

test('editing never changes the project it was given', () => {
  const p = make();
  const copy = structuredClone(p);
  T.splitAt(p, [], 5);
  T.moveBlocks(p, ['b:A:1'], 7);
  T.reorderScene(p, 's3', 0);
  T.trimSceneEnd(p, 's1', 5);
  T.removeClips(p, ['s:s2', 'b:A:1']);
  T.duplicateClips(p, ['b:A:2']);
  assert.deepEqual(p, copy);
});

test('split cuts movement, words and voice at the same moment', () => {
  const p = make();
  p.actors[0].blocks[1] = blk('2', 4, 4, { action: 'walk', toX: 300, dialogue: 'ek dui tin char', voiceClip: voice(4) });
  const { project, keys } = T.splitAt(p, ['b:A:2'], 5);
  const [, a, b] = project.actors[0].blocks;
  assert.deepEqual([a.startTime, a.duration, b.startTime, b.duration], [4, 1, 5, 3]);
  assert.deepEqual([a.toX, b.fromX, b.toX], [150, 150, 300]);
  assert.deepEqual([a.dialogue, b.dialogue], ['ek', 'dui tin char']);
  assert.equal(a.voiceClip.trimStart, undefined);
  assert.equal(b.voiceClip.trimStart, 1);
  assert.deepEqual(keys, [`b:A:${b.id}`]);
  // Cutting the second part again keeps counting from the start of the voice
  const again = T.splitAt(project, keys, 6).project.actors[0].blocks[3];
  assert.equal(again.voiceClip.trimStart, 2);
});

test('split after the voice has ended leaves a silent second part', () => {
  const p = make();
  p.actors[0].blocks[1].voiceClip = voice(2);
  const [, a, b] = T.splitAt(p, ['b:A:2'], 7).project.actors[0].blocks;
  assert.equal(a.dialogue, 'ek dui tin char');
  assert.deepEqual([b.voiceClip, b.dialogue], [null, '']);
});

test('split with nothing selected cuts every track; off a clip it does nothing', () => {
  const { project, keys } = T.splitAt(make(), [], 5);
  assert.equal(keys.length, 3);
  assert.equal(project.sceneClips.length, 4);
  assert.equal(T.splitAt(make(), ['b:A:3'], 5), null);
  assert.equal(T.splitAt(make(), ['s:s1'], 0.1), null);
});

test('a moved block goes to the nearer side and later blocks make room', () => {
  const p = T.moveBlocks(make(), ['b:A:4'], -10.5); // 15 -> 4.5, inside block 2
  assert.deepEqual(times(p).map((x) => x[0]), ['1', '4', '2', '3']);
  assert.deepEqual(times(p)[1], ['4', 4, 4]);
  noOverlap(p);
  assert.equal(T.moveBlocks(make(), ['b:A:1'], -3).actors[0].blocks[0].startTime, 0);
});

test('several blocks move together', () => {
  const p = T.moveBlocks(make(), ['b:A:4', 'b:B:5'], 2);
  assert.equal(p.actors[0].blocks.at(-1).startTime, 17);
  assert.equal(p.actors[1].blocks[0].startTime, 4);
  assert.equal(p.duration, 21);
  noOverlap(p);
});

test('a block can move to another character, from where that one stands', () => {
  const src = make();
  src.actors[0].blocks[2] = blk('3', 9, 3, { toX: 250 });
  const p = T.moveBlocks(src, ['b:A:3'], 1, 'B');
  assert.equal(p.actors[0].blocks.length, 3);
  const b = p.actors[1].blocks.find((x) => x.id === '3');
  assert.deepEqual([b.startTime, b.fromX, b.toX], [10, 700, 850]);
});

test('reordering a scene takes its blocks along; without link they stay', () => {
  const p = T.reorderScene(make(), 's3', 0);
  assert.deepEqual(scenes(p), [['s3', 0, 6], ['s1', 6, 8], ['s2', 14, 6]]);
  assert.deepEqual(times(p), [['4', 1, 4], ['1', 6, 4], ['2', 10, 4], ['3', 15, 3]]);
  noOverlap(p);
  assert.deepEqual(times(T.reorderScene(make(), 's3', 0, { link: false })), times(make()));
  assert.equal(T.sceneIndexAt(make(), 's3', 2), 0);
  assert.equal(T.sceneIndexAt(make(), 's1', 19), 2);
});

test('shortening a linked scene stops at its speech and closes the gap', () => {
  const p = T.trimSceneEnd(make(), 's2', 10);
  assert.deepEqual(scenes(p)[1], ['s2', 8, 2]);
  assert.deepEqual(times(p)[2], ['3', 9, 1]);
  assert.deepEqual(times(p)[3], ['4', 11, 4]);
  assert.equal(p.duration, 16);
  assert.deepEqual(scenes(T.trimSceneEnd(make(), 's1', 1))[0], ['s1', 0, 8]); // speech until 8
  noOverlap(p);
});

test('making a scene longer pushes the rest, up to the limit', () => {
  const p = T.trimSceneEnd(make(), 's1', 10);
  assert.deepEqual(scenes(p)[2], ['s3', 16, 6]);
  assert.equal(p.actors[0].blocks[3].startTime, 17);
  assert.equal(p.duration, 22);
  const max = T.trimSceneEnd(make(), 's3', 9000);
  assert.equal(max.duration, T.MAX_DURATION);
});

test('the left edge of a scene only moves the border', () => {
  const p = T.trimSceneStart(make(), 's2', 6);
  assert.deepEqual(scenes(p), [['s1', 0, 6], ['s2', 6, 8], ['s3', 14, 6]]);
  assert.deepEqual(times(p), times(make()));
  assert.equal(T.trimSceneStart(make(), 's1', 2), null);
});

test('trimming a block stops at its neighbours and keeps the voice in place', () => {
  const right = T.trimBlock(make(), 'A', '1', 'end', 7);
  assert.deepEqual(times(right)[0], ['1', 0, 4]);
  const left = T.trimBlock(make(), 'A', '2', 'start', 5.5).actors[0].blocks[1];
  assert.deepEqual([left.startTime, left.duration, left.voiceClip.trimStart], [5.5, 2.5, 1.5]);
  const back = T.trimBlock(make(), 'A', '3', 'start', 1);
  assert.deepEqual(times(back)[2], ['3', 8, 4]);
});

test('deleting a scene keeps speech in time when linked, closes the gap when not', () => {
  const p = T.removeClips(make(), ['s:s2']);
  assert.deepEqual(scenes(p), [['s1', 0, 14], ['s3', 14, 6]]);
  assert.deepEqual(times(p), times(make()));
  assert.deepEqual(scenes(T.removeClips(make(), ['s:s2'], { link: false })), [['s1', 0, 8], ['s3', 8, 6]]);
  assert.equal(T.removeClips(make(), ['s:s1', 's:s2', 's:s3']), null);
  assert.equal(T.removeClips(make(), ['b:A:1', 'b:B:5']).actors[1].blocks.length, 0);
});

test('duplicate and paste make new ids and room', () => {
  const d = T.duplicateClips(make(), ['b:A:1']);
  assert.deepEqual(times(d.project).map((x) => x.slice(1)), [[0, 4], [4, 4], [8, 4], [12, 3], [15, 4]]);
  noOverlap(d.project);
  const s = T.duplicateClips(make(), ['s:s1']);
  assert.deepEqual(scenes(s.project).map((x) => x.slice(1)), [[0, 8], [8, 8], [16, 6], [22, 6]]);
  assert.equal(s.project.actors[0].blocks[2].startTime, 17);
  const all = d.project.actors.flatMap((a) => a.blocks.map((b) => b.id));
  assert.equal(new Set(all).size, all.length);
  const pasted = T.pasteClips(make(), T.copyClips(make(), ['b:A:1']), 12, { actorId: 'B' });
  assert.equal(pasted.project.actors[1].blocks[1].startTime, 12);
});

test('nothing goes past the longest video', () => {
  const p = { ...make(), duration: T.MAX_DURATION - 2 };
  p.sceneClips = [{ id: 's1', sceneId: 'a', startTime: 0, duration: T.MAX_DURATION - 2 }];
  assert.equal(T.duplicateClips(p, ['s:s1']), null);
  assert.equal(T.moveBlocks(p, ['b:A:4'], T.MAX_DURATION - 10), null);
});

test('a locked character does not change', () => {
  const p = make();
  p.actors[0].locked = true;
  assert.equal(T.moveBlocks(p, ['b:A:1'], 5), null);
  assert.equal(T.removeClips(p, ['b:A:1']), null);
  assert.equal(T.trimBlock(p, 'A', '1', 'end', 2), null);
  assert.equal(T.splitAt(p, ['b:A:2'], 5), null);
  assert.deepEqual(times(T.reorderScene(p, 's3', 0)), times(p));
});

test('snapping picks the nearest edge inside the tolerance', () => {
  const at = T.snapTimes(make(), ['b:A:3'], 12.3);
  assert.ok(at.includes(12.3) && at.includes(14) && !at.includes(9));
  assert.deepEqual(T.snapShift([13.9, 17], at, 0.2).at, 14);
  assert.equal(T.snapShift([12.7], [0, 5], 0.2).at, null);
});

test('a new block takes the first free place from the playhead on', () => {
  const blocks = [blk('b', 10, 4), blk('a', 0, 5), blk('c', 14.5, 3)];
  assert.deepEqual(T.freeSpot(blocks, 6), { start: 6, room: 4 });
  assert.deepEqual(T.freeSpot(blocks, 2), { start: 5, room: 5 });
  // Half a second between two blocks is too little
  assert.deepEqual(T.freeSpot(blocks, 12), { start: 17.5, room: Infinity });
  assert.deepEqual(T.freeSpot([], 3), { start: 3, room: Infinity });
});
