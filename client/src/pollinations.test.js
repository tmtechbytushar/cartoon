import test from 'node:test';
import assert from 'node:assert/strict';
import { askPollinations, checkPollinationsKey, groupModels } from './pollinations.js';

const model = (id, more = {}) => ({ id, title: id, category: 'text', supported_endpoints: ['/v1/chat/completions'], pricing: { completionTextTokens: '0.1' }, ...more });

test('free models come first, the most used on top, unfit ones are left out', () => {
  const all = [model('paid', { paid_only: true }), model('rare', { health: { requests: 3 } }), model('deepseek', { health: { requests: 9000 } }), model('zero', { community: true, health: { requests: 50 } }),
    model('agent', { community: true }), model('broken', { health: { status: 'down' } }), model('tiny', { context_length: 8000 }), model('image', { category: 'image' })];
  const groups = groupModels(all, new Set(['zero']));
  assert.deepEqual(groups.map((g) => g.options.map((o) => o.id)), [['deepseek', 'zero', 'rare'], ['paid'], ['agent']]);
  assert.match(groups[0].options[1].name, /০ Pollen/);
});

test('answers, streams and refusals', async (t) => {
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  let sent;
  const reply = (make) => { globalThis.fetch = async (url, init) => { sent = { url, init }; return make(); }; };
  const ask = (more) => askPollinations({ key: 'sk_x', model: 'm', messages: [], ...more });

  const bytes = new TextEncoder().encode('data: {"choices":[{"delta":{"content":"এক "}}]}\n\n: ping\n\ndata: {"choices":[{"delta":{"content":"দুই"}}]}\n\ndata: [DONE]\n\n');
  // Cut in the middle of letters and lines
  reply(() => new Response(new ReadableStream({ start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); } }), { headers: { 'content-type': 'text/event-stream' } }));
  const seen = [];
  assert.equal(await ask({ onText: (x) => seen.push(x) }), 'এক দুই');
  assert.deepEqual(seen, ['এক ', 'এক দুই']);
  assert.equal(sent.init.headers.Authorization, 'Bearer sk_x');
  assert.ok(!sent.url.includes('sk_x'));

  reply(() => Response.json({ choices: [{ message: { content: 'সব' } }] }));
  assert.equal(await ask(), 'সব');
  for (const [status, code, word] of [[401, 'UNAUTHORIZED', 'মানেনি'], [402, 'INSUFFICIENT_BALANCE', 'Pollen'], [402, 'KEY_BUDGET_EXHAUSTED', 'বাজেট'], [400, 'BAD_REQUEST', 'অন্য'], [429, '', 'ব্যস্ত'], [503, '', '503']]) {
    reply(() => Response.json({ error: { code } }, { status }));
    await assert.rejects(ask(), (e) => e.message.includes(word));
  }
  await assert.rejects(checkPollinationsKey('pk_1234567890'), /pk_/);
  await assert.rejects(checkPollinationsKey('hello'));
});
