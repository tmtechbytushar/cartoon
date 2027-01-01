'use strict';

/**
 * A daily copy of the user list in the admin's own Google Drive.
 * The site may only see files it made itself there (scope drive.file).
 * The client secret and the Drive permission stay in one private file on the server and are never sent to a browser.
 */
const crypto = require('crypto');
const fs = require('fs');

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER = 'ToonGram Backup';
const SHEET = 'ToonGram ইউজার';
const SHEET_TYPE = 'application/vnd.google-apps.spreadsheet';
const KEEP = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 60 * 1000;
const STATE_MS = 10 * 60 * 1000;
const FORMAT = 'toongram-users-1';
// Who somebody is and what they may do. No push tokens, keys or stories.
const FIELDS = ['id', 'googleSub', 'email', 'name', 'picture', 'role', 'plan', 'status', 'blockReason', 'permissions', 'createdAt', 'lastLoginAt', 'seen'];

/** Its message is meant for the admin. */
class DriveError extends Error {}

const pick = (user) => Object.fromEntries(FIELDS.filter((k) => user[k] !== undefined).map((k) => [k, user[k]]));
const usersCopy = (users, now) => JSON.stringify({ format: FORMAT, madeAt: new Date(now).toISOString(), count: users.length, users: users.map(pick) }, null, 1);

/** Names and addresses as a table. A name that begins like a formula must not run as one in the sheet. */
function usersTable(users) {
  const cell = (value) => `"${String(value || '').replace(/\s+/g, ' ').replace(/^[\s=+\-@]+/, '').replace(/"/g, '""')}"`;
  return [['নাম', 'ইমেইল'], ...users.map((u) => [u.name, u.email])].map((row) => row.map(cell).join(',')).join('\r\n');
}

/** The users of a copy that the site no longer has. Nobody comes back as an admin. */
function missingUsers(copy, current) {
  if (copy?.format !== FORMAT || !Array.isArray(copy.users)) throw new DriveError('ফাইলটা ToonGram-এর ব্যাকআপ নয়।');
  const has = new Set(current.flatMap((u) => [u.id, u.googleSub, String(u.email || '').toLowerCase()]).filter(Boolean));
  return copy.users
    .filter((u) => u && typeof u.id === 'string' && u.id && typeof u.email === 'string' && u.email)
    .filter((u) => ![u.id, u.googleSub, u.email.toLowerCase()].some((v) => v && has.has(v)))
    .map((u) => ({ ...pick(u), role: 'user', fcmTokens: [] }));
}

function createDriveBackup({ file, secret, redirectUri, getUsers, fetchImpl = fetch, now = Date.now }) {
  const usedStates = new Map();
  let access = { token: '', until: 0 };
  let running = null;

  const read = () => {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8')) || {};
    } catch {
      return {};
    }
  };
  const write = (value) => {
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(value), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, file);
  };
  const update = (more) => write({ ...read(), ...more });

  function status(defaultClientId = '') {
    const s = read();
    return {
      clientId: s.clientId || defaultClientId,
      hasSecret: Boolean(s.clientSecret),
      connected: Boolean(s.refreshToken),
      enabled: s.enabled !== false,
      redirectUri,
      lastAt: s.lastAt || '',
      lastCount: s.lastCount || 0,
      lastError: s.lastError || '',
      folderUrl: s.folderId ? `https://drive.google.com/drive/folders/${s.folderId}` : '',
      sheetUrl: s.sheetId ? `https://docs.google.com/spreadsheets/d/${s.sheetId}/edit` : '',
      keep: KEEP,
    };
  }

  /** An empty secret keeps the saved one. Another client needs a new permission. */
  function saveClient({ clientId, clientSecret, enabled } = {}) {
    const old = read();
    const id = String(clientId || '').trim();
    const typed = String(clientSecret || '').trim();
    if (!/^[\w-]{10,120}\.apps\.googleusercontent\.com$/.test(id)) throw new DriveError('Client ID ঠিক নেই। এটা .apps.googleusercontent.com দিয়ে শেষ হয়।');
    if (typed && !/^[\x21-\x7e]{16,200}$/.test(typed)) throw new DriveError('Client secret ঠিক নেই। Google Cloud থেকে আবার কপি করুন।');
    const same = id === old.clientId;
    const key = typed || (same ? old.clientSecret : '');
    if (!key) throw new DriveError('Client secret দিন।');
    access = { token: '', until: 0 };
    write({ ...old, clientId: id, clientSecret: key, enabled: enabled !== false, ...(same ? {} : { refreshToken: '', folderId: '', sheetId: '' }) });
  }

  const sign = (body) => crypto.createHmac('sha256', secret).update(`drive-state:${body}`).digest();

  /** Google's page where the admin allows it. */
  function connectUrl(adminId) {
    const s = read();
    if (!s.clientId || !s.clientSecret) throw new DriveError('আগে Client ID আর Client secret সেভ করুন।');
    const body = Buffer.from(JSON.stringify({ sub: adminId, n: crypto.randomUUID(), exp: now() + STATE_MS })).toString('base64url');
    return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: s.clientId, redirect_uri: redirectUri, response_type: 'code', scope: SCOPE,
      access_type: 'offline', prompt: 'consent', state: `${body}.${sign(body).toString('base64url')}`,
    })}`;
  }

  /** The admin who started it, once, or null. */
  function readState(state) {
    const [body, sig] = String(state || '').split('.');
    const given = Buffer.from(sig || '', 'base64url');
    const expected = sign(body || '');
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    for (const [key, exp] of usedStates) if (exp < now()) usedStates.delete(key);
    if (data.exp < now() || usedStates.has(data.n)) return null;
    usedStates.set(data.n, data.exp);
    return data.sub;
  }

  const ask = async (url, init = {}) => {
    try {
      return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(60000) });
    } catch {
      throw new DriveError('Google-এ পৌঁছানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।');
    }
  };

  async function tokenCall(params) {
    const s = read();
    const res = await ask('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: s.clientId || '', client_secret: s.clientSecret || '', ...params }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.access_token) return data;
    if (data.error === 'invalid_client' || data.error === 'unauthorized_client') throw new DriveError('Google এই Client ID বা Client secret মানেনি। দুটোই মিলিয়ে দেখুন।');
    if (data.error === 'invalid_grant') {
      // Withdrawn by the admin, or run out because the Google project is still in "Testing"
      if (params.grant_type === 'refresh_token') update({ refreshToken: '' });
      throw new DriveError('Google Drive-এর অনুমতির মেয়াদ শেষ। আবার "Google Drive যুক্ত করুন" চাপুন।');
    }
    throw new DriveError('Google অনুমতি দেয়নি। একটু পরে আবার চেষ্টা করুন।');
  }

  async function finishConnect(code) {
    const data = await tokenCall({ grant_type: 'authorization_code', code: String(code), redirect_uri: redirectUri });
    // Google lets people untick the permission on its page
    if (!String(data.scope || '').split(' ').includes(SCOPE)) throw new DriveError('Google-এর পাতায় Drive-এর অনুমতিতে টিক দিতে হবে। আবার চেষ্টা করুন।');
    if (!data.refresh_token) throw new DriveError('Google স্থায়ী অনুমতি দেয়নি। আবার চেষ্টা করুন।');
    access = { token: data.access_token, until: now() + (Number(data.expires_in) - 120) * 1000 };
    // The folder and the sheet stay known; in another account's Drive they are not found and made anew
    update({ refreshToken: data.refresh_token, lastError: '', lastTry: 0 });
  }

  async function drive(path, init = {}) {
    if (!access.token || access.until < now()) {
      const { refreshToken } = read();
      if (!refreshToken) throw new DriveError('Google Drive যুক্ত করা নেই।');
      const data = await tokenCall({ grant_type: 'refresh_token', refresh_token: refreshToken });
      access = { token: data.access_token, until: now() + (Number(data.expires_in) - 120) * 1000 };
    }
    const res = await ask(`https://www.googleapis.com${path}`, { ...init, headers: { ...init.headers, Authorization: `Bearer ${access.token}` } });
    if (res.ok) return res;
    if (res.status === 401) access = { token: '', until: 0 };
    const reason = (await res.json().catch(() => ({})))?.error?.errors?.[0]?.reason || '';
    if (reason === 'accessNotConfigured') throw new DriveError('Google Cloud-এ "Google Drive API" চালু করা নেই। Enable করে আবার চেষ্টা করুন।');
    if (reason === 'storageQuotaExceeded') throw new DriveError('আপনার Google Drive-এ জায়গা নেই।');
    throw Object.assign(new DriveError(`Google Drive উত্তর দেয়নি (${res.status})। আবার চেষ্টা করুন।`), { status: res.status });
  }

  async function exists(id) {
    if (!id) return false;
    try {
      return !(await (await drive(`/drive/v3/files/${encodeURIComponent(id)}?fields=id,trashed`)).json()).trashed;
    } catch (err) {
      if (err.status === 404) return false;
      throw err;
    }
  }

  /** A new file: what it is called and where it goes, and its content. */
  async function upload(meta, type, text) {
    const edge = `toongram-${crypto.randomUUID()}`;
    const part = (kind, body) => `--${edge}\r\nContent-Type: ${kind}\r\n\r\n${body}\r\n`;
    const res = await drive('/upload/drive/v3/files?uploadType=multipart&fields=id', {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${edge}` },
      body: `${part('application/json; charset=UTF-8', JSON.stringify(meta))}${part(type, text)}--${edge}--`,
    });
    return (await res.json()).id;
  }

  /** One sheet that always shows today's users, at the same address. Google turns the table into a sheet. */
  async function writeSheet(parent, users) {
    const { sheetId } = read();
    const type = 'text/csv; charset=UTF-8';
    if (await exists(sheetId)) {
      await drive(`/upload/drive/v3/files/${encodeURIComponent(sheetId)}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': type }, body: usersTable(users) });
    } else {
      update({ sheetId: await upload({ name: SHEET, mimeType: SHEET_TYPE, parents: [parent] }, type, usersTable(users)) });
    }
  }

  async function folder() {
    const { folderId } = read();
    if (await exists(folderId)) return folderId;
    const made = await (await drive('/drive/v3/files?fields=id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }),
    })).json();
    update({ folderId: made.id });
    return made.id;
  }

  async function copies(parent) {
    // Not the sheet, nor anything the admin put there: old copies are deleted from this list
    const q = `'${parent}' in parents and trashed = false and mimeType = 'application/json'`;
    const query = new URLSearchParams({ q, orderBy: 'createdTime desc', pageSize: '100', fields: 'files(id,name,size,createdTime)' });
    return (await (await drive(`/drive/v3/files?${query}`)).json()).files || [];
  }

  async function makeCopy() {
    update({ lastTry: now() });
    try {
      const users = getUsers();
      // An empty list is a fault, not something to keep 30 copies of
      if (users.length === 0) throw new DriveError('ইউজারের তালিকা খালি, তাই ব্যাকআপ নেওয়া হয়নি।');
      const parent = await folder();
      const name = `toongram-users-${new Date(now()).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
      await upload({ name, mimeType: 'application/json', parents: [parent] }, 'application/json', usersCopy(users, now()));
      update({ lastAt: new Date(now()).toISOString(), lastCount: users.length, lastError: '' });
      // The copy is safe from here on, whatever happens to the sheet
      try {
        await writeSheet(parent, users);
      } catch (err) {
        update({ lastError: `ব্যাকআপ হয়েছে, কিন্তু Google Sheet হালনাগাদ হয়নি। ${err instanceof DriveError ? err.message : ''}`.trim() });
      }
      // Tidying up may fail without harm
      try {
        for (const old of (await copies(parent)).slice(KEEP)) await drive(`/drive/v3/files/${encodeURIComponent(old.id)}`, { method: 'DELETE' });
      } catch {}
      return users.length;
    } catch (err) {
      update({ lastError: err instanceof DriveError ? err.message : 'ব্যাকআপ হয়নি।' });
      throw err;
    }
  }

  /** Two clicks, or a click during the daily copy, make one copy. */
  const backup = () => (running ||= makeCopy().finally(() => { running = null; }));

  function isDue() {
    const s = read();
    if (!s.refreshToken || s.enabled === false) return false;
    return now() - (Date.parse(s.lastAt) || 0) >= DAY_MS && now() - (s.lastTry || 0) >= RETRY_MS;
  }

  return {
    status, saveClient, connectUrl, readState, finishConnect, backup, isDue,
    list: async () => ((await exists(read().folderId)) ? copies(read().folderId) : []),
    readCopy: async (id) => {
      if (!/^[\w-]{10,100}$/.test(String(id || ''))) throw new DriveError('ব্যাকআপটা পাওয়া যায়নি।');
      return (await drive(`/drive/v3/files/${id}?alt=media`)).json().catch(() => null);
    },
    async disconnect() {
      const { refreshToken } = read();
      access = { token: '', until: 0 };
      update({ refreshToken: '', folderId: '', sheetId: '', lastError: '' });
      if (refreshToken) await ask('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: refreshToken }) }).catch(() => {});
    },
  };
}

module.exports = { createDriveBackup, missingUsers, usersCopy, usersTable, DriveError, SCOPE, KEEP };
