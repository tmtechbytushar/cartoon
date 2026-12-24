import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, Wand2 } from 'lucide-react';
import { askPollinations, checkPollinationsKey, fetchPollinationsModels } from '../pollinations';
import { MAX_STORY_LENGTH, buildStory, readScreenplay, storyMessages } from '../engine/storyBuilder';
import { PollinationsGuide } from './VoiceKeyGuide';

const LENGTHS = [
  [0, 'গল্প অনুযায়ী'],
  [1, 'প্রায় ১ মিনিট'],
  [2, 'প্রায় ২ মিনিট'],
  [3, 'প্রায় ৩ মিনিট'],
  [5, 'প্রায় ৫ মিনিট'],
];
const MODEL_STORAGE = 'toongram_story_model';
const DRAFT_STORAGE = 'toongram_story_draft';
const bn = (n) => Number(n).toLocaleString('bn-BD', { useGrouping: false });

/** Paste a story, get it on the timeline: scenes, characters, movement and lines. */
export default function AiStoryModal({ catalog, userId, onCreate, onClose }) {
  const keyStorage = `toongram_pollinations:${userId || 'guest'}`;
  const [key, setKey] = useState(() => localStorage.getItem(keyStorage) || '');
  const [keyInput, setKeyInput] = useState('');
  const [keyOpen, setKeyOpen] = useState(!key);
  const [checking, setChecking] = useState(false);
  const [keyError, setKeyError] = useState('');
  const [groups, setGroups] = useState([]);
  const [modelError, setModelError] = useState('');
  const [model, setModel] = useState(() => localStorage.getItem(MODEL_STORAGE) || '');
  const [story, setStory] = useState(() => sessionStorage.getItem(DRAFT_STORAGE) || '');
  const [minutes, setMinutes] = useState(0);
  const [progress, setProgress] = useState(null); // null, or how many scenes are written
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const loadModels = () => {
    let active = true;
    setModelError('');
    setGroups([]);
    if (!key) return undefined;
    fetchPollinationsModels(key)
      .then((found) => {
        if (!active) return;
        setGroups(found);
        const ids = found.flatMap((g) => g.options.map((o) => o.id));
        setModel((m) => (ids.includes(m) ? m : ids[0]));
      })
      .catch((err) => active && setModelError(err.message));
    return () => { active = false; };
  };
  useEffect(loadModels, [key]);

  const saveKey = async () => {
    const given = keyInput.trim();
    if (!given || checking) return;
    setKeyError('');
    setChecking(true);
    try {
      await checkPollinationsKey(given);
      localStorage.setItem(keyStorage, given);
      setKey(given);
      setKeyInput('');
      setKeyOpen(false);
    } catch (err) {
      setKeyError(err.message);
    } finally {
      setChecking(false);
    }
  };

  const removeKey = () => {
    localStorage.removeItem(keyStorage);
    setKey('');
    setKeyOpen(true);
  };

  const create = async () => {
    setError('');
    if (!key) {
      setKeyOpen(true);
      setError('আগে Pollinations API key বসান।');
      return;
    }
    const abort = new AbortController();
    abortRef.current = abort;
    setProgress(0);
    try {
      const answer = await askPollinations({
        key, model, signal: abort.signal, messages: storyMessages(catalog, story.trim(), minutes),
        onText: (t) => setProgress((t.match(/"beats"/g) || []).length),
      });
      const read = readScreenplay(answer);
      const built = read && buildStory(read.play, catalog);
      if (!built) throw new Error('মডেলটা গল্পটা ঠিকমতো সাজাতে পারেনি। আবার চাপুন, বা অন্য মডেল বাছুন।');
      if (await onCreate({ ...built, cut: read.cut })) sessionStorage.removeItem(DRAFT_STORAGE);
      else setProgress(null);
    } catch (err) {
      if (!abort.signal.aborted) setError(err.message);
      setProgress(null);
    }
  };

  const busy = progress !== null;
  const close = () => { if (!busy) onClose(); };

  return (
    <div className="modal-backdrop" onClick={close}>
      <form
        className="modal-card modal-card-md ai-story"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-story-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') close();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) create();
        }}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <Wand2 size={20} className="accent-icon" />
            <div>
              <h3 id="ai-story-title">গল্প থেকে কার্টুন</h3>
              <p>গল্প পেস্ট করুন। চরিত্র, দৃশ্য, নড়াচড়া আর সংলাপ টাইমলাইনে বসে যাবে।</p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" onClick={close} disabled={busy}>✕</button>
        </div>

        <div className="modal-body">
          <label className="field-label" htmlFor="ai-story-text">আপনার গল্প</label>
          <textarea
            id="ai-story-text" className="studio-input" rows={9} maxLength={MAX_STORY_LENGTH} autoFocus disabled={busy}
            placeholder="পুরো গল্পটা এখানে পেস্ট করুন…" value={story}
            onChange={(e) => {
              setStory(e.target.value);
              sessionStorage.setItem(DRAFT_STORAGE, e.target.value);
            }}
          />
          <small className="ai-story-count">{bn(story.length)} / {bn(MAX_STORY_LENGTH)} অক্ষর</small>

          <div className="new-story-row">
            <div>
              <label className="field-label" htmlFor="ai-story-model">AI মডেল</label>
              <select id="ai-story-model" className="studio-input" value={model} disabled={busy || groups.length === 0} onChange={(e) => { setModel(e.target.value); localStorage.setItem(MODEL_STORAGE, e.target.value); }}>
                {groups.length === 0 && <option value={model}>{!key ? 'আগে API key বসান' : modelError ? 'মডেল পাওয়া যায়নি' : 'মডেল আসছে…'}</option>}
                {groups.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="ai-story-length">ভিডিওর দৈর্ঘ্য</label>
              <select id="ai-story-length" className="studio-input" value={minutes} disabled={busy} onChange={(e) => setMinutes(Number(e.target.value))}>
                {LENGTHS.map(([n, label]) => <option key={n} value={n}>{label}</option>)}
              </select>
            </div>
          </div>
          {modelError ? (
            <p className="helper-note">{modelError} <button type="button" className="link-btn" onClick={loadModels}>আবার আনুন</button></p>
          ) : (
            <p className="helper-note">
              {!key && 'নিচে key বসালেই মডেলগুলো নিজে থেকে চলে আসবে।'}
              {key && groups.length > 0 && `${bn(groups.reduce((n, g) => n + g.options.length, 0))}টি মডেল এসেছে। 🟢 মডেল Quests-এর ফ্রি Pollen দিয়েই চলে, "০ Pollen" লেখাগুলোয় কিছুই কাটে না।`}
            </p>
          )}

          <div className="ai-story-key">
            <div className="row-between">
              <h4><KeyRound size={15} className="accent-icon" /> Pollinations API key</h4>
              {key && (
                <span>
                  <span className="admin-tag push">✓ বসানো আছে</span>{' '}
                  <button type="button" className="link-btn" disabled={busy} onClick={() => setKeyOpen((o) => !o)}>{keyOpen ? 'বন্ধ করুন' : 'বদলান'}</button>
                </span>
              )}
            </div>
            {keyOpen && (
              <>
                <PollinationsGuide />
                <div className="ai-story-key-row">
                  <input
                    type="password" className="studio-input" autoComplete="new-password" aria-label="Pollinations API key"
                    placeholder="sk_..." value={keyInput} onChange={(e) => setKeyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      e.preventDefault();
                      saveKey();
                    }}
                  />
                  <button type="button" className="btn-connect-key" disabled={checking || !keyInput.trim()} onClick={saveKey}>
                    {checking ? 'যাচাই হচ্ছে…' : 'যাচাই করে সেভ করুন'}
                  </button>
                  {key && <button type="button" className="btn-danger" onClick={removeKey}>সরান</button>}
                </div>
                {keyError && <div className="or-error-banner" role="alert">{keyError}</div>}
                <p className="helper-note">key শুধু এই ব্রাউজারে থাকে, আমাদের সাইটে জমা হয় না। গল্পটা সরাসরি Pollinations-এ যায়।</p>
              </>
            )}
          </div>
        </div>

        <div className="ai-story-foot">
          {error && <div className="or-error-banner" role="alert">{error}</div>}
          {busy ? (
            <div className="ai-story-busy">
              <span className="spinner spinner-sm" />
              <span role="status">{progress ? `${bn(progress)} নম্বর দৃশ্য লেখা হচ্ছে…` : 'গল্পটা পড়া হচ্ছে…'}</span>
              <button type="button" className="btn-secondary" onClick={() => abortRef.current?.abort()}>থামান</button>
            </div>
          ) : (
            <button type="submit" className="btn-primary btn-full" disabled={story.trim().length < 20 || (Boolean(key) && groups.length === 0)}>
              <Wand2 size={16} /> কার্টুন বানান
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
