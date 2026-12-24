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

export async function fetchCurrentUser() {
  const token = getStoredAuthToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: authHeaders(),
  });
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

const EXTRA_SCENES_FALLBACK = [
  {
    id: 'paddy-field',
    name: 'Dhan Khet (Paddy Field)',
    nameBn: 'সবুজ ধানক্ষেত',
    category: 'Outdoor',
    groundY: 440,
    skyPalette: {
      day: ['#60a5fa', '#dcfce7'],
      sunset: ['#fb923c', '#fde047'],
      night: ['#0f172a', '#1e3a8a'],
    },
    accentColor: '#65a30d',
    description: 'Lush swaying golden-green paddy crops, rustic scarecrow, irrigation canal, and village horizon.',
  },
  {
    id: 'railway-station',
    name: 'Rail Station',
    nameBn: 'রেল স্টেশন',
    category: 'Urban',
    groundY: 436,
    skyPalette: {
      day: ['#7dd3fc', '#e2e8f0'],
      sunset: ['#f43f5e', '#fdba74'],
      night: ['#0f172a', '#1e293b'],
    },
    accentColor: '#eab308',
    description: 'Suburban railway platform with yellow station signboard, iron shed, benches, signal, and rail tracks.',
  },
  {
    id: 'hospital',
    name: 'Hospital / Clinic Cabin',
    nameBn: 'হাসপাতাল ও ডাক্তার কেবিন',
    category: 'Indoor',
    groundY: 446,
    skyPalette: {
      day: ['#e0f2fe', '#f0fdf4'],
      sunset: ['#ffedd5', '#bae6fd'],
      night: ['#1e293b', '#334155'],
    },
    accentColor: '#06b6d4',
    description: 'Clean medical cabin with patient bed, IV stand, vital monitor, medicine cabinet, and red cross emblem.',
  },
  {
    id: 'office',
    name: 'Modern Office',
    nameBn: 'আধুনিক অফিস রুম',
    category: 'Indoor',
    groundY: 446,
    skyPalette: {
      day: ['#bae6fd', '#f8fafc'],
      sunset: ['#fda4af', '#fed7aa'],
      night: ['#0f172a', '#1e293b'],
    },
    accentColor: '#3b82f6',
    description: 'Corporate workspace with panoramic city glass wall, desks, monitors, presentation board, and plants.',
  },
  {
    id: 'restaurant',
    name: 'Restaurant / Cafe',
    nameBn: 'রেস্টুরেন্ট ও ক্যাফে',
    category: 'Social',
    groundY: 446,
    skyPalette: {
      day: ['#fef3c7', '#ffedd5'],
      sunset: ['#fed7aa', '#fca5a5'],
      night: ['#1e1b4b', '#312e81'],
    },
    accentColor: '#f97316',
    description: 'Warm cafe interior with hanging pendant lights, dining tables, menu board, and glass storefront.',
  },
  {
    id: 'rooftop',
    name: 'Shohure Chhad (Rooftop)',
    nameBn: 'শহরের ছাদ বাগান',
    category: 'Urban',
    groundY: 438,
    skyPalette: {
      day: ['#38bdf8', '#e0f2fe'],
      sunset: ['#ec4899', '#fb923c'],
      night: ['#090d16', '#1e1b4b'],
    },
    accentColor: '#a855f7',
    description: 'Open city rooftop with parapet wall, potted flower garden, fairy string lights, and skyline view.',
  },
  {
    id: 'mosque-eidgah',
    name: 'Masjid / Eidgah Maidan',
    nameBn: 'মসজিদ ও ঈদগাহ ময়দান',
    category: 'Social',
    groundY: 442,
    skyPalette: {
      day: ['#67e8f9', '#ecfeff'],
      sunset: ['#f59e0b', '#fef08a'],
      night: ['#022c22', '#064e3b'],
    },
    accentColor: '#10b981',
    description: 'Peaceful white & emerald mosque domes, tall minarets, arched courtyard wall, and open green maidan.',
  },
  {
    id: 'sea-beach',
    name: 'Sea Beach (Cox’s Bazar)',
    nameBn: 'সমুদ্র সৈকত',
    category: 'Nature',
    groundY: 446,
    skyPalette: {
      day: ['#0ea5e9', '#bae6fd'],
      sunset: ['#e11d48', '#fb923c'],
      night: ['#082f49', '#0f172a'],
    },
    accentColor: '#0284c7',
    description: 'Rolling ocean surf with white foam waves, golden sandy beach, colorful beach umbrella, and palm trees.',
  },
  {
    id: 'wedding-stage',
    name: 'Biyer Moncho (Wedding Stage)',
    nameBn: 'বিয়ের মঞ্চ ও উৎসব',
    category: 'Social',
    groundY: 446,
    skyPalette: {
      day: ['#fce7f3', '#fef3c7'],
      sunset: ['#ffe4e6', '#fde68a'],
      night: ['#3b0764', '#831843'],
    },
    accentColor: '#e11d48',
    description: 'Festive Bangladeshi wedding stage decorated with marigold garlands, golden arches, red carpet, and royal sofa.',
  },
  {
    id: 'haor-bridge',
    name: 'Basher Shako (Canal Bridge)',
    nameBn: 'খালের ওপর বাঁশের সাঁকো',
    category: 'Nature',
    groundY: 422,
    skyPalette: {
      day: ['#38bdf8', '#d9f99d'],
      sunset: ['#f43f5e', '#fde047'],
      night: ['#0f172a', '#1e3a8a'],
    },
    accentColor: '#14b8a6',
    description: 'Rustic bamboo footbridge spanning a blooming Shapla (water lily) canal with lush village banks.',
  },
];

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

export async function fetchCatalog() {
  const ownerId = getActiveLocalOwnerId();
  const localCustomChars = await listLocalCustomCharacters(ownerId).catch(() => []);
  const CATALOG_URL = `${API_BASE}/catalog?v=9`;

  // 1. Instant Zero-Latency Load from Browser/Phone IndexedDB Cache if up-to-date!
  const cached = await getCachedCatalogLocal();
  const isFreshSchema =
    cached &&
    Array.isArray(cached.scenes) &&
    cached.scenes.some((s) => s.id === 'library') &&
    Array.isArray(cached.templates) &&
    cached.templates.some((t) => t.storyVersion === 3) &&
    (cached.props || []).some((p) => p.group);

  if (isFreshSchema) {
    // Silent background refresh without blocking UI
    fetch(CATALOG_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh) => {
        if (fresh?.scenes) setCachedCatalogLocal(fresh);
      })
      .catch(() => {});

    return {
      ...cached,
      customCharacters: localCustomChars,
    };
  }

  const res = await fetch(CATALOG_URL, { cache: 'no-cache' });
  if (!res.ok) {
    if (cached) return { ...cached, customCharacters: localCustomChars };
    throw new Error('Failed to load catalog from Web API');
  }
  const data = await res.json();

  const existingIds = new Set((data.scenes || []).map((s) => s.id));
  const mergedScenes = [...(data.scenes || [])];
  EXTRA_SCENES_FALLBACK.forEach((sc) => {
    if (!existingIds.has(sc.id)) mergedScenes.push(sc);
  });

  const normalized = {
    ...data,
    scenes: mergedScenes,
  };
  await setCachedCatalogLocal(normalized);

  return {
    ...normalized,
    customCharacters: localCustomChars,
  };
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
    throw new Error(data.error || 'ভয়েস তৈরি করা যায়নি। আবার চেষ্টা করুন।');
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
  if (!res.ok) return { notifications: [], unreadCount: 0 };
  return res.json();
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
    const base64 = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });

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
  const line = chatJson?.choices?.[0]?.message?.content?.trim() || topic;
  return {
    ok: true,
    mode: 'openrouter-script-tts',
    modelId: payload.modelId,
    dialogue: line.replace(/^["']|["']$/g, ''),
  };
}
