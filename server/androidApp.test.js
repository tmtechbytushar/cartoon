const test = require('node:test');
const assert = require('node:assert/strict');
const { PACKAGE, TOPIC, readRelease, readGoogleServices, appNews, noticeMessage, updateMessage } = require('./androidApp');

const good = { code: '2', name: '1.1.0', url: 'https://github.com/x/y/releases/download/v1.1.0/ToonGram.apk', notes: ' নতুন ' };
const services = (name = PACKAGE) => ({
  project_info: { project_id: 'toon', project_number: '12' },
  client: [
    { client_info: { mobilesdk_app_id: 'other', android_client_info: { package_name: 'some.other' } }, api_key: [{ current_key: 'no' }] },
    { client_info: { mobilesdk_app_id: '1:12:android:ab', android_client_info: { package_name: name } }, api_key: [{ current_key: 'public' }] },
  ],
});

test('a version is taken only with a number, a name and a safe link', () => {
  assert.deepEqual(readRelease(good).release, { code: 2, name: '1.1.0', url: good.url, notes: 'নতুন' });
  for (const wrong of [{ code: 0 }, { code: 1.5 }, { code: 'x' }, { name: 'v2' }, { name: '' }, { url: 'http://x.com/a.apk' }, { url: 'javascript:1' }, { url: '' }])
    assert.ok(readRelease({ ...good, ...wrong }).error, JSON.stringify(wrong));
  assert.ok(readRelease(undefined).error);
});

test('google-services.json gives the values of this app only', () => {
  const want = { apiKey: 'public', appId: '1:12:android:ab', projectId: 'toon', senderId: '12' };
  assert.deepEqual(readGoogleServices(services()), want);
  assert.deepEqual(readGoogleServices(JSON.stringify(services())), want);
  for (const wrong of [services('com.else'), 'not json', null, {}, { client: 'x' }]) assert.equal(readGoogleServices(wrong), null);
});

test('the app hears about Firebase only when messages can really be sent, and never a secret', () => {
  const android = readGoogleServices(services());
  assert.deepEqual(appNews(undefined), { release: null, push: null });
  assert.equal(appNews({ firebase: { android } }).push, null);
  const news = appNews({ androidApp: { code: 2 }, firebase: { android, serviceAccount: { client_email: 'e', private_key: 'SECRET' } } });
  assert.deepEqual(news, { release: { code: 2 }, push: android });
  assert.equal(JSON.stringify(news).includes('SECRET'), false);
});

test('messages for the app carry text only, as Firebase asks', () => {
  const n = noticeMessage({ topic: TOPIC }, { id: 'n1', title: 't', body: 'b', createdAt: '2027-01-01T00:00:00.000Z' });
  assert.equal(n.topic, TOPIC);
  assert.equal(n.notification, undefined);
  const u = updateMessage({ code: 2 });
  assert.equal(JSON.parse(u.data.release).code, 2);
  for (const m of [n, u]) for (const v of Object.values(m.data)) assert.equal(typeof v, 'string');
});
