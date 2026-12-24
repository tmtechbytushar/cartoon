import React, { useEffect, useRef, useState } from 'react';
import { Cpu, KeyRound, Mic, Sparkles, Wand2 } from 'lucide-react';
import { askPollinations, checkPollinationsKey, fetchPollinationsModels } from '../pollinations';
import { MAX_STORY_LENGTH, buildStory, readScreenplay, storyMessages } from '../engine/storyBuilder';
import { readStory } from '../engine/storyReader';
import { lineKey, linesOf, speakLines } from '../engine/storyVoices';
import { PollinationsGuide } from './VoiceKeyGuide';

const LENGTHS = [
  [0, 'গল্প অনুযায়ী'],
  [1, 'প্রায় ১ মিনিট'],
  [2, 'প্রায় ২ মিনিট'],
  [3, 'প্রায় ৩ মিনিট'],
  [5, 'প্রায় ৫ মিনিট'],
];
const WAY_STORAGE = 'toongram_story_way';
const VOICE_STORAGE = 'toongram_story_voice';
const MODEL_STORAGE = 'toongram_story_model';
const DRAFT_STORAGE = 'toongram_story_draft';
const WAYS = [
  { id: 'browser', Icon: Cpu, name: 'এই ব্রাউজারে', about: 'ফ্রি, API key লাগে না। সহজ গল্পের জন্য।' },
  { id: 'ai', Icon: Sparkles, name: 'AI মডেল', about: 'নিজের API key দিয়ে। বড় বা জটিল গল্পের জন্য।' },
];
const bn = (n) => Number(n).toLocaleString('bn-BD', { useGrouping: false });

/** Paste a story, get it on the timeline: scenes, characters, movement and lines. */
export default function AiStoryModal({ catalog, userId, voiceSources, onVoiceKeys, onCreate, onClose }) {
  const keyStorage = `toongram_pollinations:${userId || 'guest'}`;
  const [key, setKey] = useState(() => localStorage.getItem(keyStorage) || '');
  // 'browser' works without any key, 'ai' uses a model with the user's own key
  const [way, setWay] = useState(() => localStorage.getItem(WAY_STORAGE) || (key ? 'ai' : 'browser'));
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
  const [speaking, setSpeaking] = useState(null); // null, or { ready, total } voices
  const [voicePick, setVoicePick] = useState(() => localStorage.getItem(VOICE_STORAGE) || '');
  const voiceId = voicePick === 'none' || voiceSources.some((s) => s.id === voicePick) ? voicePick : voiceSources[0]?.id || 'none';
  const goodVoice = voiceSources.some((s) => s.id !== 'browser');
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const loadModels = () => {
    let active = true;
    setModelError('');
    setGroups([]);
    if (!key || way !== 'ai') return undefined;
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
  useEffect(loadModels, [key, way]);

  const chooseWay = (next) => {
    setWay(next);
    setError('');
    localStorage.setItem(WAY_STORAGE, next);
  };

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

  /** Speaks the lines, lays the story out by them and opens it. */
  const done = async (play, cut) => {
    let built = buildStory(play, catalog);
    if (!built) return false;
    let voiceError = '';
    const source = voiceSources.find((s) => s.id === voiceId);
    const lines = source ? linesOf(built.project) : [];
    if (lines.length > 0) {
      const abort = new AbortController();
      abortRef.current = abort;
      setSpeaking({ ready: 0, total: lines.length });
      const { clips, error: problem } = await speakLines({
        lines, source, characters: catalog.characters, signal: abort.signal,
        onProgress: (ready, total) => setSpeaking({ ready, total }),
      });
      if (!alive.current) return true;
      if (clips.size > 0) built = buildStory(play, catalog, { voiceOf: (name, say) => clips.get(lineKey(name, say)) });
      if (problem) voiceError = `${bn(lines.length)}টির মধ্যে ${bn(clips.size)}টি সংলাপে কণ্ঠ বসেছে। ${problem.message}`;
    }
    if (await onCreate({ ...built, cut, voiceError })) sessionStorage.removeItem(DRAFT_STORAGE);
    else setSpeaking(null);
    return true;
  };

  const create = async () => {
    setError('');
    if (way === 'browser') {
      const play = readStory(story, catalog);
      if (!play || !(await done(play, false))) setError('এভাবে শুধু বাংলা গল্প পড়া যায়। গল্পটা বাংলায় লিখুন, বা "AI মডেল" বেছে নিন।');
      return;
    }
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
      if (!read || !(await done(read.play, read.cut))) throw new Error('মডেলটা গল্পটা ঠিকমতো সাজাতে পারেনি। আবার চাপুন, বা অন্য মডেল বাছুন।');
      setProgress(null);
    } catch (err) {
      if (!abort.signal.aborted) setError(err.message);
      setProgress(null);
    }
  };

  const busy = progress !== null || speaking !== null;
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
              setError('');
              sessionStorage.setItem(DRAFT_STORAGE, e.target.value);
            }}
          />
          <small className="ai-story-count">{bn(story.length)} / {bn(MAX_STORY_LENGTH)} অক্ষর</small>

          <div className="ai-story-ways" role="radiogroup" aria-label="কীভাবে বানাবেন">
            {WAYS.map(({ id, Icon, name, about }) => (
              <label key={id} className={way === id ? 'active' : ''}>
                <input type="radio" name="ai-story-way" value={id} checked={way === id} disabled={busy} onChange={() => chooseWay(id)} />
                <Icon size={18} />
                <span><strong>{name}</strong><small>{about}</small></span>
              </label>
            ))}
          </div>

          {way === 'browser' ? (
            <p className="helper-note">
              গল্পটা এই ডিভাইসেই সাজানো হয়{goodVoice && !['browser', 'none'].includes(voiceId) ? ', শুধু কণ্ঠ বানাতে লাইনগুলো ভয়েস সার্ভিসে যায়' : ''}। সহজ বাক্যে লিখুন, আর সংলাপ দিন এভাবে: <b>রহিম বলল, "চলো যাই!"</b> বা <b>রহিম: চলো যাই!</b>
            </p>
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className="ai-story-foot">
          {!busy && (
            <div className="ai-story-voice">
              <label htmlFor="ai-story-voice"><Mic size={15} /> কণ্ঠ</label>
              <select id="ai-story-voice" className="studio-input" value={voiceId} onChange={(e) => { setVoicePick(e.target.value); localStorage.setItem(VOICE_STORAGE, e.target.value); }}>
                {voiceSources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                <option value="none">কণ্ঠ ছাড়া, শুধু লেখা</option>
              </select>
              {!goodVoice && <button type="button" className="link-btn" onClick={onVoiceKeys}>ভালো কণ্ঠের key বসান</button>}
            </div>
          )}
          {!busy && voiceId === 'browser' && <p className="helper-note">ব্রাউজারের কণ্ঠ শুধু এখানে শোনা যায়, ডাউনলোড করা ভিডিওতে থাকে না।</p>}
          {error && <div className="or-error-banner" role="alert">{error}</div>}
          {busy ? (
            <div className="ai-story-busy">
              <span className="spinner spinner-sm" />
              <span role="status">{speaking ? `কণ্ঠ তৈরি হচ্ছে: ${bn(speaking.ready)} / ${bn(speaking.total)}` : progress ? `${bn(progress)} নম্বর দৃশ্য লেখা হচ্ছে…` : 'গল্পটা পড়া হচ্ছে…'}</span>
              <button type="button" className="btn-secondary" onClick={() => abortRef.current?.abort()}>{speaking ? 'এতটুকুতেই খুলুন' : 'থামান'}</button>
            </div>
          ) : (
            <button type="submit" className="btn-primary btn-full" disabled={story.trim().length < 20 || (way === 'ai' && Boolean(key) && groups.length === 0)}>
              <Wand2 size={16} /> কার্টুন বানান
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
