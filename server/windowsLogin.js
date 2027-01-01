// Google does not sign people in inside an app's own window, so the Windows app opens the site in the browser.
// The browser gets a short-lived code; only the app that started the login knows the secret that turns it into a session.
const crypto = require('crypto');

const LIFE_MS = 2 * 60 * 1000;
const CHALLENGE = /^[\w-]{43}$/;
const used = new Map();

const challengeOf = (verifier) => crypto.createHash('sha256').update(String(verifier)).digest('base64url');
const sign = (body, secret) => crypto.createHmac('sha256', secret).update(`windows-login:${body}`).digest();

function makeCode(userId, challenge, secret, now = Date.now()) {
  if (!CHALLENGE.test(String(challenge || ''))) return null;
  const body = Buffer.from(JSON.stringify({ sub: userId, challenge, exp: now + LIFE_MS })).toString('base64url');
  return `${body}.${sign(body, secret).toString('base64url')}`;
}

/** The user id of a genuine, fresh, unused code that belongs to this verifier, or null. */
function readCode(code, verifier, secret, now = Date.now()) {
  const [body, sig, more] = String(code || '').split('.');
  if (!body || !sig || more !== undefined) return null;
  const given = Buffer.from(sig, 'base64url');
  const expected = sign(body, secret);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  for (const [key, exp] of used) if (exp < now) used.delete(key);
  if (data.exp < now || used.has(body) || data.challenge !== challengeOf(verifier)) return null;
  used.set(body, data.exp);
  return data.sub;
}

module.exports = { makeCode, readCode, challengeOf };
