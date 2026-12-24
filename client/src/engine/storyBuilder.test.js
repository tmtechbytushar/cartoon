import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildStory, readScreenplay, storyMessages } from './storyBuilder.js';

const S = createRequire(import.meta.url)('../../../server/seedData.js');
const catalog = { scenes: S.SCENES.map((s) => ({ ...s, name: s.nameBn || s.name })), characters: S.CHARACTERS, actions: S.ACTIONS, props: S.PROPS_CATALOG };
const actions = new Set(S.ACTIONS.map((a) => a.id));

/** Everything the studio relies on: known ids, no overlaps, no gaps, nothing outside the story. */
function sound(project) {
  assert.ok(project.duration >= 5 && project.duration <= 1200);
  let at = 0;
  for (const c of project.sceneClips) {
    assert.ok(catalog.scenes.some((s) => s.id === c.sceneId));
    assert.ok(Math.abs(c.startTime - at) < 0.02, 'scenes follow each other');
    at = c.startTime + c.duration;
  }
  assert.ok(Math.abs(at - project.duration) < 0.02);
  for (const a of project.actors) {
    assert.ok(catalog.characters.some((c) => c.id === a.characterId));
    let end = 0;
    a.blocks.forEach((b, i) => {
      assert.ok(actions.has(b.action), b.action);
      assert.ok(b.duration > 0 && [b.fromX, b.fromY, b.toX, b.toY].every(Number.isFinite));
      assert.ok(Math.abs(b.startTime - end) < 0.04, `${a.name} ${i}: ${b.startTime} after ${end}`);
      const next = a.blocks[i + 1];
      const cut = project.sceneClips.some((c) => next && Math.abs(c.startTime - next.startTime) < 0.03);
      const unseen = next && [b.toX, next.fromX].every((x) => x < -50 || x > 1010);
      if (next && !cut && !unseen && b.action !== 'hide' && next.action !== 'hide') assert.ok(Math.abs(b.toX - next.fromX) < 1, `${a.name} jumps from ${b.toX} to ${next.fromX}`);
      end = b.startTime + b.duration;
    });
    assert.ok(Math.abs(end - project.duration) < 0.05, `${a.name} ends at ${end} of ${project.duration}`);
  }
  for (const p of project.props) assert.ok(p.endTime > p.startTime && p.x > 0 && p.x < 960 && !('chairFor' in p));
  const ids = [project.sceneClips, project.props.map((p) => ({ id: p.instanceId })), project.actors.map((a) => ({ id: a.instanceId })), project.actors.flatMap((a) => a.blocks)].flat().map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
}

const PLAY = {
  title: 'হারানো ছাগল',
  cast: [{ name: 'রহিম', character: 'rahim' }, { name: 'রিমা', character: 'rima' }, { name: 'বাবুল', character: 'babul-mia' }],
  scenes: [
    { scene: 'village', time: 'day', things: ['goat', 'no-such-thing'], beats: [
      { who: 'narrator', say: 'সকাল থেকে রহিম তার ছাগলটা খুঁজে পাচ্ছে না।' },
      { who: 'রহিম', do: 'enter', mood: 'sad' },
      { who: 'রহিম', do: 'think', say: 'ছাগলটা গেল কোথায়?' },
      { who: 'রিমা', do: 'enter', style: 'run', to: 'রহিম', mood: 'happy' },
      { who: 'রিমা', do: 'pickup', say: 'এই দেখো, তোমার ছাগলের দড়ি!', others: [{ who: 'রহিম', do: 'shocked' }] },
      { who: 'রহিম', do: 'sit' }, { who: 'রহিম', do: 'angry', say: 'কে নিল আমার ছাগল?' },
      { who: 'রিমা', do: 'exit' },
    ] },
    { scene: 'town', time: 'night', weather: 'rain', beats: [
      { who: 'বাবুল', do: 'drive', with: ['রহিম'] },
      { who: 'রহিম', do: 'enter' }, { who: 'রহিম', do: 'talk', say: 'এসে গেছি।' },
    ] },
  ],
};

test('a screenplay becomes a complete timeline', () => {
  const { project, people, scenes } = buildStory(PLAY, catalog);
  sound(project);
  assert.deepEqual([people, scenes, project.actors.length], [3, 2, 4]);
  const lines = project.actors.flatMap((a) => a.blocks.filter((b) => b.dialogue).map((b) => [a.name, b.dialogue]));
  assert.equal(lines.length, 5);
  const [rahim, rima, babul] = project.actors;
  const enter = rahim.blocks.find((b) => b.action === 'walk');
  assert.ok(enter.fromX < 0 && enter.toX > 60);
  assert.ok(rima.blocks.some((b) => b.action === 'run'));
  assert.ok(rahim.blocks.some((b) => b.action === 'sit-talk') && project.props.some((p) => p.propId === 'wooden-chair'));
  const [drive, ride] = [babul.blocks.find((b) => b.action === 'drive'), rahim.blocks.find((b) => b.action === 'ride')];
  assert.deepEqual([drive.startTime, drive.duration], [ride.startTime, ride.duration]);
  assert.equal(drive.fromX - ride.fromX, 80);
  assert.ok(project.props.find((p) => p.propId === 'goat').moveLoop);
});

test('nobody stands inside somebody else', () => {
  const { project } = buildStory(PLAY, catalog);
  for (let t = 0; t < project.duration; t += 0.5) {
    const xs = project.actors.flatMap((a) => a.blocks.filter((b) => t >= b.startTime && t < b.startTime + b.duration && !['hide', 'ride', 'drive', 'walk', 'run', 'sneak'].includes(b.action)).map((b) => b.fromX)).sort((a, b) => a - b);
    xs.forEach((x, i) => i && assert.ok(x - xs[i - 1] > 60, `at ${t}: ${xs}`));
  }
});

test('careless answers still give a working story', () => {
  const plays = [
    { scenes: [{ scene: 'the moon base', beats: [{ who: 'Somebody', do: 'fly', say: 'hello' }] }] },
    { cast: [{ name: 'ক', character: 'rahim' }, { name: 'খ', character: 'rahim' }, null, 5], scenes: [null, { beats: 'x' }, { scene: 7, things: [null, 3, { id: 'cow' }], beats: [{ who: 'ক', do: 'exit' }, { who: 'ক', do: 'talk', say: 'এই'.repeat(400) }, { who: 'খ', do: 'go', to: 'খ' }, { who: 'খ', do: 'hide', say: 'আছি' }, { who: 'ক', do: 'drive', with: 'খ' }, { who: 'গ', do: 'jump', others: 'x' }] }] },
    { cast: Array.from({ length: 20 }, (_, i) => ({ name: `জন ${i}`, character: 'rima' })), scenes: Array.from({ length: 90 }, () => ({ scene: 'bazar', beats: Array.from({ length: 30 }, (_, i) => ({ who: `জন ${i % 9}`, do: ['go', 'sit', 'dance', 'run'][i % 4], to: `জন ${(i + 1) % 9}`, say: 'একটা মাঝারি মাপের সংলাপ, শুনতে কয়েক সেকেন্ড লাগে।' })) })) },
  ];
  for (const play of plays) sound(buildStory(play, catalog).project);
  const two = buildStory(plays[1], catalog).project.actors.map((a) => a.characterId);
  assert.equal(new Set(two).size, two.length);
  for (const none of [null, {}, { scenes: [] }, { scenes: [{ beats: [] }] }, { scenes: 'x', cast: 3 }]) assert.equal(buildStory(none, catalog), null);
});

test('the answer is found among other words, and a cut one is saved', () => {
  const json = JSON.stringify(PLAY);
  assert.deepEqual(readScreenplay(`<think>{ hmm }</think>Sure!\n\`\`\`json\n${json}\n\`\`\` Enjoy {it}`), { play: PLAY, cut: false });
  const half = readScreenplay(json.slice(0, json.indexOf('sit') + 20));
  assert.equal(half.cut, true);
  assert.ok(half.play.scenes[0].beats.length >= 5);
  sound(buildStory(half.play, catalog).project);
  for (const none of ['', 'no', '{', '{"a":', null]) assert.equal(readScreenplay(none), null);
});

test('the model is told every place, person and thing', () => {
  const [system, user] = storyMessages(catalog, 'গল্প', 2);
  for (const x of [...S.SCENES, ...S.CHARACTERS, ...S.PROPS_CATALOG]) assert.ok(system.content.includes(x.id));
  assert.equal(user.content, 'গল্প');
});
