import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, UserPlus, Sparkles, Volume2, FileJson, Wand2 } from 'lucide-react';
import { createCustomCharacter } from '../api';
import { renderCharacter, subscribeCharacterImageLoad } from '../engine/characterRenderer';

const OUTFIT_CHOICES = [
  { id: 'casual', label: 'টি-শার্ট ও জিন্স' },
  { id: 'formal', label: 'স্যুট ও টাই' },
  { id: 'panjabi-pajama', label: 'পাঞ্জাবি ও পায়জামা' },
  { id: 'doctor-coat', label: 'ডাক্তারের কোট' },
  { id: 'police', label: 'পুলিশের পোশাক' },
  { id: 'lungi-fatua', label: 'ফতুয়া ও লুঙ্গি' },
  { id: 'saree', label: 'শাড়ি' },
  { id: 'kameez', label: 'সালোয়ার কামিজ' },
  { id: 'uniform-boy', label: 'স্কুলের পোশাক (ছেলে)' },
  { id: 'uniform-girl', label: 'স্কুলের পোশাক (মেয়ে)' },
  { id: 'tshirt', label: 'রঙিন টি-শার্ট' },
  { id: 'hoodie', label: 'হুডি' },
  { id: 'jacket', label: 'চামড়ার জ্যাকেট' },
  { id: 'jersey', label: 'খেলার জার্সি' },
  { id: 'sweater', label: 'সোয়েটার' },
  { id: 'jubba', label: 'জুব্বা' },
  { id: 'sherwani', label: 'শেরওয়ানি' },
  { id: 'kurti', label: 'কুর্তি' },
  { id: 'lehenga', label: 'লেহেঙ্গা' },
  { id: 'burqa', label: 'বোরকা' },
  { id: 'frock', label: 'ফ্রক' },
  { id: 'chef', label: 'বাবুর্চির পোশাক' },
  { id: 'worker', label: 'নির্মাণ শ্রমিকের পোশাক' },
  { id: 'army', label: 'সেনাবাহিনীর পোশাক' },
  { id: 'fire', label: 'ফায়ার সার্ভিসের পোশাক' },
  { id: 'nurse', label: 'নার্সের পোশাক' },
  { id: 'pilot', label: 'পাইলটের পোশাক' },
  { id: 'lawyer', label: 'উকিলের পোশাক' },
  { id: 'royal', label: 'রাজার পোশাক' },
  { id: 'hero', label: 'সুপারহিরোর পোশাক' },
  { id: 'clown', label: 'জোকারের পোশাক' },
];

/**
 * Resize uploaded image to max 512px & optionally key out solid corner background color.
 */
function processImageToPngDataUrl(rawDataUrl, { removeSolidBg = false, tolerance = 38 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(16, Math.round((img.naturalWidth || 256) * scale));
      const h = Math.max(16, Math.round((img.naturalHeight || 256) * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      if (removeSolidBg) {
        try {
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          // Sample 4 corners to detect solid background color
          const corners = [
            0,
            (w - 1) * 4,
            (h - 1) * w * 4,
            ((h - 1) * w + (w - 1)) * 4,
          ];
          let rSum = 0, gSum = 0, bSum = 0, validCorners = 0;
          corners.forEach((idx) => {
            if (d[idx + 3] > 200) {
              rSum += d[idx];
              gSum += d[idx + 1];
              bSum += d[idx + 2];
              validCorners++;
            }
          });

          if (validCorners > 0) {
            const bgR = rSum / validCorners;
            const bgG = gSum / validCorners;
            const bgB = bSum / validCorners;
            const maxDist = tolerance * 1.9;
            const softEdge = maxDist + 22;

            for (let i = 0; i < d.length; i += 4) {
              if (d[i + 3] === 0) continue;
              const dist = Math.hypot(d[i] - bgR, d[i + 1] - bgG, d[i + 2] - bgB);
              if (dist <= maxDist) {
                d[i + 3] = 0;
              } else if (dist < softEdge) {
                const factor = (dist - maxDist) / (softEdge - maxDist);
                d[i + 3] = Math.round(d[i + 3] * factor);
              }
            }
            ctx.putImageData(imgData, 0, 0);
          }
        } catch {}
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি। PNG, JPG, WebP বা SVG ফাইল দিন।'));
    img.src = rawDataUrl;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    reader.readAsDataURL(file);
  });
}

export default function CharacterImportModal({ isOpen, onClose, onImported }) {
  const [tab, setTab] = useState('image'); // 'image' | 'json'
  const [importType, setImportType] = useState('full-sprite'); // 'full-sprite' | 'head-rig'
  const [name, setName] = useState('');
  const [role, setRole] = useState('Custom Character');
  const [gender, setGender] = useState('male');
  const [outfitStyle, setOutfitStyle] = useState('casual');

  const [rawPrimaryUrl, setRawPrimaryUrl] = useState('');
  const [processedPrimaryUrl, setProcessedPrimaryUrl] = useState('');
  const [rawTalkUrl, setRawTalkUrl] = useState('');
  const [processedTalkUrl, setProcessedTalkUrl] = useState('');

  const [removeBg, setRemoveBg] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(38);

  const [mouthEnabled, setMouthEnabled] = useState(true);
  const [mouthX, setMouthX] = useState(0);
  const [mouthY, setMouthY] = useState(0);
  const [mouthScale, setMouthScale] = useState(1.0);
  const [headScale, setHeadScale] = useState(1.05);
  const [spriteHeight, setSpriteHeight] = useState(150);

  const [previewAction, setPreviewAction] = useState('talk'); // 'talk' | 'walk' | 'wave'
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const previewCanvasRef = useRef(null);
  const [imgReloadTick, setImgReloadTick] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    return subscribeCharacterImageLoad(() => setImgReloadTick((t) => t + 1));
  }, [isOpen]);

  // Adjust sensible defaults when switching between full-sprite & head-rig
  useEffect(() => {
    if (importType === 'head-rig') {
      setMouthX(2);
      setMouthY(10);
      setMouthScale(0.95);
    } else {
      setMouthX(0);
      setMouthY(0);
      setMouthScale(1.0);
    }
  }, [importType]);

  // Re-process background removal live when toggle/tolerance changes
  useEffect(() => {
    let cancelled = false;
    if (!rawPrimaryUrl) {
      setProcessedPrimaryUrl('');
      return;
    }
    processImageToPngDataUrl(rawPrimaryUrl, { removeSolidBg: removeBg, tolerance: bgTolerance })
      .then((res) => {
        if (!cancelled) setProcessedPrimaryUrl(res);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [rawPrimaryUrl, removeBg, bgTolerance]);

  useEffect(() => {
    let cancelled = false;
    if (!rawTalkUrl) {
      setProcessedTalkUrl('');
      return;
    }
    processImageToPngDataUrl(rawTalkUrl, { removeSolidBg: removeBg, tolerance: bgTolerance })
      .then((res) => {
        if (!cancelled) setProcessedTalkUrl(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [rawTalkUrl, removeBg, bgTolerance]);

  // Live 60fps Animated Character Preview inside Modal
  useEffect(() => {
    if (!isOpen || tab !== 'image') return undefined;
    let rafId;
    const start = performance.now();

    const drawLoop = (now) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const t = (now - start) / 1000;

        ctx.clearRect(0, 0, W, H);

        // Studio checkered/gradient stage preview floor
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.78, '#1e293b');
        bg.addColorStop(0.78, '#1e3a2f');
        bg.addColorStop(1, '#0f241d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (processedPrimaryUrl) {
          const previewMeta = {
            id: 'preview-custom',
            isCustom: true,
            importType,
            name: name || 'Preview',
            gender,
            outfitStyle,
            imageUrl: processedPrimaryUrl,
            talkImageUrl: processedTalkUrl || null,
            mouthOverlay: {
              enabled: mouthEnabled,
              x: mouthX,
              y: mouthY,
              scale: mouthScale,
            },
            spriteHeight,
            headScale,
            defaultScale: 1.0,
            defaultColors: {
              skin: '#e0a370',
              hair: '#1c1917',
              top: gender === 'female' ? '#ec4899' : '#0284c7',
              bottom: gender === 'female' ? '#7c3aed' : '#1e293b',
              accent: '#facc15',
            },
          };

          const dummyBlock =
            previewAction === 'talk'
              ? { action: 'talk', dialogue: 'Hello bondhura কেমন আছো সবাই' }
              : { action: previewAction, dialogue: '' };

          renderCharacter(
            ctx,
            {
              name: name || 'Custom',
              scale: 1.0,
              flipX: false,
              colors: previewMeta.defaultColors,
            },
            previewMeta,
            {
              x: W / 2,
              y: H - 26,
              action: previewAction,
              expression: 'happy',
              activeBlock: dummyBlock,
              localTime: t,
              autoFlip: false,
            },
            t,
            { isSelected: false }
          );
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 12.5px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Upload PNG / JPG / SVG to preview live', W / 2, H / 2 - 6);
          ctx.font = '11px Inter, sans-serif';
          ctx.fillText('Walk, Wave & Auto Lip-Sync ready!', W / 2, H / 2 + 14);
        }
      }
      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(rafId);
  }, [
    isOpen,
    tab,
    processedPrimaryUrl,
    processedTalkUrl,
    importType,
    name,
    gender,
    outfitStyle,
    mouthEnabled,
    mouthX,
    mouthY,
    mouthScale,
    spriteHeight,
    headScale,
    previewAction,
    imgReloadTick,
  ]);

  if (!isOpen) return null;

  const handlePrimaryFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRawPrimaryUrl(dataUrl);
      if (!name.trim()) {
        const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        setName(baseName.slice(0, 26) || 'My Character');
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleTalkFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRawTalkUrl(dataUrl);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleSubmitImageCharacter = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('চরিত্রের একটা নাম দিন (যেমন: মিনা, রাজু, বস)');
      return;
    }
    if (!processedPrimaryUrl) {
      setErrorMsg('আগে চরিত্রের ছবি দিন');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCustomCharacter({
        name: name.trim(),
        role: role.trim() || 'Imported Character',
        gender,
        importType,
        outfitStyle,
        imageDataUrl: processedPrimaryUrl,
        talkImageDataUrl: processedTalkUrl || null,
        mouthOverlay: {
          enabled: mouthEnabled,
          x: mouthX,
          y: mouthY,
          scale: mouthScale,
        },
        spriteHeight,
        headScale,
      });
      onImported(created);
      onClose();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleImportJsonFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imgData = parsed.imageDataUrl || parsed.imageUrl;
      if (!parsed.name || !imgData) {
        throw new Error('এটা ToonGram-এর চরিত্রের ফাইল নয়');
      }
      const created = await createCustomCharacter({
        name: parsed.name,
        role: parsed.role || 'Imported JSON Character',
        gender: parsed.gender || 'male',
        importType: parsed.importType || 'full-sprite',
        outfitStyle: parsed.outfitStyle || 'casual',
        imageDataUrl: imgData,
        talkImageDataUrl: parsed.talkImageDataUrl || null,
        mouthOverlay: parsed.mouthOverlay || { enabled: true, x: 0, y: 0, scale: 1.0 },
        spriteHeight: parsed.spriteHeight || 150,
        headScale: parsed.headScale || 1.05,
        defaultScale: parsed.defaultScale || 1.0,
        defaultColors: parsed.defaultColors || null,
      });
      onImported(created);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'JSON ফাইল ইমপোর্ট করা যায়নি');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card char-import-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <UserPlus size={20} className="accent-icon" />
            <div>
              <h3>নিজের চরিত্র যোগ করুন</h3>
              <p>নিজের আঁকা ছবি বা মুখের ছবি দিন, চরিত্র হয়ে নড়বে ও কথা বলবে।</p>
            </div>
          </div>
          <button type="button" className="icon-btn" aria-label="বন্ধ করুন" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`tab-pill ${tab === 'image' ? 'active' : ''}`}
            onClick={() => setTab('image')}
          >
            <Upload size={14} /> ছবি থেকে
          </button>
          <button
            type="button"
            className={`tab-pill ${tab === 'json' ? 'active' : ''}`}
            onClick={() => setTab('json')}
          >
            <FileJson size={14} /> ফাইল থেকে
          </button>
        </div>

        <div className="modal-body">
          {tab === 'image' ? (
            <form className="char-import-grid" onSubmit={handleSubmitImageCharacter}>
              {/* Left Column: Live Animated Stage Preview */}
              <div className="char-preview-col">
                <div className="char-preview-canvas-wrap">
                  <canvas ref={previewCanvasRef} width={250} height={240} className="char-live-canvas" />
                </div>

                <div className="preview-action-pills">
                  {[
                    { id: 'talk', label: '🗣️ কথা' },
                    { id: 'walk', label: '🚶 হাঁটা' },
                    { id: 'wave', label: '👋 হাত নাড়া' },
                    { id: 'happy', label: '🎉 খুশি' },
                  ].map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      className={previewAction === act.id ? 'active' : ''}
                      onClick={() => setPreviewAction(act.id)}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>

                <label className="btn-primary btn-full upload-char-btn">
                  <Upload size={15} />
                  <span>{processedPrimaryUrl ? 'ছবি বদলান' : 'ছবি বাছুন (PNG বা JPG)'}</span>
                  <input type="file" accept="image/*" hidden onChange={handlePrimaryFileSelect} />
                </label>

                {processedPrimaryUrl && (
                  <div className="bg-remove-box">
                    <label className="toggle-row">
                      <input
                        type="checkbox"
                        checked={removeBg}
                        onChange={(e) => setRemoveBg(e.target.checked)}
                      />
                      <span><Wand2 size={12} /> ছবির পেছনের এক রঙের অংশ মুছুন</span>
                    </label>
                    {removeBg && (
                      <div className="scale-inline" style={{ marginTop: 5 }}>
                        <span>কতটা মুছবে: {bgTolerance}</span>
                        <input
                          type="range"
                          min={12}
                          max={85}
                          value={bgTolerance}
                          onChange={(e) => setBgTolerance(Number(e.target.value))}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Rig Mode, Identity & Lip-Sync Controls */}
              <div className="char-settings-col">
                <label className="field-label">কীভাবে বানাবেন</label>
                <div className="import-mode-cards">
                  <button
                    type="button"
                    className={`mode-choice-btn ${importType === 'full-sprite' ? 'active' : ''}`}
                    onClick={() => setImportType('full-sprite')}
                  >
                    <strong>পুরো শরীরের ছবি</strong>
                    <small>ছবিটাই পুতুলের মতো নড়বে</small>
                  </button>
                  <button
                    type="button"
                    className={`mode-choice-btn ${importType === 'head-rig' ? 'active' : ''}`}
                    onClick={() => setImportType('head-rig')}
                  >
                    <strong>শুধু মুখের ছবি</strong>
                    <small>মুখটা কার্টুনের শরীরে বসবে, হাত-পা নড়বে</small>
                  </button>
                </div>

                <div className="field-row-2col" style={{ marginTop: 8 }}>
                  <div>
                    <label className="field-label">চরিত্রের নাম *</label>
                    <input
                      type="text"
                      className="studio-input"
                      placeholder="যেমন: মিনা"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label">ছেলে না মেয়ে</label>
                    <select
                      className="studio-select"
                      value={gender}
                      onChange={(e) => {
                        const g = e.target.value;
                        setGender(g);
                        if (g === 'female' && outfitStyle === 'casual') setOutfitStyle('kameez');
                        if (g === 'male' && (outfitStyle === 'saree' || outfitStyle === 'kameez')) {
                          setOutfitStyle('casual');
                        }
                      }}
                    >
                      <option value="male">পুরুষ</option>
                      <option value="female">নারী</option>
                    </select>
                  </div>
                </div>

                <div className="field-row-2col" style={{ marginTop: 8 }}>
                  <div>
                    <label className="field-label">পরিচয়</label>
                    <input
                      type="text"
                      className="studio-input"
                      placeholder="যেমন: বন্ধু"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    />
                  </div>
                  {importType === 'head-rig' ? (
                    <div>
                      <label className="field-label">পোশাক</label>
                      <select
                        className="studio-select"
                        value={outfitStyle}
                        onChange={(e) => setOutfitStyle(e.target.value)}
                      >
                        {OUTFIT_CHOICES.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="field-label">উচ্চতা ({spriteHeight})</label>
                      <input
                        type="range"
                        min={100}
                        max={200}
                        value={spriteHeight}
                        onChange={(e) => setSpriteHeight(Number(e.target.value))}
                        style={{ width: '100%', marginTop: 6 }}
                      />
                    </div>
                  )}
                </div>

                {importType === 'head-rig' && (
                  <div className="scale-inline" style={{ marginTop: 6 }}>
                    <span>মাথার আকার: {headScale.toFixed(2)}x</span>
                    <input
                      type="range"
                      min={0.7}
                      max={1.55}
                      step={0.05}
                      value={headScale}
                      onChange={(e) => setHeadScale(Number(e.target.value))}
                    />
                  </div>
                )}

                {/* Lip-Sync Mouth Positioning Box */}
                <div className="mouth-calib-box">
                  <div className="row-between">
                    <label className="toggle-row" style={{ fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={mouthEnabled}
                        onChange={(e) => setMouthEnabled(e.target.checked)}
                      />
                      <span><Volume2 size={13} className="accent-icon" /> কথা বলার সময় মুখ নড়বে</span>
                    </label>
                  </div>

                  {mouthEnabled && !processedTalkUrl && (
                    <div className="mouth-sliders-grid">
                      <div>
                        <span>ডানে-বাঁয়ে ({mouthX})</span>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={mouthX}
                          onChange={(e) => setMouthX(Number(e.target.value))}
                        />
                      </div>
                      <div>
                        <span>উপরে-নিচে ({mouthY})</span>
                        <input
                          type="range"
                          min={-55}
                          max={55}
                          value={mouthY}
                          onChange={(e) => setMouthY(Number(e.target.value))}
                        />
                      </div>
                      <div>
                        <span>আকার ({mouthScale.toFixed(1)}x)</span>
                        <input
                          type="range"
                          min={0.5}
                          max={1.8}
                          step={0.1}
                          value={mouthScale}
                          onChange={(e) => setMouthScale(Number(e.target.value))}
                        />
                      </div>
                    </div>
                  )}

                  {importType === 'full-sprite' && (
                    <div className="optional-talk-frame">
                      <label className="btn-secondary btn-xs">
                        <Upload size={12} />{' '}
                        {processedTalkUrl ? 'মুখ খোলা ছবি দেওয়া হয়েছে ✓' : 'মুখ খোলা আরেকটা ছবি (না দিলেও চলে)'}
                        <input type="file" accept="image/*" hidden onChange={handleTalkFileSelect} />
                      </label>
                      {processedTalkUrl && (
                        <button
                          type="button"
                          className="link-danger-btn"
                          onClick={() => {
                            setRawTalkUrl('');
                            setProcessedTalkUrl('');
                          }}
                        >
                          সরান
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {errorMsg && <div className="or-error-banner">{errorMsg}</div>}

                <button
                  type="submit"
                  className="btn-primary btn-full"
                  style={{ marginTop: 10, padding: '10px 14px' }}
                  disabled={submitting}
                >
                  <Sparkles size={15} />
                  {submitting ? 'যোগ হচ্ছে...' : 'সেভ করে মঞ্চে আনুন'}
                </button>
              </div>
            </form>
          ) : (
            <div className="json-import-box">
              <FileJson size={36} className="accent-icon" />
              <h4>ফাইল থেকে চরিত্র আনুন</h4>
              <p>
                এই স্টুডিও থেকে নামানো <code>.toongram-char.json</code> ফাইলটা দিন।
              </p>
              <label className="btn-primary" style={{ marginTop: 10, cursor: 'pointer' }}>
                <Upload size={15} /> ফাইল বাছুন
                <input type="file" accept=".json,application/json" hidden onChange={handleImportJsonFile} />
              </label>
              {errorMsg && <div className="or-error-banner" style={{ marginTop: 10 }}>{errorMsg}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
