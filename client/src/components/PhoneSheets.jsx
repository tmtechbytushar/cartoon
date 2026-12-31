import React, { useEffect, useMemo, useState } from 'react';
import { Download, FlipHorizontal, FolderOpen, Minus, Plus, Share2, Trash2, X } from 'lucide-react';

/** A list of large buttons that slides up from the bottom of the phone. */
export function AddSheet({ items, onClose }) {
  return (
    <div className="modal-backdrop sheet-backdrop" onClick={onClose}>
      <div
        className="add-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="কী যোগ করবেন"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="add-sheet-head">
          <h3>কী যোগ করবেন?</h3>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" autoFocus onClick={onClose}><X size={20} /></button>
        </div>
        <div className="add-grid">
          {items.map(({ icon, name, about, go }) => (
            <button key={name} type="button" onClick={() => (onClose(), go())}>
              <span aria-hidden="true">{icon}</span>
              <b>{name}</b>
              <small>{about}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Buttons on the stage for what was tapped there. */
export function StageTools({ name, narrow, onSmaller, onBigger, onFlip, onDelete, onClose }) {
  return (
    <div className={`stage-tools ${narrow ? 'narrow' : ''}`} role="toolbar" aria-label={`${name} সাজান`}>
      <button type="button" aria-label="ছোট করুন" onClick={onSmaller}><Minus size={18} /></button>
      <button type="button" aria-label="বড় করুন" onClick={onBigger}><Plus size={18} /></button>
      <button type="button" aria-label="উল্টো দিকে ঘোরান" disabled={!onFlip} onClick={onFlip || undefined}><FlipHorizontal size={18} /></button>
      <button type="button" className="danger" aria-label={`${name} মুছুন`} onClick={onDelete}><Trash2 size={18} /></button>
      <button type="button" aria-label="বোতামগুলো সরান" onClick={onClose}><X size={18} /></button>
    </div>
  );
}

/** What is worth fixing before a video is made, which takes as long as the video is. */
export function BeforeVideo({ problems, onMake, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card-md" role="dialog" aria-modal="true" aria-labelledby="before-video" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <div className="modal-header">
          <h3 id="before-video">ভিডিও বানানোর আগে</h3>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body before-video">
          {problems.map((p) => (
            <div key={p.text}>
              <p>{p.text}</p>
              {p.fix && <button type="button" className="btn-secondary" onClick={p.fix}>{p.label}</button>}
            </div>
          ))}
          <button type="button" className="btn-primary btn-full" autoFocus onClick={onMake}>এভাবেই ভিডিও বানান</button>
        </div>
      </div>
    </div>
  );
}

/** The finished video: watch it, send it on, or save it again. */
export function VideoReady({ video, onClose, onError }) {
  const [busy, setBusy] = useState(false);
  const url = useMemo(() => URL.createObjectURL(video.blob), [video]);
  useEffect(() => () => setTimeout(() => URL.revokeObjectURL(url), 60000), [url]);
  const file = useMemo(() => new File([video.blob], video.name, { type: video.blob.type.split(';')[0] }), [video]);
  const canShare = useMemo(() => {
    try {
      return Boolean(navigator.canShare?.({ files: [file] }));
    } catch {
      return false;
    }
  }, [file]);

  const share = async () => {
    setBusy(true);
    try {
      await navigator.share({ files: [file], title: video.title });
    } catch (err) {
      // Closing the list of apps is not a mistake
      if (err.name !== 'AbortError') onError('শেয়ার করা যায়নি। ভিডিওটা ফোনের Downloads ফোল্ডারে আছে, সেখান থেকে দিন।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-card-md video-ready" role="dialog" aria-modal="true" aria-labelledby="video-ready" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
        <div className="modal-header">
          <h3 id="video-ready">🎉 ভিডিও তৈরি!</h3>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <video src={url} controls playsInline preload="metadata" />
          <p>{video.name} • {(video.blob.size / 1048576).toLocaleString('bn-BD', { maximumFractionDigits: 1 })} MB</p>
          {canShare && (
            <button type="button" className="btn-primary btn-full" autoFocus disabled={busy} onClick={share}><Share2 size={18} /> শেয়ার করুন (Facebook, WhatsApp...)</button>
          )}
          <a className={`${canShare ? 'btn-secondary' : 'btn-primary'} btn-full`} href={url} download={video.name}><Download size={18} /> আবার নামান</a>
          <small className="helper-note"><FolderOpen size={13} /> ভিডিওটা ফোনের "Downloads" ফোল্ডারে নেমেছে।</small>
        </div>
      </div>
    </div>
  );
}
