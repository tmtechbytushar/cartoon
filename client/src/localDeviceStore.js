// Phone & Browser Local IndexedDB Storage Engine
// Keeps User Projects, Custom Character PNGs, Voice Audio Blobs & Static Catalog
// 100% inside the user's Device Storage so Hostinger CPU, RAM & Disk stay near 0%!

const DB_NAME = 'toongram_device_storage_v1';
const DB_VERSION = 1;

let connection = null;
/** One open connection: a change made right before the page closes can then still be written. */
function openDeviceDb() {
  connection ||= connect().catch((err) => {
    connection = null;
    throw err;
  });
  return connection;
}

function connect() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('projects')) {
        const ps = db.createObjectStore('projects', { keyPath: 'id' });
        ps.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (!db.objectStoreNames.contains('customCharacters')) {
        const cs = db.createObjectStore('customCharacters', { keyPath: 'id' });
        cs.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (!db.objectStoreNames.contains('voices')) {
        const vs = db.createObjectStore('voices', { keyPath: 'id' });
        vs.createIndex('ownerId', 'ownerId', { unique: false });
      }
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const forget = () => {
        connection = null;
      };
      db.onclose = forget;
      db.onversionchange = () => {
        db.close();
        forget();
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

async function withStore(storeName, mode, fn) {
  const db = await openDeviceDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    try {
      result = fn(store, tx);
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve(result?._val !== undefined ? result._val : result);
    tx.onerror = () => reject(tx.error);
    // For instance when the device is full
    tx.onabort = () => reject(tx.error || new Error('Storage is full'));
  });
}

function reqToPromise(idbReq) {
  return new Promise((resolve, reject) => {
    idbReq.onsuccess = () => resolve(idbReq.result);
    idbReq.onerror = () => reject(idbReq.error);
  });
}

// ---------------------------------------------------------------------------
// 1. Static Catalog Local Device Cache (Scenes, Characters, Actions, Templates)
// ---------------------------------------------------------------------------
const CATALOG_CACHE_KEY = 'catalog_v5';

export async function getCachedCatalogLocal() {
  try {
    const db = await openDeviceDb();
    const tx = db.transaction('kv', 'readonly');
    const row = await reqToPromise(tx.objectStore('kv').get(CATALOG_CACHE_KEY));
    return row?.value || null;
  } catch {
    return null;
  }
}

export async function setCachedCatalogLocal(catalogData) {
  try {
    const db = await openDeviceDb();
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({
      key: CATALOG_CACHE_KEY,
      value: catalogData,
      updatedAt: Date.now(),
    });
  } catch {}
}

// ---------------------------------------------------------------------------
// 2. Local Device Projects CRUD (Zero Hostinger Disk Usage!)
// ---------------------------------------------------------------------------
export const newProjectId = () =>
  `local-proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** What the list of saved stories shows of a story. */
export const summarizeProject = (p) => ({
  id: p.id,
  title: p.title,
  description: p.description || '',
  sceneId: p.sceneId,
  timeOfDay: p.timeOfDay || 'day',
  duration: p.duration || 12,
  characterCount: Array.isArray(p.actors) ? p.actors.length : 0,
  storageLocation: 'device',
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

export async function listLocalProjects(ownerId = 'local') {
  const db = await openDeviceDb();
  const tx = db.transaction('projects', 'readonly');
  const all = await reqToPromise(tx.objectStore('projects').getAll());
  return (all || [])
    .filter((p) => !ownerId || p.ownerId === ownerId)
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .map(summarizeProject);
}

export async function getLocalProjectById(id) {
  const db = await openDeviceDb();
  const tx = db.transaction('projects', 'readonly');
  const proj = await reqToPromise(tx.objectStore('projects').get(id));
  if (!proj) throw new Error('গল্পটা এই ডিভাইসে নেই');
  return proj;
}

let askedToKeep = false;
/** Ask the browser not to clear saved work when the device runs low on space. */
function keepOnDevice() {
  if (askedToKeep) return;
  askedToKeep = true;
  navigator.storage?.persist?.().catch(() => {});
}

export async function saveLocalProject(payload, ownerId = 'local') {
  keepOnDevice();
  const now = new Date().toISOString();
  const id =
    payload?.id && !payload.isTemplate
      ? payload.id
      : newProjectId();

  const record = {
    ...payload,
    id,
    ownerId,
    isTemplate: false,
    storageLocation: 'device',
    createdAt: payload?.createdAt || now,
    updatedAt: now,
  };

  await withStore('projects', 'readwrite', (store) => {
    store.put(record);
  });
  return record;
}

export async function deleteLocalProject(id) {
  await withStore('projects', 'readwrite', (store) => {
    store.delete(id);
  });
  return { ok: true, deletedId: id };
}

// ---------------------------------------------------------------------------
// 3. Local Device Imported Custom Characters CRUD (PNG/SVG stored in IndexedDB!)
// ---------------------------------------------------------------------------
export async function listLocalCustomCharacters(ownerId = 'local') {
  const db = await openDeviceDb();
  const tx = db.transaction('customCharacters', 'readonly');
  const all = await reqToPromise(tx.objectStore('customCharacters').getAll());
  return (all || [])
    .filter((c) => !ownerId || c.ownerId === ownerId)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function saveLocalCustomCharacter(payload, ownerId = 'local') {
  const cleanName = String(payload?.name || '').trim();
  if (!cleanName) throw new Error('চরিত্রের নাম দিন');
  const imageDataUrl = payload?.imageDataUrl || payload?.imageUrl;
  if (!imageDataUrl) throw new Error('চরিত্রের ছবি দিন');

  const normGender = payload?.gender === 'female' ? 'female' : 'male';
  const id = `local-char-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const record = {
    id,
    ownerId,
    isCustom: true,
    storageLocation: 'device',
    importType: payload?.importType === 'head-rig' ? 'head-rig' : 'full-sprite',
    name: cleanName.slice(0, 40),
    role: String(payload?.role || 'নিজের চরিত্র').trim().slice(0, 48),
    gender: normGender,
    outfitStyle: payload?.outfitStyle || (normGender === 'female' ? 'kameez' : 'casual'),
    imageUrl: imageDataUrl,
    talkImageUrl: payload?.talkImageDataUrl || payload?.talkImageUrl || null,
    mouthOverlay: {
      enabled: payload?.mouthOverlay?.enabled !== false,
      x: Number(payload?.mouthOverlay?.x) || 0,
      y: Number.isFinite(Number(payload?.mouthOverlay?.y)) ? Number(payload.mouthOverlay.y) : -18,
      scale: Math.min(2.2, Math.max(0.4, Number(payload?.mouthOverlay?.scale) || 1.0)),
    },
    spriteHeight: Math.min(220, Math.max(90, Number(payload?.spriteHeight) || 148)),
    headScale: Math.min(1.8, Math.max(0.6, Number(payload?.headScale) || 1.0)),
    defaultScale: Math.min(1.5, Math.max(0.6, Number(payload?.defaultScale) || 1.0)),
    defaultColors: payload?.defaultColors || {
      skin: '#e0a370',
      hair: '#1c1917',
      top: normGender === 'female' ? '#ec4899' : '#0284c7',
      bottom: normGender === 'female' ? '#7c3aed' : '#1e293b',
      accent: '#facc15',
    },
    voicePreset: {
      pitchRate: normGender === 'female' ? 1.12 : 0.98,
    },
    createdAt: new Date().toISOString(),
  };

  await withStore('customCharacters', 'readwrite', (store) => {
    store.put(record);
  });
  return record;
}

export async function deleteLocalCustomCharacter(id) {
  await withStore('customCharacters', 'readwrite', (store) => {
    store.delete(id);
  });
  return { ok: true, deletedId: id };
}

// ---------------------------------------------------------------------------
// 4. Local Device Voice Clips (Mic / Upload / TTS stored in Phone Storage!)
// ---------------------------------------------------------------------------
export async function saveLocalVoiceClip(payload, ownerId = 'local') {
  const id = `local-voice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    ownerId,
    storageLocation: 'device',
    audioUrl: payload.audioBase64, // Data URL playable offline & exportable in .webm!
    audioBase64: payload.audioBase64,
    mimeType: payload.mimeType || 'audio/webm',
    duration: Number(payload.duration) || 3,
    pitchRate: Number(payload.pitchRate) || 1.0,
    transcript: payload.transcript || '',
    actorName: payload.actorName || '',
    lipSyncEnvelope: payload.lipSyncEnvelope || [],
    createdAt: new Date().toISOString(),
  };

  await withStore('voices', 'readwrite', (store) => {
    store.put(record);
  });
  return record;
}

// ---------------------------------------------------------------------------
// 5. Device Browser Storage Estimate Helper
// ---------------------------------------------------------------------------
export async function getDeviceStorageStats() {
  try {
    if (navigator?.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usedMB: Number(((est.usage || 0) / (1024 * 1024)).toFixed(2)),
        quotaMB: Math.round((est.quota || 0) / (1024 * 1024)),
      };
    }
  } catch {}
  return { usedMB: 0, quotaMB: 0 };
}
