import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppWindow, ArrowDown, ArrowUp, Eye, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { adminSavePopupImage, adminSavePopups } from '../api';
import PopupView from './PopupView';

const AUDIENCES = { android: 'শুধু Android ফোন', iphone: 'শুধু iPhone / iPad', phone: 'সব মোবাইল', computer: 'শুধু কম্পিউটার', all: 'সবাই' };
const STYLES = { full: 'পুরো স্ক্রিন', card: 'মাঝখানে ছোট বক্স' };
const COLORS = { purple: 'বেগুনি', blue: 'নীল', green: 'সবুজ', red: 'লাল', dark: 'কালো' };
const NEW = {
  enabled: true, audience: 'all', style: 'card', color: 'blue', image: '', label: '', title: '', text: '', button: '', note: '',
  link: '', closeDays: 3, tapDays: 30, from: '', until: '', round: 0,
};

/** Shrunk here, so that the server only gets a small file. Keeps see-through parts where the browser can. */
async function smallPicture(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(picture.width * scale), Math.round(picture.height * scale)];
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  for (const [type, quality] of [['image/webp', 0.86], ['image/webp', 0.6], ['image/jpeg', 0.8], ['image/jpeg', 0.5]]) {
    const data = canvas.toDataURL(type, quality);
    if (data.length < 700000) return data;
  }
  throw new Error('ছবিটা অনেক বড়।');
}

export default function PopupsPanel({ initial, onSaved, onShowToast }) {
  const [list, setList] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [openId, setOpenId] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(list) !== JSON.stringify(saved);

  // A refresh of the panel brings a new copy from the server
  useEffect(() => { setList(initial); setSaved(initial); }, [initial]);

  const change = (id, more) => setList((all) => all.map((p) => (p.id === id ? { ...p, ...more } : p)));
  const move = (i, by) => setList((all) => {
    const next = [...all];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return next;
  });
  const add = () => {
    const id = crypto.randomUUID();
    setList((all) => [...all, { ...NEW, id }]);
    setOpenId(id);
  };

  const work = async (doing) => {
    setBusy(true);
    try {
      await doing();
    } catch (err) {
      onShowToast?.(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const save = (e) => {
    e.preventDefault();
    work(async () => {
      const now = await adminSavePopups(list);
      setList(now);
      setSaved(now);
      onShowToast?.('পপআপ সেভ হয়েছে। সাইটে ১-২ মিনিটের মধ্যে বদলাবে।');
      await onSaved?.();
    });
  };
  const upload = (id) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) work(async () => {
      const data = await smallPicture(file).catch(() => { throw new Error('ছবিটা পড়া যাচ্ছে না। JPG, PNG বা WebP দিন।'); });
      change(id, { image: await adminSavePopupImage(data) });
    });
  };

  const input = (p, key, label, more = {}) => (
    <div>
      <label className="field-label" htmlFor={`${key}-${p.id}`}>{label}</label>
      <input id={`${key}-${p.id}`} type="text" className="studio-input" autoComplete="off" value={p[key]} onChange={(e) => change(p.id, { [key]: e.target.value })} {...more} />
    </div>
  );
  const select = (p, key, label, options) => (
    <div>
      <label className="field-label" htmlFor={`${key}-${p.id}`}>{label}</label>
      <select id={`${key}-${p.id}`} className="studio-input" value={p[key]} onChange={(e) => change(p.id, { [key]: e.target.value })}>
        {Object.entries(options).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </div>
  );

  return (
    <form className="admin-section popups-panel" onSubmit={save}>
      <div className="admin-card-box">
        <h4><AppWindow size={15} className="accent-icon" /> ওয়েবসাইটের পপআপ</h4>
        <p className="helper-note">একজনের জন্য একাধিক পপআপ চালু থাকলে একটা বন্ধ করার পর পরেরটা আসে, এই তালিকার ক্রমে। Android অ্যাপের ভেতরে এগুলো দেখায় না।</p>

        {list.length === 0 && <p className="helper-note">এখন কোনো পপআপ নেই।</p>}
        {list.map((p, i) => (
          <div key={p.id} className="popup-item">
            <div className="popup-item-head">
              <label className="toggle-row">
                <input type="checkbox" checked={p.enabled} aria-label="চালু" onChange={(e) => change(p.id, { enabled: e.target.checked })} />
                <span><b>{p.title || 'নতুন পপআপ'}</b><small>{p.enabled ? 'চালু' : 'বন্ধ'} • {AUDIENCES[p.audience]}</small></span>
              </label>
              <button type="button" className="btn-secondary" disabled={i === 0} title="আগে দেখান" aria-label="আগে দেখান" onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
              <button type="button" className="btn-secondary" disabled={i === list.length - 1} title="পরে দেখান" aria-label="পরে দেখান" onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
              <button type="button" className="btn-secondary" onClick={() => setPreview(p)}><Eye size={14} /> দেখুন</button>
              <button type="button" className="btn-secondary" aria-expanded={openId === p.id} onClick={() => setOpenId(openId === p.id ? null : p.id)}>{openId === p.id ? 'গুটান' : 'বদলান'}</button>
            </div>

            {openId === p.id && (
              <div className="popup-item-form">
                <div className="popup-grid">
                  {select(p, 'audience', 'কে দেখবে', AUDIENCES)}
                  {select(p, 'style', 'কেমন দেখাবে', STYLES)}
                  {select(p, 'color', 'রং', COLORS)}
                </div>
                {input(p, 'title', 'শিরোনাম', { maxLength: 80, placeholder: 'যেমন: ঈদের নতুন দৃশ্য এসেছে' })}
                <label className="field-label" htmlFor={`text-${p.id}`}>লেখা</label>
                <textarea id={`text-${p.id}`} rows={3} className="studio-textarea" maxLength={400} value={p.text} onChange={(e) => change(p.id, { text: e.target.value })} />
                <div className="popup-grid">
                  {input(p, 'label', 'উপরের ছোট নাম (না দিলেও চলে)', { maxLength: 40 })}
                  {input(p, 'note', 'নিচের ছোট লেখা (না দিলেও চলে)', { maxLength: 80 })}
                </div>
                <div className="popup-grid">
                  {input(p, 'button', 'বাটনের লেখা', { maxLength: 40, placeholder: 'যেমন: এখন দেখুন' })}
                  {input(p, 'link', 'চাপলে কোথায় যাবে', { maxLength: 500, placeholder: 'https://t.me/...' })}
                </div>
                <label className="field-label">ছবি</label>
                <div className="popup-picture-row">
                  {p.image && <img src={p.image} alt="" />}
                  <label className="btn-secondary"><Upload size={14} /> ছবি দিন<input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={upload(p.id)} /></label>
                  {p.image !== '/icon-192.png' && <button type="button" className="btn-secondary" onClick={() => change(p.id, { image: '/icon-192.png' })}>সাইটের আইকন</button>}
                  {p.image && <button type="button" className="btn-secondary" onClick={() => change(p.id, { image: '' })}>ছবি ছাড়া</button>}
                </div>
                <div className="popup-grid">
                  {input(p, 'closeDays', 'X চাপলে কত দিন পর আবার', { type: 'number', min: 0, max: 365, required: true })}
                  {input(p, 'tapDays', 'বাটনে চাপলে কত দিন পর আবার', { type: 'number', min: 0, max: 365, required: true })}
                  {input(p, 'from', 'কবে থেকে (খালি = এখনই)', { type: 'date' })}
                  {input(p, 'until', 'কবে পর্যন্ত (খালি = সব সময়)', { type: 'date' })}
                </div>
                <p className="helper-note">০ দিন মানে প্রতিবার সাইট খুললেই দেখাবে।</p>
                <div className="popup-picture-row">
                  <button type="button" className="btn-secondary" onClick={() => { change(p.id, { round: p.round + 1 }); onShowToast?.('সেভ করলে যারা বন্ধ করেছিল তারাও আবার দেখবে'); }}><RotateCcw size={14} /> সবাইকে আবার দেখান</button>
                  <button type="button" className="btn-secondary popup-delete" onClick={() => window.confirm('এই পপআপ মুছে ফেলবেন?') && setList((all) => all.filter((x) => x.id !== p.id))}><Trash2 size={14} /> মুছুন</button>
                </div>
              </div>
            )}
          </div>
        ))}

        <div className="popup-picture-row">
          <button type="button" className="btn-secondary" disabled={list.length >= 20} onClick={add}><Plus size={14} /> নতুন পপআপ</button>
          <button type="submit" className="btn-primary" disabled={busy || !dirty}>{busy ? 'হচ্ছে…' : 'সেভ করুন'}</button>
          {dirty && <span className="helper-note">সেভ করা বাকি আছে</span>}
        </div>
      </div>
      {preview && createPortal(
        <PopupView popup={{ ...preview, title: preview.title || 'শিরোনাম' }} onClose={() => setPreview(null)} onFollow={(e) => { e.preventDefault(); setPreview(null); }} />,
        document.body
      )}
    </form>
  );
}
