import React, { useEffect } from 'react';
import { ArrowRight, Download, X, Zap } from 'lucide-react';

/** One pop-up window. With a link a tap anywhere on it follows the link. */
export default function PopupView({ popup: p, onClose, onFollow }) {
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const apk = /\.apk($|\?)/i.test(p.link);
  const away = p.link.startsWith('https:') && !apk;
  const Icon = apk ? Download : ArrowRight;
  const inside = (
    <>
      {p.image === '/icon-192.png' && <img className="app-popup-icon" src={p.image} alt="" width="112" height="112" />}
      {p.image && p.image !== '/icon-192.png' && <img className="app-popup-picture" src={p.image} alt="" />}
      {p.label && <span className="app-popup-name">{p.label}</span>}
      <strong id="app-popup-title" className="app-popup-title">
        {p.id === 'app' && <Zap size={30} aria-hidden="true" />} {p.title}
      </strong>
      {p.text && <span className="app-popup-text">{p.text}</span>}
      {p.button && (p.link
        ? <span className="app-popup-btn"><Icon size={22} aria-hidden="true" /> {p.button}</span>
        : <button type="button" className="app-popup-btn" onClick={onClose}>{p.button}</button>)}
      {p.note && <small>{p.note}</small>}
    </>
  );

  return (
    <div className={`app-popup ${p.style} ${p.color}`} role="dialog" aria-modal="true" aria-labelledby="app-popup-title">
      <div className="app-popup-box">
        {p.link
          ? <a className="app-popup-body" href={p.link} onClick={onFollow} {...(away ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inside}</a>
          : <div className="app-popup-body">{inside}</div>}
        <button type="button" className="app-popup-close" aria-label="বন্ধ করুন" autoFocus onClick={onClose}>
          <X size={24} />
        </button>
      </div>
    </div>
  );
}
