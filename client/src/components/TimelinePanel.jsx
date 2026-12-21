import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Plus,
  Mic,
  Volume2,
  MessageSquare,
  Clock,
  ZoomIn,
  Image as ImageIcon,
  X,
} from 'lucide-react';

const ACTION_COLORS = {
  idle: '#475569',
  walk: '#0284c7',
  run: '#ea580c',
  talk: '#7c3aed',
  wave: '#0d9488',
  sit: '#ca8a04',
  'sit-talk': '#b45309',
  happy: '#16a34a',
  angry: '#dc2626',
  sad: '#2563eb',
  teach: '#db2777',
  dance: '#c026d3',
  jump: '#059669',
  laugh: '#d97706',
  cry: '#0369a1',
  phone: '#4f46e5',
  'drink-tea': '#92400e',
  clap: '#0f766e',
  think: '#0891b2',
  salute: '#047857',
  shocked: '#be123c',
  sleep: '#334155',
  sneak: '#6d28d9',
};

const DURATION_PRESETS = [
  { sec: 10, label: '10s' },
  { sec: 15, label: '15s' },
  { sec: 30, label: '30s' },
  { sec: 45, label: '45s' },
  { sec: 60, label: '1 Min (60s)' },
  { sec: 90, label: '1.5 Min (90s)' },
  { sec: 120, label: '2 Min (120s)' },
  { sec: 150, label: '2.5 Min (150s)' },
  { sec: 180, label: '3 Min (180s)' },
];

export function formatTimeMMSS(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  if (mins > 0) {
    return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
  }
  return `${rem.toFixed(1)}s`;
}

function formatTickLabel(sec) {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

const VEHICLE_SHORT_ICONS = {
  micro: '🚐',
  bus: '🚌',
  truck: '🚚',
  train: '🚆',
  'road-mix': '🚌🚐',
};

const TimelinePanel = memo(function TimelinePanel({
  project,
  sceneMap = {},
  currentTime,
  isPlaying = false,
  onSeek,
  selectedSceneClipId,
  onSelectSceneClip,
  onAddSceneClipBtn,
  onUpdateSceneClipTiming,
  onRemoveSceneClip,
  onDropAssetOnTimeline,
  selectedActorId,
  selectedBlockId,
  onSelectActorBlock,
  onAddBlock,
  onUpdateBlockTiming,
  onChangeDuration,
  className = '',
}) {
  const trackScrollRef = useRef(null);
  const trackInnerRef = useRef(null);
  const [zoomLevel, setZoomLevel] = useState(1); // 1 = Fit width, 2 = 2x, 4 = 4x, 8 = 8x
  const [isDragOverTimeline, setIsDragOverTimeline] = useState(false);
  const [dropPreviewTime, setDropPreviewTime] = useState(null);
  const totalDuration = Math.min(180, Math.max(5, Number(project?.duration) || 12));

  // Auto-adjust default zoom to 2x on small mobile screens for 60s+ stories so blocks are easy to read & tap!
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 640 && totalDuration >= 45) {
      setZoomLevel(2);
    } else if (totalDuration <= 20) {
      setZoomLevel(1);
    }
  }, [project?.title, totalDuration]);

  // Smoothly keep playhead in view during zoomed playback
  useEffect(() => {
    if (!isPlaying || zoomLevel <= 1) return;
    const scroller = trackScrollRef.current;
    const inner = trackInnerRef.current;
    if (!scroller || !inner) return;
    const playX = (currentTime / Math.max(1, totalDuration)) * inner.offsetWidth;
    const viewLeft = scroller.scrollLeft;
    const viewW = scroller.clientWidth;
    if (playX > viewLeft + viewW * 0.85 || playX < viewLeft) {
      scroller.scrollLeft = Math.max(0, playX - viewW * 0.2);
    }
  }, [currentTime, isPlaying, zoomLevel, totalDuration]);

  const sceneClips =
    Array.isArray(project?.sceneClips) && project.sceneClips.length > 0
      ? project.sceneClips
      : [
          {
            id: 'sc-clip-default',
            sceneId: project?.sceneId || 'village',
            startTime: 0,
            duration: totalDuration,
          },
        ];

  // Ensure custom project durations appear in select dropdown
  const hasPreset = DURATION_PRESETS.some((p) => p.sec === totalDuration);

  const clientXToTime = (clientX) => {
    const el = trackInnerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * totalDuration).toFixed(2));
  };

  const handleRulerPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const target = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      target.setPointerCapture?.(pointerId);
    } catch {}

    onSeek(clientXToTime(e.clientX));
    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      onSeek(clientXToTime(ev.clientX));
    };
    const onUp = (ev) => {
      if (ev.pointerId !== pointerId) return;
      try {
        target.releasePointerCapture?.(pointerId);
      } catch {}
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Drag & Resize Scene Clip Blocks on the Multi-Scene Track
  const handleSceneClipPointerDown = (e, clip, mode) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    if (onSelectSceneClip) onSelectSceneClip(clip.id, clip.startTime);

    if (!onUpdateSceneClipTiming) return;
    const el = trackInnerRef.current;
    if (!el) return;
    const target = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      target.setPointerCapture?.(pointerId);
    } catch {}

    const rect = el.getBoundingClientRect();
    const startClientX = e.clientX;
    const origStart = Number(clip.startTime) || 0;
    const origDur = Number(clip.duration) || 5;

    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startClientX;
      const dt = (dx / Math.max(1, rect.width)) * totalDuration;
      if (mode === 'move') {
        const nextStart = Math.max(
          0,
          Math.min(179, Number((origStart + dt).toFixed(2)))
        );
        onUpdateSceneClipTiming(clip.id, { startTime: nextStart });
      } else if (mode === 'resize') {
        const nextDur = Math.max(
          1.0,
          Math.min(180 - origStart, Number((origDur + dt).toFixed(2)))
        );
        onUpdateSceneClipTiming(clip.id, { duration: nextDur });
      }
    };

    const onUp = (ev) => {
      if (ev.pointerId !== pointerId) return;
      try {
        target.releasePointerCapture?.(pointerId);
      } catch {}
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // HTML5 Drag & Drop of Scenes / Characters from Left Sidebar onto Timeline!
  const handleTimelineDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOverTimeline) setIsDragOverTimeline(true);
    setDropPreviewTime(clientXToTime(e.clientX));
  };

  const handleTimelineDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOverTimeline(false);
      setDropPreviewTime(null);
    }
  };

  const handleTimelineDrop = (e) => {
    e.preventDefault();
    setIsDragOverTimeline(false);
    const dropSec = clientXToTime(e.clientX);
    setDropPreviewTime(null);

    const raw =
      e.dataTransfer.getData('application/x-toongram-asset') ||
      e.dataTransfer.getData('text/plain');
    if (!raw || !onDropAssetOnTimeline) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.type && parsed?.id) {
        onDropAssetOnTimeline(parsed, dropSec);
      }
    } catch {}
  };

  const handleBlockPointerDown = (e, actorId, block, mode) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    onSelectActorBlock(actorId, block.id);

    const el = trackInnerRef.current;
    if (!el) return;
    const target = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      target.setPointerCapture?.(pointerId);
    } catch {}

    const rect = el.getBoundingClientRect();
    const startClientX = e.clientX;
    const origStart = block.startTime;
    const origDur = block.duration;

    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startClientX;
      const dt = (dx / Math.max(1, rect.width)) * totalDuration;
      if (mode === 'move') {
        const nextStart = Math.max(
          0,
          Math.min(totalDuration - 0.5, Number((origStart + dt).toFixed(2)))
        );
        onUpdateBlockTiming(actorId, block.id, { startTime: nextStart });
      } else if (mode === 'resize') {
        const nextDur = Math.max(
          0.5,
          Math.min(totalDuration - origStart, Number((origDur + dt).toFixed(2)))
        );
        onUpdateBlockTiming(actorId, block.id, { duration: nextDur });
      }
    };

    const onUp = (ev) => {
      if (ev.pointerId !== pointerId) return;
      try {
        target.releasePointerCapture?.(pointerId);
      } catch {}
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Smart tick step so labels never overlap even at 3 minutes (180s)
  const effectiveDensity = totalDuration / zoomLevel;
  let tickStep = 1;
  if (effectiveDensity > 110) tickStep = 10;
  else if (effectiveDensity > 50) tickStep = 5;
  else if (effectiveDensity > 24) tickStep = 2;

  const ticks = [];
  for (let s = 0; s <= totalDuration; s += tickStep) {
    ticks.push(s);
  }

  const playheadPct = Math.min(100, Math.max(0, (currentTime / totalDuration) * 100));

  return (
    <div
      className={`timeline-panel ${className} ${
        isDragOverTimeline ? 'drag-over-active' : ''
      }`.trim()}
      onDragOver={handleTimelineDragOver}
      onDragLeave={handleTimelineDragLeave}
      onDrop={handleTimelineDrop}
    >
      <div className="timeline-topbar">
        <div className="timeline-title">
          <Clock size={15} className="accent-icon" />
          <span className="timeline-title-text">Multi-Track Scene & Character Timeline</span>
          <span className="timeline-hint">
            — Drag Scenes or Characters onto timeline, drag right edge to stretch
          </span>
        </div>

        <div className="timeline-right-ctrls">
          <div className="timeline-zoom-ctrl" title="Zoom timeline for long 3-minute videos">
            <ZoomIn size={13} className="accent-icon" />
            <span className="zoom-lbl">Zoom:</span>
            {[1, 2, 4, 8].map((z) => (
              <button
                key={z}
                className={`zoom-pill ${zoomLevel === z ? 'active' : ''}`}
                onClick={() => setZoomLevel(z)}
              >
                {z === 1 ? 'Fit' : `${z}x`}
              </button>
            ))}
          </div>

          <div className="timeline-duration-ctrl">
            <label className="dur-lbl">Length:</label>
            <select
              value={totalDuration}
              onChange={(e) => onChangeDuration(Number(e.target.value))}
            >
              {!hasPreset && (
                <option value={totalDuration}>{formatTimeMMSS(totalDuration)}</option>
              )}
              {DURATION_PRESETS.map((p) => (
                <option key={p.sec} value={p.sec}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="timeline-grid">
        {/* Left Fixed Scene & Character Track Headers */}
        <div className="timeline-labels-col">
          <div className="timeline-ruler-corner">Tracks</div>

          {/* Dedicated Multi-Scene Track Header */}
          <div className="timeline-actor-label scene-track-label">
            <ImageIcon size={13} className="accent-icon" />
            <span className="actor-label-name">Scenes ({sceneClips.length})</span>
            {onAddSceneClipBtn && (
              <button
                type="button"
                className="add-block-mini-btn"
                title="Add another Scene clip to timeline"
                onClick={onAddSceneClipBtn}
              >
                <Plus size={13} />
                <span className="add-blk-txt">Scene</span>
              </button>
            )}
          </div>

          {(project?.actors || []).map((actor) => (
            <div
              key={actor.instanceId}
              className={`timeline-actor-label ${
                selectedActorId === actor.instanceId ? 'selected' : ''
              }`}
              onClick={() =>
                onSelectActorBlock(actor.instanceId, actor.blocks?.[0]?.id || null)
              }
            >
              <span className="actor-dot" style={{ background: actor.colors?.top || '#38bdf8' }} />
              <span className="actor-label-name">{actor.name}</span>
              <button
                className="add-block-mini-btn"
                title="Append next action block on timeline"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddBlock(actor.instanceId);
                }}
              >
                <Plus size={13} />
                <span className="add-blk-txt">Action</span>
              </button>
            </div>
          ))}
          {(!project?.actors || project.actors.length === 0) && (
            <div className="timeline-empty-msg">Add a character from Assets</div>
          )}
        </div>

        {/* Right Scrollable & Zoomable Time Tracks */}
        <div className="timeline-tracks-scroll" ref={trackScrollRef}>
          <div
            className="timeline-tracks-col"
            ref={trackInnerRef}
            style={{ width: `${zoomLevel * 100}%` }}
          >
            {/* Playhead vertical line */}
            <div className="playhead-line" style={{ left: `${playheadPct}%` }}>
              <div className="playhead-cap" />
            </div>

            {/* Live Drag-and-Drop Time Indicator Line */}
            {isDragOverTimeline && dropPreviewTime !== null && (
              <div
                className="drop-preview-line"
                style={{
                  left: `${Math.min(100, Math.max(0, (dropPreviewTime / totalDuration) * 100))}%`,
                }}
              >
                <span className="drop-preview-tag">Drop @ {formatTimeMMSS(dropPreviewTime)}</span>
              </div>
            )}

            {/* Time Ruler */}
            <div className="timeline-ruler" onPointerDown={handleRulerPointerDown}>
              {ticks.map((sec) => (
                <div
                  key={sec}
                  className="ruler-tick"
                  style={{ left: `${(sec / totalDuration) * 100}%` }}
                >
                  <span>{formatTickLabel(sec)}</span>
                </div>
              ))}
            </div>

            {/* Dedicated Multi-Scene Timeline Track Row */}
            <div className="timeline-track-row scene-track-row">
              {sceneClips.map((scClip) => {
                const scMeta = sceneMap[scClip.sceneId];
                const leftPct = ((Number(scClip.startTime) || 0) / totalDuration) * 100;
                const widthPct = Math.max(
                  1.5,
                  ((Number(scClip.duration) || 5) / totalDuration) * 100
                );
                const isSel = selectedSceneClipId === scClip.id;
                const accent = scMeta?.accentColor || '#0284c7';
                const clipTod = scClip.timeOfDay || project?.timeOfDay || 'day';
                const todBadge = clipTod === 'night' ? '🌙' : clipTod === 'sunset' ? '🌅' : '☀️';
                const vType = scClip.sceneSettings?.vehicleType;
                const vMotion = scClip.sceneSettings?.vehicleMotion;
                const vIcon = vType && VEHICLE_SHORT_ICONS[vType] ? `${VEHICLE_SHORT_ICONS[vType]}${vMotion === 'stopped' ? '⏸' : '▶'}` : '';

                return (
                  <div
                    key={scClip.id}
                    className={`timeline-block scene-clip-block ${isSel ? 'selected' : ''}`}
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      background: `linear-gradient(135deg, ${accent}dd, #0f172ae6)`,
                      borderColor: isSel ? '#ffffff' : accent,
                    }}
                    onPointerDown={(e) => handleSceneClipPointerDown(e, scClip, 'move')}
                  >
                    <div className="block-content">
                      <ImageIcon size={11} />
                      <span className="block-action-tag">
                        {todBadge} {scMeta?.nameBn || scMeta?.name || scClip.sceneId}
                      </span>
                      {vIcon && <span className="block-badge voice">{vIcon}</span>}
                      <span className="block-dialogue-snip">
                        ({formatTimeMMSS(scClip.duration)})
                      </span>
                    </div>

                    {sceneClips.length > 1 && onRemoveSceneClip && (
                      <button
                        type="button"
                        className="scene-clip-del-btn"
                        title="Remove scene clip from timeline"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSceneClip(scClip.id);
                        }}
                      >
                        <X size={11} />
                      </button>
                    )}

                    <div
                      className="block-resize-handle"
                      title="Drag to stretch scene duration"
                      onPointerDown={(e) => handleSceneClipPointerDown(e, scClip, 'resize')}
                    />
                  </div>
                );
              })}
            </div>

            {/* Actor Rows */}
            {(project?.actors || []).map((actor) => (
              <div key={actor.instanceId} className="timeline-track-row">
                {(actor.blocks || []).map((blk) => {
                  const leftPct = (blk.startTime / totalDuration) * 100;
                  const widthPct = Math.max(1.2, (blk.duration / totalDuration) * 100);
                  const isSel =
                    selectedActorId === actor.instanceId && selectedBlockId === blk.id;
                  const bg = ACTION_COLORS[blk.action] || '#475569';
                  const isTTS = blk.voiceClip?.mode === 'browser-tts';

                  return (
                    <div
                      key={blk.id}
                      className={`timeline-block ${isSel ? 'selected' : ''}`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        backgroundColor: bg,
                      }}
                      onPointerDown={(e) => handleBlockPointerDown(e, actor.instanceId, blk, 'move')}
                    >
                      <div className="block-content">
                        <span className="block-action-tag">{blk.action.toUpperCase()}</span>
                        {blk.voiceClip && (
                          <span
                            className="block-badge voice"
                            title={
                              isTTS
                                ? 'Free Browser TTS Voice + Auto Lip-Sync'
                                : 'Recorded Audio + Auto Lip-Sync'
                            }
                          >
                            {isTTS ? <Volume2 size={11} /> : <Mic size={11} />}
                          </span>
                        )}
                        {!blk.voiceClip && blk.dialogue && (
                          <span className="block-badge text" title={blk.dialogue}>
                            <MessageSquare size={11} />
                          </span>
                        )}
                        {blk.dialogue && (
                          <span className="block-dialogue-snip">{blk.dialogue}</span>
                        )}
                      </div>
                      <div
                        className="block-resize-handle"
                        title="Drag to change block duration"
                        onPointerDown={(e) => handleBlockPointerDown(e, actor.instanceId, blk, 'resize')}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

export default TimelinePanel;
