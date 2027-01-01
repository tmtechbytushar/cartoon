// Local-First Browser/Phone Cache + IndexedDB Client & Admin/Firebase API
import {
  getCachedCatalogLocal,
  setCachedCatalogLocal,
  listLocalProjects,
  getLocalProjectById,
  saveLocalProject,
  deleteLocalProject,
  listLocalCustomCharacters,
  saveLocalCustomCharacter,
  deleteLocalCustomCharacter,
  saveLocalVoiceClip,
} from './localDeviceStore';

import CATALOG_URL from 'virtual:catalog-url';

const API_BASE = '/api/v1';
const AUTH_TOKEN_KEY = 'toongram_auth_token';
const CURRENT_USER_ID_KEY = 'toongram_current_uid';

export function getActiveLocalOwnerId() {
  try {
    return localStorage.getItem(CURRENT_USER_ID_KEY) || 'local';
  } catch {
    return 'local';
  }
}

export function setActiveLocalOwnerId(uid) {
  try {
    if (uid) localStorage.setItem(CURRENT_USER_ID_KEY, uid);
    else localStorage.removeItem(CURRENT_USER_ID_KEY);
  } catch {}
}

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {}
}

export function clearStoredAuthToken() {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {}
}

function authHeaders(extra = {}) {
  const token = getStoredAuthToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchAuthConfig() {
  const res = await fetch(`${API_BASE}/auth/config`);
  if (!res.ok) throw new Error('Failed to load authentication config');
  return res.json();
}

export async function setupGoogleClientId({ googleClientId, setupKey = '' }) {
  const res = await fetch(`${API_BASE}/auth/setup-client-id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ googleClientId, setupKey }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to save Google Client ID');
  return data;
}

export async function loginWithGoogle(payload) {
  const res = await fetch(`${API_BASE}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.details || 'Google sign-in failed');
  if (data.token) setStoredAuthToken(data.token);
  if (data.user?.id) setActiveLocalOwnerId(data.user.id);
  return data;
}

/** A short-lived code for the Windows app on this computer. */
export async function createWindowsCode(challenge) {
  const res = await fetch(`${API_BASE}/auth/windows/code`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ challenge }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'লগইন হয়নি। আবার চেষ্টা করুন।');
  return data;
}

export async function fetchCurrentUser() {
  const token = getStoredAuthToken();
  if (!token) return null;
  const ask = () => fetch(`${API_BASE}/auth/me`, { headers: authHeaders() }).catch(() => null);
  let res = await ask();
  // A short break in the connection or a busy server must not look like being logged out
  for (const wait of [800, 2500]) {
    if (res && (res.status < 500 || res.status === 503) && res.status !== 429) break;
    await new Promise((r) => setTimeout(r, wait));
    res = await ask();
  }
  if (!res) return null;
  if (res.status === 401) {
    clearStoredAuthToken();
    return null;
  }
  const data = await res.json().catch(() => null);
  if (res.status === 403 && data?.blocked) {
    return { blocked: true, error: data.error };
  }
  if (res.status === 503 && data?.maintenance) {
    return { maintenance: true, error: data.error };
  }
  if (!res.ok) return null;
  if (data?.user?.id) setActiveLocalOwnerId(data.user.id);
  return data?.user || null;
}

export async function logoutUserSession() {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: authHeaders(),
    });
  } catch {}
  clearStoredAuthToken();
  setActiveLocalOwnerId('');
}

const OPENAI_PRESET_VOICES = new Set([
  'alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'coral', 'sage', 'ash',
]);

function wrapPcm16ToWavBlob(bytes, sampleRate = 24000) {
  const len = bytes.length - (bytes.length % 2);
  const buffer = new ArrayBuffer(44 + len);
  const view = new DataView(buffer);
  const w = (o, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, 'RIFF');
  view.setUint32(4, 36 + len, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  w(36, 'data');
  view.setUint32(40, len, true);
  new Uint8Array(buffer, 44).set(bytes.subarray(0, len));
  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Sniffs real audio container from bytes; unwraps JSON base64; wraps raw PCM into WAV.
 */
export async function normalizeAudioBlob(blob, contentType = '') {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const ct = String(contentType || blob.type || '').toLowerCase();
  const head = String.fromCharCode(...bytes.subarray(0, 4));

  if (bytes[0] === 0x7b) {
    const txt = new TextDecoder().decode(bytes);
    let j = null;
    try {
      j = JSON.parse(txt);
    } catch {}
    if (j) {
      const b64 = j.audio || j.data || j.audio_base64 || j.b64_json || j?.output?.audio;
      if (typeof b64 === 'string' && b64.length > 32) {
        const clean = b64.includes(',') ? b64.split(',')[1] : b64;
        const bin = atob(clean);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return normalizeAudioBlob(new Blob([arr]), j.mime_type || '');
      }
      throw new Error(j?.error?.message || 'Speech API returned no audio');
    }
  }

  if (head === 'RIFF') return new Blob([bytes], { type: 'audio/wav' });
  if (head === 'OggS') return new Blob([bytes], { type: 'audio/ogg' });
  if (head === 'fLaC') return new Blob([bytes], { type: 'audio/flac' });
  if (head.startsWith('ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) {
    return new Blob([bytes], { type: 'audio/mpeg' });
  }
  if (String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp') {
    return new Blob([bytes], { type: 'audio/mp4' });
  }
  if (bytes[0] === 0x1a && bytes[1] === 0x45) return new Blob([bytes], { type: 'audio/webm' });

  const m = ct.match(/rate=(\d+)/);
  return wrapPcm16ToWavBlob(bytes, m ? Number(m[1]) : 24000);
}

export function sanitizeApiKey(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let k = raw.trim().replace(/^["']+|["']+$/g, '').trim();
  if (k.toLowerCase().startsWith('bearer ')) {
    k = k.slice(7).trim();
  }
  return k;
}

function checkModelIsFreeClient(m) {
  if (!m) return false;
  const id = String(m.id || '').toLowerCase();
  if (id === 'openrouter/free' || id.endsWith(':free')) return true;
  const p = m.pricing;
  if (!p) return false;
  const vals = [p.prompt, p.completion, p.request, p.audio, p.image]
    .filter((v) => v !== undefined && v !== null && v !== '')
    .map((v) => Number(v));
  if (vals.length === 0) return false;
  return vals.every((n) => !Number.isNaN(n) && n === 0);
}

// Free and fluent in Bangla, so it is listed first and picked by default
const RECOMMENDED_VOICE_MODEL = 'fish-audio/s3-pro:free';

async function fetchOpenRouterModelsDirectBrowser(cleanKey) {
  const headers = {
    Authorization: `Bearer ${cleanKey}`,
  };

  const keyCheck = await fetch('https://openrouter.ai/api/v1/key', { headers });
  if (keyCheck.status === 401 || keyCheck.status === 403) {
    throw new Error('OpenRouter এই key মানেনি। sk-or-v1- দিয়ে শুরু পুরো key-টা পেস্ট করুন।');
  }
  const keyInfo = keyCheck.ok ? await keyCheck.json().catch(() => ({})) : {};

  const [speechCatRes, speechRes, audioRes, generalRes] = await Promise.all([
    fetch('https://openrouter.ai/api/v1/audio/speech/models', { headers }).catch(() => null),
    fetch('https://openrouter.ai/api/v1/models?output_modalities=speech', { headers }).catch(
      () => null
    ),
    fetch('https://openrouter.ai/api/v1/models?output_modalities=audio', { headers }).catch(
      () => null
    ),
    fetch('https://openrouter.ai/api/v1/models', { headers }).catch(() => null),
  ]);

  const speechCatJson = speechCatRes?.ok ? await speechCatRes.json().catch(() => ({})) : {};
  const speechCatList = Array.isArray(speechCatJson)
    ? speechCatJson
    : speechCatJson.data || speechCatJson.models || [];
  const speechList = speechRes?.ok ? (await speechRes.json()).data || [] : [];
  const audioList = audioRes?.ok ? (await audioRes.json()).data || [] : [];
  const generalList = generalRes?.ok ? (await generalRes.json()).data || [] : [];

  const modelMap = new Map();
  const upsert = (m, explicitCap) => {
    if (!m || !m.id) return;
    const lowerId = String(m.id).toLowerCase();
    // Exclude STT-only transcription models
    if (lowerId.includes('transcribe') || lowerId.includes('whisper') || lowerId.includes('scribe')) {
      return;
    }

    const outMods = (m.architecture?.output_modalities || []).map((x) =>
      String(x).toLowerCase()
    );
    let voiceCapability = explicitCap || null;
    if (!voiceCapability) {
      if (outMods.includes('speech')) voiceCapability = 'speech';
      else if (outMods.includes('audio')) voiceCapability = 'audio';
      else voiceCapability = 'prompt-tts';
    }
    const isFree = checkModelIsFreeClient(m);
    if (voiceCapability === 'prompt-tts' && !isFree) return;

    const voiceList = m.supported_voices || m.voices;
    const supportedVoices = Array.isArray(voiceList)
      ? voiceList.map((v) =>
          typeof v === 'string'
            ? { id: v, label: v }
            : { id: v.id || v.voice_id || v.name, label: v.name || v.id }
        )
      : [];

    const existing = modelMap.get(m.id);
    if (existing) {
      if (
        existing.voiceCapability === 'prompt-tts' &&
        (voiceCapability === 'speech' || voiceCapability === 'audio')
      ) {
        existing.voiceCapability = voiceCapability;
      }
      if (supportedVoices.length > 0 && (!existing.voices || existing.voices.length === 0)) {
        existing.voices = supportedVoices;
      }
      return;
    }

    let tier = 4;
    if (isFree && (voiceCapability === 'speech' || voiceCapability === 'audio')) tier = 1;
    else if (isFree) tier = 2;
    else if (voiceCapability === 'speech') tier = 3;
    else tier = 4;

    modelMap.set(m.id, {
      id: m.id,
      name: m.id === RECOMMENDED_VOICE_MODEL ? `${m.name || m.id} — বাংলার জন্য ভালো` : m.name || m.id,
      isFree,
      voiceCapability,
      voices: supportedVoices,
      tier,
    });
  };

  speechCatList.forEach((m) => upsert(m, 'speech'));
  speechList.forEach((m) => upsert(m, 'speech'));
  audioList.forEach((m) => upsert(m, 'audio'));
  generalList.forEach((m) => upsert(m, null));

  const sortedModels = Array.from(modelMap.values()).sort((a, b) => {
    if (a.id === RECOMMENDED_VOICE_MODEL) return -1;
    if (b.id === RECOMMENDED_VOICE_MODEL) return 1;
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (a.id === 'openrouter/free') return -1;
    if (b.id === 'openrouter/free') return 1;
    return a.name.localeCompare(b.name);
  });

  return {
    ok: true,
    keyLabel: keyInfo?.data?.label || 'Connected',
    isFreeTier: Boolean(keyInfo?.data?.is_free_tier),
    totalCount: sortedModels.length,
    freeCount: sortedModels.filter((m) => m.isFree).length,
    voiceNativeCount: sortedModels.filter(
      (m) => m.voiceCapability === 'speech' || m.voiceCapability === 'audio'
    ).length,
    models: sortedModels,
  };
}

/** The studio catalog. Kept on the device; its address changes only when the content does. */
export async function fetchCatalog() {
  const [cached, localCustomChars] = await Promise.all([
    getCachedCatalogLocal(),
    listLocalCustomCharacters(getActiveLocalOwnerId()).catch(() => []),
  ]);
  if (cached?.url === CATALOG_URL && !import.meta.env.DEV) {
    return { ...cached.data, customCharacters: localCustomChars };
  }

  const load = async (url) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load catalog');
    const data = await res.json();
    if (!Array.isArray(data?.scenes)) throw new Error('Failed to load catalog');
    return data;
  };
  try {
    const data = await load(CATALOG_URL);
    await setCachedCatalogLocal({ url: CATALOG_URL, data });
    return { ...data, customCharacters: localCustomChars };
  } catch {
    // For instance while a new version is being published
    const data = cached?.data || (await load(`${API_BASE}/catalog`));
    return { ...data, customCharacters: localCustomChars };
  }
}

// 100% Phone / Browser Local IndexedDB Custom Characters (Zero Hostinger Load!)
export async function fetchCustomCharacters() {
  return listLocalCustomCharacters(getActiveLocalOwnerId());
}

export async function createCustomCharacter(payload) {
  return saveLocalCustomCharacter(payload, getActiveLocalOwnerId());
}

export async function deleteCustomCharacter(id) {
  return deleteLocalCustomCharacter(id);
}

// 100% Phone / Browser Local IndexedDB Projects (Zero Hostinger Load!)
export async function fetchProjects() {
  return listLocalProjects(getActiveLocalOwnerId());
}

export async function fetchProjectById(id) {
  return getLocalProjectById(id);
}

export async function createProject(payload) {
  return saveLocalProject(payload, getActiveLocalOwnerId());
}

export async function updateProject(id, payload) {
  return saveLocalProject({ ...payload, id }, getActiveLocalOwnerId());
}

export async function deleteProject(id) {
  return deleteLocalProject(id);
}

// 100% Phone / Browser Local IndexedDB Voice Blobs (Zero Hostinger Disk/Bandwidth!)
export async function uploadVoiceClip(payload) {
  return saveLocalVoiceClip(payload, getActiveLocalOwnerId());
}

// Bangla AI voice (Azure, through our server so the key stays private)
export async function fetchTtsConfig() {
  const res = await fetch(`${API_BASE}/tts/config`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Could not load AI voices');
  return res.json();
}

export async function generateAiVoice(payload) {
  const res = await fetch(`${API_BASE}/tts`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw Object.assign(new Error(data.error || 'ভয়েস তৈরি করা যায়নি। আবার চেষ্টা করুন।'), {
      // Only sent when waiting helps
      retryAfter: Number(res.headers.get('Retry-After')) || 0,
      fixedWait: true,
    });
  }
  const remaining = res.headers.get('X-Voice-Remaining');
  return {
    blob: new Blob([await res.arrayBuffer()], { type: 'audio/mpeg' }),
    remainingToday: remaining === null ? null : Number(remaining),
  };
}

export async function fetchApiDocs() {
  const res = await fetch(`${API_BASE}/docs`);
  if (!res.ok) throw new Error('Failed to load API docs');
  return res.json();
}

// ---------------------------------------------------------------------------
// Firebase Notifications & User Inbox API (Lightweight JSON Only)
// ---------------------------------------------------------------------------
export async function fetchPublicFirebaseConfig() {
  const res = await fetch(`${API_BASE}/notifications/firebase-config`);
  if (!res.ok) return { enabled: false };
  return res.json();
}

export async function registerUserFcmToken(token) {
  const res = await fetch(`${API_BASE}/notifications/register-token`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ token }),
  });
  return res.json().catch(() => ({}));
}

export async function fetchUserNotifications() {
  const res = await fetch(`${API_BASE}/notifications`, {
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => null);
  if (data?.blocked || data?.maintenance) return { denied: data };
  // Nothing known is not the same as no messages
  return res.ok ? data : null;
}

export async function markNotificationsRead() {
  const res = await fetch(`${API_BASE}/notifications/mark-read`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return res.json().catch(() => ({}));
}

// ---------------------------------------------------------------------------
// Super Admin Panel API (tusharmehmed1@gmail.com)
// ---------------------------------------------------------------------------
export async function fetchAdminOverview() {
  const res = await fetch(`${API_BASE}/admin/overview`, {
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to load Admin Dashboard');
  return data;
}

export async function adminUpdateUser(userId, patch) {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(patch),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to update user');
  return data;
}

export async function adminDeleteUser(userId) {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to delete user');
  return data;
}

export async function adminUpdateSiteSettings(payload) {
  const res = await fetch(`${API_BASE}/admin/settings`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to save site settings');
  return data;
}

async function seoRequest(path, method, payload) {
  const res = await fetch(`${API_BASE}/admin/seo${path}`, {
    method,
    headers: authHeaders(payload ? { 'Content-Type': 'application/json' } : {}),
    body: payload && JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'সেভ করা যায়নি। আবার চেষ্টা করুন।');
  return data;
}

export const adminSaveSeo = async (payload) => (await seoRequest('', 'PUT', payload)).seo;
export const adminSaveShareImage = (image) => seoRequest('/image', 'PUT', { image });
export const adminRemoveShareImage = () => seoRequest('/image', 'DELETE');

export async function fetchPopups() {
  const res = await fetch(`${API_BASE}/popups`);
  if (!res.ok) throw new Error('popups');
  return (await res.json()).popups || [];
}

async function popupRequest(path, method, body) {
  const res = await fetch(`${API_BASE}/admin/popups${path}`, {
    method,
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'সেভ করা যায়নি। আবার চেষ্টা করুন।');
  return data;
}
export const adminSavePopups = async (popups) => (await popupRequest('', 'PUT', { popups })).popups;
export const adminSavePopupImage = async (image) => (await popupRequest('/image', 'POST', { image })).image;

/** Everything about the Google Drive copies goes through one address. */
export async function driveCall(method, path = '', body) {
  const res = await fetch(`${API_BASE}/admin/drive${path}`, {
    method,
    headers: authHeaders(body ? { 'Content-Type': 'application/json' } : {}),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'কাজটা হয়নি। আবার চেষ্টা করুন।');
  return data;
}

export async function adminSaveAdsense(payload) {
  const res = await fetch(`${API_BASE}/admin/adsense`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'সেভ করা যায়নি। আবার চেষ্টা করুন।');
  return data.adsense;
}

export async function adminSaveAiVoiceKey(payload) {
  const res = await fetch(`${API_BASE}/admin/ai-voice`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to save the voice key');
  return data;
}

export async function adminRemoveAiVoiceKey() {
  const res = await fetch(`${API_BASE}/admin/ai-voice`, { method: 'DELETE', headers: authHeaders() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to remove the voice key');
  return data;
}

export async function adminSaveAndroidApp(payload) {
  const res = await fetch(`${API_BASE}/admin/android-app`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'সেভ করা যায়নি। আবার চেষ্টা করুন।');
  return data;
}

export async function adminSaveFirebaseConfig(payload) {
  const res = await fetch(`${API_BASE}/admin/firebase`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to save Firebase config');
  return data;
}

export async function adminSendNotification(payload) {
  const res = await fetch(`${API_BASE}/admin/notifications/send`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to send notification');
  return data;
}

export async function adminDeleteNotification(notifId) {
  const res = await fetch(`${API_BASE}/admin/notifications/${notifId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to delete notification');
  return data;
}

// Direct Browser-First OpenRouter Discovery & TTS (Zero Hostinger CPU/Bandwidth!)
export async function fetchOpenRouterModels(rawApiKey) {
  const apiKey = sanitizeApiKey(rawApiKey);
  if (!apiKey) {
    throw new Error('OpenRouter API key দিন (sk-or-v1-...)');
  }
  return await fetchOpenRouterModelsDirectBrowser(apiKey);
}

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** The sound in an answer that came as a stream of events, as raw 16 bit samples. */
function pcmFromStream(text) {
  const parts = [];
  for (const row of text.split('\n')) {
    if (!row.startsWith('data:') || row.includes('[DONE]')) continue;
    let choice;
    try {
      choice = JSON.parse(row.slice(5)).choices?.[0];
    } catch {
      continue;
    }
    const b64 = choice?.delta?.audio?.data || choice?.message?.audio?.data;
    if (b64) parts.push(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  }
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  parts.forEach((p) => {
    all.set(p, at);
    at += p.length;
  });
  return all;
}

export async function generateOpenRouterTTS(payload) {
  const apiKey = sanitizeApiKey(payload?.apiKey);
  if (!apiKey) throw new Error('OpenRouter API key দিন');

  // Execute directly from User's Browser -> OpenRouter (Zero Hostinger Traffic!)
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (payload.voiceCapability === 'speech') {
    const inputText = (payload.text || payload.prompt || 'Hello!').trim();
    const isOpenAiModel = String(payload.modelId || '').toLowerCase().startsWith('openai/');
    const reqVoice = (payload.voice || '').trim();

    // Only pass OpenAI voice IDs ('echo', 'alloy', etc.) to OpenAI models!
    // Fish Audio & other providers use built-in default voice when 'voice' is omitted.
    const includeVoice =
      reqVoice &&
      reqVoice !== 'auto' &&
      (isOpenAiModel || !OPENAI_PRESET_VOICES.has(reqVoice.toLowerCase()));

    const speechPayload = {
      model: payload.modelId,
      input: inputText,
      response_format: 'mp3',
      ...(includeVoice ? { voice: reqVoice } : {}),
    };

    const callSp = (body) =>
      fetch('https://openrouter.ai/api/v1/audio/speech', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

    let sp = await callSp(speechPayload);
    if (!sp.ok && sp.status === 400 && speechPayload.voice) {
      const { voice: _v, ...noVoice } = speechPayload;
      sp = await callSp(noVoice);
    }
    if (!sp.ok && sp.status === 400) {
      sp = await callSp({ model: payload.modelId, input: inputText });
    }

    if (!sp.ok) {
      if (sp.status === 429) {
        throw new Error('ফ্রি ভয়েসের সীমা শেষ বা সার্ভিস ব্যস্ত। একটু পরে চেষ্টা করুন, দিনের সীমা শেষ হলে আগামীকাল।');
      }
      if (sp.status === 402) {
        throw new Error('OpenRouter-এ ক্রেডিট নেই। FREE লেখা মডেল বাছাই করুন।');
      }
      const txt = await sp.text();
      throw new Error(`OpenRouter Speech Error (${sp.status}): ${txt.slice(0, 160)}`);
    }

    const rawBlob = await sp.blob();
    const blob = await normalizeAudioBlob(rawBlob, sp.headers.get('content-type') || '');
    const base64 = await blobToDataUrl(blob);

    return {
      ok: true,
      mode: 'openrouter-audio',
      modelId: payload.modelId,
      dialogue: inputText,
      mimeType: blob.type || 'audio/mpeg',
      audioUrl: base64,
      audioBase64: base64,
    };
  }

  // Models that talk: they answer with sound in small pieces
  const line = (payload.text || payload.prompt || '').trim();
  if (payload.voiceCapability === 'audio' && line) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: payload.modelId,
        modalities: ['text', 'audio'],
        audio: { voice: payload.voice && payload.voice !== 'auto' ? payload.voice : 'alloy', format: 'pcm16' },
        stream: true,
        messages: [
          { role: 'system', content: 'Read the exact line provided by the user aloud naturally and expressively as the character. Do not add extra commentary.' },
          { role: 'user', content: line },
        ],
      }),
    });
    if (!res.ok) {
      if (res.status === 402) throw new Error('OpenRouter-এ ক্রেডিট নেই। FREE লেখা মডেল বাছাই করুন।');
      if (res.status === 429) throw new Error('মডেলটা এখন ব্যস্ত। একটু পরে আবার চেষ্টা করুন।');
      throw new Error(`OpenRouter Error (${res.status}): ${(await res.text()).slice(0, 140)}`);
    }
    const pcm = pcmFromStream(await res.text());
    if (pcm.length === 0) throw new Error('মডেলটা কোনো শব্দ দেয়নি। অন্য ভয়েস মডেল বাছুন।');
    const sound = await blobToDataUrl(wrapPcm16ToWavBlob(pcm));
    return { ok: true, mode: 'openrouter-audio', modelId: payload.modelId, dialogue: line, mimeType: 'audio/wav', audioUrl: sound, audioBase64: sound };
  }

  // Free Prompt-to-Dialogue LLM direct browser fallback
  const langLabel =
    payload.language === 'bn'
      ? 'natural spoken Bengali (বাংলা script)'
      : payload.language === 'en'
      ? 'natural spoken English'
      : 'natural spoken Banglish';
  const topic = payload.prompt || payload.text || 'a friendly greeting';
  const chatResp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: payload.modelId || 'openrouter/free',
      messages: [
        {
          role: 'system',
          content: `Write ONLY 1-2 short spoken sentences of cartoon character dialogue in ${langLabel}. No quotes or stage directions.`,
        },
        {
          role: 'user',
          content: `Character: ${payload.actorName}. Scene: ${payload.sceneName}. Topic: ${topic}`,
        },
      ],
      max_tokens: 150,
    }),
  });
  if (!chatResp.ok) {
    const txt = await chatResp.text();
    throw new Error(`OpenRouter Error (${chatResp.status}): ${txt.slice(0, 140)}`);
  }
  const chatJson = await chatResp.json();
  const written = chatJson?.choices?.[0]?.message?.content?.trim() || topic;
  return {
    ok: true,
    mode: 'openrouter-script-tts',
    modelId: payload.modelId,
    dialogue: written.replace(/^["']|["']$/g, ''),
  };
}
