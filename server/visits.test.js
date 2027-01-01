const test = require('node:test');
const assert = require('node:assert/strict');
const { sourceOf, seenOf, markSeen, countVisits } = require('./visits');

const NOW = Date.parse('2027-01-02T12:00:00.000Z');
const ago = (hours) => new Date(NOW - hours * 3600_000).toISOString();

test('the app, browsers and everything else are told apart', () => {
  assert.equal(sourceOf('ToonGram'), 'app');
  assert.equal(sourceOf('Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile'), 'web');
  assert.equal(sourceOf('curl/8'), null);
  assert.equal(sourceOf(undefined), null);
});

test('a visit is written once an hour, and the app does not wipe the web', () => {
  const u = { lastLoginAt: ago(100) };
  assert.equal(markSeen(u, 'ToonGram', NOW), true);
  assert.deepEqual(u.seen, { app: ago(0), web: ago(100) });
  assert.equal(markSeen(u, 'ToonGram', NOW + 60_000), false);
  assert.equal(markSeen(u, 'curl/8', NOW), false);
  assert.equal(markSeen(u, 'ToonGram', NOW + 2 * 3600_000), true);
});

test('a new user of the app is not counted for the web', () => {
  const u = {};
  markSeen(u, 'ToonGram', NOW);
  assert.deepEqual(seenOf(u), { app: ago(0), web: '' });
});

test('users from before are counted, each person once in the total of today', () => {
  const users = [{ lastLoginAt: ago(100) }, { lastLoginAt: ago(5), appTokens: ['x'] }, { seen: { app: ago(2), web: ago(3) } }, {}];
  assert.deepEqual(countVisits(users, NOW), { app: 2, web: 2, both: 1, appToday: 2, webToday: 1, today: 2 });
});
