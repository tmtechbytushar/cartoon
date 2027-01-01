import React, { useState } from 'react';
import { Download, X, Zap } from 'lucide-react';

const APK_URL = 'https://github.com/tmtechbytushar/toongram-app/raw/main/ToonGram-1.1.0.apk';
const QUIET_UNTIL = 'toongram_app_popup_quiet_until';
const DAY_MS = 24 * 60 * 60 * 1000;

// An APK installs only on Android, so an iPhone is not sent to a file it cannot open
const shouldShow = () => {
  if (!/Android/i.test(navigator.userAgent)) return false;
  try {
    return Date.now() > Number(localStorage.getItem(QUIET_UNTIL) || 0);
  } catch {
    return true;
  }
};

/** Full screen on Android phones: the same studio as an app. A tap anywhere downloads it. */
export default function AppPopup() {
  const [open, setOpen] = useState(shouldShow);
  if (!open) return null;

  const close = (days) => {
    try {
      localStorage.setItem(QUIET_UNTIL, String(Date.now() + days * DAY_MS));
    } catch {}
    setOpen(false);
  };

  return (
    <div className="app-popup" role="dialog" aria-modal="true" aria-labelledby="app-popup-title">
      <a className="app-popup-body" href={APK_URL} onClick={() => close(30)}>
        <img className="app-popup-icon" src="/icon-192.png" alt="" width="112" height="112" />
        <span className="app-popup-name">2D Cartoon App</span>
        <strong id="app-popup-title" className="app-popup-title">
          <Zap size={30} aria-hidden="true" /> আরো স্মুথ এবং ফাস্ট
        </strong>
        <span className="app-popup-text">এখন চলবে আপনার মোবাইল অ্যাপেই</span>
        <span className="app-popup-btn">
          <Download size={22} aria-hidden="true" /> এখন ডাউনলোড করুন
        </span>
        <small>Android • প্রায় ২২ MB • ফ্রি</small>
      </a>
      <button type="button" className="app-popup-close" aria-label="বন্ধ করুন" autoFocus onClick={() => close(3)}>
        <X size={24} />
      </button>
    </div>
  );
}
