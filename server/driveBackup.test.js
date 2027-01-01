const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createDriveBackup, missingUsers, usersTable, SCOPE, KEEP } = require('./driveBackup');

const CLIENT = { clientId: '1234567890-abc.apps.googleusercontent.com', clientSecret: 'GOCSPX-very-secret-0123' };
const USERS = [{ id: 'a', googleSub: '1', email: 'a@example.com', name: 'ক', role: 'admin', fcmTokens: ['push-token'], other: 'x' }];

/** A small Google: answers like the real one, and remembers the files. */
function fakeGoogle() {
  const g = { files: [], sheets: {}, folders: 0, grant: 'ok', scope: SCOPE, refuse: null, calls: [] };
  const answer = (data, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status });
  g.fetch = async (url, init = {}) => {
    const u = new URL(url);
    const method = init.method || 'GET';
    g.calls.push(`${method} ${u.pathname}`);
    if (u.pathname === '/token') return g.grant === 'ok' ? answer({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, scope: g.scope }) : answer({ error: g.grant }, 400);
    if (u.pathname === '/revoke') return answer({});
    if (g.refuse) return answer({ error: { errors: [{ reason: g.refuse }] } }, 403);
    if (u.pathname.startsWith('/upload/')) {
      if (method === 'PATCH') { g.sheets[u.pathname.split('/files/')[1]] = init.body; return answer({}); }
      const text = init.body.split('\r\n\r\n')[2].split('\r\n--')[0];
      if (init.body.includes('google-apps.spreadsheet')) {
        if (g.noSheet) return answer({}, 500);
        const sheet = `sheet-${g.calls.length}`;
        g.sheets[sheet] = text;
        return answer({ id: sheet });
      }
      g.files.unshift({ id: `file-number-${g.calls.length}`, name: JSON.parse(init.body.split('\r\n\r\n')[1].split('\r\n')[0]).name, text });
      return answer({ id: g.files[0].id });
    }
    const id = u.pathname.split('/files/')[1];
    if (!id && method === 'GET') assert.match(u.searchParams.get('q'), /mimeType = 'application\/json'/);
    if (id?.startsWith('sheet-')) return g.sheets[id] ? answer({ id, trashed: false }) : answer({}, 404);
    if (!id) return method === 'POST' ? answer({ id: `folder-${++g.folders}` }) : answer({ files: g.files.map(({ text, ...f }) => f) });
    if (id.startsWith('folder-')) return answer({ id, trashed: false });
    if (method === 'DELETE') { g.files = g.files.filter((f) => f.id !== id); return answer(null, 204); }
    return new Response(g.files.find((f) => f.id === id).text);
  };
  return g;
}

function setup(t, users = USERS) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toon-drive-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const clock = { now: Date.parse('2027-01-02T10:00:00Z') };
  const google = fakeGoogle();
  const file = path.join(dir, 'drive.json');
  const make = () => createDriveBackup({ file, secret: 's', redirectUri: 'https://x.test/cb', getUsers: () => users, fetchImpl: google.fetch, now: () => clock.now });
  return { clock, google, file, make, backup: make() };
}
const connected = async (t, users) => {
  const s = setup(t, users);
  s.backup.saveClient(CLIENT);
  await s.backup.finishConnect('code');
  return s;
};

test('the copy holds the users without push tokens, and the status never shows a secret', async (t) => {
  const { backup, google } = await connected(t);
  assert.equal(await backup.backup(), 1);
  const copy = JSON.parse(google.files[0].text);
  assert.deepEqual(copy.users, [{ id: 'a', googleSub: '1', email: 'a@example.com', name: 'ক', role: 'admin' }]);
  const status = backup.status();
  assert.deepEqual([status.connected, status.hasSecret, status.lastCount, status.lastError], [true, true, 1, '']);
  assert.doesNotMatch(JSON.stringify(status), /GOCSPX|"rt"|"at"/);
});

test('a copy is due once a day, and after a fault again in an hour', async (t) => {
  const { backup, clock, google } = await connected(t);
  assert.equal(backup.isDue(), true);
  await backup.backup();
  clock.now += 23 * 3600_000;
  assert.equal(backup.isDue(), false);
  clock.now += 2 * 3600_000;
  assert.equal(backup.isDue(), true);
  google.refuse = 'accessNotConfigured';
  await assert.rejects(backup.backup(), /Google Drive API/);
  assert.match(backup.status().lastError, /Google Drive API/);
  assert.equal(backup.isDue(), false);
  clock.now += 3600_000;
  assert.equal(backup.isDue(), true);
  backup.saveClient({ clientId: CLIENT.clientId, enabled: false });
  assert.equal(backup.isDue(), false);
});

test('only the newest copies stay, in one folder, also after a restart', async (t) => {
  const { backup, google, clock, make } = await connected(t);
  for (let i = 0; i < KEEP + 3; i++) { clock.now += 60_000; await backup.backup(); }
  await make().backup();
  assert.equal(google.files.length, KEEP);
  assert.equal(google.folders, 1);
});

test('two requests at once make one copy, and an empty list makes none', async (t) => {
  const { backup, google } = await connected(t);
  await Promise.all([backup.backup(), backup.backup()]);
  assert.equal(google.files.length, 1);
  const empty = await connected(t, []);
  await assert.rejects(empty.backup.backup(), /খালি/);
  assert.equal(empty.google.files.length, 0);
});

test('a withdrawn permission is noticed, and the admin is asked to connect again', async (t) => {
  const { backup, google, clock } = await connected(t);
  clock.now += 2 * 3600_000;
  google.grant = 'invalid_grant';
  await assert.rejects(backup.backup(), /আবার/);
  assert.equal(backup.status().connected, false);
  assert.equal(backup.isDue(), false);
});

test('without the Drive permission ticked nothing is connected', async (t) => {
  const { backup, google } = setup(t);
  backup.saveClient(CLIENT);
  google.scope = 'openid';
  await assert.rejects(backup.finishConnect('code'), /টিক/);
  assert.equal(backup.status().connected, false);
});

test('the state from Google works once, for ten minutes, and cannot be made up', (t) => {
  const { backup, clock } = setup(t);
  assert.throws(() => backup.connectUrl('a'), /Client ID/);
  backup.saveClient(CLIENT);
  const state = () => new URL(backup.connectUrl('a')).searchParams.get('state');
  const one = state();
  assert.equal(backup.readState(one), 'a');
  assert.equal(backup.readState(one), null);
  const late = state();
  clock.now += 11 * 60_000;
  assert.equal(backup.readState(late), null);
  for (const bad of [undefined, '', 'x', `${state().split('.')[0]}.AAAA`, {}]) assert.equal(backup.readState(bad), null);
});

test('another client needs its own secret and a new permission', async (t) => {
  const { backup } = await connected(t);
  const clientId = '9999999999-new.apps.googleusercontent.com';
  assert.throws(() => backup.saveClient({ clientId }), /secret/);
  backup.saveClient({ clientId, clientSecret: 'GOCSPX-another-secret-01' });
  assert.equal(backup.status().connected, false);
});

test('only lost users come back, and never as admins', async (t) => {
  const { backup } = await connected(t, [...USERS, { id: 'b', googleSub: '2', email: 'b@example.com', name: 'B', role: 'admin', plan: 'vip' }]);
  await backup.backup();
  const copy = await backup.readCopy((await backup.list())[0].id);
  const back = missingUsers(copy, [{ id: 'new', googleSub: '9', email: 'A@example.com' }]);
  assert.deepEqual(back.map((u) => [u.id, u.role, u.plan]), [['b', 'user', 'vip']]);
  assert.deepEqual(missingUsers(copy, copy.users), []);
  assert.throws(() => missingUsers({ users: [] }, []), /ব্যাকআপ নয়/);
  await assert.rejects(backup.readCopy('../x'), /পাওয়া যায়নি/);
});

test('one sheet shows the names and addresses, and keeps its address', async (t) => {
  const users = [{ id: 'a', email: 'a@example.com', name: 'রহিম "ক", খ' }];
  const { backup, google } = await connected(t, users);
  await backup.backup();
  const url = backup.status().sheetUrl;
  users.push({ id: 'b', email: 'b@example.com', name: '=HYPERLINK(1)' });
  await backup.backup();
  await backup.finishConnect('code');
  await backup.backup();
  assert.equal(backup.status().sheetUrl, url);
  assert.deepEqual(Object.values(google.sheets), ['"নাম","ইমেইল"\r\n"রহিম ""ক"", খ","a@example.com"\r\n"HYPERLINK(1)","b@example.com"']);
  // Deleted by the admin: a new one is made
  google.sheets = {};
  await backup.backup();
  assert.equal(Object.keys(google.sheets).length, 1);
  assert.equal(usersTable([]), '"নাম","ইমেইল"');
});

test('a sheet that fails does not spoil the copy, and the admin hears of it', async (t) => {
  const { backup, google } = await connected(t);
  google.noSheet = true;
  assert.equal(await backup.backup(), 1);
  assert.equal(google.files.length, 1);
  assert.match(backup.status().lastError, /ব্যাকআপ হয়েছে/);
  assert.equal(backup.isDue(), false);
});
