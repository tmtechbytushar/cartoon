// Azure AI Speech: natural Bangla voices.
// The key stays on the server. Usage is capped per user and per month so one
// account cannot use up the site's allowance.

const fs = require('fs');

const VOICES = [
  { id: 'bn-BD-NabanitaNeural', label: 'নবনীতা — বাংলাদেশি নারী', gender: 'female', lang: 'bn-BD' },
  { id: 'bn-BD-PradeepNeural', label: 'প্রদীপ — বাংলাদেশি পুরুষ', gender: 'male', lang: 'bn-BD' },
  { id: 'bn-IN-TanishaaNeural', label: 'তানিশা — কলকাতার নারী', gender: 'female', lang: 'bn-IN' },
  { id: 'bn-IN-BashkarNeural', label: 'ভাস্কর — কলকাতার পুরুষ', gender: 'male', lang: 'bn-IN' },
  { id: 'en-US-AvaMultilingualNeural', label: 'Ava — English female', gender: 'female', lang: 'en-US' },
  { id: 'en-US-AndrewMultilingualNeural', label: 'Andrew — English male', gender: 'male', lang: 'en-US' },
];

const MAX_CHARS = 500;
const TIMEOUT_MS = 20000;
const OUTPUT_FORMAT = 'audio-24khz-96kbitrate-mono-mp3';

class TtsError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const cleanRegion = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, '');

/** Key saved from the admin panel, kept in its own private file. */
function loadSaved(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function saveKey(file, { key, region }) {
  fs.writeFileSync(file, JSON.stringify({ key, region }), { encoding: 'utf8', mode: 0o600 });
}

/** The key saved in the admin panel wins; the environment is the fallback. */
function readConfig(env = process.env, saved = null) {
  const useSaved = Boolean(saved?.key);
  const key = String((useSaved ? saved.key : env.AZURE_SPEECH_KEY) || '').trim();
  const region = cleanRegion(useSaved ? saved.region : env.AZURE_SPEECH_REGION);
  return {
    key,
    region,
    source: useSaved ? 'admin' : 'env',
    // The region becomes part of the host name, so accept plain region names only
    enabled: Boolean(key) && /^[a-z0-9]+$/.test(region),
    dailyChars: Number(env.TTS_DAILY_CHARS_PER_USER) || 5000,
    monthlyChars: Number(env.TTS_MONTHLY_CHARS) || 480000,
  };
}

/** A user's own key, sent with the request. Returns null when none was sent. */
function readOwnConfig(body) {
  if (!body?.azureKey) return null;
  const key = typeof body.azureKey === 'string' ? body.azureKey.trim() : '';
  const config = readConfig({}, { key, region: body.azureRegion });
  if (!config.enabled || key.length > 200 || /[^\x21-\x7e]/.test(key)) {
    throw new TtsError(400, 'সঠিক key আর region দিন (যেমন centralindia)।');
  }
  return config;
}

function escapeXml(value) {
  return String(value)
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toPercent(value, min, max) {
  const n = Number(value);
  const clamped = Math.min(max, Math.max(min, Number.isFinite(n) && n > 0 ? n : 1));
  const pct = Math.round((clamped - 1) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

/** Checks the request and returns the SSML plus the characters Azure will count. */
function buildRequest({ text, voice, rate, pitch } = {}) {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) throw new TtsError(400, 'আগে সংলাপ লিখুন।');
  if ([...clean].length > MAX_CHARS) {
    throw new TtsError(400, `একবারে সর্বোচ্চ ${MAX_CHARS} অক্ষর। সংলাপটা ভাগ করে নিন।`);
  }
  const meta = VOICES.find((v) => v.id === voice);
  if (!meta) throw new TtsError(400, 'ভয়েসটি পাওয়া যায়নি।');
  const body = `<prosody rate="${toPercent(rate, 0.5, 2)}" pitch="${toPercent(pitch, 0.5, 1.5)}">${escapeXml(clean)}</prosody>`;
  return {
    ssml: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${meta.lang}"><voice name="${meta.id}">${body}</voice></speak>`,
    chars: [...body].length,
  };
}

function currentUsage(db, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const month = day.slice(0, 7);
  const usage = db.ttsUsage && typeof db.ttsUsage === 'object' ? db.ttsUsage : {};
  if (usage.month !== month) {
    usage.month = month;
    usage.monthChars = 0;
  }
  if (usage.day !== day) {
    usage.day = day;
    usage.users = {};
  }
  db.ttsUsage = usage;
  return usage;
}

function remainingToday(db, userId, config, now) {
  const used = currentUsage(db, now).users[userId] || 0;
  return Math.max(0, config.dailyChars - used);
}

/** Books the characters before the call, so parallel requests cannot pass the limit. */
function reserve(db, userId, chars, config, now) {
  const usage = currentUsage(db, now);
  if ((usage.users[userId] || 0) + chars > config.dailyChars) {
    throw new TtsError(429, 'আজকের ভয়েসের সীমা শেষ। আগামীকাল আবার চেষ্টা করুন।');
  }
  if (usage.monthChars + chars > config.monthlyChars) {
    throw new TtsError(429, 'এই মাসের ভয়েসের সীমা শেষ। মাইক বা ফাইল ব্যবহার করুন।');
  }
  usage.users[userId] = (usage.users[userId] || 0) + chars;
  usage.monthChars += chars;
}

function refund(db, userId, chars, now) {
  const usage = currentUsage(db, now);
  usage.users[userId] = Math.max(0, (usage.users[userId] || 0) - chars);
  usage.monthChars = Math.max(0, usage.monthChars - chars);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function synthesize(ssml, config, { fetchImpl = fetch, retryDelayMs = 1200 } = {}) {
  const call = () =>
    fetchImpl(`https://${config.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': config.key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': OUTPUT_FORMAT,
        'User-Agent': 'ToonGram',
      },
      body: ssml,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res;
  try {
    res = await call();
    // Busy answers are usually short-lived, so try once more
    if ([429, 502, 503].includes(res.status)) {
      await wait(retryDelayMs);
      res = await call();
    }
  } catch {
    throw new TtsError(502, 'ভয়েস সার্ভিসে পৌঁছানো যাচ্ছে না। একটু পরে চেষ্টা করুন।');
  }
  if (!res.ok) {
    console.error(`Azure Speech answered ${res.status}`);
    if (res.status === 401 || res.status === 403) {
      throw new TtsError(503, 'ভয়েস সার্ভিসের key বা region ঠিক নেই। অ্যাডমিনকে জানান।');
    }
    if (res.status === 429) {
      throw new TtsError(429, 'ভয়েস সার্ভিস এখন ব্যস্ত। এক মিনিট পরে চেষ্টা করুন।');
    }
    throw new TtsError(502, 'ভয়েস তৈরি করা যায়নি। আবার চেষ্টা করুন।');
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length < 200) throw new TtsError(502, 'ভয়েস তৈরি হয়নি। সংলাপটা বাংলা হরফে লিখে দেখুন।');
  return audio;
}

module.exports = {
  VOICES,
  MAX_CHARS,
  TtsError,
  readConfig,
  readOwnConfig,
  loadSaved,
  saveKey,
  buildRequest,
  currentUsage,
  remainingToday,
  reserve,
  refund,
  synthesize,
};
