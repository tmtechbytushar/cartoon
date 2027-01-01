// Dynamic Firebase Web Push (FCM) & Realtime Notification Client
// Loads Firebase SDK from Google's global CDN (gstatic.com) only when configured,
// putting zero bundle/bandwidth pressure on Hostinger!

import { fetchPublicFirebaseConfig, registerUserFcmToken } from './api';

const FB_CDN_BASE = 'https://www.gstatic.com/firebasejs/10.14.1';

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') return reject(new Error('No DOM'));
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') return resolve();
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)));
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => {
      s.dataset.loaded = '1';
      resolve();
    };
    s.onerror = () => {
      s.remove(); // or the next try would wait for it forever
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(s);
  });
}

let firebaseAppInstance = null;
let messagingInstance = null;

export async function initFirebasePushForUser({ onForegroundNotification } = {}) {
  try {
    const cfg = await fetchPublicFirebaseConfig();
    if (!cfg?.enabled || !cfg.webConfig?.apiKey) {
      return { enabled: false, subscribed: false, reason: 'not-configured' };
    }

    await loadScriptOnce(`${FB_CDN_BASE}/firebase-app-compat.js`);
    await loadScriptOnce(`${FB_CDN_BASE}/firebase-messaging-compat.js`);

    if (!window.firebase) {
      return { enabled: false, subscribed: false, reason: 'sdk-unavailable' };
    }

    if (!firebaseAppInstance) {
      if (window.firebase.apps && window.firebase.apps.length > 0) {
        firebaseAppInstance = window.firebase.app();
      } else {
        firebaseAppInstance = window.firebase.initializeApp(cfg.webConfig);
      }
    }

    const isSupported = window.firebase.messaging?.isSupported
      ? window.firebase.messaging.isSupported()
      : 'Notification' in window && 'serviceWorker' in navigator;

    if (!isSupported) {
      return { enabled: true, subscribed: false, reason: 'browser-unsupported' };
    }

    if (!messagingInstance) {
      messagingInstance = window.firebase.messaging();
      messagingInstance.onMessage((payload) => {
        const notif = payload?.notification || payload?.data || {};
        if (onForegroundNotification) {
          onForegroundNotification({
            id: payload?.data?.notifId || `fcm-${Date.now()}`,
            title: notif.title || 'ToonGram 2D',
            body: notif.body || '',
            link: payload?.data?.link || '',
            type: payload?.data?.type || 'info',
            createdAt: new Date().toISOString(),
          });
        }
      });
    }

    // If user already granted Notification permission, silently register FCM token right away
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const token = await requestAndRegisterFcmToken(cfg.vapidKey);
      return { enabled: true, subscribed: Boolean(token), token };
    }

    return {
      enabled: true,
      subscribed: false,
      permission: typeof Notification !== 'undefined' ? Notification.permission : 'default',
      vapidKey: cfg.vapidKey || '',
    };
  } catch (err) {
    return { enabled: false, subscribed: false, error: err.message };
  }
}

export async function requestAndRegisterFcmToken(vapidKeyOverride = '') {
  if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
    throw new Error('আপনার ব্রাউজারে Web Push Notification সাপোর্ট নেই।');
  }

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    throw new Error('Notification পারমিশন Allow করা হয়নি। ব্রাউজার সেটিংস থেকে Allow করুন।');
  }

  const cfg = await fetchPublicFirebaseConfig();
  if (!cfg?.enabled || !cfg.webConfig?.apiKey) {
    // Native browser notifications allowed even before Firebase Web Config is saved
    return 'native-browser-granted';
  }

  await loadScriptOnce(`${FB_CDN_BASE}/firebase-app-compat.js`);
  await loadScriptOnce(`${FB_CDN_BASE}/firebase-messaging-compat.js`);

  if (!firebaseAppInstance) {
    firebaseAppInstance =
      window.firebase.apps?.length > 0
        ? window.firebase.app()
        : window.firebase.initializeApp(cfg.webConfig);
  }
  if (!messagingInstance) {
    messagingInstance = window.firebase.messaging();
  }

  const swReg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  const vapidKey = vapidKeyOverride || cfg.vapidKey || undefined;
  const token = await messagingInstance.getToken({
    serviceWorkerRegistration: swReg,
    ...(vapidKey ? { vapidKey } : {}),
  });

  if (token) {
    await registerUserFcmToken(token);
  }
  return token;
}
