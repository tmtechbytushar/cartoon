const test = require('node:test');
const assert = require('node:assert/strict');
const tts = require('./azureTts');

const config = { key: 'k', region: 'centralindia', enabled: true, dailyChars: 100, monthlyChars: 150 };
const voice = 'bn-BD-NabanitaNeural';

test('needs both a key and a plain region name', () => {
  assert.equal(tts.readConfig({}).enabled, false);
  assert.equal(tts.readConfig({ AZURE_SPEECH_KEY: 'x' }).enabled, false);
  assert.equal(tts.readConfig({ AZURE_SPEECH_KEY: 'x', AZURE_SPEECH_REGION: 'evil.test/' }).enabled, false);
  assert.equal(tts.readConfig({ AZURE_SPEECH_KEY: 'x', AZURE_SPEECH_REGION: 'Central India' }).region, 'centralindia');
});

test('a key saved in the admin panel wins over the environment', () => {
  const env = { AZURE_SPEECH_KEY: 'env', AZURE_SPEECH_REGION: 'eastus' };
  assert.equal(tts.readConfig(env, { key: 'saved', region: 'Central India' }).key, 'saved');
  assert.equal(tts.readConfig(env, { key: 'saved', region: 'Central India' }).region, 'centralindia');
  assert.equal(tts.readConfig(env, null).key, 'env');
  assert.equal(tts.readConfig({}, { key: 'saved', region: '../x' }).enabled, false);
});

test('reads a user key only when it is valid', () => {
  assert.equal(tts.readOwnConfig({}), null);
  assert.equal(tts.readOwnConfig({ azureKey: ' mine ', azureRegion: 'East US' }).key, 'mine');
  assert.throws(() => tts.readOwnConfig({ azureKey: 'mine', azureRegion: 'x.evil.test/' }), { status: 400 });
  assert.throws(() => tts.readOwnConfig({ azureKey: 'a\nb', azureRegion: 'eastus' }), { status: 400 });
  assert.throws(() => tts.readOwnConfig({ azureKey: { a: 1 }, azureRegion: 'eastus' }), { status: 400 });
});

test('escapes dialogue and clamps rate and pitch', () => {
  const { ssml } = tts.buildRequest({ text: '</voice><audio src="x"/> চা & মুড়ি\u0000', voice, rate: 9, pitch: 0.85 });
  assert.ok(!ssml.includes('<audio'));
  assert.ok(ssml.includes('চা &amp; মুড়ি<'));
  assert.ok(ssml.includes('rate="+100%" pitch="-15%"'));
});

test('rejects empty, long and unknown-voice requests', () => {
  assert.throws(() => tts.buildRequest({ text: ' ', voice }), { status: 400 });
  assert.throws(() => tts.buildRequest({ text: { a: 1 }, voice }), { status: 400 });
  assert.throws(() => tts.buildRequest({ text: 'ক'.repeat(501), voice }), { status: 400 });
  assert.throws(() => tts.buildRequest({ text: 'ক', voice: 'x"/>' }), { status: 400 });
});

test('caps use per user per day and for the site per month', () => {
  const db = {};
  const day1 = new Date('2026-12-24T10:00:00Z');
  tts.reserve(db, 'a', 90, config, day1);
  assert.throws(() => tts.reserve(db, 'a', 20, config, day1), { status: 429 });
  assert.throws(() => tts.reserve(db, 'b', 70, config, day1), { status: 429 });
  tts.refund(db, 'a', 90, day1);
  assert.equal(tts.remainingToday(db, 'a', config, day1), 100);
  tts.reserve(db, 'a', 100, config, day1);
  assert.equal(tts.remainingToday(db, 'a', config, new Date('2026-12-25T00:00:00Z')), 100);
  tts.reserve(db, 'b', 100, config, new Date('2027-01-01T00:00:00Z'));
});

test('retries once when busy and hides Azure errors', async () => {
  let calls = 0;
  const mp3 = new Uint8Array(400);
  const busyOnce = async () => (++calls === 1 ? new Response('', { status: 429 }) : new Response(mp3));
  const out = await tts.synthesize('<speak/>', config, { fetchImpl: busyOnce, retryDelayMs: 1 });
  assert.equal(out.length, 400);
  assert.equal(calls, 2);
  const denied = async () => new Response('secret detail', { status: 401 });
  await assert.rejects(tts.synthesize('<speak/>', config, { fetchImpl: denied }), (e) => e.status === 503 && !e.message.includes('secret'));
  const offline = async () => { throw new Error('dns'); };
  await assert.rejects(tts.synthesize('<speak/>', config, { fetchImpl: offline }), { status: 502 });
});
