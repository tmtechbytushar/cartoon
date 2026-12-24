import React, { useEffect, useState } from 'react';
import { Search, Share2, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { adminRemoveShareImage, adminSaveSeo, adminSaveShareImage } from '../api';
import { SearchConsoleGuide } from './VoiceKeyGuide';

const bn = (n) => Number(n).toLocaleString('bn-BD', { useGrouping: false });
// About what a search result shows before it cuts the text
const SHOWN = { title: 60, description: 155 };

/** 1200x630 is the size link previews use. Cropped and shrunk here, so the server only gets a small file. */
async function toShareImage(file) {
  const picture = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1200, 630];
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1200, 630);
  const scale = Math.max(1200 / picture.width, 630 / picture.height);
  const [w, h] = [picture.width * scale, picture.height * scale];
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, (1200 - w) / 2, (630 - h) / 2, w, h);
  picture.close();
  for (const quality of [0.86, 0.7, 0.5]) {
    const data = canvas.toDataURL('image/jpeg', quality);
    if (data.length < 760000) return data;
  }
  return canvas.toDataURL('image/jpeg', 0.35);
}

export default function SeoPanel({ initial, onShowToast }) {
  const [seo, setSeo] = useState(initial);
  const [path, setPath] = useState('/');
  const [saving, setSaving] = useState(false);
  const [savingImage, setSavingImage] = useState(false);

  // A refresh of the panel brings a new copy from the server
  useEffect(() => setSeo(initial), [initial]);

  const page = seo.pageList.find((p) => p.path === path);
  const own = seo.pages[path] || {};
  const shown = { title: own.title || page.title, description: own.description || page.description };
  const host = seo.siteUrl.replace(/^https?:\/\//, '');
  const setOwn = (key, value) => setSeo((s) => ({ ...s, pages: { ...s.pages, [path]: { ...s.pages[path], [key]: value } } }));
  const setField = (key) => (e) => setSeo((s) => ({ ...s, [key]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { indexing, pages, googleCode, bingCode, facebookUrl, youtubeUrl } = seo;
      setSeo(await adminSaveSeo({ indexing, pages, googleCode, bingCode, facebookUrl, youtubeUrl }));
      onShowToast?.('SEO সেটিংস সেভ হয়েছে');
    } catch (err) {
      onShowToast?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const changeImage = async (work) => {
    setSavingImage(true);
    try {
      const { shareImageUrl, ownShareImage } = await work();
      setSeo((s) => ({ ...s, shareImageUrl, ownShareImage }));
      onShowToast?.('শেয়ারের ছবি বদলেছে');
    } catch (err) {
      onShowToast?.(err.message, 'error');
    } finally {
      setSavingImage(false);
    }
  };

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    changeImage(async () => {
      const data = await toShareImage(file).catch(() => {
        throw new Error('ছবিটা পড়া যাচ্ছে না। JPG, PNG বা WebP দিন।');
      });
      return adminSaveShareImage(data);
    });
  };

  const field = (key, label, placeholder, note) => (
    <div className="seo-field">
      <label className="field-label" htmlFor={`seo-${key}`}>{label}</label>
      <input
        id={`seo-${key}`} type="text" className="studio-input" autoComplete="off"
        placeholder={placeholder} value={seo[key]} onChange={setField(key)}
      />
      {note && <p className="helper-note">{note}</p>}
    </div>
  );

  const counter = (key) => (
    <span className={shown[key].length > SHOWN[key] ? 'seo-count long' : 'seo-count'}>
      {bn(shown[key].length)} / {bn(SHOWN[key])}
    </span>
  );

  return (
    <form className="admin-section seo-panel" onSubmit={handleSave}>
      <div className="admin-card-box">
        <h4><Search size={15} className="accent-icon" /> পাতার শিরোনাম ও বিবরণ</h4>
        <label className="field-label" htmlFor="seo-page">কোন পাতা</label>
        <select id="seo-page" className="studio-input" value={path} onChange={(e) => setPath(e.target.value)}>
          {seo.pageList.map((p) => (
            <option key={p.path} value={p.path}>
              {p.name}{seo.pages[p.path]?.title || seo.pages[p.path]?.description ? ' (বদলানো)' : ''}
            </option>
          ))}
        </select>

        <div className="seo-label-row">
          <label className="field-label" htmlFor="seo-title">শিরোনাম</label>{counter('title')}
        </div>
        <input
          id="seo-title" type="text" className="studio-input" maxLength={120} autoComplete="off"
          placeholder={page.title} value={own.title || ''} onChange={(e) => setOwn('title', e.target.value)}
        />
        <div className="seo-label-row">
          <label className="field-label" htmlFor="seo-description">বিবরণ</label>{counter('description')}
        </div>
        <textarea
          id="seo-description" className="studio-input" rows={3} maxLength={320}
          placeholder={page.description} value={own.description || ''} onChange={(e) => setOwn('description', e.target.value)}
        />
        <p className="helper-note">
          খালি রাখলে সাইটের নিজের লেখাটাই থাকবে। মানুষ যে কথা লিখে খোঁজে, সেটা শিরোনামের শুরুতে রাখুন। প্রতিটা পাতার শিরোনাম আলাদা হওয়া ভালো।
        </p>

        <p className="field-label">Google-এ মোটামুটি এমন দেখাবে</p>
        <div className="seo-result">
          <cite>{host}{path === '/' ? '' : path.replace(/\//g, ' › ')}</cite>
          <strong>{shown.title}</strong>
          <p>{shown.description}</p>
        </div>
      </div>

      <div className="admin-card-box">
        <h4><Share2 size={15} className="accent-icon" /> লিঙ্ক শেয়ার করলে যে ছবি আসে</h4>
        <img className="seo-share" src={seo.shareImageUrl} alt="শেয়ারের ছবি" width="1200" height="630" />
        <div className="seo-buttons">
          <label className={`btn-secondary ${savingImage ? 'is-busy' : ''}`}>
            <Upload size={14} /> {savingImage ? 'বদলাচ্ছে…' : 'নতুন ছবি দিন'}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImage} disabled={savingImage} />
          </label>
          {seo.ownShareImage && (
            <button type="button" className="btn-secondary" disabled={savingImage} onClick={() => changeImage(adminRemoveShareImage)}>
              <Trash2 size={14} /> আগের ছবিতে ফিরুন
            </button>
          )}
        </div>
        <p className="helper-note">
          Facebook, WhatsApp আর Messenger-এ সাইটের লিঙ্ক দিলে এটা দেখায়। গল্পের পাতায় সেই গল্পের নিজের ছবি আসে। ছবি নিজে থেকেই ১২০০×৬৩০ মাপে কাটা হয়।
        </p>
      </div>

      <div className="admin-card-box">
        <h4><ShieldCheck size={15} className="accent-icon" /> Google ও Bing-এ যাচাই</h4>
        <SearchConsoleGuide siteUrl={seo.siteUrl} />
        {field('googleCode', 'Google যাচাইয়ের কোড', '<meta name="google-site-verification" content="…" />', 'Search Console-এর HTML tag পুরোটাই পেস্ট করতে পারেন।')}
        {field('bingCode', 'Bing যাচাইয়ের কোড', '<meta name="msvalidate.01" content="…" />', 'না লাগলে খালি রাখুন।')}
        <p className="helper-note">
          সাইটম্যাপ নিজে থেকেই তৈরি হয়: <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">{host}/sitemap.xml</a>
        </p>
      </div>

      <div className="admin-card-box">
        <h4>আপনার পেজ ও চ্যানেল</h4>
        {field('facebookUrl', 'Facebook পেজ', 'https://www.facebook.com/yourpage')}
        {field('youtubeUrl', 'YouTube চ্যানেল', 'https://www.youtube.com/@yourchannel', 'এতে Google বোঝে সাইট আর এই পেজগুলো একই প্রতিষ্ঠানের।')}
        <label className="seo-check">
          <input type="checkbox" checked={seo.indexing} onChange={(e) => setSeo((s) => ({ ...s, indexing: e.target.checked }))} />
          Google-সহ সার্চে সাইট দেখাও
        </label>
        {!seo.indexing && (
          <p className="seo-warning" role="alert">এটা বন্ধ রেখে সেভ করলে পুরো সাইট ধীরে ধীরে Google থেকে সরে যাবে।</p>
        )}
      </div>

      <button type="submit" className="btn-primary btn-full seo-save" disabled={saving}>
        {saving ? 'সেভ হচ্ছে…' : 'সেভ করুন'}
      </button>
    </form>
  );
}
