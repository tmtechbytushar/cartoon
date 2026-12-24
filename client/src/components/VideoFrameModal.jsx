import React from 'react';
import { Check, Proportions } from 'lucide-react';
import { FRAMES } from '../engine/videoFrame';

/** The four shapes as buttons. */
export function FramePicker({ value, onChange }) {
  return (
    <div className="frame-picker" role="radiogroup" aria-label="ভিডিওর মাপ">
      {FRAMES.map((f) => (
        <button key={f.id} type="button" role="radio" aria-checked={value === f.id} className={value === f.id ? 'active' : ''} onClick={() => onChange(f.id)}>
          <span className="frame-shape-box"><span className="frame-shape" style={{ aspectRatio: `${f.w} / ${f.h}`, [f.w > f.h ? 'width' : 'height']: 44 }} /></span>
          <strong>{f.id}</strong>
          <span>{f.name}</span>
          <small>{f.use}</small>
        </button>
      ))}
    </div>
  );
}

const CAMERAS = [
  ['follow', 'চরিত্রের কাছে', 'পর্দা ভরা ছবি। যে কথা বলে, ক্যামেরা তার দিকে যায়।'],
  ['whole', 'পুরো দৃশ্য', 'দৃশ্যের কিছু কাটা পড়ে না। ওপরে-নিচে ঝাপসা ছবি থাকে।'],
];

/** Settings for the shape of the video. */
export default function VideoFrameModal({ frame, fit, onChange, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card-md video-frame-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-frame-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <Proportions size={20} className="accent-icon" />
            <div>
              <h3 id="video-frame-title">ভিডিওর মাপ</h3>
              <p>পর্দায় যেমন দেখবেন, ভিডিও তেমনই হবে।</p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" autoFocus onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <FramePicker value={frame} onChange={(id) => onChange({ frame: id, frameFit: fit })} />
          {frame !== '16:9' && (
            <div className="frame-cameras" role="radiogroup" aria-label="কী দেখাবে">
              {CAMERAS.map(([id, name, about]) => (
                <button key={id} type="button" role="radio" aria-checked={fit === id} className={fit === id ? 'active' : ''} onClick={() => onChange({ frame, frameFit: id })}>
                  <Check size={16} />
                  <span><strong>{name}</strong><small>{about}</small></span>
                </button>
              ))}
            </div>
          )}
          <p className="frame-note">পরের নতুন গল্পগুলোও এই মাপেই শুরু হবে।</p>
          <div className="new-story-actions">
            <button type="button" className="btn-primary" onClick={onClose}>ঠিক আছে</button>
          </div>
        </div>
      </div>
    </div>
  );
}
