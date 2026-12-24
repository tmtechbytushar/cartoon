import React from 'react';
import { CheckCircle2, ChevronRight, FilePlus2, HelpCircle } from 'lucide-react';

/** The four steps from an empty story to a video. Each one opens the right place. */
export default function StudioGuide({ steps, onNewStory, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <HelpCircle size={20} className="accent-icon" />
            <div>
              <h3 id="guide-title">চার ধাপে কার্টুন ভিডিও</h3>
              <p>যে ধাপে চাপবেন, সেই জায়গাটা খুলে যাবে।</p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" autoFocus onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <ol className="guide-steps">
            {steps.map((step, i) => (
              <li key={step.title}>
                <button type="button" onClick={step.open}>
                  <span className={`guide-no ${step.done ? 'done' : ''}`}>
                    {step.done ? <CheckCircle2 size={18} aria-label="হয়ে গেছে" /> : ['১', '২', '৩', '৪'][i]}
                  </span>
                  <span className="guide-text">
                    <strong>{step.title}</strong>
                    <small>{step.text}</small>
                  </span>
                  <ChevronRight size={18} />
                </button>
              </li>
            ))}
          </ol>
          <p className="guide-note">যা করবেন, নিজে নিজেই এই ডিভাইসে সেভ হবে।</p>
          <div className="new-story-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              আগে রেডি গল্প দেখি
            </button>
            <button type="button" className="btn-primary" onClick={onNewStory}>
              <FilePlus2 size={15} /> নতুন গল্প বানাই
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
