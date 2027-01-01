import React, { useEffect, useState } from 'react';
import { CloudUpload, RotateCcw, Table } from 'lucide-react';
import { driveCall } from '../api';
import { DriveGuide } from './VoiceKeyGuide';

const when = (iso) => (iso ? new Date(iso).toLocaleString('bn-BD') : 'এখনো হয়নি');
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');

/** Main admin: a daily copy of the user list in their own Google Drive. */
export default function DriveBackupPanel({ onShowToast, onRestored }) {
  const [drive, setDrive] = useState(null);
  const [clientId, setClientId] = useState('');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copies, setCopies] = useState(null);

  const show = (status) => {
    setDrive(status);
    setClientId(status.clientId);
  };
  const run = async (name, job) => {
    setBusy(name);
    setError('');
    try {
      await job();
    } catch (err) {
      setError(err.message);
      driveCall('GET').then((r) => setDrive(r.drive)).catch(() => {});
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    run('load', async () => show((await driveCall('GET')).drive));
  }, []);

  const save = (more = {}) => driveCall('PUT', '', { clientId, clientSecret: secret, enabled: drive.enabled, ...more });
  const saveClient = (e) => {
    e.preventDefault();
    run('save', async () => {
      show((await save()).drive);
      setSecret('');
      onShowToast?.('সেভ হয়েছে। এবার Google Drive যুক্ত করুন।');
    });
  };
  const restore = (copy) => {
    if (!window.confirm(`${when(copy.createdTime)}-এর ব্যাকআপ থেকে হারানো ইউজারদের ফেরত আনবেন? এখন যারা আছে, তাদের কিছু বদলাবে না।`)) return;
    run('restore', async () => {
      const { added } = await driveCall('POST', '/restore', { id: copy.id });
      onShowToast?.(added ? `${bn(added)} জন ইউজার ফেরত এসেছে` : 'কেউ হারায়নি, সবাই আগে থেকেই আছে');
      if (added) await onRestored?.();
    });
  };

  if (!drive) return <div className="admin-section">{error ? <div className="or-error-banner" role="alert">{error}</div> : <p className="helper-note">একটু অপেক্ষা করুন…</p>}</div>;

  return (
    <div className="admin-section">
      <form className="admin-card-box" onSubmit={saveClient}>
        <div className="row-between">
          <h4><CloudUpload size={16} className="accent-icon" /> Google Drive ব্যাকআপ</h4>
          <span className={`admin-tag ${drive.connected ? 'vip' : ''}`}>{drive.connected ? '✓ যুক্ত আছে' : 'যুক্ত নেই'}</span>
        </div>
        <p className="helper-note">
          ইউজারের নাম, ইমেইল আর লগইনের তথ্য দিনে একবার আপনার নিজের Google Drive-এ জমা হয়। শেষ {bn(drive.keep)}টা কপি থাকে।
          সাথে একটা Google Sheet-এ সবার নাম আর ইমেইল থাকে, প্রতিবার ব্যাকআপে সেটা নতুন হয়। Sheet-এ নিজে কিছু লিখলে পরের ব্যাকআপে মুছে যাবে।
        </p>
        <DriveGuide redirectUri={drive.redirectUri} />

        <label className="field-label" htmlFor="drive-id">Client ID</label>
        <input id="drive-id" type="text" className="studio-input" autoComplete="off" placeholder="xxxx.apps.googleusercontent.com" value={clientId} onChange={(e) => setClientId(e.target.value)} required />
        <label className="field-label" htmlFor="drive-secret">Client secret</label>
        <input
          id="drive-secret" type="password" className="studio-input" autoComplete="new-password" value={secret} onChange={(e) => setSecret(e.target.value)}
          placeholder={drive.hasSecret ? 'বসানো আছে। বদলাতে চাইলে নতুনটা পেস্ট করুন' : 'GOCSPX-...'} required={!drive.hasSecret}
        />
        <button type="submit" className="btn-secondary btn-full" style={{ marginTop: 8 }} disabled={Boolean(busy)}>{busy === 'save' ? 'সেভ হচ্ছে…' : 'সেভ করুন'}</button>
        {drive.hasSecret && (
          <button
            type="button" className={`${drive.connected ? 'btn-secondary' : 'btn-primary'} btn-full`} style={{ marginTop: 8 }} disabled={Boolean(busy)}
            onClick={() => run('connect', async () => { window.location.href = (await driveCall('POST', '/connect')).url; })}
          >
            {drive.connected ? 'আবার যুক্ত করুন' : 'Google Drive যুক্ত করুন'}
          </button>
        )}
        {error && <div className="or-error-banner" role="alert" style={{ marginTop: 10 }}>{error}</div>}
      </form>

      {drive.connected && (
        <div className="admin-card-box">
          <p className="helper-note">
            শেষ ব্যাকআপ: <b>{when(drive.lastAt)}</b>{drive.lastAt && `, ${bn(drive.lastCount)} জন ইউজার`}
            {drive.folderUrl && <> • <a href={drive.folderUrl} target="_blank" rel="noopener noreferrer">Drive-এ দেখুন</a></>}
          </p>
          {drive.sheetUrl && (
            <a href={drive.sheetUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-full" style={{ marginTop: 8 }}>
              <Table size={14} /> নাম ও ইমেইলের Google Sheet খুলুন
            </a>
          )}
          {drive.lastError && !error && <div className="or-error-banner" role="alert">{drive.lastError}</div>}
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '8px 0' }}>
            <input type="checkbox" checked={drive.enabled} disabled={Boolean(busy)} onChange={(e) => { const enabled = e.target.checked; run('save', async () => show((await save({ clientId: drive.clientId, clientSecret: '', enabled })).drive)); }} />
            প্রতিদিন নিজে নিজে ব্যাকআপ
          </label>
          <button
            type="button" className="btn-primary btn-full" disabled={Boolean(busy)}
            onClick={() => run('backup', async () => { const r = await driveCall('POST', '/backup'); show(r.drive); setCopies(null); onShowToast?.(`${bn(r.count)} জন ইউজারের ব্যাকআপ Drive-এ গেছে`); })}
          >
            {busy === 'backup' ? 'ব্যাকআপ হচ্ছে…' : 'এখনই ব্যাকআপ নিন'}
          </button>
          <button type="button" className="btn-secondary btn-full" style={{ marginTop: 8 }} disabled={Boolean(busy)} onClick={() => run('list', async () => setCopies((await driveCall('GET', '/copies')).copies))}>
            <RotateCcw size={14} /> {busy === 'list' ? 'খোঁজা হচ্ছে…' : 'হারানো ইউজার ফেরত আনুন'}
          </button>
          {copies && (copies.length === 0 ? <p className="helper-note">Drive-এ এখনো কোনো ব্যাকআপ নেই।</p> : copies.map((c) => (
            <div key={c.id} className="row-between" style={{ marginTop: 8 }}>
              <span>{when(c.createdTime)}</span>
              <button type="button" className="btn-secondary btn-xs" disabled={Boolean(busy)} onClick={() => restore(c)}>ফেরত আনুন</button>
            </div>
          )))}
          <button
            type="button" className="login-text-btn" style={{ marginTop: 10 }} disabled={Boolean(busy)}
            onClick={() => window.confirm('Google Drive আলাদা করবেন? Drive-এ থাকা ব্যাকআপগুলো মুছবে না।') && run('off', async () => show((await driveCall('DELETE')).drive))}
          >
            Google Drive আলাদা করুন
          </button>
        </div>
      )}
    </div>
  );
}
