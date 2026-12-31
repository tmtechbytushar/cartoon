import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildStory } from './storyBuilder.js';
import { addVoices, castVoices, knownVoices, lineKey, linesOf, silentLines, speakLines } from './storyVoices.js';

const S = createRequire(import.meta.url)('../../../server/seedData.js');
const catalog = { scenes: S.SCENES, characters: S.CHARACTERS, actions: S.ACTIONS, props: S.PROPS_CATALOG };
const voices = [['f1', 'female'], ['f2', 'female'], ['m1', 'male'], ['m2', 'male'], ['Kian', 'male']].map(([id, gender]) => ({ id, label: id, gender }));
const PLAY = {
  title: 'ক', cast: [{ name: 'রহিম', character: 'rahim' }, { name: 'রিমা', character: 'rima' }, { name: 'রাফি', character: 'rafi' }, { name: 'দাদা', character: 'abdul-dada' }],
  scenes: [{ scene: 'village', beats: [{ who: 'narrator', say: 'এক দেশে ছিল এক গ্রাম।' }, { who: 'রহিম', do: 'talk', say: 'কেমন আছ?' }, { who: 'রিমা', do: 'talk', say: 'ভালো।' }, { who: 'রাফি', do: 'talk', say: 'আমিও!' }, { who: 'দাদা', do: 'talk', say: 'বেশ বেশ।' }, { who: 'রহিম', do: 'talk', say: 'কেমন আছ?' }] }],
};
const lines = linesOf(buildStory(PLAY, catalog).project);
const make = async (say, voice, pitch) => ({ id: say, mode: 'ai-voice', audioUrl: 'data:', duration: say.length / 5, pitchRate: pitch, lipSyncEnvelope: ['a'], voiceId: voice.id });

test('everybody gets a fitting voice of their own', () => {
  assert.equal(lines.length, 5, 'the same line is spoken once');
  assert.equal(lines[0].name, 'কথক');
  const cast = castVoices(lines, voices, catalog.characters);
  assert.equal(cast.get('কথক').voice.id, 'Kian');
  assert.equal(cast.get('রিমা').voice.gender, 'female');
  assert.notEqual(cast.get('রহিম').voice.id, cast.get('রাফি').voice.id);
  assert.ok(cast.get('রাফি').pitch > 1.1 && cast.get('দাদা').pitch < 1.02);
  // One voice for all still works
  assert.equal(castVoices(lines, [voices[0]], catalog.characters).size, 5);
});

test('the timeline follows the real length of each voice', async () => {
  const { clips, error } = await speakLines({ lines, characters: catalog.characters, source: { voices, atOnce: 2, make } });
  assert.equal(error, null);
  const { project } = buildStory(PLAY, catalog, { voiceOf: (n, s) => clips.get(lineKey(n, s)) });
  const spoken = project.actors.flatMap((a) => a.blocks).filter((b) => b.dialogue);
  assert.equal(spoken.length, 6);
  for (const b of spoken) {
    assert.ok(b.voiceClip, b.dialogue);
    const real = b.voiceClip.duration / b.voiceClip.pitchRate;
    assert.ok(b.duration >= real && b.duration < Math.max(1.6, real + 0.7), `${b.dialogue} ${b.duration} for ${real}`);
  }
  const order = spoken.sort((a, b) => a.startTime - b.startTime);
  order.slice(1).forEach((b, i) => assert.ok(b.startTime >= order[i].startTime + order[i].duration - 0.03, 'nobody talks over another'));
});

test('a busy service is waited for, a refusal or a stop keeps what is ready', async () => {
  const waits = [];
  const wait = async (ms) => { waits.push(ms); };
  const say = (fail) => { let n = 0; return speakLines({ lines, characters: catalog.characters, wait, source: { voices, atOnce: 1, make: (...a) => { n += 1; fail(n); return make(...a); } } }); };
  let r = await say((n) => { if (n === 2) throw Object.assign(new Error('busy'), { retryAfter: 2 }); });
  assert.deepEqual([r.clips.size, r.error, waits], [5, null, [2000]]);
  r = await say((n) => { if (n === 3) throw new Error('credit'); });
  assert.deepEqual([r.clips.size, r.error.message], [2, 'credit']);
  const stop = new AbortController();
  r = await speakLines({ lines, characters: catalog.characters, signal: stop.signal, source: { voices, atOnce: 1, make }, onProgress: (n) => n === 2 && stop.abort() });
  assert.deepEqual([r.clips.size, r.error], [2, null]);
});

test('voices added to a finished story make the room they need', async () => {
  const { project } = buildStory(PLAY, catalog);
  const before = structuredClone(project);
  const slow = async (say, voice, pitch) => ({ ...(await make(say, voice, pitch)), duration: 6 * pitch });
  const { clips } = await speakLines({ lines, characters: catalog.characters, source: { voices, atOnce: 1, make: slow } });
  const next = addVoices(project, clips);
  assert.deepEqual(project, before, 'the old one is untouched for undo');
  assert.equal(silentLines(project), 6);
  assert.equal(silentLines(next), 0);
  const spoken = next.actors.flatMap((a) => a.blocks).filter((b) => b.dialogue).sort((a, b) => a.startTime - b.startTime);
  spoken.forEach((b, i) => {
    assert.ok(b.duration >= 6, String(b.duration));
    if (i) assert.ok(b.startTime >= spoken[i - 1].startTime + 6, 'one after the other');
  });
  for (const a of next.actors) {
    let at = 0;
    for (const b of a.blocks) { assert.ok(Math.abs(b.startTime - at) < 0.05, a.name); at = b.startTime + b.duration; }
    assert.ok(Math.abs(at - next.duration) < 0.1);
  }
  const last = next.sceneClips.at(-1);
  assert.ok(Math.abs(last.startTime + last.duration - next.duration) < 0.05);
  assert.equal(addVoices(next, clips).duration, next.duration, 'a second time changes nothing');
});

test('whoever has a voice in the story keeps it for new lines', () => {
  const voices = [{ id: 'm1', gender: 'male', label: 'A' }, { id: 'm2', gender: 'male', label: 'B' }];
  const clip = { mode: 'ai-voice', voiceId: 'm2', ttsPitch: 1.1, pitchRate: 1 };
  const known = knownVoices({ actors: [{ name: 'রহিম', blocks: [{ voiceClip: null }, { voiceClip: clip }] }] });
  const cast = castVoices([{ name: 'রহিম', characterId: 'rahim', text: 'ক' }, { name: 'সাজিদ', characterId: 'sajid', text: 'খ' }], voices, S.CHARACTERS, known);
  assert.deepEqual([cast.get('রহিম').voice.id, cast.get('রহিম').pitch, cast.get('সাজিদ').voice.id], ['m2', 1.1, 'm1']);
});
