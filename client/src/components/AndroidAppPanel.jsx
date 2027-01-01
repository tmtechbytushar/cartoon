import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { adminSaveAndroidApp } from '../api';

/** Admin: the newest version of the Android app. Every phone offers or installs it by itself. */
export default function AndroidAppPanel({ release, pushReady, onSaved, onShowToast }) {
  const [form, setForm] = useState({
    code: release?.code ?? '',
    name: release?.name ?? '',
    url: release?.url ?? '',
    notes: release?.notes ?? '',
  });
  const [saving, setSaving] = useState(false);
  const change = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const save = async (payload, message) => {
    setSaving(true);
    try {
      const res = await adminSaveAndroidApp(payload);
      onShowToast?.(res.told ? `${message} সব ফোনে খবর গেছে।` : message);
      await onSaved?.();
    } catch (err) {
      onShowToast?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="admin-section"
      onSubmit={(e) => {
        e.preventDefault();
        save(form, 'নতুন ভার্সন চালু হয়েছে।');
      }}
    >
      <div className="admin-card-box">
        <div className="row-between">
          <h4><Smartphone size={16} className="accent-icon" /> Android অ্যাপের আপডেট</h4>
          <span className={`admin-tag ${release ? 'vip' : ''}`}>{release ? `✓ ${release.name} চালু` : 'দেওয়া হয়নি'}</span>
        </div>
        <p className="helper-note">
          APK-টা GitHub Releases-এ তুলে তার লিংক এখানে দিন। ফোনগুলো সেখান থেকেই নামাবে, হোস্টিংয়ে চাপ পড়বে না।{' '}
          {pushReady
            ? 'Firebase চালু আছে, তাই সেভ করলেই সব ফোনে খবর যাবে।'
            : 'Firebase বসানো নেই, তাই ফোনগুলো নিজে দেখে নেবে। ৮ ঘণ্টার মতো লাগতে পারে।'}
        </p>

        <label className="field-label" htmlFor="app-code">ভার্সন কোড (প্রতিবার আগেরটার চেয়ে বড়)</label>
        <input id="app-code" type="number" min="1" step="1" className="studio-input" placeholder="2" value={form.code} onChange={change('code')} required />

        <label className="field-label" htmlFor="app-name">ভার্সন নম্বর</label>
        <input id="app-name" type="text" className="studio-input" placeholder="1.1.0" value={form.name} onChange={change('name')} required />

        <label className="field-label" htmlFor="app-url">APK-র লিংক</label>
        <input id="app-url" type="url" className="studio-input" placeholder="https://github.com/.../releases/download/v1.1.0/ToonGram-1.1.0.apk" value={form.url} onChange={change('url')} required />

        <label className="field-label" htmlFor="app-notes">নতুন কী আছে (ইউজার দেখবে)</label>
        <textarea id="app-notes" rows={3} className="studio-textarea" maxLength={600} placeholder="যেমন: নতুন ১০টি দৃশ্য যোগ হয়েছে" value={form.notes} onChange={change('notes')} />

        <button type="submit" className="btn-primary btn-full" disabled={saving}>
          {saving ? 'সেভ হচ্ছে...' : 'এই ভার্সন সবাইকে দিন'}
        </button>
        {release && (
          <button
            type="button"
            className="btn-secondary btn-full"
            style={{ marginTop: 8 }}
            disabled={saving}
            onClick={() => window.confirm('আপডেট দেওয়া বন্ধ করবেন? যারা আগেই বসিয়েছে তাদেরটা থাকবে।') && save({ url: '' }, 'আপডেট দেওয়া বন্ধ হয়েছে।')}
          >
            আপডেট দেওয়া বন্ধ করুন
          </button>
        )}
      </div>
    </form>
  );
}
