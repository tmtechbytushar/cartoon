const test = require('node:test');
const assert = require('node:assert/strict');
const { makeCode, readCode, challengeOf } = require('./windowsLogin');

const SECRET = 'only-for-this-test-0123456789';
const VERIFIER = 'a-long-secret-of-the-app-0123456789';
const code = (now) => makeCode('a', challengeOf(VERIFIER), SECRET, now);

test('the app that started the login gets its user, once', () => {
  const c = code();
  assert.equal(readCode(c, VERIFIER, SECRET), 'a');
  assert.equal(readCode(c, VERIFIER, SECRET), null);
});

test('a code is useless without the secret, when old, or when changed', () => {
  assert.equal(readCode(code(), 'somebody else', SECRET), null);
  assert.equal(readCode(code(Date.now() - 3 * 60 * 1000), VERIFIER, SECRET), null);
  assert.equal(readCode(code(), VERIFIER, 'another-server-secret'), null);
  const [, sig] = code().split('.');
  const other = Buffer.from(JSON.stringify({ sub: 'admin', challenge: challengeOf(VERIFIER), exp: Date.now() + 9999 })).toString('base64url');
  assert.equal(readCode(`${other}.${sig}`, VERIFIER, SECRET), null);
  for (const bad of ['', null, 'x', 'x.y.z', {}]) assert.equal(readCode(bad, VERIFIER, SECRET), null);
});

test('only a real challenge gets a code', () => {
  for (const bad of ['', undefined, 'short', 'x'.repeat(44), { length: 43 }]) assert.equal(makeCode('a', bad, SECRET), null);
});
