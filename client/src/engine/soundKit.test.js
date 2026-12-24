import test from 'node:test';
import assert from 'node:assert';
import { LOOP_NAMES, SHOT_NAMES, RATE, make } from './soundKit.js';

test('every sound is clean, audible and quick to make', () => {
  for (const name of [...LOOP_NAMES, ...SHOT_NAMES]) {
    const start = performance.now();
    const { data, loop } = make(name);
    const ms = performance.now() - start;
    let top = 0;
    let sum = 0;
    for (const v of data) {
      assert.ok(Number.isFinite(v), `${name} has a broken value`);
      top = Math.max(top, Math.abs(v));
      sum += v * v;
    }
    assert.ok(top <= 0.901, `${name} clips: ${top}`);
    assert.ok(Math.sqrt(sum / data.length) > 0.01, `${name} is silent`);
    assert.ok(ms < 1500, `${name} took ${ms} ms`);
    if (loop) {
      // The step from the end back to the start is no bigger than steps inside the sound
      let step = 0;
      for (let i = 1; i < data.length; i++) step = Math.max(step, Math.abs(data[i] - data[i - 1]));
      assert.ok(Math.abs(data[0] - data[data.length - 1]) <= step * 1.05, `${name} clicks when it repeats`);
    } else {
      assert.ok(Math.abs(data[data.length - 1]) < 0.02, `${name} is cut off`);
    }
    if (process.env.SHOW) console.log(name.padEnd(11), (data.length / RATE).toFixed(1), 's', ms.toFixed(0), 'ms', 'rms', Math.sqrt(sum / data.length).toFixed(3), 'top', top.toFixed(2));
  }
});
