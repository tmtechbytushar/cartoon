import React, { useEffect, useState } from 'react';
import { X, Copy, Check, Server, Smartphone, Globe } from 'lucide-react';
import { fetchApiDocs } from '../api';

export default function ApiExplorerModal({ isOpen, onClose, currentProject }) {
  const [docs, setDocs] = useState(null);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState('endpoints');

  useEffect(() => {
    if (isOpen) {
      fetchApiDocs()
        .then(setDocs)
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(currentProject, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Server size={20} className="accent-icon" />
            <div>
              <h3>Portable REST Web API (Web + Mobile App Ready)</h3>
              <p>Same JSON Scene & Lip-Sync API powers Web, Android, iOS, Flutter & React Native apps</p>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            className={`tab-pill ${tab === 'endpoints' ? 'active' : ''}`}
            onClick={() => setTab('endpoints')}
          >
            <Globe size={14} /> REST Endpoints
          </button>
          <button
            className={`tab-pill ${tab === 'json' ? 'active' : ''}`}
            onClick={() => setTab('json')}
          >
            <Smartphone size={14} /> Live Scene JSON Payload
          </button>
        </div>

        <div className="modal-body">
          {tab === 'endpoints' ? (
            <div className="api-endpoints-list">
              <div className="api-info-banner">
                <strong>Base URL:</strong>{' '}
                <code>{typeof window !== 'undefined' ? `${window.location.origin}/api/v1` : 'http://localhost:4000/api/v1'}</code>{' '}
                — Mobile apps fetch <code>/catalog</code> once on startup, render scenes/characters from JSON state, and
                upload recorded audio + 25fps mouth visemes to <code>/voice/upload</code>.
              </div>
              {(docs?.endpoints || []).map((ep, idx) => (
                <div key={idx} className="api-endpoint-row">
                  <span className={`http-badge method-${ep.method.toLowerCase()}`}>{ep.method}</span>
                  <code className="ep-path">{ep.path}</code>
                  <span className="ep-summary">{ep.summary}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="json-viewer-wrap">
              <div className="json-toolbar">
                <span>Portable Scene Graph ({currentProject?.actors?.length || 0} characters)</span>
                <button className="btn-secondary btn-sm" onClick={handleCopyJson}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied JSON!' : 'Copy Scene JSON'}
                </button>
              </div>
              <pre className="json-pre">{JSON.stringify(currentProject, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
