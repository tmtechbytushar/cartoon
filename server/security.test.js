// Runs the real server on a private, empty data folder and tries to misuse it
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { createJsonStore } = require('./jsonStore');

const PORT = 4178;
const SECRET = 'only-for-this-test-0123456789';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toon-test-'));
const DB = path.join(dir, 'data', 'db.json');
const PNG = `data:image/png;base64,${Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(40)]).toString('base64')}`;
let server;

const token = (id, secret = SECRET) => {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: id, exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${body}.${crypto.createHmac('sha256', secret).update(body).digest('base64url')}`;
};

const call = (method, url, { as, body, headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const data = body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body);
    const req = http.request(
      {
        port: PORT, method, path: url,
        headers: {
          host: 'cartoon.mehmedit.com',
          ...(data ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } : {}),
          ...(as ? { authorization: `Bearer ${token(as)}` } : {}),
          ...headers,
        },
      },
      (res) => {
        let text = '';
        res.on('data', (d) => { text += d; }).on('end', () => {
          let json = null;
          try { json = JSON.parse(text); } catch {}
          resolve({ status: res.statusCode, headers: res.headers, text, json });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });

test.before(async () => {
  const user = (id, more = {}) => ({ id, email: `${id}@example.com`, name: id, role: 'user', status: 'active', ...more });
  fs.mkdirSync(path.join(dir, 'data'));
  fs.writeFileSync(DB, JSON.stringify({
    users: [user('a'), user('b'), user('admin', { role: 'admin' }), user('owner', { email: 'tusharmehmed1@gmail.com', role: 'admin' }), user('gone', { role: 'admin', status: 'blocked' }), user('limited', { permissions: { canImportChar: false } })],
    settings: { googleClientId: 'real.apps.googleusercontent.com' }, projects: [], voices: [], customCharacters: [],
  }));
  server = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    env: { ...process.env, APP_DATA_DIR: dir, JWT_SECRET: SECRET, PORT: String(PORT), GOOGLE_CLIENT_ID: '', ADMIN_SETUP_KEY: '' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    try { await call('GET', '/api/v1/health'); return; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  throw new Error('The server did not start');
});

test.after(() => {
  server?.kill();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

test('the admin sees who uses the app and who uses a browser', async () => {
  const count = async () => (await call('GET', '/api/v1/admin/overview', { as: 'admin' })).json.stats.visitors;
  const old = await count();
  const web = { 'user-agent': 'Mozilla/5.0 Chrome/140' };
  await call('GET', '/api/v1/auth/me', { as: 'a', headers: web });
  await call('GET', '/api/v1/notifications', { as: 'a', headers: { 'user-agent': 'ToonGram' } });
  await call('GET', '/api/v1/notifications', { as: 'b', headers: { 'user-agent': 'ToonGram' } });
  const now = await count();
  assert.deepEqual([now.app - old.app, now.web - old.web, now.both - old.both, now.today - old.today], [2, 1, 1, 2]);
  const me = (await call('GET', '/api/v1/auth/me', { as: 'a', headers: web })).json.user;
  assert.equal('seen' in me, false);
});

test('nobody outside can change the Google client ID', async () => {
  for (const headers of [{}, { 'x-forwarded-host': 'localhost' }, { host: 'localhost' }]) {
    const res = await call('POST', '/api/v1/auth/setup-client-id', { headers, body: { googleClientId: 'evil.apps.googleusercontent.com' } });
    assert.equal(res.status, 403);
  }
  assert.equal(JSON.parse(fs.readFileSync(DB, 'utf8')).settings.googleClientId, 'real.apps.googleusercontent.com');
});

test('only real pictures are accepted, whatever they claim to be', async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>').toString('base64');
  for (const type of ['svg+xml', 'png']) {
    assert.equal((await call('POST', '/api/v1/custom-characters', { as: 'a', body: { name: 'x', imageDataUrl: `data:image/${type};base64,${svg}` } })).status, 400);
  }
  const ok = await call('POST', '/api/v1/custom-characters', { as: 'a', body: { name: 'x', imageDataUrl: PNG } });
  assert.equal(ok.status, 201);
  const file = await call('GET', ok.json.imageUrl);
  assert.equal(file.headers['content-type'], 'image/png');
  assert.match(file.headers['content-security-policy'], /sandbox/);
  // Another user can neither claim nor delete it
  assert.equal((await call('POST', '/api/v1/custom-characters', { as: 'b', body: { name: 'y', imageDataUrl: ok.json.imageUrl } })).status, 400);
  assert.equal((await call('DELETE', `/api/v1/custom-characters/${ok.json.id}`, { as: 'b' })).status, 404);
  assert.equal((await call('GET', ok.json.imageUrl)).status, 200);
  assert.equal((await call('DELETE', `/api/v1/custom-characters/${ok.json.id}`, { as: 'a' })).status, 200);
  assert.equal((await call('GET', ok.json.imageUrl)).status, 404);
});

test('the right to import characters is checked on the server', async () => {
  assert.equal((await call('POST', '/api/v1/custom-characters', { as: 'limited', body: { name: 'x', imageDataUrl: PNG } })).status, 403);
});

test('recordings are only listed for their owner', async () => {
  assert.equal((await call('POST', '/api/v1/voice/upload', { as: 'a', body: { audioBase64: 'AAAA', transcript: 'private' } })).status, 201);
  assert.equal((await call('GET', '/api/v1/voice')).status, 401);
  assert.deepEqual((await call('GET', '/api/v1/voice', { as: 'b' })).json, []);
  assert.equal((await call('GET', '/api/v1/voice', { as: 'a' })).json.length, 1);
});

test('admin pages: admins only, and not blocked ones', async () => {
  assert.equal((await call('GET', '/api/v1/admin/overview')).status, 401);
  assert.equal((await call('GET', '/api/v1/admin/overview', { as: 'a' })).status, 403);
  assert.equal((await call('GET', '/api/v1/admin/overview', { as: 'gone' })).status, 403);
  assert.equal((await call('GET', '/api/v1/admin/overview', { as: 'admin' })).status, 200);
});

test('projects of others stay out of reach', async () => {
  const mine = await call('POST', '/api/v1/projects', { as: 'a', body: { title: 'mine' } });
  assert.equal(mine.status, 201);
  assert.equal((await call('GET', `/api/v1/projects/${mine.json.id}`, { as: 'b' })).status, 404);
  assert.equal((await call('DELETE', `/api/v1/projects/${mine.json.id}`, { as: 'b' })).status, 404);
});

test('safe headers, and errors that tell nothing about the server', async () => {
  const page = await call('GET', '/api/v1/health');
  assert.equal(page.headers['x-frame-options'], 'SAMEORIGIN');
  assert.equal(page.headers['x-content-type-options'], 'nosniff');
  assert.equal(page.headers['x-powered-by'], undefined);
  const bad = await call('POST', '/api/v1/auth/logout', { body: '{bad' });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.json), ['error']);
  assert.equal((await call('POST', '/api/v1/voice/upload', { body: { audioBase64: 'A'.repeat(2e6) } })).status, 413);
  assert.equal((await call('GET', '/api/v1/nope')).status, 404);
});

test('a damaged data file never becomes an empty one', () => {
  const file = path.join(dir, 'store.json');
  const store = createJsonStore(file);
  assert.equal(store.read(), null);
  store.write({ users: [1] });
  store.write({ users: [1, 2] });
  for (const damage of ['{"users":[1', '', '\0\0\0\0']) {
    fs.writeFileSync(file, damage);
    assert.deepEqual(store.read().users, [1]);
  }
  fs.rmSync(file);
  assert.deepEqual(store.read().users, [1]);
  fs.writeFileSync(file, '{');
  fs.writeFileSync(`${file}.last-good`, '{');
  assert.throws(() => store.read());
});

// Last, because it uses up the allowance of everybody who is not signed in
test('the phones of the app are kept apart from the browsers, one user for each', async () => {
  const body = { token: 'phone-token-0123456789-abc', platform: 'android' };
  await call('POST', '/api/v1/notifications/register-token', { as: 'a', body });
  await call('POST', '/api/v1/notifications/register-token', { as: 'b', body });
  const { users } = JSON.parse(fs.readFileSync(DB, 'utf8'));
  assert.deepEqual(users.filter((u) => u.appTokens?.includes(body.token)).map((u) => u.id), ['b']);
  assert.equal(users.some((u) => u.fcmTokens?.includes(body.token)), false);
  assert.equal((await call('POST', '/api/v1/notifications/register-token', { body })).status, 401);
});

test('only an admin offers a new version of the app, and everybody hears of it', async () => {
  const put = (as, more) => call('PUT', '/api/v1/admin/android-app', { as, body: { code: 2, name: '1.1.0', url: 'https://example.com/a.apk', notes: 'n', ...more } });
  assert.equal((await put(undefined)).status, 401);
  assert.equal((await put('a')).status, 403);
  assert.equal((await put('admin', { url: 'http://example.com/a.apk' })).status, 400);
  assert.equal((await call('GET', '/api/v1/app/android')).json.app.release, null);
  assert.equal((await put('admin')).status, 200);
  const open = (await call('GET', '/api/v1/app/android')).json.app;
  assert.equal(open.release.code, 2);
  assert.equal(open.push, null);
  const mine = (await call('GET', '/api/v1/notifications', { as: 'a' })).json;
  assert.deepEqual(mine.app, open);
  assert.equal(mine.user.id, 'a');
  assert.equal((await put('admin', { url: '' })).status, 200);
  assert.equal((await call('GET', '/api/v1/app/android')).json.app.release, null);
});

test('only an admin changes the pop-up windows, and visitors get those that are on', async () => {
  const mine = { id: 'x1', enabled: true, title: 'নতুন', button: 'দেখুন', link: 'https://t.me/x', audience: 'all' };
  const put = (as, popups) => call('PUT', '/api/v1/admin/popups', { as, body: { popups } });
  const shown = async () => (await call('GET', '/api/v1/popups')).json.popups;
  assert.deepEqual((await shown()).map((p) => p.id), ['app']);
  for (const [as, status] of [[undefined, 401], ['a', 403]]) {
    assert.equal((await put(as, [])).status, status);
    assert.equal((await call('POST', '/api/v1/admin/popups/image', { as, body: { image: PNG } })).status, status);
  }
  assert.equal((await put('admin', [{ ...mine, link: 'javascript:alert(1)' }])).status, 400);
  const { image } = (await call('POST', '/api/v1/admin/popups/image', { as: 'admin', body: { image: PNG } })).json;
  assert.equal((await put('admin', [{ ...mine, image }, { ...mine, id: 'x2', enabled: false }])).status, 200);
  assert.deepEqual((await shown()).map((p) => p.id), ['x1']);
  assert.equal((await call('GET', image)).headers['content-type'], 'image/png');
  // A picture nobody uses any more goes away
  assert.equal((await put('admin', [])).status, 200);
  assert.deepEqual(await shown(), []);
  assert.notEqual((await call('GET', image)).headers['content-type'], 'image/png');
});

test('google-services.json of another app is refused', async () => {
  const save = (googleServicesJson) => call('PUT', '/api/v1/admin/firebase', { as: 'admin', body: { googleServicesJson } });
  const of = (name) => JSON.stringify({
    project_info: { project_id: 'toon', project_number: '12' },
    client: [{ client_info: { mobilesdk_app_id: '1:12:android:ab', android_client_info: { package_name: name } }, api_key: [{ current_key: 'public' }] }],
  });
  assert.equal((await save(of('com.else'))).status, 400);
  assert.equal((await save(of('com.mehmedit.toongram'))).status, 200);
  assert.equal((await call('GET', '/api/v1/admin/overview', { as: 'admin' })).json.firebaseStatus.androidAppId, '1:12:android:ab');
  // Nothing can be sent without the service account, so the app is not told to wait for it
  assert.equal((await call('GET', '/api/v1/app/android')).json.app.push, null);
});

test('made-up tokens do not get around the request limit', async () => {
  let refused = 0;
  for (let i = 0; i < 920; i++) {
    if ((await call('GET', '/api/v1/health', { headers: { authorization: `Bearer ${token('x', `wrong${i}`)}` } })).status === 429) refused += 1;
  }
  assert.ok(refused > 0);
  assert.equal((await call('GET', '/api/v1/health', { as: 'a' })).status, 200);
});

test('only an admin can change what search engines see', async () => {
  // A visitor of their own: the tests above have used up the request limit of the usual one
  const ask = (method, url, more = {}) => call(method, url, { ...more, headers: { 'x-forwarded-for': '203.0.113.77' } });
  const image = `data:image/jpeg;base64,${Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(300)]).toString('base64')}`;
  for (const [as, status] of [[undefined, 401], ['a', 403], ['gone', 403]]) {
    assert.equal((await ask('PUT', '/api/v1/admin/seo', { as, body: { indexing: false } })).status, status);
    assert.equal((await ask('PUT', '/api/v1/admin/seo/image', { as, body: { image } })).status, status);
    assert.equal((await ask('DELETE', '/api/v1/admin/seo/image', { as })).status, status);
  }
  assert.equal((await ask('PUT', '/api/v1/admin/seo/image', { as: 'admin', body: { image: PNG } })).status, 400);
  const saved = await ask('PUT', '/api/v1/admin/seo/image', { as: 'admin', body: { image } });
  assert.equal(saved.status, 200);
  const picture = await ask('GET', saved.json.shareImageUrl);
  assert.equal(picture.status, 200);
  assert.equal(picture.headers['content-type'], 'image/jpeg');
  // Saving the words keeps the picture
  const words = await ask('PUT', '/api/v1/admin/seo', { as: 'admin', body: { pages: { '/': { title: 'নতুন' } }, shareImage: '../data/db.json' } });
  assert.equal(words.json.seo.shareImageUrl, saved.json.shareImageUrl);
  assert.equal((await ask('DELETE', '/api/v1/admin/seo/image', { as: 'admin' })).json.ownShareImage, false);
  assert.notEqual((await ask('GET', saved.json.shareImageUrl)).headers['content-type'], 'image/jpeg');
});

test('a deleted user leaves no files, records or used space behind', async () => {
  const add = (u) => { const db = JSON.parse(fs.readFileSync(DB, 'utf8')); db.users.push(u); fs.writeFileSync(DB, JSON.stringify(db)); };
  add({ id: 'leaver', email: 'leaver@example.com', name: 'leaver', role: 'user', status: 'active' });
  const voice = await call('POST', '/api/v1/voice/upload', { as: 'leaver', body: { audioBase64: Buffer.from('sound').toString('base64') } });
  const char = await call('POST', '/api/v1/custom-characters', { as: 'leaver', body: { name: 'x', imageDataUrl: PNG } });
  assert.equal(voice.status, 201);
  assert.equal(char.status, 201);
  assert.equal((await call('GET', voice.json.audioUrl)).status, 200);
  assert.equal((await call('DELETE', '/api/v1/admin/users/leaver', { as: 'admin' })).status, 200);
  assert.equal((await call('GET', voice.json.audioUrl)).status, 404);
  assert.equal((await call('GET', char.json.imageUrl)).status, 404);
  const db = JSON.parse(fs.readFileSync(DB, 'utf8'));
  assert.equal(db.voices.some((v) => v.ownerId === 'leaver'), false);
  assert.equal(db.storageUsage?.leaver, undefined);
});

test('a message for one user is never sent to everybody by mistake', async () => {
  const send = (more) => call('POST', '/api/v1/admin/notifications/send', { as: 'admin', body: { title: 't', body: 'b', ...more } });
  assert.equal((await send({ target: 'user', targetUserId: '' })).status, 400);
  assert.equal((await send({ target: 'user', targetUserId: 'a' })).json.notification.targetUserId, 'a');
});

test('a device gets the messages of the last user who signed in on it only', async () => {
  const body = { token: 'device-token-0123456789-abc' };
  await call('POST', '/api/v1/notifications/register-token', { as: 'a', body });
  await call('POST', '/api/v1/notifications/register-token', { as: 'b', body });
  const { users } = JSON.parse(fs.readFileSync(DB, 'utf8'));
  assert.deepEqual(users.filter((u) => u.fcmTokens?.includes(body.token)).map((u) => u.id), ['b']);
});

test('unknown addresses are answered as not found', async () => {
  for (const url of ['/nope', '/nope.js']) assert.equal((await call('GET', url)).status, 404);
  assert.equal((await call('GET', '/api/v1/characters?gender[]=male', { as: 'b' })).status, 200);
});

test('the Windows app gets a session only through a signed-in browser', async () => {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  // An address of its own: the tests above have used up the login attempts of the usual one
  const headers = { 'x-forwarded-for': '203.0.113.9' };
  const ask = (as, body) => call('POST', '/api/v1/auth/windows/code', { as, body, headers });
  const swap = (body) => call('POST', '/api/v1/auth/windows/token', { body, headers });
  assert.equal((await ask(undefined, { challenge })).status, 401);
  assert.equal((await ask('a', {})).status, 400);
  const { code } = (await ask('a', { challenge })).json;
  // The code itself is no session
  assert.equal((await call('GET', '/api/v1/auth/me', { headers: { ...headers, authorization: `Bearer ${code}` } })).status, 401);
  assert.equal((await swap({ code, verifier: 'wrong' })).status, 401);
  const done = await swap({ code, verifier });
  assert.equal(done.json.user.id, 'a');
  const me = await call('GET', '/api/v1/auth/me', { headers: { ...headers, authorization: `Bearer ${done.json.token}` } });
  assert.equal(me.json.user.id, 'a');
  assert.equal((await swap({ code, verifier })).status, 401);
});

test('only the main admin reaches the Drive backup, and the secret never comes back', async () => {
  const ask = (method, url, more = {}) => call(method, url, { ...more, headers: { 'x-forwarded-for': '203.0.113.10' } });
  const url = '/api/v1/admin/drive';
  const body = { clientId: '1234567890-abc.apps.googleusercontent.com', clientSecret: 'GOCSPX-very-secret-0123' };
  for (const [as, status] of [[undefined, 401], ['a', 403], ['admin', 403], ['gone', 403]]) {
    assert.equal((await ask('GET', url, { as })).status, status);
    for (const path of ['/connect', '/backup', '/restore']) assert.equal((await ask('POST', url + path, { as, body: {} })).status, status);
    assert.equal((await ask('PUT', url, { as, body })).status, status);
  }
  assert.equal((await ask('PUT', url, { as: 'owner', body: { ...body, clientId: 'x' } })).status, 400);
  const saved = await ask('PUT', url, { as: 'owner', body });
  assert.equal(saved.json.drive.hasSecret, true);
  for (const text of [saved.text, (await ask('GET', url, { as: 'owner' })).text, (await ask('GET', '/api/v1/admin/overview', { as: 'admin' })).text]) assert.equal(text.includes('GOCSPX'), false);
  assert.match((await ask('POST', `${url}/connect`, { as: 'owner' })).json.url, /^https:\/\/accounts\.google\.com\//);
  // Nobody can finish a login the admin did not begin
  const back = await ask('GET', `${url}/callback?code=x&state=bad.state`);
  assert.equal(back.status, 303);
  assert.equal(back.headers.location.includes('drive=ok'), false);
});

test('an admin cannot change other admins or make new ones, the main admin can', async () => {
  const patch = (as, id, body) => call('PATCH', `/api/v1/admin/users/${id}`, { as, body });
  assert.equal((await patch('admin', 'b', { role: 'admin' })).status, 403);
  assert.equal((await patch('admin', 'gone', { status: 'active' })).status, 403);
  assert.equal((await call('DELETE', '/api/v1/admin/users/gone', { as: 'admin' })).status, 403);
  assert.equal((await patch('admin', 'b', { plan: 'vip' })).status, 200);
  assert.equal((await patch('owner', 'b', { role: 'admin' })).status, 200);
  assert.equal((await patch('owner', 'b', { role: 'user' })).status, 200);
});

test('logins that work do not use up the allowance of an address, failed ones do', async () => {
  const headers = { 'x-forwarded-for': '203.0.113.11' };
  const challenge = 'x'.repeat(43);
  for (let i = 0; i < 40; i++) assert.equal((await call('POST', '/api/v1/auth/windows/code', { as: 'a', headers, body: { challenge } })).status, 200);
  const failed = [];
  for (let i = 0; i < 32; i++) failed.push((await call('POST', '/api/v1/auth/windows/token', { headers, body: {} })).status);
  assert.deepEqual([failed[0], failed[31]], [401, 429]);
});
