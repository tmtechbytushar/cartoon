const test = require('node:test');
const assert = require('node:assert/strict');
const { APP_POPUP, readPopups, validatePopups, popupsNow, readPopupImage } = require('./popups');

const one = (more) => validatePopups([{ ...APP_POPUP, ...more }]);

test('the app popup stays as it was until the admin saves, also when all are deleted', () => {
  assert.deepEqual(readPopups({}), [APP_POPUP]);
  assert.deepEqual(one().value, [APP_POPUP]);
  assert.deepEqual(readPopups({ popups: [] }), []);
});

test('links lead to this site or a safe address only', () => {
  for (const link of ['javascript:alert(1)', 'http://x.com', '//x.com', '/\\x.com', 'x.com', 'data:text/html,1', 'https://x.com/"a']) assert.ok(one({ link }).error, link);
  for (const link of ['', '/stories', 'https://t.me/tmtechbytushar']) assert.ok(one({ link }).value, link);
  for (const image of ['https://x.com/a.png', '/../db.json', '/popup-1.svg']) assert.ok(one({ image }).error, image);
});

test('unknown choices fall back, missing words are told', () => {
  const p = one({ audience: 'x', style: 'x', color: 'x', closeDays: -1, tapDays: '5', enabled: 'yes', extra: 1 }).value[0];
  assert.deepEqual([p.audience, p.style, p.color, p.closeDays, p.tapDays, p.enabled, p.extra], ['all', 'card', 'purple', 3, 5, false, undefined]);
  assert.ok(one({ title: ' ' }).error);
  assert.ok(one({ button: '' }).error);
  assert.ok(one({ from: '2027-02-02', until: '2027-02-01' }).error);
  assert.ok(validatePopups('x').error);
  assert.ok(validatePopups(Array(21).fill(APP_POPUP)).error);
  const twins = validatePopups([APP_POPUP, APP_POPUP]).value;
  assert.notEqual(twins[0].id, twins[1].id);
});

test('visitors get only what is on, by the day in Bangladesh', () => {
  const popups = one({ from: '2027-02-02', until: '2027-02-03' }).value;
  const at = (t) => popupsNow({ popups }, Date.parse(t)).length;
  assert.equal(at('2027-02-01T17:59:00Z'), 0);
  assert.equal(at('2027-02-01T18:01:00Z'), 1);
  assert.equal(at('2027-02-03T17:59:00Z'), 1);
  assert.equal(at('2027-02-03T18:01:00Z'), 0);
  assert.equal(popupsNow({ popups: one({ enabled: false }).value }).length, 0);
  assert.equal('until' in popupsNow({})[0], false);
});

test('only real pictures are taken', () => {
  const url = (b, type = 'png') => `data:image/${type};base64,${b.toString('base64')}`;
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(60)]);
  assert.match(readPopupImage(url(png)).name, /^popup-[0-9a-f]{16}\.png$/);
  for (const wrong of [url(Buffer.from('<svg onload=alert(1)>'.repeat(9))), url(png, 'svg+xml'), '', null]) assert.ok(readPopupImage(wrong).error);
});
