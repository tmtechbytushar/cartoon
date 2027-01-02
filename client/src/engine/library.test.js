import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { bedOf } from './soundscape.js';
import { computePose } from './characterPose.js';
import { BACK_HAIR, BEARDS, EXTRAS, FACE, FRONT_HAIR, HATS, OUTFITS } from './wardrobe.js';
import { isIndoor, SCENES } from './scenes.js';

const { CHARACTERS, SCENES: PLACES } = createRequire(import.meta.url)('../../../server/seedData.js');
const unique = (list) => new Set(list).size === list.length;

test('there are 200 people and 200 places, each with its own id and name', () => {
  assert.equal(CHARACTERS.length, 200);
  assert.equal(PLACES.length, 200);
  [CHARACTERS, PLACES].forEach((l) => {
    assert.ok(unique(l.map((x) => x.id)));
    assert.ok(unique(l.map((x) => x.nameBn || x.name)));
  });
});

// The wedding stage keeps the sound of its crowd
test('every place has a drawing, and no birds sing inside a room', () => {
  PLACES.forEach(({ id }) => {
    assert.ok(SCENES[id], id);
    if (isIndoor(id) && id !== 'wedding-stage') assert.ok(!bedOf(id).birds, `${id} sounds like the open air`);
  });
});

test('everything a person wears can be drawn', () => {
  const art = readFileSync(new URL('./characterArt.js', import.meta.url), 'utf8') + readFileSync(new URL('./characterRenderer.js', import.meta.url), 'utf8');
  const known = (table, id) => Boolean(table[id]) || art.includes(`'${id}'`) || art.includes(`${id}:`);
  CHARACTERS.forEach((c) => {
    assert.ok(known(OUTFITS, c.outfitStyle), `${c.id}: ${c.outfitStyle}`);
    assert.ok(FRONT_HAIR[c.hairStyle] || BACK_HAIR[c.hairStyle] || art.includes(`'${c.hairStyle}'`), `${c.id}: ${c.hairStyle}`);
    if (c.headwear) assert.ok(HATS[c.headwear], `${c.id}: ${c.headwear}`);
    if (c.beard) assert.ok(known(BEARDS, c.beard), `${c.id}: ${c.beard}`);
    (c.extras || []).forEach((x) => assert.ok(EXTRAS[x] || FACE[x], `${c.id}: ${x}`));
  });
});

test('hands never jump while one action turns into another', () => {
  const at = (action, prev, t) => computePose(action, { g: 10 + t, lt: 10 + t, duration: 2, speed: 0, prevSpeed: 0, prevDuration: 2, seed: 1, talk: 0 }, prev, prev ? t : Infinity);
  const actions = ['idle', 'talk', 'sit', 'wave', 'angry', 'sad', 'cry', 'phone', 'think', 'salute', 'give', 'teach'];
  actions.forEach((a) => actions.filter((b) => b !== a).forEach((b) => {
    let last = at(a, null, 0);
    for (let i = 1; i <= 60; i++) {
      const p = at(b, a, i / 60);
      ['nearArm', 'farArm'].forEach((k) => {
        const moved = Math.hypot(p[k].wx - last[k].wx, p[k].wy - last[k].wy);
        assert.ok(moved < 12, `${a} > ${b}, ${k}: ${moved.toFixed(1)} in one picture`);
      });
      last = p;
    }
  }));
});
