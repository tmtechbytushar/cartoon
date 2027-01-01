const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Built-in zero-dependency .env loader for production & local setup
(function loadDotEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
})();

const {
  SCENES,
  CHARACTERS,
  ACTIONS,
  EXPRESSIONS,
  PROPS_CATALOG,
  DEFAULT_TEMPLATES,
} = require('./seedData');
const azureTts = require('./azureTts');
const { POPUP_IMAGE_PATTERN, readPopups, validatePopups, popupsNow, readPopupImage } = require('./popups');
const { readAdsense, adsenseForAdmin, validateAdsense, studioAd } = require('./adsense');
const { createPublicPages, EDITABLE_PAGES } = require('./publicPages');
const { HOME, SHARE_IMAGE_PATTERN, readSeo, validateSeo, readShareImage, homePage, seoForAdmin } = require('./seo');
const { createJsonStore } = require('./jsonStore');
const androidApp = require('./androidApp');
const visits = require('./visits');
const windowsLogin = require('./windowsLogin');
const { createDriveBackup, missingUsers, DriveError } = require('./driveBackup');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const PORT = process.env.PORT || 4000;
const PUBLIC_URL = (process.env.PUBLIC_URL || 'https://cartoon.mehmedit.com').replace(/\/+$/, '');
const PUBLIC_DOMAIN = process.env.PUBLIC_DOMAIN || 'cartoon.mehmedit.com';

// Primary Super Admin Email (Auto-opens Admin Panel on Google Sign-In)
const PRIMARY_ADMIN_EMAIL = 'tusharmehmed1@gmail.com';
const EXTRA_ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);

function isAdminEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;
  return clean === PRIMARY_ADMIN_EMAIL || EXTRA_ADMIN_EMAILS.has(clean);
}

// Persistent storage root. Hostinger deploys each release into a fresh
// hbuilds/versions/<id> folder, so data kept next to the code would be lost on
// every deploy. Use APP_DATA_DIR if set, else <domain>/app-data on Hostinger,
// else the server folder (local development).
function resolveStorageRoot() {
  if (process.env.APP_DATA_DIR && process.env.APP_DATA_DIR.trim()) {
    return path.resolve(process.env.APP_DATA_DIR.trim());
  }
  const match = __dirname.replace(/\\/g, '/').match(/^(.*)\/hbuilds\/versions\//);
  return match ? path.join(match[1], 'app-data') : __dirname;
}
const STORAGE_ROOT = resolveStorageRoot();
const UPLOADS_ROOT = path.join(STORAGE_ROOT, 'uploads');
const DATA_DIR = path.join(STORAGE_ROOT, 'data');
const UPLOADS_DIR = path.join(UPLOADS_ROOT, 'audio');
const CHAR_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'characters');
const SITE_IMAGES_DIR = path.join(STORAGE_ROOT, 'site-images');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const store = createJsonStore(DB_PATH);
const SECRET_PATH = path.join(DATA_DIR, 'jwt.secret');
const AZURE_KEY_PATH = path.join(DATA_DIR, 'azure-speech.json');

// Storage abuse protection: per-user quota, global cap, size limits, rate limits.
const MB = 1024 * 1024;
const USER_QUOTA_BYTES = (Number(process.env.UPLOAD_QUOTA_MB) || 50) * MB;
const TOTAL_UPLOAD_CAP_BYTES = (Number(process.env.UPLOAD_TOTAL_CAP_MB) || 1024) * MB;
const MAX_VOICE_BYTES = 10 * MB;
const MAX_PROJECT_BYTES = 5 * MB;
const MAX_PROJECTS_PER_USER = Number(process.env.MAX_PROJECTS_PER_USER) || 50;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(CHAR_UPLOADS_DIR, { recursive: true });
fs.mkdirSync(SITE_IMAGES_DIR, { recursive: true });

function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (fs.existsSync(SECRET_PATH)) {
    const saved = fs.readFileSync(SECRET_PATH, 'utf8').trim();
    if (saved.length >= 16) return saved;
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

const JWT_SECRET = getJwtSecret();

function loadDb() {
  // Throws when the data is damaged and cannot be restored: an error page is better than an empty site
  let db = store.read();
  if (!db) {
    db = {
      users: [],
      customCharacters: [],
      settings: {},
      projects: DEFAULT_TEMPLATES.slice(0, 2).map((tpl, idx) => ({
        ...JSON.parse(JSON.stringify(tpl)),
        id: `proj-demo-${idx + 1}`,
        isTemplate: false,
        title: `${tpl.title} (My Copy)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      voices: [],
    };
    store.write(db);
    return db;
  }
  if (!Array.isArray(db.users)) db.users = [];
  if (!Array.isArray(db.customCharacters)) db.customCharacters = [];
  if (!Array.isArray(db.projects)) db.projects = [];
  if (!Array.isArray(db.voices)) db.voices = [];
  if (!Array.isArray(db.notifications)) db.notifications = [];
  if (!db.settings || typeof db.settings !== 'object') db.settings = {};
  return db;
}

function saveDb(db) {
  store.write(db);
}

// --- Storage quota helpers ---------------------------------------------------
function getStorageUsage(db) {
  if (!db.storageUsage || typeof db.storageUsage !== 'object') db.storageUsage = {};
  return db.storageUsage;
}

function quotaError(db, userId, incomingBytes) {
  const usage = getStorageUsage(db);
  const used = Number(usage[userId]) || 0;
  if (used + incomingBytes > USER_QUOTA_BYTES) {
    return `Storage limit reached (${Math.round(USER_QUOTA_BYTES / MB)}MB per account). পুরনো ফাইল ডিলিট করে আবার চেষ্টা করুন।`;
  }
  const total = Object.values(usage).reduce((sum, v) => sum + (Number(v) || 0), 0);
  if (total + incomingBytes > TOTAL_UPLOAD_CAP_BYTES) {
    return 'Server storage is full right now. পরে আবার চেষ্টা করুন।';
  }
  return null;
}

function addStorageUsage(db, userId, deltaBytes) {
  const usage = getStorageUsage(db);
  usage[userId] = Math.max(0, (Number(usage[userId]) || 0) + deltaBytes);
}

function base64DecodedBytes(value) {
  if (!value || typeof value !== 'string') return 0;
  const b64 = value.includes(',') ? value.slice(value.indexOf(',') + 1) : value;
  return Math.floor((b64.length * 3) / 4);
}

// --- Simple in-memory rate limiter ------------------------------------------
/** With `failuresOnly` a request that went well is given back, so people who share an address do not lock each other out. */
function rateLimit({ windowMs, max, keyFn, message, failuresOnly = false }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key);
  }, windowMs).unref();
  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > (typeof max === 'function' ? max(req) : max)) {
      res.setHeader('Retry-After', Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({ error: message });
    }
    if (failuresOnly) {
      res.on('finish', () => {
        if (res.statusCode < 400) entry.count -= 1;
      });
    }
    next();
  };
}

const apiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  // Visitors behind one mobile network share an address; each of them asks three or four times
  max: (req) => (sessionOf(req) ? 300 : 900),
  // Behind the hosting proxy req.ip may be shared, so a signed-in user counts on their own.
  // Only a genuine session does: made-up tokens would otherwise each get a fresh allowance.
  keyFn: (req) => {
    const session = sessionOf(req);
    return session ? `user:${session.sub}` : `ip:${req.ip}`;
  },
  message: 'Too many requests. একটু পরে আবার চেষ্টা করুন।',
});

const uploadRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  keyFn: (req) => `user:${req.user?.id || req.ip}`,
  message: 'Upload limit: ১০ মিনিটে সর্বোচ্চ ২০টি। একটু পরে আবার চেষ্টা করুন।',
});

// Azure's free plan takes 20 requests a minute for the whole site
const ttsUserRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 8,
  keyFn: (req) => `tts:${req.user.id}`,
  message: 'এক মিনিটে সর্বোচ্চ ৮টি ভয়েস। একটু পরে আবার চেষ্টা করুন।',
});

// Someone's own Azure key has its own allowance there, and a story has many lines
const ttsOwnKeyRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 18,
  keyFn: (req) => `tts-own:${req.user.id}`,
  message: 'এক মিনিটে সর্বোচ্চ ১৮টি ভয়েস। একটু পরে আবার চেষ্টা করুন।',
});

const ttsSiteRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 18,
  keyFn: () => 'tts-site',
  message: 'এখন অনেকে ভয়েস বানাচ্ছেন। এক মিনিট পরে চেষ্টা করুন।',
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  failuresOnly: true,
  keyFn: (req) => `auth:${req.ip}`,
  message: 'Too many login attempts. একটু পরে আবার চেষ্টা করুন।',
});

function projectGuard(req, res, next) {
  const bodyBytes = Buffer.byteLength(JSON.stringify(req.body || {}), 'utf8');
  if (bodyBytes > MAX_PROJECT_BYTES) {
    return res.status(413).json({ error: `Project is too large (max ${MAX_PROJECT_BYTES / MB}MB).` });
  }
  const db = loadDb();
  const own = db.projects.filter((p) => p.ownerId === req.user.id);
  const isNew = req.method === 'POST' || !own.some((p) => p.id === req.params.id);
  if (isNew && own.length >= MAX_PROJECTS_PER_USER) {
    return res.status(403).json({ error: `Project limit reached (${MAX_PROJECTS_PER_USER}). পুরনো প্রজেক্ট ডিলিট করুন।` });
  }
  next();
}

function getConfiguredGoogleClientId() {
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim()) {
    return process.env.GOOGLE_CLIENT_ID.trim();
  }
  const db = loadDb();
  return (db.settings?.googleClientId || '').trim();
}

// HMAC-SHA256 Signed Session Token (JWT compatible)
function signSessionToken(user) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      iat: nowSec,
      exp: nowSec + 60 * 60 * 24 * 30, // 30 days
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function formatPublicUser(user) {
  if (!user) return null;
  const isSuper = isAdminEmail(user.email);
  const isAdmin = isSuper || user.role === 'admin';
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture,
    role: isAdmin ? 'admin' : 'user',
    isAdmin,
    isSuperAdmin: isSuper,
    plan: isAdmin ? 'vip' : user.plan || 'free',
    status: isSuper ? 'active' : user.status || 'active',
    blockReason: user.blockReason || '',
    permissions: {
      canExport: user.permissions?.canExport !== false,
      canImportChar: user.permissions?.canImportChar !== false,
      canAiVoice: user.permissions?.canAiVoice !== false,
    },
    fcmConnected: Boolean(user.fcmTokens?.length || user.appTokens?.length),
    lastReadNotifAt: user.lastReadNotifAt || '',
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

/** The signed session of a request, or null. Says nothing yet about whether the user still exists. */
function sessionOf(req) {
  const header = req.headers.authorization || '';
  const session = header.startsWith('Bearer ') ? verifySessionToken(header.slice(7).trim()) : null;
  return session?.sub ? session : null;
}

function extractUserFromReq(req) {
  const decoded = sessionOf(req);
  if (!decoded?.sub) return null;
  const db = loadDb();
  req.siteSettings = db.settings;
  req.loadedDb = db;
  return db.users.find((u) => u.id === decoded.sub) || null;
}

function optionalAuth(req, res, next) {
  req.user = extractUserFromReq(req);
  next();
}

function requireAuth(req, res, next) {
  const user = extractUserFromReq(req);
  if (!user) {
    return res.status(401).json({
      error: 'Authentication required. অনুগ্রহ করে Continue with Google দিয়ে লগইন করুন।',
    });
  }
  const isSuper = isAdminEmail(user.email);
  const isAdmin = isSuper || user.role === 'admin';
  if (!isSuper && user.status === 'blocked') {
    return res.status(403).json({
      blocked: true,
      error: user.blockReason || 'আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক স্থগিত করা হয়েছে।',
    });
  }
  const settings = req.siteSettings;
  if (!isAdmin && settings?.maintenanceMode) {
    return res.status(503).json({
      maintenance: true,
      error:
        settings.maintenanceMessage ||
        'সাইটে বর্তমানে রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।',
    });
  }
  if (visits.markSeen(user, req.headers['user-agent'])) saveDb(req.loadedDb);
  req.user = user;
  req.isAdmin = isAdmin;
  next();
}

function requireAdmin(req, res, next) {
  const user = extractUserFromReq(req);
  if (!user) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  if (!isAdminEmail(user.email) && user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access denied.' });
  }
  if (!isAdminEmail(user.email) && user.status === 'blocked') {
    return res.status(403).json({ blocked: true, error: 'আপনার অ্যাকাউন্টটি স্থগিত করা হয়েছে।' });
  }
  req.user = user;
  req.isAdmin = true;
  next();
}

// Allow Google OAuth Popup postMessage & production CORS for cartoon.mehmedit.com
const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://cartoon.mehmedit.com',
  'http://cartoon.mehmedit.com',
  PUBLIC_URL,
  'http://localhost:4000',
  'http://localhost:5173',
  'http://127.0.0.1:4000',
  'http://127.0.0.1:5173',
]);
if (process.env.ALLOWED_ORIGINS) {
  process.env.ALLOWED_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((o) => DEFAULT_ALLOWED_ORIGINS.add(o));
}

app.use((req, res, next) => {
  // Essential for Google Identity Services OAuth popup on HTTPS domains
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // No other site may show this one inside its own page
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  next();
});

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || DEFAULT_ALLOWED_ORIGINS.has(origin) || /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);
app.set('trust proxy', 1);
app.use('/api', apiRateLimit);
// Large bodies only from signed-in users on the routes that take files
const smallJson = express.json({ limit: '1mb' });
const largeJson = express.json({ limit: '25mb' });
const TAKES_FILES = /^\/api\/v1\/(voice\/upload|custom-characters|projects)(\/|$)/;
app.use((req, res, next) =>
  (TAKES_FILES.test(req.path) && sessionOf(req) ? largeJson : smallJson)(req, res, next)
);
app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    // Uploaded files are only ever pictures and sounds: nothing in them may run as a page
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    next();
  },
  express.static(UPLOADS_ROOT)
);

// ---------------------------------------------------------------------------
// Google OAuth 2.0 Authentication Endpoints
// ---------------------------------------------------------------------------
/** Someone at this computer itself. The host name alone proves nothing: anyone can send any name. */
function isLocalRequest(req) {
  const forwarded = Object.keys(req.headers).some((h) => h.startsWith('x-forwarded-') || h === 'forwarded' || h === 'x-real-ip');
  const host = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
  const from = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  return !forwarded && ['localhost', '127.0.0.1', '[::1]'].includes(host) && ['127.0.0.1', '::1'].includes(from) && STORAGE_ROOT === __dirname;
}

function sameSecret(given, expected) {
  const hash = (v) => crypto.createHash('sha256').update(String(v)).digest();
  return Boolean(expected) && crypto.timingSafeEqual(hash(given), hash(expected));
}

app.get('/api/v1/auth/config', (req, res) => {
  const googleClientId = getConfiguredGoogleClientId();
  const isLocalhost = isLocalRequest(req);
  res.json({
    ok: true,
    configured: Boolean(googleClientId),
    googleClientId: googleClientId || '',
    publicDomain: PUBLIC_DOMAIN,
    publicUrl: PUBLIC_URL,
    canConfigureFromUi: !googleClientId && isLocalhost,
  });
});

app.post('/api/v1/auth/setup-client-id', authRateLimit, (req, res) => {
  const existing = getConfiguredGoogleClientId();
  const isLocalhost = isLocalRequest(req);
  const allowedByAdminKey = sameSecret(String(req.body?.setupKey || '').trim(), process.env.ADMIN_SETUP_KEY);

  if (existing && !allowedByAdminKey) {
    return res.status(403).json({
      error: 'Google Client ID is already configured. Update GOOGLE_CLIENT_ID in .env on the server.',
    });
  }
  if (!isLocalhost && !allowedByAdminKey) {
    return res.status(403).json({
      error: 'On production (cartoon.mehmedit.com), set GOOGLE_CLIENT_ID in your server .env file.',
    });
  }

  const clientId = String(req.body?.googleClientId || '').trim();
  if (!clientId.endsWith('.apps.googleusercontent.com')) {
    return res.status(400).json({
      error: 'Invalid Google Client ID! এটি অবশ্যই .apps.googleusercontent.com দিয়ে শেষ হতে হবে।',
    });
  }

  const db = loadDb();
  db.settings.googleClientId = clientId;
  saveDb(db);
  res.json({ ok: true, googleClientId: clientId });
});

app.post('/api/v1/auth/google', authRateLimit, async (req, res) => {
  const googleClientId = getConfiguredGoogleClientId();
  if (!googleClientId) {
    return res.status(503).json({
      error: 'Server GOOGLE_CLIENT_ID is not configured yet.',
    });
  }

  const { credential, accessToken } = req.body || {};
  if (!credential && !accessToken) {
    return res.status(400).json({ error: 'Missing Google credential or accessToken' });
  }

  try {
    let googleSub = '';
    let email = '';
    let name = '';
    let picture = '';

    if (credential) {
      // Verify Google ID Token JWT directly with Google OAuth tokeninfo
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      const tokenData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || tokenData.error) {
        return res.status(401).json({
          error: 'Google token verification failed',
          details: tokenData.error_description || tokenData.error || 'Invalid ID token',
        });
      }
      if (tokenData.aud !== googleClientId) {
        return res.status(401).json({ error: 'Google token audience mismatch' });
      }
      const validIss =
        tokenData.iss === 'accounts.google.com' ||
        tokenData.iss === 'https://accounts.google.com';
      if (!validIss) {
        return res.status(401).json({ error: 'Invalid Google token issuer' });
      }
      if (String(tokenData.email_verified) !== 'true') {
        return res.status(401).json({ error: 'Google email is not verified' });
      }

      googleSub = tokenData.sub;
      email = tokenData.email;
      name = tokenData.name || email.split('@')[0];
      picture = tokenData.picture || '';
    } else if (accessToken) {
      // Verify OAuth2 access_token audience + fetch Google user profile
      const [tokenInfoRes, profileRes] = await Promise.all([
        fetch(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
        ),
        fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);

      const tokenInfo = await tokenInfoRes.json().catch(() => ({}));
      const profile = await profileRes.json().catch(() => ({}));

      if (!tokenInfoRes.ok || !profileRes.ok || !profile.sub) {
        return res.status(401).json({ error: 'Invalid Google OAuth access token' });
      }
      if (tokenInfo.aud !== googleClientId && tokenInfo.azp !== googleClientId) {
        return res.status(401).json({ error: 'Google access token client mismatch' });
      }
      if (!profile.email_verified) {
        return res.status(401).json({ error: 'Google email is not verified' });
      }

      googleSub = profile.sub;
      email = profile.email;
      name = profile.name || email.split('@')[0];
      picture = profile.picture || '';
    }

    const db = loadDb();
    const now = new Date().toISOString();
    let user = db.users.find(
      (u) =>
        u.googleSub === googleSub ||
        String(u.email || '').toLowerCase() === String(email || '').toLowerCase()
    );

    const isSuper = isAdminEmail(email);

    if (!user) {
      user = {
        id: `usr-${crypto.randomUUID().slice(0, 10)}`,
        googleSub,
        email,
        name,
        picture,
        role: isSuper ? 'admin' : 'user',
        plan: isSuper ? 'vip' : 'free',
        status: 'active',
        blockReason: '',
        permissions: {
          canExport: true,
          canImportChar: true,
          canAiVoice: true,
        },
        fcmTokens: [],
      };
      visits.markSeen(user, req.headers['user-agent']);
      user.createdAt = now;
      user.lastLoginAt = now;
      db.users.push(user);
    } else {
      user.googleSub = googleSub;
      user.name = name || user.name;
      user.picture = picture || user.picture;
      if (isSuper) {
        user.role = 'admin';
        user.status = 'active';
      }
      visits.markSeen(user, req.headers['user-agent']);
      user.lastLoginAt = now;
    }

    saveDb(db);

    if (!isSuper && user.status === 'blocked') {
      return res.status(403).json({
        blocked: true,
        error: user.blockReason || 'আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক স্থগিত করা হয়েছে।',
      });
    }

    if (!isSuper && user.role !== 'admin' && db.settings?.maintenanceMode) {
      return res.status(503).json({
        maintenance: true,
        error:
          db.settings.maintenanceMessage ||
          'সাইটে বর্তমানে রক্ষণাবেক্ষণের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      });
    }

    const sessionToken = signSessionToken(user);

    res.json({
      ok: true,
      token: sessionToken,
      user: formatPublicUser(user),
    });
  } catch (err) {
    console.error('Google sign-in failed:', err.message);
    res.status(500).json({ error: 'Google দিয়ে লগইন করা যায়নি। একটু পরে আবার চেষ্টা করুন।' });
  }
});

// Login of the Windows app through the browser, see windowsLogin.js
app.post('/api/v1/auth/windows/code', authRateLimit, requireAuth, (req, res) => {
  const code = windowsLogin.makeCode(req.user.id, req.body?.challenge, JWT_SECRET);
  if (!code) return res.status(400).json({ error: 'অ্যাপ থেকে আবার লগইন শুরু করুন।' });
  res.json({ ok: true, code });
});

app.post('/api/v1/auth/windows/token', authRateLimit, (req, res) => {
  const id = windowsLogin.readCode(req.body?.code, req.body?.verifier, JWT_SECRET);
  const user = id && loadDb().users.find((u) => u.id === id);
  if (!user) return res.status(401).json({ error: 'লগইনের সময় শেষ। আবার চেষ্টা করুন।' });
  // A blocked user gets the reason from /auth/me, like everywhere else
  res.json({ ok: true, token: signSessionToken(user), user: formatPublicUser(user) });
});

app.get('/api/v1/auth/me', requireAuth, (req, res) => {
  const db = loadDb();
  res.json({
    ok: true,
    user: formatPublicUser(req.user),
    siteSettings: {
      announcementBanner: db.settings?.announcementBanner || '',
      maintenanceMode: Boolean(db.settings?.maintenanceMode),
    },
  });
});

app.post('/api/v1/auth/logout', (req, res) => {
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Firebase Cloud Messaging (FCM HTTP v1 + Realtime DB) & User Notifications
// ---------------------------------------------------------------------------
let cachedFirebaseAccessToken = { token: '', expMs: 0, clientEmail: '' };

async function getFirebaseServiceAccessToken(serviceAccount) {
  if (!serviceAccount?.client_email || !serviceAccount?.private_key) {
    throw new Error('Firebase Service Account client_email or private_key missing');
  }

  const nowMs = Date.now();
  if (
    cachedFirebaseAccessToken.token &&
    cachedFirebaseAccessToken.clientEmail === serviceAccount.client_email &&
    cachedFirebaseAccessToken.expMs > nowMs + 60_000
  ) {
    return cachedFirebaseAccessToken.token;
  }

  const nowSec = Math.floor(nowMs / 1000);
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claimB64 = Buffer.from(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: [
        'https://www.googleapis.com/auth/firebase.messaging',
        'https://www.googleapis.com/auth/firebase.database',
        'https://www.googleapis.com/auth/userinfo.email',
      ].join(' '),
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  ).toString('base64url');

  const unsignedJwt = `${headerB64}.${claimB64}`;
  const formattedKey = String(serviceAccount.private_key).replace(/\\n/g, '\n');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signatureB64 = signer.sign(formattedKey, 'base64url');
  const assertion = `${unsignedJwt}.${signatureB64}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(
      tokenJson.error_description || tokenJson.error || 'Firebase Service Account OAuth failed'
    );
  }

  cachedFirebaseAccessToken = {
    token: tokenJson.access_token,
    expMs: nowMs + (Number(tokenJson.expires_in) || 3500) * 1000,
    clientEmail: serviceAccount.client_email,
  };
  return tokenJson.access_token;
}

const sendFcm = (projectId, accessToken, message) =>
  fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

async function dispatchFirebasePushAndSync(db, notifRecord, targetUsers) {
  const fb = db.settings?.firebase || {};
  const sa = fb.serviceAccount;
  const projectId = sa?.project_id || fb.webConfig?.projectId;
  const databaseURL = (fb.webConfig?.databaseURL || '').replace(/\/+$/, '');

  const everybody = notifRecord.target === 'all';
  const appTokens = everybody ? [] : targetUsers.flatMap((u) => u.appTokens || []);
  let appSent = false;
  const tokens = [];
  targetUsers.forEach((u) => {
    if (Array.isArray(u.fcmTokens)) {
      u.fcmTokens.forEach((t) => {
        if (t && !tokens.includes(t)) tokens.push(t);
      });
    }
  });

  let fcmSent = 0;
  let fcmFailed = 0;
  let rtdbSynced = false;
  let fbError = '';

  if (sa?.client_email && sa?.private_key && projectId) {
    try {
      const accessToken = await getFirebaseServiceAccessToken(sa);

      // 1. Optional Firebase Realtime Database instant sync
      if (databaseURL) {
        const rtRes = await fetch(
          `${databaseURL}/toongram_notifications/${notifRecord.id}.json?access_token=${encodeURIComponent(
            accessToken
          )}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(notifRecord),
          }
        ).catch(() => null);
        if (rtRes?.ok) rtdbSynced = true;
      }

      const deadTokens = new Set();

      // The Android app: one call for everybody, or the phones of one user
      if (fb.android?.appId) {
        const targets = everybody ? [{ topic: androidApp.TOPIC }] : appTokens.map((token) => ({ token }));
        await Promise.all(
          targets.map(async (to) => {
            const resp = await sendFcm(projectId, accessToken, androidApp.noticeMessage(to, notifRecord)).catch(() => null);
            if (resp?.ok) appSent = true;
            else if (to.token && (resp?.status === 404 || resp?.status === 410)) deadTokens.add(to.token);
          })
        );
      }

      // 2. Firebase Cloud Messaging HTTP v1 Web Push Dispatch to all subscribed phones/browsers
      if (tokens.length > 0) {
        await Promise.all(
          tokens.map(async (fcmToken) => {
            try {
              const resp = await fetch(
                `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
                  projectId
                )}/messages:send`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    message: {
                      token: fcmToken,
                      notification: {
                        title: notifRecord.title,
                        body: notifRecord.body,
                      },
                      data: {
                        notifId: notifRecord.id,
                        title: notifRecord.title,
                        body: notifRecord.body,
                        link: notifRecord.link || PUBLIC_URL,
                        type: notifRecord.type || 'info',
                      },
                      webpush: {
                        fcmOptions: {
                          link: notifRecord.link || PUBLIC_URL,
                        },
                      },
                    },
                  }),
                }
              );
              if (resp.ok) {
                fcmSent++;
              } else {
                fcmFailed++;
                if (resp.status === 404 || resp.status === 410) {
                  deadTokens.add(fcmToken);
                }
              }
            } catch {
              fcmFailed++;
            }
          })
        );

      }

      // Clean up expired/uninstalled FCM tokens automatically
      if (deadTokens.size > 0) {
        // Sending took a while: others may have saved in the meantime
        const fresh = loadDb();
        fresh.users.forEach((u) => {
          for (const list of ['fcmTokens', 'appTokens']) {
            if (Array.isArray(u[list])) u[list] = u[list].filter((t) => !deadTokens.has(t));
          }
        });
        saveDb(fresh);
      }
    } catch (err) {
      fbError = err.message;
    }
  }

  return { fcmSent, fcmFailed, totalTokens: tokens.length, appSent, rtdbSynced, fbError };
}

// Public Firebase Web Config for Browser FCM Push Subscription
app.get('/api/v1/notifications/firebase-config', (req, res) => {
  const db = loadDb();
  const fb = db.settings?.firebase || {};
  const wc = fb.webConfig || {};
  const enabled = Boolean(wc.apiKey && wc.projectId && wc.messagingSenderId && wc.appId);
  res.json({
    ok: true,
    enabled,
    webConfig: enabled
      ? {
          apiKey: wc.apiKey,
          authDomain: wc.authDomain || `${wc.projectId}.firebaseapp.com`,
          projectId: wc.projectId,
          storageBucket: wc.storageBucket || `${wc.projectId}.appspot.com`,
          messagingSenderId: wc.messagingSenderId,
          appId: wc.appId,
          databaseURL: wc.databaseURL || '',
        }
      : null,
    vapidKey: fb.vapidKey || '',
  });
});

app.post('/api/v1/notifications/register-token', requireAuth, (req, res) => {
  const token = String(req.body?.token || '').trim();
  if (!token || token.length < 20) {
    return res.status(400).json({ error: 'Invalid FCM token' });
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (user) {
    // The app gets its own messages, so its tokens are kept apart from the browsers'
    const list = req.body?.platform === 'android' ? 'appTokens' : 'fcmTokens';
    if (!Array.isArray(user[list])) user[list] = [];
    // The same device reports in on every visit: nothing to write then
    // Someone else may have used this device before: their messages must not come here any more
    const others = db.users.filter((u) => u.id !== user.id && Array.isArray(u[list]) && u[list].includes(token));
    if (user[list].includes(token) && others.length === 0) return res.json({ ok: true, registered: true });
    others.forEach((u) => {
      u[list] = u[list].filter((t) => t !== token);
    });
    user[list] = [token, ...user[list].filter((t) => t !== token)].slice(0, 5);
    saveDb(db);
  }
  res.json({ ok: true, registered: true });
});

app.get('/api/v1/notifications', requireAuth, (req, res) => {
  const db = loadDb();
  const myNotifs = (db.notifications || [])
    .filter((n) => n.target === 'all' || n.targetUserId === req.user.id)
    .slice(0, 40);

  const lastRead = req.user.lastReadNotifAt || '';
  const unreadCount = myNotifs.filter((n) => !lastRead || n.createdAt > lastRead).length;

  res.json({
    ok: true,
    notifications: myNotifs,
    unreadCount,
    user: formatPublicUser(req.user),
    siteSettings: {
      announcementBanner: db.settings?.announcementBanner || '',
      maintenanceMode: Boolean(db.settings?.maintenanceMode),
      ad: studioAd(db.settings, formatPublicUser(req.user)),
    },
    app: androidApp.appNews(db.settings),
  });
});

// The website's pop-up windows, the same for everybody: the browser picks the ones for its kind of device
app.get('/api/v1/popups', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ ok: true, popups: popupsNow(loadDb().settings) });
});

// For the app before anybody has logged in on it
app.get('/api/v1/app/android', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ ok: true, app: androidApp.appNews(loadDb().settings) });
});

app.post('/api/v1/notifications/mark-read', requireAuth, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const now = new Date().toISOString();
  if (user) {
    user.lastReadNotifAt = now;
    saveDb(db);
  }
  res.json({ ok: true, lastReadNotifAt: now });
});

// ---------------------------------------------------------------------------
// Super Admin Control Center Endpoints (tusharmehmed1@gmail.com)
// ---------------------------------------------------------------------------
app.get('/api/v1/admin/overview', requireAdmin, (req, res) => {
  const db = loadDb();
  const nowMs = Date.now();

  const users = db.users
    .map((u) => ({ ...formatPublicUser(u), seen: visits.seenOf(u) }))
    .sort((a, b) => String(b.lastLoginAt || '').localeCompare(String(a.lastLoginAt || '')));

  const visitors = visits.countVisits(db.users, nowMs);
  const blockedCount = users.filter((u) => u.status === 'blocked').length;
  const fcmSubscribers = users.filter((u) => u.fcmConnected).length;

  const usage = getStorageUsage(db);
  const serverBytesUsed = Object.values(usage).reduce((s, v) => s + (Number(v) || 0), 0);
  const mem = process.memoryUsage();

  const fb = db.settings?.firebase || {};
  const webCfg = fb.webConfig || {};
  const hasWebCfg = Boolean(webCfg.apiKey && webCfg.projectId && webCfg.messagingSenderId && webCfg.appId);
  const hasServiceAcc = Boolean(fb.serviceAccount?.client_email && fb.serviceAccount?.private_key);

  res.json({
    ok: true,
    adminEmail: PRIMARY_ADMIN_EMAIL,
    stats: {
      totalUsers: users.length,
      active24h: visitors.today,
      visitors,
      blockedCount,
      fcmSubscribers,
      totalNotifications: (db.notifications || []).length,
      serverMemoryMB: Math.round(mem.rss / MB),
      serverUploadsMB: Number((serverBytesUsed / MB).toFixed(2)),
      clientStorageMode: 'Browser Cache + Phone IndexedDB (Hostinger Offloaded)',
    },
    siteSettings: {
      maintenanceMode: Boolean(db.settings?.maintenanceMode),
      maintenanceMessage: db.settings?.maintenanceMessage || '',
      announcementBanner: db.settings?.announcementBanner || '',
    },
    adsense: adsenseForAdmin(db.settings),
    seo: seoForAdmin(db.settings, EDITABLE_PAGES, PUBLIC_URL),
    popups: readPopups(db.settings),
    // Never includes the key itself
    aiVoiceStatus: (() => {
      const cfg = getTtsConfig();
      return {
        enabled: cfg.enabled,
        source: cfg.source,
        region: cfg.region,
        monthChars: azureTts.currentUsage(db).monthChars,
        monthlyChars: cfg.monthlyChars,
        dailyChars: cfg.dailyChars,
      };
    })(),
    firebaseStatus: {
      webConfigured: hasWebCfg,
      fcmServerConfigured: hasServiceAcc,
      vapidKey: fb.vapidKey || '',
      webConfig: webCfg,
      serviceAccountEmail: fb.serviceAccount?.client_email || '',
      projectId: fb.serviceAccount?.project_id || webCfg.projectId || '',
      androidAppId: fb.android?.appId || '',
    },
    androidApp: db.settings?.androidApp || null,
    users,
    notifications: (db.notifications || []).slice(0, 50),
  });
});

const ONLY_OWNER = 'অ্যাডমিন বানানো, বদলানো বা সরানো শুধু মূল অ্যাডমিন পারেন।';
const mayChange = (admin, target) => isAdminEmail(admin.email) || (target.role !== 'admin' && !isAdminEmail(target.email));

app.patch('/api/v1/admin/users/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  const isTargetSuper = isAdminEmail(target.email);
  const { status, blockReason, role, plan, permissions } = req.body || {};
  if (!mayChange(req.user, target) || (role === 'admin' && !isAdminEmail(req.user.email))) {
    return res.status(403).json({ error: ONLY_OWNER });
  }

  if (status !== undefined) {
    if (isTargetSuper && status === 'blocked') {
      return res.status(400).json({ error: 'Primary Super Admin ব্লক করা যাবে না!' });
    }
    target.status = status === 'blocked' ? 'blocked' : 'active';
  }
  if (blockReason !== undefined) {
    target.blockReason = String(blockReason || '').slice(0, 200);
  }
  if (role !== undefined && !isTargetSuper) {
    target.role = role === 'admin' ? 'admin' : 'user';
  }
  if (plan !== undefined) {
    target.plan = plan === 'vip' ? 'vip' : 'free';
  }
  if (permissions && typeof permissions === 'object') {
    target.permissions = {
      canExport: permissions.canExport !== false,
      canImportChar: permissions.canImportChar !== false,
      canAiVoice: permissions.canAiVoice !== false,
    };
  }

  saveDb(db);
  res.json({ ok: true, user: formatPublicUser(target) });
});

app.delete('/api/v1/admin/users/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (isAdminEmail(target.email)) {
    return res.status(400).json({ error: 'Primary Super Admin ডিলিট করা যাবে না!' });
  }
  if (!mayChange(req.user, target)) return res.status(403).json({ error: ONLY_OWNER });

  db.users = db.users.filter((u) => u.id !== target.id);
  db.projects = db.projects.filter((p) => p.ownerId !== target.id);
  const theirs = (x) => x.ownerId === target.id;
  const pictures = db.customCharacters.filter(theirs).flatMap((c) => [c.imageUrl, c.talkImageUrl]);
  const sounds = db.voices.filter(theirs).map((v) => v.filename);
  db.customCharacters = db.customCharacters.filter((c) => !theirs(c));
  db.voices = db.voices.filter((v) => !theirs(v));
  delete getStorageUsage(db)[target.id];
  saveDb(db);
  // Their pictures and recordings go too, or they would stay open to anyone with the address
  pictures.forEach(removeUploadedCharFile);
  sounds.filter(Boolean).forEach((name) => fs.rmSync(path.join(UPLOADS_DIR, path.basename(name)), { force: true }));
  res.json({ ok: true, deletedId: target.id });
});

app.put('/api/v1/admin/settings', requireAdmin, (req, res) => {
  const db = loadDb();
  const { maintenanceMode, maintenanceMessage, announcementBanner } = req.body || {};
  db.settings.maintenanceMode = Boolean(maintenanceMode);
  db.settings.maintenanceMessage = String(maintenanceMessage || '').trim().slice(0, 240);
  db.settings.announcementBanner = String(announcementBanner || '').trim().slice(0, 240);
  saveDb(db);
  res.json({
    ok: true,
    siteSettings: {
      maintenanceMode: db.settings.maintenanceMode,
      maintenanceMessage: db.settings.maintenanceMessage,
      announcementBanner: db.settings.announcementBanner,
    },
  });
});

// ---------------------------------------------------------------------------
// Copies of the user list in the main admin's Google Drive, see driveBackup.js
// ---------------------------------------------------------------------------
const DRIVE_CALLBACK = '/api/v1/admin/drive/callback';
const driveBackup = createDriveBackup({
  file: path.join(DATA_DIR, 'google-drive.json'),
  secret: JWT_SECRET,
  redirectUri: `${PUBLIC_URL}${DRIVE_CALLBACK}`,
  getUsers: () => loadDb().users,
});
const driveStatus = () => driveBackup.status(getConfiguredGoogleClientId());

/** All users' names and addresses go out here, so other admins may not point it at a Drive of their own. */
const requireOwner = [requireAdmin, (req, res, next) => (isAdminEmail(req.user.email) ? next() : res.status(403).json({ error: 'এটা শুধু মূল অ্যাডমিন করতে পারেন।' }))];
const driveRoute = (job) => async (req, res) => {
  try {
    res.json({ ok: true, ...(await job(req)) });
  } catch (err) {
    if (!(err instanceof DriveError)) console.error('Drive backup failed:', err.message);
    res.status(err instanceof DriveError ? 400 : 500).json({ error: err instanceof DriveError ? err.message : 'কাজটা হয়নি। আবার চেষ্টা করুন।' });
  }
};

app.get('/api/v1/admin/drive', requireOwner, (req, res) => res.json({ ok: true, drive: driveStatus() }));
app.put('/api/v1/admin/drive', requireOwner, driveRoute((req) => {
  driveBackup.saveClient(req.body);
  return { drive: driveStatus() };
}));
app.delete('/api/v1/admin/drive', requireOwner, driveRoute(async () => {
  await driveBackup.disconnect();
  return { drive: driveStatus() };
}));
app.post('/api/v1/admin/drive/connect', requireOwner, driveRoute((req) => ({ url: driveBackup.connectUrl(req.user.id) })));
app.post('/api/v1/admin/drive/backup', requireOwner, driveRoute(async () => ({ count: await driveBackup.backup(), drive: driveStatus() })));
app.get('/api/v1/admin/drive/copies', requireOwner, driveRoute(async () => ({ copies: await driveBackup.list() })));
app.post('/api/v1/admin/drive/restore', requireOwner, driveRoute(async (req) => {
  const copy = await driveBackup.readCopy(req.body?.id);
  const db = loadDb();
  const back = missingUsers(copy, db.users);
  if (back.length > 0) {
    db.users.push(...back);
    saveDb(db);
  }
  return { added: back.length };
}));
// Google sends the admin's browser here. It carries no session, so the signed state says who began it.
app.get(DRIVE_CALLBACK, authRateLimit, async (req, res) => {
  let result = 'ok';
  try {
    const adminId = driveBackup.readState(req.query.state);
    const admin = loadDb().users.find((u) => u.id === adminId);
    if (!admin || !isAdminEmail(admin.email) || typeof req.query.code !== 'string') throw new DriveError('অনুমতি দেওয়া হয়নি বা সময় শেষ। আবার চেষ্টা করুন।');
    await driveBackup.finishConnect(req.query.code);
  } catch (err) {
    if (!(err instanceof DriveError)) console.error('Connecting Drive failed:', err.message);
    result = err instanceof DriveError ? err.message : 'যুক্ত করা যায়নি। আবার চেষ্টা করুন।';
  }
  res.setHeader('Cache-Control', 'no-store');
  res.redirect(303, `/?${new URLSearchParams({ drive: result })}`);
});

/** Once a day, also after the hosting has put the site to sleep for a while. */
const driveCheck = () => {
  if (driveBackup.isDue()) driveBackup.backup().catch((err) => console.error('Daily Drive backup failed:', err.message));
};
setTimeout(driveCheck, 60 * 1000).unref();
setInterval(driveCheck, 15 * 60 * 1000).unref();

app.put('/api/v1/admin/adsense', requireAdmin, (req, res) => {
  const { value, error } = validateAdsense(req.body);
  if (error) return res.status(400).json({ error });
  const db = loadDb();
  db.settings.adsense = value;
  saveDb(db);
  return res.json({ ok: true, adsense: adsenseForAdmin(db.settings) });
});

app.put('/api/v1/admin/seo', requireAdmin, (req, res) => {
  const { value, error } = validateSeo(req.body, [HOME, ...EDITABLE_PAGES]);
  if (error) return res.status(400).json({ error });
  const db = loadDb();
  db.settings.seo = { ...value, shareImage: readSeo(db.settings).shareImage };
  saveDb(db);
  return res.json({ ok: true, seo: seoForAdmin(db.settings, EDITABLE_PAGES, PUBLIC_URL) });
});

/** The picture shown when the site's link is shared. Only the current one is kept. */
function setShareImage(name) {
  const db = loadDb();
  const old = readSeo(db.settings).shareImage;
  db.settings.seo = { ...db.settings.seo, shareImage: name };
  saveDb(db);
  if (old && old !== name) fs.rmSync(path.join(SITE_IMAGES_DIR, old), { force: true });
  const { shareImageUrl, ownShareImage } = seoForAdmin(db.settings, EDITABLE_PAGES, PUBLIC_URL);
  return { ok: true, shareImageUrl, ownShareImage };
}

app.put('/api/v1/admin/seo/image', requireAdmin, (req, res) => {
  const { bytes, name, error } = readShareImage(req.body?.image);
  if (error) return res.status(400).json({ error });
  fs.writeFileSync(path.join(SITE_IMAGES_DIR, name), bytes);
  return res.json(setShareImage(name));
});

app.delete('/api/v1/admin/seo/image', requireAdmin, (req, res) => res.json(setShareImage('')));

app.put('/api/v1/admin/popups', requireAdmin, (req, res) => {
  const { value, error } = validatePopups(req.body?.popups);
  if (error) return res.status(400).json({ error });
  const db = loadDb();
  db.settings.popups = value;
  saveDb(db);
  // Pictures no window shows any more
  const used = new Set(value.map((p) => p.image.slice(1)));
  for (const name of fs.readdirSync(SITE_IMAGES_DIR)) {
    if (POPUP_IMAGE_PATTERN.test(name) && !used.has(name)) fs.rmSync(path.join(SITE_IMAGES_DIR, name), { force: true });
  }
  return res.json({ ok: true, popups: value });
});

app.post('/api/v1/admin/popups/image', requireAdmin, (req, res) => {
  const { bytes, name, error } = readPopupImage(req.body?.image);
  if (error) return res.status(400).json({ error });
  fs.writeFileSync(path.join(SITE_IMAGES_DIR, name), bytes);
  return res.json({ ok: true, image: `/${name}` });
});

app.get('/:name', (req, res, next) => {
  if (!SHARE_IMAGE_PATTERN.test(req.params.name) && !POPUP_IMAGE_PATTERN.test(req.params.name)) return next();
  return res.sendFile(path.join(SITE_IMAGES_DIR, req.params.name), { maxAge: '30d' }, (err) => {
    if (err && !res.headersSent) res.sendStatus(404);
  });
});

app.put('/api/v1/admin/ai-voice', requireAdmin, ttsUserRateLimit, async (req, res) => {
  const saved = {
    key: String(req.body?.key || '').trim(),
    region: String(req.body?.region || '').trim(),
  };
  // Same limits, but only the submitted key
  const config = azureTts.readConfig({}, saved);
  if (!config.enabled || saved.key.length > 200 || /[^\x21-\x7e]/.test(saved.key)) {
    return res.status(400).json({ error: 'সঠিক key আর region দিন (যেমন centralindia)।' });
  }
  try {
    // Try the key first, so a wrong one never replaces a working one
    const { ssml } = azureTts.buildRequest({ text: 'সালাম', voice: azureTts.VOICES[0].id });
    await azureTts.synthesize(ssml, config);
    azureTts.saveKey(AZURE_KEY_PATH, { key: config.key, region: config.region });
    res.json({ ok: true, message: 'AI ভয়েস চালু হয়েছে!' });
  } catch (err) {
    const known = err instanceof azureTts.TtsError;
    if (!known) console.error('Saving the voice key failed:', err.message);
    res.status(known && err.status === 503 ? 400 : err.status || 500).json({
      error: !known
        ? 'সেভ করা যায়নি। আবার চেষ্টা করুন।'
        : err.status === 503
        ? 'Azure এই key বা region মানেনি। দুটোই মিলিয়ে দেখুন।'
        : err.message,
    });
  }
});

app.delete('/api/v1/admin/ai-voice', requireAdmin, (req, res) => {
  fs.rmSync(AZURE_KEY_PATH, { force: true });
  res.json({ ok: true, enabled: getTtsConfig().enabled });
});

app.put('/api/v1/admin/android-app', requireAdmin, async (req, res) => {
  const db = loadDb();
  // An empty link takes the offer back
  const empty = !String(req.body?.url || '').trim();
  const { release = null, error } = empty ? {} : androidApp.readRelease(req.body);
  if (error) return res.status(400).json({ error });
  const isNew = release && release.code > (db.settings.androidApp?.code || 0);
  db.settings.androidApp = release;
  saveDb(db);

  let told = false;
  const { push } = androidApp.appNews(db.settings);
  if (isNew && push) {
    try {
      const accessToken = await getFirebaseServiceAccessToken(db.settings.firebase.serviceAccount);
      told = (await sendFcm(push.projectId, accessToken, androidApp.updateMessage(release))).ok;
    } catch {
      // The apps find it on their own later
    }
  }
  res.json({ ok: true, androidApp: release, told });
});

app.put('/api/v1/admin/firebase', requireAdmin, async (req, res) => {
  const db = loadDb();
  const { webConfig, vapidKey, serviceAccountJson, googleServicesJson } = req.body || {};

  const android = googleServicesJson ? androidApp.readGoogleServices(googleServicesJson) : null;
  if (googleServicesJson && !android) {
    return res.status(400).json({ error: `google-services.json ঠিক নেই। Firebase-এ Android অ্যাপের package name হবে ${androidApp.PACKAGE}` });
  }

  if (!db.settings.firebase) db.settings.firebase = {};

  if (webConfig && typeof webConfig === 'object') {
    db.settings.firebase.webConfig = {
      apiKey: String(webConfig.apiKey || '').trim(),
      authDomain: String(webConfig.authDomain || '').trim(),
      projectId: String(webConfig.projectId || '').trim(),
      storageBucket: String(webConfig.storageBucket || '').trim(),
      messagingSenderId: String(webConfig.messagingSenderId || '').trim(),
      appId: String(webConfig.appId || '').trim(),
      databaseURL: String(webConfig.databaseURL || '').trim(),
    };
  }
  if (vapidKey !== undefined) {
    db.settings.firebase.vapidKey = String(vapidKey || '').trim();
  }

  let verifiedFcm = false;
  const settings = db.settings.firebase;
  if (serviceAccountJson) {
    let parsedSa = serviceAccountJson;
    if (typeof serviceAccountJson === 'string' && serviceAccountJson.trim()) {
      try {
        parsedSa = JSON.parse(serviceAccountJson.trim());
      } catch {
        return res.status(400).json({ error: 'Service Account JSON সঠিক ফরম্যাটে নেই।' });
      }
    }
    if (parsedSa && typeof parsedSa === 'object' && parsedSa.client_email && parsedSa.private_key) {
      // Verify Service Account credentials directly with Google OAuth!
      try {
        cachedFirebaseAccessToken = { token: '', expMs: 0, clientEmail: '' };
        await getFirebaseServiceAccessToken(parsedSa);
        verifiedFcm = true;
      } catch (err) {
        return res.status(400).json({
          error: `Firebase Service Account ভেরিফাই ব্যর্থ: ${err.message}`,
        });
      }
      settings.serviceAccount = {
        project_id: parsedSa.project_id,
        client_email: parsedSa.client_email,
        private_key: parsedSa.private_key,
      };
    }
  }

  if (android) settings.android = android;
  if (settings.android && settings.serviceAccount?.project_id && settings.serviceAccount.project_id !== settings.android.projectId) {
    return res.status(400).json({ error: 'google-services.json আর Service Account একই Firebase প্রজেক্টের হতে হবে।' });
  }

  // Checking the account took a while: others may have saved in the meantime
  const fresh = loadDb();
  fresh.settings.firebase = settings;
  saveDb(fresh);
  res.json({
    ok: true,
    verifiedFcm,
    message: 'Firebase Notification কনফিগারেশন সফলভাবে সেভ হয়েছে!',
  });
});

app.post('/api/v1/admin/notifications/send', requireAdmin, async (req, res) => {
  const {
    title,
    body,
    link = '',
    type = 'info', // 'info' | 'success' | 'warning' | 'promo'
    target = 'all', // 'all' | 'user'
    targetUserId = '',
  } = req.body || {};

  const cleanTitle = String(title || '').trim();
  const cleanBody = String(body || '').trim();
  if (!cleanTitle || !cleanBody) {
    return res.status(400).json({ error: 'নোটিফিকেশনের Title এবং Message উভয়ই দিন।' });
  }

  const db = loadDb();
  let targetUsers = db.users;
  let targetLabel = 'All Users';

  if (target === 'user') {
    // Without a name it must not go to everybody instead
    if (!targetUserId) return res.status(400).json({ error: 'কাকে পাঠাবেন, সেই ইউজার বাছুন।' });
    const found = db.users.find((u) => u.id === targetUserId || u.email === targetUserId);
    if (!found) return res.status(404).json({ error: 'Target user পাওয়া যায়নি।' });
    targetUsers = [found];
    targetLabel = `${found.name} (${found.email})`;
  }

  const notifRecord = {
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    title: cleanTitle.slice(0, 100),
    body: cleanBody.slice(0, 500),
    link: /^(https?:\/\/|\/(?!\/))/i.test(String(link || '').trim()) ? String(link).trim().slice(0, 250) : '',
    type,
    target: target === 'user' && targetUsers.length === 1 ? 'user' : 'all',
    targetUserId: target === 'user' && targetUsers.length === 1 ? targetUsers[0].id : '',
    targetLabel,
    senderEmail: req.user.email,
    createdAt: new Date().toISOString(),
  };

  db.notifications.unshift(notifRecord);
  db.notifications = db.notifications.slice(0, 100);
  saveDb(db);

  const pushResult = await dispatchFirebasePushAndSync(db, notifRecord, targetUsers);

  res.status(201).json({
    ok: true,
    notification: notifRecord,
    pushResult,
  });
});

app.delete('/api/v1/admin/notifications/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  db.notifications = (db.notifications || []).filter((n) => n.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true, deletedId: req.params.id });
});

// ---------------------------------------------------------------------------
// Health & API Documentation (For Web & Mobile App Integration)
// ---------------------------------------------------------------------------
app.get('/api/v1/health', (req, res) => {
  res.json({
    ok: true,
    service: 'ToonGram 2D Animation Studio REST API',
    version: '1.0.0',
    sceneCount: SCENES.length,
    characterCount: CHARACTERS.length,
    templateCount: DEFAULT_TEMPLATES.length,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/v1/docs', (req, res) => {
  res.json({
    name: 'ToonGram 2D Portable Animation Web API',
    version: '1.0.0',
    baseUrl: '/api/v1',
    description:
      'Shared JSON Scene Engine API powering both the 2D Web Studio and external Mobile/Desktop Apps (Flutter, React Native, Android, iOS).',
    lipSyncVisemes: ['closed', 'mm', 'slight', 'ee', 'oh', 'ah'],
    endpoints: [
      { method: 'GET', path: '/api/v1/health', summary: 'Check server status and catalog counts' },
      { method: 'GET', path: '/api/v1/auth/config', summary: 'Fetch Google OAuth client configuration for cartoon.mehmedit.com' },
      { method: 'POST', path: '/api/v1/auth/google', summary: 'Verify Google ID/Access Token and issue signed 30-day session JWT' },
      { method: 'GET', path: '/api/v1/auth/me', summary: 'Validate current Google user session' },
      { method: 'GET', path: '/api/v1/catalog', summary: `Bootstrap all ${SCENES.length} scenes, ${CHARACTERS.length} characters, user custom characters, actions, props, and default templates` },
      { method: 'GET', path: '/api/v1/custom-characters', summary: 'List imported custom characters owned by the logged-in user' },
      { method: 'POST', path: '/api/v1/custom-characters', summary: 'Import a custom character (Full PNG/JPG/WebP sprite, Rigged Head-on-Body, or JSON preset) with lip-sync config' },
      { method: 'DELETE', path: '/api/v1/custom-characters/:id', summary: 'Delete an imported custom character' },
      { method: 'GET', path: '/api/v1/scenes', summary: `List all ${SCENES.length} animated 2D background scenes` },
      { method: 'GET', path: '/api/v1/characters', summary: `List all ${CHARACTERS.length} customizable characters` },
      { method: 'GET', path: '/api/v1/templates', summary: 'List pre-built default animations ready for instant customization' },
      { method: 'GET', path: '/api/v1/projects', summary: 'List user saved animation projects' },
      { method: 'GET', path: '/api/v1/projects/:id', summary: 'Fetch full portable JSON timeline & stage state for a project' },
      { method: 'POST', path: '/api/v1/projects', summary: 'Create a new project or clone from templateId' },
      { method: 'PUT', path: '/api/v1/projects/:id', summary: 'Update project scene, character outfits, positions, timeline blocks, and lip-sync clips' },
      { method: 'DELETE', path: '/api/v1/projects/:id', summary: 'Delete a saved project' },
      { method: 'POST', path: '/api/v1/voice/upload', summary: 'Upload recorded voice audio (base64) + 25fps lip-sync viseme envelope' },
      { method: 'GET', path: '/api/v1/voice', summary: 'List your own uploaded voice clips' },
      { method: 'GET', path: '/api/v1/tts/config', summary: 'List Bangla AI voices and the characters left today' },
      { method: 'POST', path: '/api/v1/tts', summary: 'Generate Bangla AI voice audio (mp3) from dialogue' },
      { method: 'POST', path: '/api/v1/openrouter/models', summary: 'Validate OpenRouter API key and list Voice/TTS models with FREE models sorted to top' },
      { method: 'POST', path: '/api/v1/openrouter/tts', summary: 'Generate character voice audio or AI dialogue using selected OpenRouter model' },
    ],
  });
});

// ---------------------------------------------------------------------------
// Catalog Endpoints (Scenes, Characters, Actions, Props, Default Animations)
// ---------------------------------------------------------------------------
app.get('/api/v1/catalog', optionalAuth, (req, res) => {
  const db = loadDb();
  const userCustomChars = req.user
    ? (db.customCharacters || []).filter((c) => c.ownerId === req.user.id)
    : [];
  res.json({
    scenes: SCENES,
    characters: CHARACTERS,
    customCharacters: userCustomChars,
    actions: ACTIONS,
    expressions: EXPRESSIONS,
    props: PROPS_CATALOG,
    templates: DEFAULT_TEMPLATES,
  });
});

app.get('/api/v1/scenes', (req, res) => {
  res.json(SCENES);
});

app.get('/api/v1/scenes/:id', (req, res) => {
  const scene = SCENES.find((s) => s.id === req.params.id);
  if (!scene) return res.status(404).json({ error: 'Scene not found' });
  res.json(scene);
});

app.get('/api/v1/characters', (req, res) => {
  const { gender } = req.query;
  if (typeof gender === 'string' && gender) {
    return res.json(CHARACTERS.filter((c) => c.gender.toLowerCase() === gender.toLowerCase()));
  }
  res.json(CHARACTERS);
});

app.get('/api/v1/characters/:id', (req, res) => {
  const char = CHARACTERS.find((c) => c.id === req.params.id);
  if (!char) return res.status(404).json({ error: 'Character not found' });
  res.json(char);
});

app.get('/api/v1/templates', (req, res) => {
  res.json(DEFAULT_TEMPLATES);
});

app.get('/api/v1/templates/:id', (req, res) => {
  const tpl = DEFAULT_TEMPLATES.find((t) => t.id === req.params.id);
  if (!tpl) return res.status(404).json({ error: 'Template not found' });
  res.json(tpl);
});

// ---------------------------------------------------------------------------
// Custom Character Import CRUD (Per Logged-In Google User)
// ---------------------------------------------------------------------------
function imageKind(buf) {
  if (buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
  if (buf.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'jpg';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return '';
}

function saveCharacterImageDataUrl(dataUrl, prefix = 'char') {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const comma = dataUrl.indexOf(',');
  const buf = /^data:image\/[\w+.-]+;base64$/i.test(dataUrl.slice(0, comma)) ? Buffer.from(dataUrl.slice(comma + 1), 'base64') : Buffer.alloc(0);
  // Goes by what the file is, not by what it says it is. No SVG: it can carry scripts.
  const ext = imageKind(buf);
  if (!ext) {
    throw new Error('ছবিটা PNG, WebP বা JPG হতে হবে।');
  }
  if (buf.length > 8 * 1024 * 1024) {
    throw new Error('ছবি সর্বোচ্চ 8MB হতে পারে।');
  }

  const filename = `${prefix}-${crypto.randomUUID().slice(0, 10)}.${ext}`;
  fs.writeFileSync(path.join(CHAR_UPLOADS_DIR, filename), buf);
  return `/uploads/characters/${filename}`;
}

function removeUploadedCharFile(urlPath) {
  if (!urlPath || typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/characters/')) {
    return;
  }
  const base = path.basename(urlPath);
  const target = path.join(CHAR_UPLOADS_DIR, base);
  if (fs.existsSync(target)) {
    try {
      fs.unlinkSync(target);
    } catch {}
  }
}

app.get('/api/v1/custom-characters', requireAuth, (req, res) => {
  const db = loadDb();
  const list = (db.customCharacters || []).filter((c) => c.ownerId === req.user.id);
  res.json(list);
});

app.post('/api/v1/custom-characters', requireAuth, uploadRateLimit, (req, res) => {
  if (!formatPublicUser(req.user).permissions.canImportChar) {
    return res.status(403).json({ error: 'অ্যাডমিন আপনার অ্যাকাউন্টে চরিত্র আপলোড বন্ধ রেখেছেন।' });
  }
  try {
    const {
      name,
      role = 'Imported Character',
      gender = 'male',
      importType = 'full-sprite', // 'full-sprite' | 'head-rig'
      outfitStyle = 'casual',
      imageDataUrl,
      talkImageDataUrl = null,
      mouthOverlay = { enabled: true, x: 0, y: -18, scale: 1.0 },
      spriteHeight = 148,
      headScale = 1.0,
      defaultScale = 1.0,
      defaultColors = null,
    } = req.body || {};

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'Character name দিন' });
    }
    if (!imageDataUrl) {
      return res.status(400).json({ error: 'Character image সিলেক্ট করুন' });
    }

    const uploadBytes = base64DecodedBytes(imageDataUrl) + base64DecodedBytes(talkImageDataUrl);
    const quotaMsg = quotaError(loadDb(), req.user.id, uploadBytes);
    if (quotaMsg) {
      return res.status(413).json({ error: quotaMsg });
    }

    const id = `custom-char-${crypto.randomUUID().slice(0, 8)}`;
    const primaryUrl = saveCharacterImageDataUrl(imageDataUrl, id);
    let talkUrl = null;
    try {
      if (talkImageDataUrl) talkUrl = saveCharacterImageDataUrl(talkImageDataUrl, `${id}-talk`);
    } catch (err) {
      removeUploadedCharFile(primaryUrl);
      throw err;
    }

    const normGender = gender === 'female' ? 'female' : 'male';
    const record = {
      id,
      ownerId: req.user.id,
      isCustom: true,
      importType: importType === 'head-rig' ? 'head-rig' : 'full-sprite',
      name: cleanName.slice(0, 40),
      role: String(role || 'Custom Character').trim().slice(0, 48),
      gender: normGender,
      outfitStyle: outfitStyle || (normGender === 'female' ? 'kameez' : 'casual'),
      imageUrl: primaryUrl,
      talkImageUrl: talkUrl,
      mouthOverlay: {
        enabled: mouthOverlay?.enabled !== false,
        x: Number(mouthOverlay?.x) || 0,
        y: Number.isFinite(Number(mouthOverlay?.y)) ? Number(mouthOverlay.y) : -18,
        scale: Math.min(2.2, Math.max(0.4, Number(mouthOverlay?.scale) || 1.0)),
      },
      spriteHeight: Math.min(220, Math.max(90, Number(spriteHeight) || 148)),
      headScale: Math.min(1.8, Math.max(0.6, Number(headScale) || 1.0)),
      defaultScale: Math.min(1.5, Math.max(0.6, Number(defaultScale) || 1.0)),
      defaultColors: defaultColors || {
        skin: '#e0a370',
        hair: '#1c1917',
        top: normGender === 'female' ? '#ec4899' : '#0284c7',
        bottom: normGender === 'female' ? '#7c3aed' : '#1e293b',
        accent: '#facc15',
      },
      voicePreset: {
        pitchRate: normGender === 'female' ? 1.12 : 0.98,
      },
      storageBytes: uploadBytes,
      createdAt: new Date().toISOString(),
    };

    const db = loadDb();
    db.customCharacters.unshift(record);
    addStorageUsage(db, req.user.id, uploadBytes);
    saveDb(db);
    res.status(201).json(record);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to import character' });
  }
});

app.delete('/api/v1/custom-characters/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const target = (db.customCharacters || []).find(
    (c) => c.id === req.params.id && c.ownerId === req.user.id
  );
  if (!target) {
    return res.status(404).json({ error: 'Custom character not found' });
  }

  db.customCharacters = db.customCharacters.filter((c) => c.id !== target.id);
  // A picture that another character uses stays
  [target.imageUrl, target.talkImageUrl]
    .filter((url) => !db.customCharacters.some((c) => c.imageUrl === url || c.talkImageUrl === url))
    .forEach(removeUploadedCharFile);
  addStorageUsage(db, req.user.id, -(Number(target.storageBytes) || 0));
  saveDb(db);
  res.json({ ok: true, deletedId: target.id });
});

// ---------------------------------------------------------------------------
// Projects CRUD (User-Scoped Portable JSON Scene Schema for Web + Mobile App)
// ---------------------------------------------------------------------------
app.get('/api/v1/projects', requireAuth, (req, res) => {
  const db = loadDb();
  const userProjects = db.projects.filter((p) => p.ownerId === req.user.id);
  const summaries = userProjects.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description || '',
    sceneId: p.sceneId,
    timeOfDay: p.timeOfDay || 'day',
    duration: p.duration || 10,
    characterCount: Array.isArray(p.actors) ? p.actors.length : 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }));
  res.json(summaries);
});

app.get('/api/v1/projects/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const project = db.projects.find(
    (p) => p.id === req.params.id && p.ownerId === req.user.id
  );
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json(project);
});

app.post('/api/v1/projects', requireAuth, projectGuard, (req, res) => {
  const db = loadDb();
  const { templateId, ...payload } = req.body || {};

  let baseProject = null;
  if (templateId) {
    const foundTpl = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
    if (foundTpl) {
      baseProject = JSON.parse(JSON.stringify(foundTpl));
    }
  }

  const now = new Date().toISOString();
  const id = `proj-${crypto.randomUUID().slice(0, 8)}`;

  const newProject = {
    ...(baseProject || {
      title: 'Untitled Animation',
      description: '',
      sceneId: 'village',
      timeOfDay: 'day',
      duration: 12,
      showSubtitles: true,
      props: [],
      actors: [],
    }),
    ...payload,
    id,
    ownerId: req.user.id,
    ownerEmail: req.user.email,
    isTemplate: false,
    createdAt: now,
    updatedAt: now,
  };

  db.projects.unshift(newProject);
  saveDb(db);
  res.status(201).json(newProject);
});

app.put('/api/v1/projects/:id', requireAuth, projectGuard, (req, res) => {
  const db = loadDb();
  const idx = db.projects.findIndex(
    (p) => p.id === req.params.id && p.ownerId === req.user.id
  );
  if (idx === -1) {
    const created = {
      ...req.body,
      id: req.params.id,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      isTemplate: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.projects.unshift(created);
    saveDb(db);
    return res.json(created);
  }

  const updated = {
    ...db.projects[idx],
    ...req.body,
    id: req.params.id,
    ownerId: req.user.id,
    ownerEmail: req.user.email,
    isTemplate: false,
    updatedAt: new Date().toISOString(),
  };
  db.projects[idx] = updated;
  saveDb(db);
  res.json(updated);
});

app.delete('/api/v1/projects/:id', requireAuth, (req, res) => {
  const db = loadDb();
  const before = db.projects.length;
  db.projects = db.projects.filter(
    (p) => !(p.id === req.params.id && p.ownerId === req.user.id)
  );
  if (db.projects.length === before) {
    return res.status(404).json({ error: 'Project not found' });
  }
  saveDb(db);
  res.json({ ok: true, deletedId: req.params.id });
});

// ---------------------------------------------------------------------------
// Voice Recording & Lip-Sync Envelope API
// ---------------------------------------------------------------------------
app.post('/api/v1/voice/upload', requireAuth, uploadRateLimit, (req, res) => {
  try {
    const {
      audioBase64,
      mimeType = 'audio/webm',
      duration = 3,
      lipSyncEnvelope = [],
      transcript = '',
      actorName = '',
      pitchRate = 1.0,
    } = req.body || {};

    if (!audioBase64 || typeof audioBase64 !== 'string' || typeof mimeType !== 'string') {
      return res.status(400).json({ error: 'audioBase64 is required' });
    }

    const cleanBase64 = audioBase64.includes(',')
      ? audioBase64.split(',')[1]
      : audioBase64;

    let ext = 'webm';
    if (mimeType.includes('wav')) ext = 'wav';
    else if (mimeType.includes('mp3') || mimeType.includes('mpeg')) ext = 'mp3';
    else if (mimeType.includes('ogg')) ext = 'ogg';
    else if (mimeType.includes('mp4') || mimeType.includes('m4a')) ext = 'm4a';

    const id = `voice-${crypto.randomUUID()}`;
    const filename = `${id}.${ext}`;
    const filePath = path.join(UPLOADS_DIR, filename);

    const audioBuf = Buffer.from(cleanBase64, 'base64');
    if (audioBuf.length > MAX_VOICE_BYTES) {
      return res.status(413).json({ error: `Voice clip must be under ${MAX_VOICE_BYTES / MB}MB.` });
    }
    const quotaMsg = quotaError(loadDb(), req.user.id, audioBuf.length);
    if (quotaMsg) {
      return res.status(413).json({ error: quotaMsg });
    }

    fs.writeFileSync(filePath, audioBuf);

    const record = {
      id,
      ownerId: req.user.id,
      storageBytes: audioBuf.length,
      filename,
      audioUrl: `/uploads/audio/${filename}`,
      mimeType: mimeType.slice(0, 60),
      duration: Number(duration) || 3,
      pitchRate: Number(pitchRate) || 1.0,
      transcript: String(transcript || '').slice(0, 2000),
      actorName: String(actorName || '').slice(0, 80),
      // Mouth shapes, at most 30 a second for 20 minutes
      lipSyncEnvelope: (Array.isArray(lipSyncEnvelope) ? lipSyncEnvelope : []).slice(0, 36000).map((v) => String(v).slice(0, 12)),
      createdAt: new Date().toISOString(),
    };

    const db = loadDb();
    db.voices.unshift(record);
    addStorageUsage(db, req.user.id, audioBuf.length);
    saveDb(db);

    res.status(201).json(record);
  } catch (err) {
    console.error('Saving a voice failed:', err.message);
    res.status(500).json({ error: 'ভয়েস সেভ করা যায়নি। আবার চেষ্টা করুন।' });
  }
});

// Only the user's own recordings
app.get('/api/v1/voice', requireAuth, (req, res) => {
  res.json(loadDb().voices.filter((v) => v.ownerId === req.user.id));
});

// ---------------------------------------------------------------------------
// Bangla AI voice (Azure AI Speech). Audio goes straight back to the user's
// device; nothing is stored on the server except the character counts.
// ---------------------------------------------------------------------------
function getTtsConfig() {
  return azureTts.readConfig(process.env, azureTts.loadSaved(AZURE_KEY_PATH));
}

app.get('/api/v1/tts/config', requireAuth, (req, res) => {
  const config = getTtsConfig();
  res.setHeader('Cache-Control', 'no-store');
  // Voices are always listed: a user can bring their own key
  res.json({
    enabled: config.enabled,
    voices: azureTts.VOICES,
    maxChars: azureTts.MAX_CHARS,
    remainingToday: azureTts.remainingToday(loadDb(), req.user.id, config),
  });
});

// A user's own key is used for this one call only: it is never stored or logged,
// and does not count towards the site's limits.
const siteLimitUnlessOwnKey = (req, res, next) =>
  req.body?.azureKey ? next() : ttsSiteRateLimit(req, res, next);
const ttsPace = (req, res, next) =>
  (req.body?.azureKey ? ttsOwnKeyRateLimit : ttsUserRateLimit)(req, res, next);

app.post('/api/v1/tts', requireAuth, ttsPace, siteLimitUnlessOwnKey, async (req, res) => {
  const usesOwnKey = Boolean(req.body?.azureKey);
  const config = getTtsConfig();
  if (!usesOwnKey && !config.enabled) return res.status(503).json({ error: 'AI ভয়েস এখনো চালু করা হয়নি।' });
  if (!formatPublicUser(req.user).permissions.canAiVoice) {
    return res.status(403).json({ error: 'অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।' });
  }

  const userId = req.user.id;
  let reserved = 0;
  try {
    const own = azureTts.readOwnConfig(req.body);
    const { ssml, chars } = azureTts.buildRequest(req.body);
    if (own) {
      const audio = await azureTts.synthesize(ssml, own);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      return res.send(audio);
    }

    const db = loadDb();
    azureTts.reserve(db, userId, chars, config);
    saveDb(db);
    reserved = chars;

    const audio = await azureTts.synthesize(ssml, config);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Voice-Remaining', azureTts.remainingToday(loadDb(), userId, config));
    res.send(audio);
  } catch (err) {
    if (reserved) {
      const db = loadDb();
      azureTts.refund(db, userId, reserved);
      saveDb(db);
    }
    if (!(err instanceof azureTts.TtsError)) console.error('TTS failed:', err.message);
    if (usesOwnKey && err.status === 503) {
      return res.status(400).json({ error: 'Azure আপনার key বা region মানেনি। দুটোই মিলিয়ে দেখুন।' });
    }
    res.status(err.status || 500).json({
      error: err instanceof azureTts.TtsError ? err.message : 'ভয়েস তৈরি করা যায়নি। আবার চেষ্টা করুন।',
    });
  }
});

// ---------------------------------------------------------------------------
// OpenRouter API Key Integration: Free Voice Models Discovery & TTS Generation
// ---------------------------------------------------------------------------
function wrapPcm16ToWavBuffer(pcmBuffer, sampleRate = 24000, numChannels = 1) {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // 16-bit
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Detects the real audio container from raw bytes and converts anything the browser
 * cannot decode (raw PCM, JSON-wrapped base64) into a playable WAV/MP3 buffer.
 */
function normalizeSpeechAudioBuffer(rawBuf, contentType = '') {
  const ct = String(contentType || '').toLowerCase();
  const head4 = rawBuf.slice(0, 4).toString('latin1');
  const b0 = rawBuf[0];
  const b1 = rawBuf[1];

  // JSON wrapper (e.g. { audio: "<base64>" } or { data: "<base64>" })
  if (ct.includes('json') || b0 === 0x7b /* '{' */) {
    try {
      const j = JSON.parse(rawBuf.toString('utf8'));
      const b64 =
        j.audio || j.data || j.audio_base64 || j.b64_json || j?.output?.audio || j?.result?.audio;
      if (typeof b64 === 'string' && b64.length > 32) {
        const clean = b64.includes(',') ? b64.split(',')[1] : b64;
        return normalizeSpeechAudioBuffer(Buffer.from(clean, 'base64'), j.mime_type || j.format || '');
      }
      const errMsg = j?.error?.message || j?.message || 'Speech API returned JSON without audio';
      throw new Error(errMsg);
    } catch (e) {
      if (e instanceof SyntaxError) {
        // not JSON after all -> fall through
      } else {
        throw e;
      }
    }
  }

  if (head4 === 'RIFF') return { buf: rawBuf, mime: 'audio/wav', ext: 'wav' };
  if (head4 === 'OggS') return { buf: rawBuf, mime: 'audio/ogg', ext: 'ogg' };
  if (head4 === 'fLaC') return { buf: rawBuf, mime: 'audio/flac', ext: 'flac' };
  if (head4.startsWith('ID3') || (b0 === 0xff && (b1 & 0xe0) === 0xe0)) {
    return { buf: rawBuf, mime: 'audio/mpeg', ext: 'mp3' };
  }
  if (rawBuf.slice(4, 8).toString('latin1') === 'ftyp') {
    return { buf: rawBuf, mime: 'audio/mp4', ext: 'm4a' };
  }
  if (b0 === 0x1a && b1 === 0x45) return { buf: rawBuf, mime: 'audio/webm', ext: 'webm' };

  // Unknown header => treat as raw 16-bit little-endian PCM and wrap into WAV
  let sampleRate = 24000;
  const rateMatch = ct.match(/rate=(\d+)/);
  if (rateMatch) sampleRate = Number(rateMatch[1]) || 24000;
  const evenLen = rawBuf.length - (rawBuf.length % 2);
  return {
    buf: wrapPcm16ToWavBuffer(rawBuf.slice(0, evenLen), sampleRate, 1),
    mime: 'audio/wav',
    ext: 'wav',
  };
}

function checkModelIsFree(m) {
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

function sanitizeOpenRouterKey(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let k = raw.trim().replace(/^["']+|["']+$/g, '').trim();
  if (k.toLowerCase().startsWith('bearer ')) {
    k = k.slice(7).trim();
  }
  return k;
}

async function handleOpenRouterModels(req, res) {
  const apiKey = sanitizeOpenRouterKey(
    req.headers['x-openrouter-key'] || req.body?.apiKey || ''
  );

  if (!apiKey) {
    return res.status(400).json({ error: 'OpenRouter API key দিন (sk-or-v1-...)' });
  }

  try {
    const authHeaders = {
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'http://localhost:4000',
      'X-Title': 'ToonGram 2D Animation Studio',
    };

    // 1. Validate API Key against OpenRouter's /api/v1/key endpoint
    const keyCheck = await fetch('https://openrouter.ai/api/v1/key', {
      headers: authHeaders,
    });
    if (keyCheck.status === 401 || keyCheck.status === 403) {
      const errJson = await keyCheck.json().catch(() => ({}));
      return res.status(401).json({
        error:
          errJson?.error?.message ||
          'OpenRouter API Key সঠিক নয় বা মেয়াদ শেষ হয়েছে (Invalid API Key)।',
      });
    }
    const keyInfoJson = keyCheck.ok ? await keyCheck.json().catch(() => ({})) : {};

    // 2. Fetch speech catalog, speech modality, audio modality, and general free models
    const [speechCatRes, speechRes, audioRes, generalRes] = await Promise.all([
      fetch('https://openrouter.ai/api/v1/audio/speech/models', {
        headers: authHeaders,
      }).catch(() => null),
      fetch('https://openrouter.ai/api/v1/models?output_modalities=speech', {
        headers: authHeaders,
      }).catch(() => null),
      fetch('https://openrouter.ai/api/v1/models?output_modalities=audio', {
        headers: authHeaders,
      }).catch(() => null),
      fetch('https://openrouter.ai/api/v1/models', {
        headers: authHeaders,
      }).catch(() => null),
    ]);

    const speechCatJson = speechCatRes?.ok ? await speechCatRes.json().catch(() => ({})) : {};
    const speechCatList = Array.isArray(speechCatJson)
      ? speechCatJson
      : speechCatJson.data || speechCatJson.models || [];
    const speechList = speechRes?.ok ? (await speechRes.json()).data || [] : [];
    const audioList = audioRes?.ok ? (await audioRes.json()).data || [] : [];
    const generalList = generalRes?.ok ? (await generalRes.json()).data || [] : [];

    const modelMap = new Map();

    const upsert = (m, explicitVoiceCap) => {
      if (!m || !m.id) return;
      const lowerId = String(m.id).toLowerCase();
      // Exclude STT-only transcription models from TTS voice picker
      if (lowerId.includes('transcribe') || lowerId.includes('whisper') || lowerId.includes('scribe')) {
        return;
      }

      const outMods = (m.architecture?.output_modalities || []).map((x) =>
        String(x).toLowerCase()
      );
      let voiceCapability = explicitVoiceCap || null;
      if (!voiceCapability) {
        if (outMods.includes('speech')) voiceCapability = 'speech';
        else if (outMods.includes('audio')) voiceCapability = 'audio';
        else voiceCapability = 'prompt-tts';
      }

      const isFree = checkModelIsFree(m);
      if (voiceCapability === 'prompt-tts' && !isFree) return;

      const supportedVoices = Array.isArray(m.voices)
        ? m.voices.map((v) => (typeof v === 'string' ? { id: v, label: v } : { id: v.id || v.voice_id || v.name, label: v.name || v.id }))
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
      if (isFree && (voiceCapability === 'speech' || voiceCapability === 'audio')) {
        tier = 1; // TOP: Free Native Voice/Audio Models!
      } else if (isFree) {
        tier = 2; // Free AI Models (Prompt + Browser TTS)
      } else if (voiceCapability === 'speech') {
        tier = 3; // Dedicated Speech TTS Models
      } else {
        tier = 4; // Multimodal Audio Models
      }

      modelMap.set(m.id, {
        id: m.id,
        name: m.name || m.id,
        isFree,
        voiceCapability,
        tier,
        voices: supportedVoices,
        outputModalities: outMods,
        pricing: m.pricing || {},
      });
    };

    speechCatList.forEach((m) => upsert(m, 'speech'));
    speechList.forEach((m) => upsert(m, 'speech'));
    audioList.forEach((m) => upsert(m, 'audio'));
    generalList.forEach((m) => upsert(m, null));

    const sortedModels = Array.from(modelMap.values()).sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.id === 'openrouter/free') return -1;
      if (b.id === 'openrouter/free') return 1;
      return a.name.localeCompare(b.name);
    });

    res.json({
      ok: true,
      keyLabel: keyInfoJson?.data?.label || 'Connected',
      isFreeTier: Boolean(keyInfoJson?.data?.is_free_tier),
      totalCount: sortedModels.length,
      freeCount: sortedModels.filter((m) => m.isFree).length,
      voiceNativeCount: sortedModels.filter(
        (m) => m.voiceCapability === 'speech' || m.voiceCapability === 'audio'
      ).length,
      models: sortedModels,
    });
  } catch (err) {
    console.error('OpenRouter models failed:', err.message);
    res.status(502).json({ error: 'OpenRouter-এ যোগাযোগ করা যাচ্ছে না। একটু পরে চেষ্টা করুন।' });
  }
}

app.post('/api/v1/openrouter/models', requireAuth, uploadRateLimit, handleOpenRouterModels);
app.get('/api/v1/openrouter/models', requireAuth, uploadRateLimit, handleOpenRouterModels);

/** Listed like every other recording, so it is removed together with its owner. */
function saveTtsAudioWithQuota(userId, filename, buf) {
  const db = loadDb();
  const quotaMsg = quotaError(db, userId, buf.length);
  if (quotaMsg) return quotaMsg;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  addStorageUsage(db, userId, buf.length);
  db.voices.unshift({
    id: path.parse(filename).name,
    ownerId: userId,
    storageBytes: buf.length,
    filename,
    audioUrl: `/uploads/audio/${filename}`,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
  return null;
}

app.post('/api/v1/openrouter/tts', requireAuth, uploadRateLimit, async (req, res) => {
  const {
    apiKey: bodyKey,
    modelId,
    voiceCapability = 'speech',
    voice = 'alloy',
    text = '',
    prompt = '',
    actorName = 'Character',
    characterRole = '',
    sceneName = 'Scene',
    language = 'bn',
  } = req.body || {};

  const apiKey = sanitizeOpenRouterKey(req.headers['x-openrouter-key'] || bodyKey || '');
  if (!apiKey) return res.status(400).json({ error: 'OpenRouter API key দিন (sk-or-v1-...)' });
  if (!modelId) return res.status(400).json({ error: 'Please select an OpenRouter model' });

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': PUBLIC_URL,
    'X-Title': 'ToonGram 2D Animation Studio (cartoon.mehmedit.com)',
  };

  try {
    let targetDialogue = text.trim();

    // Helper: Generate expressive dialogue from prompt if needed via OpenRouter chat
    const generateDialogueViaLLM = async (llmModel) => {
      const langLabel =
        language === 'bn'
          ? 'natural spoken Bengali (বাংলা script)'
          : language === 'en'
          ? 'natural spoken English'
          : 'natural spoken Banglish (Bengali written in English letters)';
      const topic = prompt.trim() || targetDialogue || `a friendly moment in ${sceneName}`;
      const sysPrompt = `You write short, vivid 2D cartoon voiceover dialogue for one character. Reply ONLY with the exact spoken line (1-2 sentences, no quotation marks, no stage directions). Language: ${langLabel}.`;
      const usrPrompt = `Character: ${actorName} (${characterRole || 'character'}). Scene: ${sceneName}. Topic/Prompt: ${topic}`;

      const chatResp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: llmModel,
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: usrPrompt },
          ],
          max_tokens: 160,
        }),
      });
      if (!chatResp.ok) {
        const errTxt = await chatResp.text();
        throw new Error(`OpenRouter model error (${chatResp.status}): ${errTxt.slice(0, 140)}`);
      }
      const chatData = await chatResp.json();
      const line = chatData?.choices?.[0]?.message?.content?.trim();
      return line ? line.replace(/^["']|["']$/g, '') : topic;
    };

    // CASE 1: Free Prompt-to-Dialogue LLM Model (voices on client with Free Browser TTS)
    if (voiceCapability === 'prompt-tts') {
      const aiDialogue = await generateDialogueViaLLM(modelId);
      return res.json({
        ok: true,
        mode: 'openrouter-script-tts',
        modelId,
        dialogue: aiDialogue,
      });
    }

    // If user entered a topic prompt without script text yet, use free router to craft line
    if (!targetDialogue && prompt.trim()) {
      try {
        targetDialogue = await generateDialogueViaLLM('openrouter/free');
      } catch {
        targetDialogue = prompt.trim();
      }
    }
    if (!targetDialogue) {
      return res.status(400).json({ error: 'Please enter a prompt or dialogue text' });
    }

    // CASE 2: Dedicated Speech TTS Endpoint (/api/v1/audio/speech)
    if (voiceCapability === 'speech') {
      const OPENAI_PRESET_VOICES = new Set([
        'alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'coral', 'sage', 'ash',
      ]);
      const isOpenAiModel = String(modelId).toLowerCase().startsWith('openai/');
      const requestedVoice = (voice || '').trim();

      // Only send OpenAI voice names to OpenAI models; omit for Fish Audio / other providers unless custom ID given
      const shouldIncludeVoice =
        requestedVoice &&
        requestedVoice !== 'auto' &&
        (isOpenAiModel || !OPENAI_PRESET_VOICES.has(requestedVoice.toLowerCase()));

      const speechBody = {
        model: modelId,
        input: targetDialogue,
        response_format: 'mp3',
        ...(shouldIncludeVoice ? { voice: requestedVoice } : {}),
      };

      const callSpeech = (body) =>
        fetch('https://openrouter.ai/api/v1/audio/speech', {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        });

      let speechResp = await callSpeech(speechBody);

      // Retry 1: drop custom voice (Reference not found)
      if (!speechResp.ok && speechResp.status === 400 && speechBody.voice) {
        const { voice: _v, ...noVoice } = speechBody;
        speechResp = await callSpeech(noVoice);
      }
      // Retry 2: drop response_format if provider rejects mp3
      if (!speechResp.ok && speechResp.status === 400) {
        speechResp = await callSpeech({ model: modelId, input: targetDialogue });
      }

      if (!speechResp.ok) {
        const errText = await speechResp.text();
        return res.status(speechResp.status).json({
          error: `OpenRouter Speech Error (${speechResp.status})`,
          details: errText.slice(0, 220),
        });
      }

      const contentType = speechResp.headers.get('content-type') || '';
      const arrBuf = await speechResp.arrayBuffer();
      const rawBuf = Buffer.from(arrBuf);
      if (rawBuf.length < 64) {
        return res.status(502).json({
          error: 'OpenRouter speech returned empty audio. Onno model try korun.',
        });
      }

      let normalized;
      try {
        normalized = normalizeSpeechAudioBuffer(rawBuf, contentType);
      } catch (normErr) {
        return res.status(502).json({ error: `OpenRouter speech: ${normErr.message}` });
      }

      const id = `or-${crypto.randomUUID()}`;
      const filename = `${id}.${normalized.ext}`;
      const ttsQuotaMsg = saveTtsAudioWithQuota(req.user.id, filename, normalized.buf);
      if (ttsQuotaMsg) return res.status(413).json({ error: ttsQuotaMsg });

      return res.json({
        ok: true,
        mode: 'openrouter-audio',
        modelId,
        dialogue: targetDialogue,
        mimeType: normalized.mime,
        audioUrl: `/uploads/audio/${filename}`,
        audioBase64: `data:${normalized.mime};base64,${normalized.buf.toString('base64')}`,
      });
    }

    // CASE 3: Multimodal Audio Output Model (/api/v1/chat/completions with modalities: ['text','audio'])
    const streamResp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: modelId,
        modalities: ['text', 'audio'],
        audio: { voice: voice || 'alloy', format: 'pcm16' },
        stream: true,
        messages: [
          {
            role: 'system',
            content:
              'Read the exact line provided by the user aloud naturally and expressively as the character. Do not add extra commentary.',
          },
          {
            role: 'user',
            content: targetDialogue,
          },
        ],
      }),
    });

    if (!streamResp.ok) {
      const errBody = await streamResp.text();
      return res.status(streamResp.status).json({
        error: `OpenRouter TTS failed (${streamResp.status})`,
        details: errBody.slice(0, 220),
      });
    }

    const bodyText = await streamResp.text();
    const audioChunks = [];
    let transcriptAcc = '';

    for (const line of bodyText.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const delta = parsed?.choices?.[0]?.delta;
        const msg = parsed?.choices?.[0]?.message;
        const b64 = delta?.audio?.data || msg?.audio?.data;
        if (b64) audioChunks.push(Buffer.from(b64, 'base64'));
        const tr = delta?.audio?.transcript || delta?.content || msg?.audio?.transcript || '';
        if (tr) transcriptAcc += tr;
      } catch {}
    }

    if (audioChunks.length === 0) {
      // Model returned text without audio chunks -> fallback gracefully to script + client TTS
      return res.json({
        ok: true,
        mode: 'openrouter-script-tts',
        modelId,
        dialogue: transcriptAcc.trim() || targetDialogue,
      });
    }

    const pcmBuf = Buffer.concat(audioChunks);
    const wavBuf = wrapPcm16ToWavBuffer(pcmBuf, 24000, 1);
    const id = `or-${crypto.randomUUID()}`;
    const filename = `${id}.wav`;
    const wavQuotaMsg = saveTtsAudioWithQuota(req.user.id, filename, wavBuf);
    if (wavQuotaMsg) return res.status(413).json({ error: wavQuotaMsg });

    return res.json({
      ok: true,
      mode: 'openrouter-audio',
      modelId,
      dialogue: transcriptAcc.trim() || targetDialogue,
      mimeType: 'audio/wav',
      audioUrl: `/uploads/audio/${filename}`,
      audioBase64: `data:audio/wav;base64,${wavBuf.toString('base64')}`,
    });
  } catch (err) {
    console.error('OpenRouter voice failed:', err.message);
    res.status(502).json({ error: 'OpenRouter থেকে ভয়েস তৈরি করা যায়নি। অন্য মডেল দিয়ে চেষ্টা করুন।' });
  }
});

// Serve pre-generated AI Bangla story voices in both dev & production
const STORY_VOICES_PUBLIC = path.join(__dirname, '..', 'client', 'public', 'story-voices');
if (fs.existsSync(STORY_VOICES_PUBLIC)) {
  app.use(
    '/story-voices',
    // A changed voice always gets a new file name, so devices may keep these for good
    express.static(STORY_VOICES_PUBLIC, { maxAge: '365d', immutable: true }),
    (req, res) => res.sendStatus(404)
  );
}

app.use(
  createPublicPages({
    getSettings: () => loadDb().settings,
    publicUrl: PUBLIC_URL,
    onProduction: (req) => req.hostname === PUBLIC_DOMAIN,
  })
);

// Serve production frontend with aggressive browser caching for hashed assets
// so repeat visits load 100% from Browser/Phone Cache without taxing Hostinger!
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(CLIENT_DIST)) {
  app.use(
    '/assets',
    express.static(path.join(CLIENT_DIST, 'assets'), {
      maxAge: '365d',
      immutable: true,
    }),
    // Never answer with the page itself: devices would keep it as if it were the script
    (req, res) => res.sendStatus(404)
  );
  // AdSense checks who owns the site from this tag. The sign-in page itself carries no ads.
  const shell = fs.readFileSync(path.join(CLIENT_DIST, 'index.html'), 'utf8');
  app.get('/', (req, res) => {
    const { publisherId } = readAdsense(loadDb().settings);
    const tag = publisherId ? `<meta name="google-adsense-account" content="ca-pub-${publisherId}" />\n  ` : '';
    res.setHeader('Cache-Control', 'no-cache');
    res.type('html').send(homePage(shell, loadDb().settings, PUBLIC_URL).replace('</head>', () => `${tag}</head>`));
  });
  app.use(
    '/story-art',
    express.static(path.join(CLIENT_DIST, 'story-art'), { maxAge: '30d' }),
    (req, res) => res.sendStatus(404)
  );
  app.use(
    express.static(CLIENT_DIST, {
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('sw.js') || filePath.endsWith('firebase-messaging-sw.js') || filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
        if (filePath.endsWith('index.html')) res.setHeader('X-Robots-Tag', 'noindex');
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    // Any other address opens the studio too, but search engines must see that it is no page of its own
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('X-Robots-Tag', 'noindex');
    // A missing file is not answered with a page
    if (path.extname(req.path)) return res.sendStatus(404);
    return res.status(404).sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Tells the visitor that something failed, and nothing about the inside of the server
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error('Request failed:', req.method, req.path, err.message);
  const error =
    status === 413 ? 'ফাইলটা অনেক বড়।' : status < 500 ? 'রিকোয়েস্ট ঠিক নেই।' : 'সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।';
  return res.status(status).json({ error });
});

app.listen(PORT, () => {
  console.log(`ToonGram 2D REST API server running at http://localhost:${PORT}`);
});
