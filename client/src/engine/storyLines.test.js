import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './storyLines.js';
import { getScenes, projectDuration } from './timelineEdit.js';
import { evaluateActorAtTime } from './characterRenderer.js';

const person = (id, name, x, blocks = []) => ({ instanceId: id, name, characterId: 'rahim', x, y: 440, blocks });
const fresh = (more = {}) => ({
  autoLength: true, duration: 10, sceneId: 'village',
  sceneClips: [{ id: 's1', sceneId: 'village', startTime: 0, duration: 10 }],
  actors: [person('A', 'রহিম', 240), person('B', 'রিমা', 370)], props: [], ...more,
});
const add = (p, more) => L.addLine(p, more).project;
const say = (p, actorId, text, more = {}) => add(p, { actorId, text, ...more });
const list = (p) => L.storyOf(p).map((s) => s.lines.map((l) => `${l.actor.instanceId}:${l.block.dialogue || l.block.action}`));
const lineOf = (p, text) => L.storyOf(p).flatMap((s) => s.lines).find((l) => (l.block.dialogue || l.block.action) === text);
const seen = (p, id, t) => evaluateActorAtTime(p.actors.find((a) => a.instanceId === id), t).action !== 'hide';

/** Nobody does two things at once, lines keep their order in time, and the scenes have no holes. */
const sound = (p) => {
  p.actors.forEach((a) => {
    const s = [...a.blocks].sort((x, y) => x.startTime - y.startTime);
    s.forEach((b, i) => {
      assert.ok(b.duration > 0 && b.startTime >= 0, JSON.stringify(b));
      assert.ok(!s[i + 1] || b.startTime + b.duration <= s[i + 1].startTime + 0.03, `${a.name}: ${JSON.stringify(s.map((x) => [x.action, x.dialogue, x.startTime, x.duration]))}`);
      assert.ok(b.startTime + b.duration <= projectDuration(p) + 0.03, 'ends in the video');
    });
    assert.equal(new Set(a.blocks.map((b) => b.id)).size, a.blocks.length, 'ids are different');
  });
  const scenes = getScenes(p);
  scenes.forEach((c, i) => i && assert.ok(Math.abs(scenes[i - 1].startTime + scenes[i - 1].duration - c.startTime) < 0.03));
  assert.ok(Math.abs(scenes.at(-1).startTime + scenes.at(-1).duration - projectDuration(p)) < 0.03);
  return p;
};

test('lines follow each other and the video is as long as they are', () => {
  let p = sound(say(fresh(), 'A', 'আজ বাজারে যাব, তুমি কি যাবে আমার সাথে?'));
  p = sound(say(p, 'B', 'হ্যাঁ, চলো।'));
  p = sound(add(p, { actorId: 'A', action: 'walk' }));
  assert.deepEqual(list(p), [['A:আজ বাজারে যাব, তুমি কি যাবে আমার সাথে?', 'B:হ্যাঁ, চলো।', 'A:walk']]);
  const [a, b, c] = L.storyOf(p)[0].lines.map((l) => l.block);
  assert.equal(a.startTime, 0);
  assert.equal(b.startTime, a.startTime + a.duration);
  assert.equal(c.startTime, Number((b.startTime + b.duration).toFixed(2)));
  assert.equal(p.duration, Math.ceil(c.startTime + c.duration + 0.4));
  assert.equal(L.emptyTail(p) < 1.4, true);
});

test('a chosen length is not changed until the end is cut on purpose', () => {
  const p = sound(say(fresh({ autoLength: false, duration: 60 }), 'A', 'হ্যালো'));
  assert.equal(p.duration, 60);
  assert.ok(L.emptyTail(p) > 50);
  assert.equal(sound(L.fitToStory(p)).duration, 5);
});

test('a line in the middle makes room, and gives it back when it is deleted', () => {
  let p = say(fresh(), 'A', 'এক এক এক এক এক এক');
  p = say(p, 'B', 'দুই দুই দুই দুই দুই');
  p = L.addScene(p, 'river').project;
  p = say(p, 'A', 'তিন');
  const before = sound(p);
  p = sound(say(p, 'B', 'মাঝখানে একটা কথা', { afterKey: lineOf(p, 'এক এক এক এক এক এক').key }));
  assert.deepEqual(list(p), [['A:এক এক এক এক এক এক', 'B:মাঝখানে একটা কথা', 'B:দুই দুই দুই দুই দুই'], ['A:তিন']]);
  p = sound(L.removeLine(p, lineOf(p, 'মাঝখানে একটা কথা').key));
  assert.deepEqual(list(p), list(before));
  assert.ok(Math.abs(p.duration - before.duration) <= 1);
  assert.ok(Math.abs(lineOf(p, 'তিন').block.startTime - lineOf(before, 'তিন').block.startTime) < 0.05);
});

test('a line goes to the end of the scene it was meant for', () => {
  let p = say(fresh(), 'A', 'প্রথম');
  const first = getScenes(p)[0].id;
  p = L.addScene(p, 'river').project;
  p = say(p, 'A', 'নদীর পাড়ে');
  p = sound(say(p, 'B', 'গ্রামে আরও একটু লম্বা কথা বলি আমরা', { sceneId: first }));
  assert.deepEqual(list(p), [['A:প্রথম', 'B:গ্রামে আরও একটু লম্বা কথা বলি আমরা'], ['A:নদীর পাড়ে']]);
});

test('longer and shorter words move the rest', () => {
  let p = say(say(fresh(), 'A', 'ছোট কথা এখানে আছে'), 'B', 'পরে');
  const key = lineOf(p, 'ছোট কথা এখানে আছে').key;
  p = sound(L.changeLine(p, key, { dialogue: 'এবার কথাটা অনেক অনেক বড় হয়ে গেল, তাই সময়ও বেশি লাগবে বলতে' }));
  const a = L.storyOf(p)[0].lines[0].block;
  assert.ok(lineOf(p, 'পরে').block.startTime >= a.startTime + a.duration - 0.02);
  p = sound(L.changeLine(p, key, { dialogue: 'না' }));
  const b = L.storyOf(p)[0].lines[0].block;
  assert.ok(Math.abs(lineOf(p, 'পরে').block.startTime - b.startTime - b.duration) < 0.02);
  p = sound(L.changeLine(p, key, { voiceClip: { mode: 'recorded-audio', audioUrl: 'x', duration: 6 } }));
  assert.equal(L.storyOf(p)[0].lines[0].block.duration, 6.3);
  assert.ok(lineOf(p, 'পরে').block.startTime >= 6.28);
  assert.equal(L.changeLine(p, key, { action: 'laugh' }).actors[0].blocks[0].duration, 6.3, 'another action takes as long');
});

test('lines trade places, also over the border of a scene', () => {
  let p = say(say(say(fresh(), 'A', 'প্রথম কথাটা বেশ লম্বা একটা কথা'), 'B', 'দ্বিতীয়'), 'A', 'তৃতীয়');
  p = sound(L.moveLine(p, lineOf(p, 'দ্বিতীয়').key, -1));
  assert.deepEqual(list(p), [['B:দ্বিতীয়', 'A:প্রথম কথাটা বেশ লম্বা একটা কথা', 'A:তৃতীয়']]);
  p = sound(L.moveLine(p, lineOf(p, 'তৃতীয়').key, -1));
  assert.deepEqual(list(p), [['B:দ্বিতীয়', 'A:তৃতীয়', 'A:প্রথম কথাটা বেশ লম্বা একটা কথা']]);
  assert.equal(L.moveLine(p, lineOf(p, 'দ্বিতীয়').key, -1), null);
  p = say(L.addScene(p, 'river').project, 'B', 'নদী');
  p = sound(L.moveLine(p, lineOf(p, 'নদী').key, -1));
  assert.deepEqual(list(p)[1], []);
  assert.equal(list(p)[0].at(-1), 'B:নদী');
  p = sound(L.moveLine(p, lineOf(p, 'নদী').key, 1));
  assert.deepEqual(list(p)[1], ['B:নদী']);
});

test('who walks away goes on from there, whatever is moved, sent or deleted', () => {
  let p = add(fresh(), { actorId: 'A', action: 'walk' });
  p = L.sendTo(p, lineOf(p, 'walk').key, 700);
  p = say(p, 'A', 'এলাম');
  assert.equal(lineOf(p, 'এলাম').block.fromX, 700);
  p = L.sendTo(p, lineOf(p, 'walk').key, 500);
  assert.equal(lineOf(p, 'এলাম').block.fromX, 500);
  const turned = sound(L.moveLine(p, lineOf(p, 'এলাম').key, -1));
  assert.deepEqual([lineOf(turned, 'এলাম').block.fromX, lineOf(turned, 'walk').block.fromX, lineOf(turned, 'walk').block.toX], [240, 240, 500]);
  assert.equal(lineOf(L.removeLine(p, lineOf(p, 'walk').key), 'এলাম').block.fromX, 240);
});

test('a pulled character stays on the new spot for the whole scene, and only there', () => {
  let p = say(say(fresh(), 'A', 'এক'), 'A', 'দুই');
  p = say(L.addScene(p, 'river').project, 'A', 'তিন');
  p = L.putActor(p, 'A', 0.5, 600, 450);
  assert.deepEqual(p.actors[0].blocks.map((b) => [b.fromX, b.toX]), [[600, 600], [600, 600], [240, 240]]);
  const quiet = L.putActor(p, 'B', 1, 111, 444);
  assert.deepEqual([quiet.actors[1].x, quiet.actors[1].y], [111, 444]);
});

test('people can be left out of a scene, and are there again when they speak', () => {
  let p = say(fresh(), 'A', 'গ্রামে একা');
  const added = L.addScene(p, 'river');
  p = say(added.project, 'B', 'নদীতে একা');
  const [one, two] = getScenes(p);
  p = sound(L.setInScene(p, 'B', one.id, false));
  p = sound(L.setInScene(p, 'A', two.id, false));
  const mid = two.startTime + 1;
  assert.deepEqual([seen(p, 'A', 1), seen(p, 'B', 1), seen(p, 'A', mid), seen(p, 'B', mid)], [true, false, false, true]);
  assert.deepEqual([L.isInScene(p, p.actors[1], one), L.isInScene(p, p.actors[0], getScenes(p)[1])], [false, false]);
  assert.equal(L.setInScene(p, 'A', one.id, false), null, 'who speaks in it cannot be left out');
  p = sound(say(p, 'A', 'আমিও এলাম', { sceneId: two.id }));
  assert.equal(seen(p, 'A', mid), true);
  p = sound(L.setInScene(p, 'B', one.id, true));
  assert.equal(seen(p, 'B', 1), true);
});

test('a newcomer is not seen in the scenes before', () => {
  const p = L.addScene(say(fresh(), 'A', 'এক'), 'river');
  const spot = { x: 500, y: 440 };
  const next = { ...p.project, actors: [...p.project.actors, person('C', 'সাজিদ', 500, L.joinIn(p.project, p.id, spot))] };
  assert.deepEqual([seen(next, 'C', 1), seen(next, 'C', getScenes(next)[1].startTime + 0.5), seen(next, 'C', projectDuration(next) - 0.1)], [false, true, true]);
  assert.deepEqual(L.joinIn(next, 's1', spot), []);
});

test('scenes are added behind the story and deleted with their lines', () => {
  let p = say(fresh({ autoLength: false, duration: 60 }), 'A', 'এক');
  p = L.addScene(p, 'river').project;
  assert.ok(p.duration <= 8, 'no empty minute before the new scene');
  p = sound(say(p, 'B', 'দুই'));
  const middle = L.addScene(p, 'school', getScenes(p)[0].id);
  p = sound(say(middle.project, 'A', 'মাঝে', { sceneId: middle.id }));
  assert.deepEqual(list(p), [['A:এক'], ['A:মাঝে'], ['B:দুই']]);
  p = sound(L.removeScene(p, middle.id));
  assert.deepEqual(list(p), [['A:এক'], ['B:দুই']]);
  assert.equal(L.removeScene(fresh(), 's1'), null);
});

test('a line can be given to someone else', () => {
  let p = say(fresh(), 'A', 'কথা', { voiceClip: { mode: 'ai-voice', audioUrl: 'x', duration: 2 } });
  const given = L.giveLine(p, lineOf(p, 'কথা').key, 'B');
  p = sound(given.project);
  assert.deepEqual(list(p), [['B:কথা']]);
  assert.deepEqual([lineOf(p, 'কথা').block.fromX, lineOf(p, 'কথা').block.voiceClip, given.key], [370, null, lineOf(p, 'কথা').key]);
});

test('a locked character is not touched, and the longest video is not passed', () => {
  const p = fresh({ actors: [{ ...person('A', 'রহিম', 240), locked: true }, person('B', 'রিমা', 370)] });
  assert.equal(L.addLine(p, { actorId: 'A', text: 'না' }), null);
  const full = fresh({ autoLength: false, duration: 1200, sceneClips: [{ id: 's1', sceneId: 'a', startTime: 0, duration: 600 }, { id: 's2', sceneId: 'b', startTime: 600, duration: 600 }] });
  assert.equal(L.addScene(full, 'river', 's1'), null);
});

test('a narrator is heard and never seen', () => {
  let p = fresh({ actors: [{ ...person('N', L.NARRATOR, 480), offstage: true }, person('A', 'রহিম', 240)] });
  p = sound(say(say(p, 'A', 'আগে'), 'N', 'এক দেশে ছিল এক রাজা'));
  assert.equal(lineOf(p, 'এক দেশে ছিল এক রাজা').block.action, 'hide');
  assert.deepEqual([0.1, 3, 8].map((t) => seen(p, 'N', t)), [false, false, false]);
  p = L.giveLine(p, lineOf(p, 'এক দেশে ছিল এক রাজা').key, 'A').project;
  assert.equal(lineOf(p, 'এক দেশে ছিল এক রাজা').block.action, 'talk');
});

test('people who talk at the same time are never put in two places at once', () => {
  const b = (id, startTime, duration, dialogue) => ({ id, action: 'talk', startTime, duration, fromX: 1, fromY: 1, toX: 1, toY: 1, dialogue, voiceClip: null });
  const p = fresh({ autoLength: false, duration: 20, actors: [person('A', 'রহিম', 240, [b('1', 0, 5, 'এক'), b('2', 5, 4, 'দুই'), b('3', 9, 3, 'তিন')]), person('B', 'রিমা', 370, [b('4', 3, 6, 'চার'), b('5', 9, 3, 'পাঁচ')])] });
  for (const text of ['এক', 'দুই', 'তিন', 'চার', 'পাঁচ']) for (const dir of [-1, 1]) {
    const next = L.moveLine(p, lineOf(p, text).key, dir);
    if (next) sound(next);
  }
});

test('hundreds of random steps never break a story', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (const autoLength of [true, false]) {
    let p = fresh({ autoLength });
    for (let i = 0; i < 300; i++) {
      const story = L.storyOf(p);
      const lines = story.flatMap((s) => s.lines);
      const line = lines[rnd(Math.max(1, lines.length))];
      const scene = story[rnd(story.length)].scene;
      const who = p.actors[rnd(2)].instanceId;
      const step = rnd(11);
      const next =
        step < 3 ? L.addLine(p, { actorId: who, text: 'কথা '.repeat(1 + rnd(9)), sceneId: scene.id })?.project
        : step === 3 ? L.addLine(p, { actorId: who, action: ['walk', 'wave', 'laugh'][rnd(3)], afterKey: line?.key })?.project
        : !line ? null
        : step === 4 ? L.removeLine(p, line.key)
        : step === 5 ? L.moveLine(p, line.key, rnd(2) ? 1 : -1)
        : step === 6 ? L.changeLine(p, line.key, { dialogue: 'বদল '.repeat(1 + rnd(12)) })
        : step === 7 && story.length < 6 ? L.addScene(p, 'river', rnd(2) ? scene.id : null)?.project
        : step === 8 ? L.setInScene(p, who, scene.id, Boolean(rnd(2)))
        : step === 9 ? L.giveLine(p, line.key, who)?.project
        : step === 10 && rnd(4) === 0 ? L.removeScene(p, scene.id)
        : null;
      if (next) {
        try { p = sound(next); } catch (err) { err.message = `step ${i} (${step}): ${err.message}`; throw err; }
      }
    }
  }
});

test('a thing that belongs to a scene stays as long as the scene grows, moves or goes', () => {
  let p = {
    duration: 10, autoLength: true,
    sceneClips: [{ id: 's1', sceneId: 'village', startTime: 0, duration: 10 }],
    actors: [{ instanceId: 'a', name: 'রহিম', blocks: [] }],
    props: [{ instanceId: 'chair', inScene: 's1', startTime: 0, endTime: 10 }, { instanceId: 'free', startTime: 1, endTime: 2 }],
  };
  const range = () => {
    const c = p.sceneClips.find((x) => x.id === 's1');
    const q = p.props.find((x) => x.instanceId === 'chair');
    assert.deepEqual([q.startTime, q.endTime], [c.startTime, Math.round((c.startTime + c.duration) * 100) / 100]);
  };
  for (const text of ['এক', 'আরেকটা অনেক লম্বা কথা যেটা বলতে বেশ সময় লাগে, তাই ভিডিও বড় হয়', 'তিন']) {
    p = L.addLine(p, { actorId: 'a', text }).project;
    range();
  }
  const second = L.addScene(p, 'river');
  p = L.addLine(second.project, { actorId: 'a', text: 'নদীর পাড়ে' }).project;
  p = L.addLine(p, { actorId: 'a', text: 'প্রথম দৃশ্যে আরও একটা কথা', sceneId: 's1' }).project;
  range();
  p = L.removeLine(p, L.storyOf(p)[0].lines[1].key);
  range();
  assert.deepEqual(p.props.find((x) => x.instanceId === 'free').startTime, 1);
  p = L.removeScene(p, 's1');
  assert.equal(p.props.some((x) => x.instanceId === 'chair'), false);
});
