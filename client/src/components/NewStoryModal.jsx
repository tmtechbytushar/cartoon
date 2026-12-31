import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FilePlus2, Wand2 } from 'lucide-react';
import { CATEGORY_NAMES } from '../labels';
import { savedFrame, saveFrame } from '../engine/videoFrame';
import { FramePicker } from './VideoFrameModal';
import ScenePreviewCanvas from './ScenePreviewCanvas';

const LENGTHS = [
  [30, '৩০ সেকেন্ড'],
  [60, '১ মিনিট'],
  [120, '২ মিনিট'],
  [180, '৩ মিনিট'],
  [300, '৫ মিনিট'],
  [600, '১০ মিনিট'],
  [900, '১৫ মিনিট'],
  [1200, '২০ মিনিট'],
];

/** Name, first scene and length of a new, empty story. */
export default function NewStoryModal({ scenes, phone, onCreate, onAi, onClose }) {
  const [title, setTitle] = useState('');
  const [sceneId, setSceneId] = useState(scenes.some((s) => s.id === 'village') ? 'village' : scenes[0]?.id);
  const [duration, setDuration] = useState(phone ? 0 : 60); // 0: as long as the story gets
  const [shape, setShape] = useState(() => savedFrame().frame || '16:9');
  const [busy, setBusy] = useState(false);

  const groups = useMemo(() => {
    const map = new Map();
    scenes.forEach((s) => map.set(s.category || 'Other', [...(map.get(s.category || 'Other') || []), s]));
    return [...map];
  }, [scenes]);

  const strip = useRef(null);
  useEffect(() => {
    const on = strip.current?.querySelector('.on');
    if (on) strip.current.scrollLeft = on.offsetLeft - 90;
  }, []);

  const create = async () => {
    setBusy(true);
    saveFrame({ frameFit: 'follow', ...savedFrame(), frame: shape });
    const done = await onCreate({ title: title.trim() || 'আমার নতুন গল্প', sceneId, duration: duration || 10, autoLength: duration === 0 });
    if (!done) setBusy(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal-card modal-card-md new-story-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-story-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) create();
        }}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <FilePlus2 size={20} className="accent-icon" />
            <div>
              <h3 id="new-story-title">নতুন গল্প</h3>
              <p>খালি গল্প খুলবে, আগেরটা সেভ থাকবে।</p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <button type="button" className="btn-ai-story" onClick={onAi}>
            <Wand2 size={17} />
            <span><strong>লেখা গল্প আছে?</strong><small>পেস্ট করুন, চরিত্র আর দৃশ্য নিজে থেকে বসবে</small></span>
          </button>
          <label className="field-label" htmlFor="ns-title">গল্পের নাম</label>
          <input id="ns-title" className="studio-input" value={title} maxLength={80} autoFocus={!phone} placeholder="যেমন: রহিমের একদিন" onChange={(e) => setTitle(e.target.value)} />
          {phone && (
            <>
              <span className="field-label">প্রথম দৃশ্য (পাশে টানুন)</span>
              <div className="scene-strip" ref={strip} role="radiogroup" aria-label="প্রথম দৃশ্য">
                {scenes.map((s) => (
                  <button key={s.id} type="button" role="radio" aria-checked={sceneId === s.id} className={sceneId === s.id ? 'on' : ''} onClick={() => setSceneId(s.id)}>
                    <ScenePreviewCanvas scene={s} width={128} height={72} />
                    <span>{s.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className={phone ? '' : 'new-story-row'}>
            {!phone && <div>
              <label className="field-label" htmlFor="ns-scene">প্রথম দৃশ্য</label>
              <select id="ns-scene" className="studio-input" value={sceneId} onChange={(e) => setSceneId(e.target.value)}>
                {groups.map(([name, list]) => (
                  <optgroup key={name} label={CATEGORY_NAMES[name] || name}>
                    {list.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>}
            <div>
              <label className="field-label" htmlFor="ns-length">ভিডিওর দৈর্ঘ্য</label>
              <select id="ns-length" className="studio-input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                <option value={0}>গল্প যত বড় হবে (নিজে থেকে)</option>
                {LENGTHS.map(([sec, label]) => (
                  <option key={sec} value={sec}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <span className="field-label">ভিডিওর মাপ</span>
          <FramePicker value={shape} onChange={setShape} />
          <div className="new-story-actions">
            <button type="submit" className="btn-primary" disabled={busy}>
              শুরু করুন
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
