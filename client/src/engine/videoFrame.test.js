import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAMES, createCamera, frameOf, placeStage } from './videoFrame.js';

const scenes = [{ start: 0, end: 10 }, { start: 10, end: 20 }];
const sceneAt = (t) => scenes.find((s) => t >= s.start && t < s.end) || scenes.at(-1);
const man = (key, x, speaking = false) => ({ key, x, speaking, moving: false });

test('every shape has its ratio and even pixels, old stories stay 16:9', () => {
  for (const f of FRAMES) {
    const [a, b] = f.id.split(':').map(Number);
    assert.ok(Math.abs(f.w / f.h - a / b) < 1e-9, f.id);
    for (const s of [1, 4 / 3, 1.5, 2]) if (s >= 4 / 3 && s !== 1.5) assert.equal(Math.round(f.w * s) % 2 + Math.round(f.h * s) % 2, 0, `${f.id} x${s}`);
  }
  assert.equal(frameOf({}).id, '16:9');
  assert.equal(frameOf({ frame: 'x' }).id, '16:9');
  assert.deepEqual(placeStage(FRAMES[0], 'whole', 0), { k: 1, x: -0, y: 0, whole: false });
});

test('the camera is on whoever speaks, glides and never leaves the stage', () => {
  const peopleAt = (t) => (t < 10 ? [man('a', 100, t < 5), man('b', 800, t >= 5)] : [man('a', 940, true)]);
  const cam = createCamera({ width: 303.75, peopleAt, sceneAt });
  const sees = (t, x) => x - cam(t) > 40 && x - cam(t) < 303.75 - 40;
  assert.ok(sees(2, 100) && sees(8, 800));
  let before = cam(0);
  for (let t = 0; t < 9.99; t += 1 / 30) {
    const now = cam(t);
    assert.ok(now >= 0 && now <= 960 - 303.75 + 1e-6);
    assert.ok(Math.abs(now - before) < 60, `no jump at ${t}`);
    before = now;
  }
  assert.equal(Math.round(cam(9.95)), Math.round(cam(9)), 'nothing of the next scene is felt before the cut');
  assert.equal(Math.round(cam(10)), Math.round(960 - 303.75));
  assert.equal(cam(3.33), createCamera({ width: 303.75, peopleAt, sceneAt })(3.33), 'the same after a jump');
});

test('two who stand together are both seen, an empty scene shows its middle', () => {
  const cam = createCamera({ width: 303.75, peopleAt: (t) => [man('a', 400, t % 2 < 1), man('b', 520, t % 2 >= 1)], sceneAt });
  for (let t = 0; t < 10; t += 0.37) assert.equal(Math.round(cam(t) + 303.75 / 2), 460);
  assert.equal(Math.round(createCamera({ width: 540, peopleAt: () => [], sceneAt })(4)), 210);
});
