import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceOf, isQuiet, remember } from './popupRules.js';

const DAY = 86400000;
const p = { id: 'a', closeDays: 3, tapDays: 30, round: 0 };

test('each browser belongs to its own kind of device', () => {
  assert.deepEqual(deviceOf('Mozilla/5.0 (Linux; Android 14)'), ['all', 'phone', 'android']);
  assert.ok(deviceOf('Mozilla/5.0 (iPhone; CPU)').includes('iphone'));
  assert.ok(deviceOf('Mozilla/5.0 (Macintosh)', 5).includes('iphone'));
  assert.ok(deviceOf('Mozilla/5.0 (Macintosh)', 0).includes('computer'));
});

test('a closed window comes back after its days, or when the admin shows it to all again', () => {
  const closed = remember({}, p, false, 1000).a;
  const followed = remember({}, p, true, 1000).a;
  assert.equal(isQuiet(p, undefined), false);
  assert.equal(isQuiet(p, closed, 1000 + 2 * DAY), true);
  assert.equal(isQuiet(p, closed, 1000 + 4 * DAY), false);
  assert.equal(isQuiet(p, followed, 1000 + 29 * DAY), true);
  assert.equal(isQuiet({ ...p, round: 1 }, closed, 2000), false);
  assert.equal(isQuiet({ ...p, closeDays: 0 }, closed, 2000), false);
  assert.equal(isQuiet(p, { quietUntil: 9000, round: 0 }, 8000), true);
});
