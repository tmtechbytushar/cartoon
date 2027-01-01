// The Android app: its newest version, and the messages that Firebase brings to it
const PACKAGE = 'com.mehmedit.toongram';
// Everybody with the app listens here, so one call to Google reaches all phones
const TOPIC = 'toongram-app';

/** What the admin typed about a new version, or the reason why it cannot be used. */
function readRelease(body) {
  const code = Number(body?.code);
  const name = String(body?.name || '').trim();
  const url = String(body?.url || '').trim();
  if (!Number.isInteger(code) || code < 1 || code > 2_000_000_000) return { error: 'ভার্সন কোড একটা পূর্ণ সংখ্যা হবে, যেমন 2' };
  if (!/^\d+(\.\d+){1,3}$/.test(name)) return { error: 'ভার্সন নম্বর এভাবে লিখুন: 1.1.0' };
  let address;
  try { address = new URL(url); } catch {}
  if (address?.protocol !== 'https:' || url.length > 400) return { error: 'APK-র পুরো লিংক দিন, https:// দিয়ে শুরু' };
  return { release: { code, name, url: address.href, notes: String(body?.notes || '').trim().slice(0, 600) } };
}

/** The part of Firebase's google-services.json the app needs. Nothing in it is secret. */
function readGoogleServices(raw) {
  let j = raw;
  if (typeof raw === 'string') {
    try { j = JSON.parse(raw); } catch { return null; }
  }
  const clients = Array.isArray(j?.client) ? j.client : [];
  const mine = clients.find((c) => c?.client_info?.android_client_info?.package_name === PACKAGE);
  const out = {
    apiKey: mine?.api_key?.[0]?.current_key,
    appId: mine?.client_info?.mobilesdk_app_id,
    projectId: j?.project_info?.project_id,
    senderId: j?.project_info?.project_number,
  };
  return Object.values(out).every((v) => typeof v === 'string' && v) ? out : null;
}

/** What the app is told when it asks. Without a key to send with, it has to keep asking by itself. */
function appNews(settings) {
  const fb = settings?.firebase;
  const canSend = Boolean(fb?.serviceAccount?.client_email && fb.serviceAccount.private_key && fb.android?.appId);
  return { release: settings?.androidApp || null, push: canSend ? fb.android : null };
}

/** A message the app shows by itself: only data, so it looks the same whether the app is open or not. */
const noticeMessage = (to, n) => ({
  ...to,
  data: {
    type: 'notice',
    notifId: String(n.id),
    title: String(n.title),
    body: String(n.body),
    link: String(n.link || ''),
    createdAt: String(n.createdAt),
  },
  android: { priority: 'HIGH', ttl: '259200s' },
});

/** Wakes the apps to look for the new version. */
const updateMessage = (release) => ({
  topic: TOPIC,
  data: { type: 'update', release: JSON.stringify(release) },
  android: { priority: 'NORMAL', ttl: '604800s', collapse_key: 'update' },
});

module.exports = { PACKAGE, TOPIC, readRelease, readGoogleServices, appNews, noticeMessage, updateMessage };
