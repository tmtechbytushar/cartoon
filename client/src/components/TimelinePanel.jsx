import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Eye,
  EyeOff,
  Image as ImageIcon,
  HelpCircle,
  Keyboard,
  ListChecks,
  Link2,
  Lock,
  LockOpen,
  Magnet,
  MessageSquare,
  PersonStanding,
  Mic,
  Plus,
  Redo2,
  Scissors,
  Sliders,
  Trash2,
  Undo2,
  UserPlus,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { TimelinePlayhead } from './PlayheadViews';
import { VoiceWave, useSceneThumb } from './TimelineClips';
import { playhead } from '../engine/playhead';
import { ACTION_NAMES } from '../labels';
import * as edit from '../engine/timelineEdit';

const ACTION_COLORS = {
  idle: '#475569',
  walk: '#0284c7',
  run: '#ea580c',
  talk: '#7c3aed',
  wave: '#0d9488',
  sit: '#ca8a04',
  'sit-talk': '#b45309',
  pickup: '#65a30d',
  give: '#0f766e',
  scared: '#9333ea',
  drive: '#0d9488',
  ride: '#0891b2',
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
  { sec: 10, label: '১০ সেকেন্ড' },
  { sec: 15, label: '১৫ সেকেন্ড' },
  { sec: 30, label: '৩০ সেকেন্ড' },
  { sec: 45, label: '৪৫ সেকেন্ড' },
  { sec: 60, label: '১ মিনিট' },
  { sec: 90, label: 'দেড় মিনিট' },
  { sec: 120, label: '২ মিনিট' },
  { sec: 150, label: 'আড়াই মিনিট' },
  { sec: 180, label: '৩ মিনিট' },
  { sec: 300, label: '৫ মিনিট' },
  { sec: 600, label: '১০ মিনিট' },
  { sec: 900, label: '১৫ মিনিট' },
  { sec: 1200, label: '২০ মিনিট' },
];

const SHORTCUTS = [
  ['Space', 'চালু / থামান'],
  ['S বা Ctrl+B', 'প্লেহেডে কাটুন'],
  ['Q / W', 'বাম / ডান অংশ ছাঁটুন'],
  ['Delete', 'মুছুন'],
  ['Ctrl+Z / Ctrl+Y', 'আনডু / রিডু'],
  ['Ctrl+C / X / V', 'কপি / কাট / পেস্ট'],
  ['Ctrl+D', 'ডুপ্লিকেট'],
  ['Ctrl+A', 'সব বাছুন'],
  ['← / →', 'এক ফ্রেম (Shift: ১ সেকেন্ড)'],
  ['Home / End', 'শুরু / শেষ'],
  ['Shift+ক্লিক', 'একাধিক ক্লিপ বাছুন'],
  ['Ctrl+স্ক্রল', 'জুম'],
];

const TOUCH_HELP = [
  ['একবার চাপুন', 'ক্লিপ বাছাই হবে, নিচে তার বোতাম আসবে'],
  ['চেপে ধরে টানুন', 'ক্লিপ সরান, অন্য চরিত্রেও নেওয়া যায়'],
  ['সাদা কিনারা টানুন', 'ক্লিপ ছোট বা বড় করুন'],
  ['দুই আঙুলে', 'টাইমলাইন ছোট-বড় দেখুন'],
  ['উপরের সময়ের দাগে', 'আঙুল টেনে যেকোনো সময়ে যান'],
  ['বাঁ পাশের নামে', 'ভয়েস বন্ধ, লুকানো, লক, নতুন কাজ'],
];

/** Same width as the phone layout in styles.css. */
const PHONE = '(max-width: 1024px)';
export function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE);
    const onChange = () => setPhone(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return phone;
}

/** Where the touch handles go: beside a short clip, and never off the left edge. */
const sizeClass = (left, px) => `${px < 44 ? 'short' : ''} ${left <= 0 ? 'at-start' : ''}`;

const VEHICLE_SHORT_ICONS = {
  micro: '🚐',
  bus: '🚌',
  truck: '🚚',
  train: '🚆',
  cng: '🛺',
  'road-mix': '🚌🛺',
};

const FRAME = 1 / 25;
const TICK_STEPS = [0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
const MAX_PX_PER_SEC = 160;
/** Widest the timeline gets: browsers become slow with more, so long videos zoom in a little less. */
const MAX_WIDTH_PX = 100000;
const NO_KEYS = [];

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
  if (sec < 60) return `${Number(sec.toFixed(1))}s`;
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}:${r < 10 ? '0' : ''}${Number(r.toFixed(1))}`;
}

function readFlag(name) {
  return localStorage.getItem(name) !== 'off';
}

const SceneClip = memo(function SceneClip({ clip, scene, timeOfDay, left, width, px, selected, floating, first, onStart }) {
  const thumb = useSceneThumb(scene, timeOfDay);
  const accent = scene?.accentColor || '#0284c7';
  const vehicle = VEHICLE_SHORT_ICONS[clip.sceneSettings?.vehicleType];
  const badge = timeOfDay === 'night' ? '🌙' : timeOfDay === 'sunset' ? '🌅' : '☀️';
  const key = edit.sceneKey(clip.id);
  return (
    <div
      className={`timeline-block scene-clip-block ${selected ? 'selected' : ''} ${floating ? 'floating' : ''} ${sizeClass(left, px)}`}
      data-clip={floating ? undefined : key}
      style={{
        left: `${left}%`,
        width: `${width}%`,
        backgroundColor: accent,
        backgroundImage: thumb ? `url(${thumb})` : undefined,
      }}
      onPointerDown={(e) => onStart(e, key, 'move')}
    >
      {!first && <div className="block-handle left" onPointerDown={(e) => onStart(e, key, 'start')} />}
      <div className="scene-clip-name">
        {badge} {scene?.nameBn || scene?.name || clip.sceneId} {vehicle}
        <span>{formatTimeMMSS(clip.duration)}</span>
      </div>
      <div className="block-handle right" onPointerDown={(e) => onStart(e, key, 'end')} />
    </div>
  );
});

const ActionBlock = memo(function ActionBlock({ block, actorId, left, width, px, selected, locked, muted, onStart }) {
  const key = edit.blockKey(actorId, block.id);
  const isTTS = block.voiceClip?.mode === 'browser-tts';
  return (
    <div
      className={`timeline-block ${selected ? 'selected' : ''} ${locked ? 'locked' : ''} ${muted ? 'muted' : ''} ${sizeClass(left, px)}`}
      data-clip={key}
      style={{ left: `${left}%`, width: `${width}%`, backgroundColor: ACTION_COLORS[block.action] || '#475569' }}
      title={block.dialogue || undefined}
      onPointerDown={(e) => onStart(e, key, 'move')}
    >
      <div className="block-handle left" onPointerDown={(e) => onStart(e, key, 'start')} />
      <div className="block-content">
        <span className="block-action-tag">{block.action === 'hide' && (block.dialogue || block.voiceClip) ? 'শুধু গলা' : ACTION_NAMES[block.action] || block.action}</span>
        {block.voiceClip && (
          <span className="block-badge voice">{isTTS ? <Volume2 size={11} /> : <Mic size={11} />}</span>
        )}
        {!block.voiceClip && block.dialogue && (
          <span className="block-badge text">
            <MessageSquare size={11} />
          </span>
        )}
        {block.dialogue && <span className="block-dialogue-snip">{block.dialogue}</span>}
      </div>
      {block.voiceClip && <VoiceWave clip={block.voiceClip} duration={block.duration} width={px} />}
      <div className="block-handle right" onPointerDown={(e) => onStart(e, key, 'end')} />
    </div>
  );
});

function ToolButton({ icon: Icon, label, hint, active, ...rest }) {
  return (
    <button
      type="button"
      className={`tl-tool ${active ? 'active' : ''}`}
      title={hint || label}
      aria-label={label}
      aria-pressed={active}
      // Keeps the focus where it was, so Space goes on playing and pausing
      onMouseDown={(e) => e.preventDefault()}
      {...rest}
    >
      <Icon size={16} />
      <span>{label}</span>
    </button>
  );
}

const TimelinePanel = memo(function TimelinePanel({
  project,
  loadCount,
  sceneMap = {},
  isPlaying = false,
  disabled = false,
  onSeek,
  onTogglePlay,
  onEdit,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onNotify,
  selectedSceneClipId,
  selectedActorId,
  selectedBlockId,
  onSelectClip,
  onAddSceneClipBtn,
  onAddBlock,
  onToggleTrack,
  onDropAssetOnTimeline,
  onOpen,
  className = '',
}) {
  const scrollRef = useRef(null);
  const innerRef = useRef(null);
  const labelsRef = useRef(null);
  const clipboardRef = useRef(null);
  const anchorRef = useRef(null);
  const [viewW, setViewW] = useState(900);
  const [zoom, setZoom] = useState(1); // 1 = the whole video fits
  const [selection, setSelection] = useState(NO_KEYS);
  const [snap, setSnap] = useState(() => readFlag('toongram_tl_snap'));
  const [link, setLink] = useState(() => readFlag('toongram_tl_link'));
  const [drag, setDrag] = useState(null); // { project, span, guide, label, floating }
  const [box, setBox] = useState(null);
  const [dropTime, setDropTime] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const phone = usePhone();
  const [trackId, setTrackId] = useState(null); // phone: the track whose buttons are shown
  const [multi, setMulti] = useState(false); // phone: every tap adds a clip to the selection

  const shown = drag?.project || project;
  const total = edit.projectDuration(shown);
  // Some room after the end, to drag clips to; it must not change while a clip is dragged
  const span = drag?.span || total + Math.max(2, total * 0.08);
  const pxPerSec = (viewW * zoom) / span;
  const maxZoom = Math.max(1, Math.min(span * MAX_PX_PER_SEC, MAX_WIDTH_PX) / viewW);
  const scenes = useMemo(() => edit.getScenes(shown), [shown]);
  const actors = shown?.actors || [];

  // Clips that are gone (undo, another project) drop out of the selection
  const alive = useMemo(() => {
    const keys = new Set(edit.getScenes(project).map((c) => edit.sceneKey(c.id)));
    (project?.actors || []).forEach((a) => (a.blocks || []).forEach((b) => keys.add(edit.blockKey(a.instanceId, b.id))));
    return keys;
  }, [project]);
  const selected = useMemo(() => selection.filter((k) => alive.has(k)), [selection, alive]);

  // The handlers below run from window events, so they read the newest values here
  const now = useRef({});
  now.current = { project, selected, snap, link, zoom, span, pxPerSec, maxZoom, disabled, selectedActorId, isPlaying, multi };

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    let was = 0;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setViewW(w);
      // Back from another phone panel: show where the playhead is
      if (w > 0 && was === 0) {
        const x = playhead.get() * now.current.pxPerSec;
        if (x < el.scrollLeft || x > el.scrollLeft + w) el.scrollLeft = Math.max(0, x - w * 0.3);
        requestAnimationFrame(() => revealRef.current());
      }
      was = w;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A newly opened project starts at a size where its clips can be read and touched
  useEffect(() => {
    setSelection(NO_KEYS);
    setZoom(Math.max(1, ((phone ? 26 : 14) * span) / viewW));
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [loadCount, viewW > 700]);

  // A block picked elsewhere in the studio is the selected clip here too
  const knownBlock = useRef(selectedBlockId);
  useEffect(() => {
    if (knownBlock.current === selectedBlockId) return;
    knownBlock.current = selectedBlockId;
    if (selectedActorId && selectedBlockId) {
      const key = edit.blockKey(selectedActorId, selectedBlockId);
      setSelection((prev) => (prev.includes(key) ? prev : [key]));
      setTrackId(null);
    }
  }, [selectedActorId, selectedBlockId]);

  // Its row comes into view, also when the panel was closed while the clip was made
  const revealRow = () => {
    const el = scrollRef.current;
    const row = el?.querySelector('.timeline-block.selected')?.parentElement;
    if (!row || !el.clientHeight) return;
    const top = row.offsetTop - 32;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = row.offsetTop + row.offsetHeight - el.clientHeight;
  };
  const revealRef = useRef(revealRow);
  revealRef.current = revealRow;
  useEffect(() => revealRef.current(), [selectedBlockId]);

  const select = (keys) => {
    setSelection(keys);
    setTrackId(null);
    const last = keys[keys.length - 1];
    if (!last) return;
    const ref = edit.parseKey(last);
    if (ref.kind === 'block') knownBlock.current = ref.id;
    const clip = ref.kind === 'scene' ? edit.getScenes(now.current.project).find((c) => c.id === ref.id) : null;
    onSelectClip(ref, clip);
  };

  const timeAt = (clientX) => {
    const rect = innerRef.current.getBoundingClientRect();
    return ((clientX - rect.left) / Math.max(1, rect.width)) * now.current.span;
  };
  const seek = (t) => onSeek(Math.min(edit.projectDuration(now.current.project), Math.max(0, Number(t.toFixed(2)))));

  // ------------------------------------------------------------ editing

  const apply = (result) => {
    if (!result) return false;
    const next = result.project || result;
    onEdit(next);
    if (result.keys) {
      setSelection(result.keys);
      const block = result.keys.map(edit.parseKey).find((k) => k.kind === 'block');
      if (block) {
        knownBlock.current = block.id;
        onSelectClip(block, null);
      }
    }
    return true;
  };

  const need = (keys) => {
    if (keys.length > 0) return true;
    onNotify('আগে টাইমলাইনে একটি ক্লিপ বাছুন');
    return false;
  };

  const actions = {
    split() {
      const s = now.current;
      if (!apply(edit.splitAt(s.project, s.selected, playhead.get()))) {
        onNotify('প্লেহেড (লাল দাগ) ক্লিপের মাঝখানে আনুন, তারপর কাটুন');
      }
    },
    trim(edge) {
      const s = now.current;
      if (!need(s.selected)) return;
      const t = playhead.get();
      let next = s.project;
      for (const key of s.selected) {
        const ref = edit.parseKey(key);
        const clip =
          ref.kind === 'scene'
            ? edit.getScenes(next).find((c) => c.id === ref.id)
            : next.actors.find((a) => a.instanceId === ref.actorId)?.blocks.find((b) => b.id === ref.id);
        if (!clip || t <= clip.startTime || t >= clip.startTime + clip.duration) continue;
        if (ref.kind === 'block') next = edit.trimBlock(next, ref.actorId, ref.id, edge, t) || next;
        else if (edge === 'start') next = edit.trimSceneStart(next, ref.id, t) || next;
        else next = edit.trimSceneEnd(next, ref.id, t, { link: s.link }) || next;
      }
      if (next === s.project) onNotify('প্লেহেড (লাল দাগ) বাছাই করা ক্লিপের ভেতরে আনুন');
      else apply(next);
    },
    remove() {
      const s = now.current;
      if (!need(s.selected)) return;
      if (apply(edit.removeClips(s.project, s.selected, { link: s.link }))) setSelection(NO_KEYS);
      else onNotify('এটা মোছা যাচ্ছে না: ট্র্যাক লক করা, অথবা এটাই শেষ দৃশ্য');
    },
    copy() {
      const s = now.current;
      if (!need(s.selected)) return false;
      clipboardRef.current = edit.copyClips(s.project, s.selected);
      onNotify('কপি হয়েছে');
      return true;
    },
    paste() {
      const s = now.current;
      if (!clipboardRef.current) return onNotify('আগে একটি ক্লিপ কপি করুন');
      const done = apply(
        edit.pasteClips(s.project, clipboardRef.current, playhead.get(), { link: s.link, actorId: s.selectedActorId })
      );
      if (!done) onNotify('এখানে পেস্ট করা যাচ্ছে না (ভিডিও সর্বোচ্চ ২০ মিনিট)');
      return undefined;
    },
    duplicate() {
      const s = now.current;
      if (!need(s.selected)) return;
      if (!apply(edit.duplicateClips(s.project, s.selected, { link: s.link }))) {
        onNotify('জায়গা নেই: ভিডিও সর্বোচ্চ ২০ মিনিট, অথবা ট্র্যাক লক করা');
      }
    },
  };

  const toggle = (name, value, set) => {
    localStorage.setItem(name, value ? 'on' : 'off');
    set(value);
  };

  // ------------------------------------------------------------ zoom

  const zoomTo = (value, clientX = null) => {
    const s = now.current;
    const el = scrollRef.current;
    const next = Math.min(s.maxZoom, Math.max(1, value));
    const rect = el.getBoundingClientRect();
    // Zoom around the pointer, or around the playhead while it is in view
    let x = clientX === null ? null : clientX - rect.left;
    let time = x === null ? playhead.get() : timeAt(clientX);
    if (x === null) {
      x = time * s.pxPerSec - el.scrollLeft;
      if (x < 0 || x > rect.width) {
        x = rect.width / 2;
        time = timeAt(rect.left + x);
      }
    }
    anchorRef.current = { time, x };
    setZoom(next);
  };

  useLayoutEffect(() => {
    const a = anchorRef.current;
    if (!a) return;
    anchorRef.current = null;
    scrollRef.current.scrollLeft = a.time * pxPerSec - a.x;
  }, [zoom, pxPerSec]);

  const zoomRef = useRef(zoomTo);
  zoomRef.current = zoomTo;
  useEffect(() => {
    const el = scrollRef.current;
    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomRef.current(now.current.zoom * Math.exp(-e.deltaY * 0.0022), e.clientX);
      } else if (e.shiftKey || e.altKey) {
        e.preventDefault();
        el.scrollLeft += e.deltaY || e.deltaX;
      }
    };
    let pinch = null;
    const spread = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e) => {
      pinch = e.touches.length === 2 ? { gap: spread(e.touches), zoom: now.current.zoom } : null;
    };
    const onTouchMove = (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const mid = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      zoomRef.current((pinch.zoom * spread(e.touches)) / Math.max(20, pinch.gap), mid);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  // ------------------------------------------------------------ dragging clips

  const planDrag = (key, mode) => {
    const s = now.current;
    const base = s.project;
    const ref = edit.parseKey(key);
    const scene = ref.kind === 'scene' ? edit.getScenes(base).find((c) => c.id === ref.id) : null;
    const actor = scene ? null : base.actors.find((a) => a.instanceId === ref.actorId);
    const clip = scene || actor?.blocks.find((b) => b.id === ref.id);
    if (!clip) return null;
    if (actor?.locked) {
      onNotify('এই ট্র্যাক লক করা। বাম পাশের তালা চিহ্নে চাপুন।');
      return null;
    }
    const end = clip.startTime + clip.duration;
    const group = s.selected.includes(key) ? s.selected.filter((k) => k.startsWith('b:')) : [key];
    const times = edit.snapTimes(base, mode === 'move' && !scene ? group : [key], playhead.get());
    const stick = (edges) => (s.snap ? edit.snapShift(edges, times, 9 / s.pxPerSec) : { shift: 0, at: null });
    const range = (from, to) => `${formatTimeMMSS(from)} – ${formatTimeMMSS(to)}`;

    if (scene && mode === 'move') {
      return (dt) => {
        const index = edit.sceneIndexAt(base, ref.id, clip.startTime + dt + clip.duration / 2);
        return {
          run: (p) => edit.reorderScene(p, ref.id, index, { link: s.link }),
          floating: { ...clip, startTime: Math.max(0, clip.startTime + dt) },
          guide: null,
          label: `দৃশ্য ${index + 1} নম্বরে`,
        };
      };
    }
    if (mode === 'move') {
      const edges = group.flatMap((k) => {
        const r = edit.parseKey(k);
        const b = base.actors.find((a) => a.instanceId === r.actorId)?.blocks.find((x) => x.id === r.id);
        return b ? [b.startTime, b.startTime + b.duration] : [];
      });
      return (dt, clientY) => {
        const { shift, at } = stick(edges.map((e) => e + dt));
        const move = dt + shift;
        let to = null;
        if (group.length === 1) {
          const rows = [...innerRef.current.querySelectorAll('[data-actor]')];
          const row = rows.find((r) => {
            const b = r.getBoundingClientRect();
            return clientY >= b.top && clientY < b.bottom;
          });
          to = row?.dataset.actor || null;
        }
        const start = Math.max(0, clip.startTime + move);
        return { run: (p) => edit.moveBlocks(p, group, move, to), guide: at, label: range(start, start + clip.duration) };
      };
    }
    return (dt) => {
      const edge = mode === 'start' ? clip.startTime : end;
      const { shift, at } = stick([edge + dt]);
      const t = edge + dt + shift;
      let run;
      if (!scene) run = (p) => edit.trimBlock(p, ref.actorId, ref.id, mode, t);
      else if (mode === 'start') run = (p) => edit.trimSceneStart(p, ref.id, t);
      else run = (p) => edit.trimSceneEnd(p, ref.id, t, { link: s.link });
      return { run, guide: at, label: mode === 'start' ? range(t, end) : range(clip.startTime, t) };
    };
  };

  const startClip = (e, key, mode) => {
    if (e.button || now.current.disabled) return;
    e.stopPropagation();
    const touch = e.pointerType !== 'mouse';
    const many = e.shiftKey || e.ctrlKey || e.metaKey;
    const { selected: sel } = now.current;
    const wasSelected = sel.includes(key);
    if (!touch) {
      e.preventDefault();
      document.activeElement?.blur?.();
      if (many) select(wasSelected ? sel.filter((k) => k !== key) : [...sel, key]);
      else if (!wasSelected) select([key]);
    }

    const id = e.pointerId;
    const el = scrollRef.current;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const t0 = timeAt(x0);
    let x = x0;
    let y = y0;
    let plan = null;
    let last = null;
    let frame = 0;
    let timer = 0;

    const update = () => {
      const step = plan(timeAt(x) - t0, y);
      const preview = step.run(now.current.project);
      // Past a limit the last possible position stays
      if (preview || !last) last = { ...step, preview };
      setDrag({
        project: last.preview || now.current.project,
        span: now.current.span,
        guide: last.guide,
        label: last.label,
        floating: step.floating || null,
        key,
      });
    };
    const tick = () => {
      const r = el.getBoundingClientRect();
      const over = x < r.left + 40 ? x - r.left - 40 : x > r.right - 40 ? x - r.right + 40 : 0;
      const before = el.scrollLeft;
      if (over) el.scrollLeft += Math.max(-14, Math.min(14, over * 0.3));
      if (el.scrollLeft !== before) update();
      frame = requestAnimationFrame(tick);
    };
    const begin = () => {
      plan = planDrag(key, mode);
      if (!plan) return finish();
      if (touch) {
        if (!now.current.selected.includes(key)) select([key]);
        navigator.vibrate?.(15);
      }
      document.body.classList.add('timeline-dragging');
      update();
      frame = requestAnimationFrame(tick);
      return undefined;
    };
    const onMove = (ev) => {
      if (ev.pointerId !== id) return;
      x = ev.clientX;
      y = ev.clientY;
      const far = Math.hypot(x - x0, y - y0);
      if (plan) update();
      else if (!touch || mode !== 'move') {
        if (far > 3) begin();
      } else if (far > 8) finish(); // the finger scrolls the timeline
    };
    const onUp = (ev) => {
      if (ev.pointerId !== id) return;
      if (plan && last?.preview) {
        const next = last.run(now.current.project);
        if (next) onEdit(next);
      } else if (!plan) {
        if (touch && now.current.multi) select(wasSelected ? sel.filter((k) => k !== key) : [...sel, key]);
        else if (touch) {
          select([key]);
          // The red line comes to the finger, so that cutting and trimming work right away
          const ref = edit.parseKey(key);
          const list = ref.kind === 'scene' ? edit.getScenes(now.current.project) : now.current.project.actors.find((a) => a.instanceId === ref.actorId)?.blocks;
          const clip = list?.find((c) => c.id === ref.id);
          const t = playhead.get();
          if (clip && (t <= clip.startTime || t >= clip.startTime + clip.duration)) seek(timeAt(x0));
        }
        else if (!many && wasSelected) select([key]);
      }
      finish();
    };
    const onCancel = (ev) => ev.pointerId === id && finish();
    const onKey = (ev) => {
      if (ev.key !== 'Escape' || !plan) return;
      ev.stopPropagation();
      finish();
    };
    const holdScroll = (ev) => plan && ev.preventDefault();
    function finish() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('touchmove', holdScroll);
      document.body.classList.remove('timeline-dragging');
      setDrag(null);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('touchmove', holdScroll, { passive: false });
    if (touch && mode === 'move') timer = setTimeout(begin, 260);
  };
  const startRef = useRef(startClip);
  startRef.current = startClip;
  const onStart = useMemo(() => (...args) => startRef.current(...args), []);

  // ------------------------------------------------------------ ruler and empty space

  const followPointer = (e, onMove, onUp) => {
    const id = e.pointerId;
    const move = (ev) => ev.pointerId === id && onMove(ev);
    const stop = (ev) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      onUp?.(ev);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };

  const startScrub = (e) => {
    if (e.button) return;
    e.preventDefault();
    e.stopPropagation();
    document.activeElement?.blur?.();
    seek(timeAt(e.clientX));
    followPointer(e, (ev) => seek(timeAt(ev.clientX)));
  };

  // Empty space: a click moves the playhead, a mouse drag selects everything it crosses
  const startBox = (e) => {
    if (e.button) return;
    const { clientX: x0, clientY: y0, pointerType } = e;
    let rect = null;
    const onMove = (ev) => {
      if (pointerType !== 'mouse') return;
      if (!rect && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      rect = {
        left: Math.min(x0, ev.clientX),
        right: Math.max(x0, ev.clientX),
        top: Math.min(y0, ev.clientY),
        bottom: Math.max(y0, ev.clientY),
      };
      const inner = innerRef.current.getBoundingClientRect();
      setBox({ left: rect.left - inner.left, top: rect.top - inner.top, width: rect.right - rect.left, height: rect.bottom - rect.top });
    };
    if (pointerType === 'mouse') {
      e.preventDefault();
      document.activeElement?.blur?.();
    }
    followPointer(e, onMove, (ev) => {
      setBox(null);
      if (ev.type === 'pointercancel') return;
      if (!rect) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) return;
        setSelection(NO_KEYS);
        setTrackId(null);
        setMulti(false);
        seek(timeAt(ev.clientX));
        return;
      }
      const hits = [...innerRef.current.querySelectorAll('[data-clip]')].filter((n) => {
        const r = n.getBoundingClientRect();
        return r.left < rect.right && r.right > rect.left && r.top < rect.bottom && r.bottom > rect.top;
      });
      setSelection(hits.map((n) => n.dataset.clip));
    });
  };

  // ------------------------------------------------------------ keyboard

  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (now.current.disabled || e.defaultPrevented || document.querySelector('.modal-backdrop')) return;
    const t = e.target;
    if (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (t.tagName === 'INPUT' && !/^(range|checkbox|button)$/.test(t.type)) return;
    const onRange = t.tagName === 'INPUT' && t.type === 'range';
    const ctrl = e.ctrlKey || e.metaKey;
    // e.code, so the keys also work with a Bangla keyboard layout
    const k = e.code;
    let run = null;
    if (ctrl && k === 'KeyZ') run = e.shiftKey ? onRedo : onUndo;
    else if (ctrl && k === 'KeyY') run = onRedo;
    else if (ctrl && k === 'KeyB') run = actions.split;
    else if (ctrl && k === 'KeyD') run = actions.duplicate;
    else if (ctrl && k === 'KeyA') run = () => setSelection([...alive]);
    else if (ctrl && k === 'KeyV') run = actions.paste;
    else if (ctrl && (k === 'KeyC' || k === 'KeyX')) {
      // Marked text on the page is copied as usual
      if (String(window.getSelection() || '')) return;
      run = () => actions.copy() && k === 'KeyX' && actions.remove();
    } else if (ctrl || e.altKey) return;
    else if (k === 'Space') {
      if (t.matches?.('button:focus-visible, a:focus-visible, summary, input[type="checkbox"]')) return;
      run = onTogglePlay;
    } else if (k === 'KeyS') run = actions.split;
    else if (k === 'KeyQ') run = () => actions.trim('start');
    else if (k === 'KeyW') run = () => actions.trim('end');
    else if (k === 'Delete' || k === 'Backspace') run = actions.remove;
    else if (k === 'Escape') run = () => (setSelection(NO_KEYS), setHelpOpen(false));
    else if (onRange) return;
    else if (k === 'ArrowLeft') run = () => seek(playhead.get() - (e.shiftKey ? 1 : FRAME));
    else if (k === 'ArrowRight') run = () => seek(playhead.get() + (e.shiftKey ? 1 : FRAME));
    else if (k === 'Home') run = () => seek(0);
    else if (k === 'End') run = () => seek(Infinity);
    if (!run) return;
    e.preventDefault();
    if (e.repeat && !k.startsWith('Arrow') && k !== 'KeyZ' && k !== 'KeyY') return;
    run();
  };
  useEffect(() => {
    const onKey = (e) => keyRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ------------------------------------------------------------ scenes and characters from the sidebar

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDropTime(Math.max(0, timeAt(e.clientX)));
  };
  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setDropTime(null);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setDropTime(null);
    const raw = e.dataTransfer.getData('application/x-toongram-asset') || e.dataTransfer.getData('text/plain');
    try {
      const asset = JSON.parse(raw);
      if (asset?.type && asset?.id) onDropAssetOnTimeline(asset, Number(Math.max(0, timeAt(e.clientX)).toFixed(2)));
    } catch {}
  };

  // ------------------------------------------------------------ view

  const pct = (t) => (t / span) * 100;
  const step = TICK_STEPS.find((s) => s * pxPerSec >= 58) || 600;
  const ticks = [];
  for (let i = 0; i * step <= span; i++) ticks.push(i * step);
  const hasPreset = DURATION_PRESETS.some((p) => p.sec === total);
  const zoomValue = maxZoom > 1 ? (Math.log(Math.min(zoom, maxZoom)) / Math.log(maxZoom)) * 100 : 0;

  const track = phone ? actors.find((a) => a.instanceId === trackId) : null;
  const picked = selected.map(edit.parseKey);
  const one = picked.length === 1 ? picked[0] : null;
  const addTo = actors.find((a) => a.instanceId === selectedActorId) || actors[0];
  const deselect = () => {
    setSelection(NO_KEYS);
    setTrackId(null);
    setMulti(false);
  };

  // The buttons at the bottom of the phone fit what was tapped last
  const renderPhoneBar = () => {
    if (track) {
      const flip = (field) => () => onToggleTrack(track.instanceId, field);
      return (
        <>
          <ToolButton icon={X} label="বন্ধ" onClick={deselect} />
          <b className="tl-bar-name">{track.name}</b>
          <ToolButton icon={Plus} label="নতুন কাজ" onClick={() => onOpen('new-block', track.instanceId)} disabled={disabled || track.locked} />
          <ToolButton icon={Sliders} label="চরিত্র সাজান" onClick={() => onOpen('actor', track.instanceId)} />
          <ToolButton icon={track.muted ? VolumeX : Volume2} label={track.muted ? 'ভয়েস বন্ধ' : 'ভয়েস চালু'} active={Boolean(track.muted)} onClick={flip('muted')} />
          <ToolButton icon={track.hidden ? EyeOff : Eye} label={track.hidden ? 'লুকানো' : 'দেখা যায়'} active={Boolean(track.hidden)} onClick={flip('hidden')} />
          <ToolButton icon={track.locked ? Lock : LockOpen} label={track.locked ? 'লক করা' : 'লক খোলা'} active={Boolean(track.locked)} onClick={flip('locked')} />
        </>
      );
    }
    if (picked.length > 0) {
      return (
        <>
          <ToolButton icon={X} label="বাদ দিন" onClick={deselect} />
          {one?.kind === 'block' && (
            <>
              <ToolButton icon={MessageSquare} label="সংলাপ" className="tl-tool main" onClick={() => onOpen('voice', one.actorId)} />
              <ToolButton icon={PersonStanding} label="কাজ বদলান" className="tl-tool main" onClick={() => onOpen('action', one.actorId)} />
            </>
          )}
          {one?.kind === 'scene' && (
            <>
              <ToolButton icon={ImageIcon} label="দৃশ্য বদলান" className="tl-tool main" onClick={() => onOpen('scenes')} />
              <ToolButton icon={Sliders} label="সাজান" className="tl-tool main" onClick={() => onOpen('scene')} />
            </>
          )}
          <ToolButton icon={Scissors} label="কাটুন" onClick={actions.split} disabled={disabled} />
          <ToolButton icon={Trash2} label="মুছুন" onClick={actions.remove} disabled={disabled} />
          <ToolButton icon={CopyPlus} label="ডুপ্লিকেট" onClick={actions.duplicate} disabled={disabled} />
          <ToolButton icon={ArrowLeftToLine} label="বাম ছাঁটুন" onClick={() => actions.trim('start')} disabled={disabled} />
          <ToolButton icon={ArrowRightToLine} label="ডান ছাঁটুন" onClick={() => actions.trim('end')} disabled={disabled} />
          <ToolButton icon={Copy} label="কপি" onClick={actions.copy} disabled={disabled} />
          <ToolButton icon={ClipboardPaste} label="পেস্ট" onClick={actions.paste} disabled={disabled} />
          <ToolButton icon={ListChecks} label="আরও বাছুন" active={multi} onClick={() => setMulti((v) => !v)} />
        </>
      );
    }
    return (
      <>
        <ToolButton icon={ImageIcon} label="দৃশ্য যোগ" className="tl-tool main" onClick={() => onOpen('new-scene')} disabled={disabled} />
        <ToolButton icon={UserPlus} label="চরিত্র যোগ" className="tl-tool main" onClick={() => onOpen('characters')} disabled={disabled} />
        <ToolButton
          icon={MessageSquare}
          label="সংলাপ যোগ"
          className="tl-tool main"
          onClick={() => (addTo ? onOpen('new-block', addTo.instanceId) : onOpen('characters'))}
          disabled={disabled}
        />
        <ToolButton icon={Scissors} label="কাটুন" onClick={actions.split} disabled={disabled} />
        <ToolButton icon={ClipboardPaste} label="পেস্ট" onClick={actions.paste} disabled={disabled} />
        <ToolButton icon={HelpCircle} label="সাহায্য" active={helpOpen} onClick={() => setHelpOpen((v) => !v)} />
        <ToolButton icon={Magnet} label="স্ন্যাপ" active={snap} onClick={() => toggle('toongram_tl_snap', !snap, setSnap)} />
        <ToolButton icon={Link2} label="লিংক" active={link} onClick={() => toggle('toongram_tl_link', !link, setLink)} />
      </>
    );
  };

  return (
    <div
      className={`timeline-panel ${className} ${dropTime !== null ? 'drag-over-active' : ''}`.trim()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="timeline-topbar">
        <div className="tl-tools" role="toolbar" aria-label="টাইমলাইন এডিট">
          <ToolButton icon={Undo2} label="আনডু" hint="আনডু (Ctrl+Z)" onClick={onUndo} disabled={!canUndo || disabled} />
          <ToolButton icon={Redo2} label="রিডু" hint="রিডু (Ctrl+Y)" onClick={onRedo} disabled={!canRedo || disabled} />
          {!phone && (
          <>
          <i className="tl-sep" />
          <ToolButton icon={Scissors} label="কাটুন" hint="প্লেহেডে কাটুন (S)" onClick={actions.split} disabled={disabled} />
          <ToolButton icon={ArrowLeftToLine} label="বাম ছাঁটুন" hint="প্লেহেডের বাম অংশ বাদ (Q)" onClick={() => actions.trim('start')} disabled={disabled} />
          <ToolButton icon={ArrowRightToLine} label="ডান ছাঁটুন" hint="প্লেহেডের ডান অংশ বাদ (W)" onClick={() => actions.trim('end')} disabled={disabled} />
          <ToolButton icon={Trash2} label="মুছুন" hint="মুছুন (Delete)" onClick={actions.remove} disabled={disabled} />
          <i className="tl-sep" />
          <ToolButton icon={CopyPlus} label="ডুপ্লিকেট" hint="ডুপ্লিকেট (Ctrl+D)" onClick={actions.duplicate} disabled={disabled} />
          <ToolButton icon={Copy} label="কপি" hint="কপি (Ctrl+C)" onClick={actions.copy} disabled={disabled} />
          <ToolButton icon={ClipboardPaste} label="পেস্ট" hint="প্লেহেডে পেস্ট (Ctrl+V)" onClick={actions.paste} disabled={disabled} />
          <i className="tl-sep" />
          <ToolButton
            icon={Magnet}
            label="স্ন্যাপ"
            hint="ক্লিপের কিনারা আর প্লেহেডে আটকে যাবে"
            active={snap}
            onClick={() => toggle('toongram_tl_snap', !snap, setSnap)}
          />
          <ToolButton
            icon={Link2}
            label="লিংক"
            hint="দৃশ্য সরালে তার চরিত্র ও সংলাপও সাথে সরবে"
            active={link}
            onClick={() => toggle('toongram_tl_link', !link, setLink)}
          />
          <ToolButton icon={Keyboard} label="শর্টকাট" active={helpOpen} onClick={() => setHelpOpen((v) => !v)} />
          </>
          )}
        </div>

        <div className="timeline-right-ctrls">
          {drag?.label && <span className="tl-readout">{drag.label}</span>}
          <div className="timeline-zoom-ctrl">
            <button type="button" className="tl-zoom-btn" aria-label="ছোট করুন" onClick={() => zoomTo(zoom / 1.5)}>
              <ZoomOut size={15} />
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={zoomValue}
              aria-label="টাইমলাইন জুম"
              onChange={(e) => zoomTo(Math.pow(maxZoom, Number(e.target.value) / 100))}
            />
            <button type="button" className="tl-zoom-btn" aria-label="বড় করুন" onClick={() => zoomTo(zoom * 1.5)}>
              <ZoomIn size={15} />
            </button>
            <button type="button" className="zoom-pill" onClick={() => zoomTo(1)}>
              পুরোটা
            </button>
          </div>
          <div className="timeline-duration-ctrl">
            <label className="dur-lbl" htmlFor="timeline-length">
              দৈর্ঘ্য:
            </label>
            <select
              id="timeline-length"
              value={total}
              disabled={disabled}
              onChange={(e) => onEdit(edit.setLength(project, e.target.value))}
            >
              {!hasPreset && <option value={total}>{formatTimeMMSS(total)}</option>}
              {DURATION_PRESETS.map((p) => (
                <option key={p.sec} value={p.sec}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {helpOpen && (
        <div className="tl-help">
          {(phone ? TOUCH_HELP : SHORTCUTS).map(([keys, what]) => (
            <div key={keys}>
              <kbd>{keys}</kbd> {what}
            </div>
          ))}
          {phone && (
            <button type="button" className="btn-primary" onClick={() => setHelpOpen(false)}>
              বুঝেছি
            </button>
          )}
        </div>
      )}

      <div className="timeline-grid">
        <div
          className="timeline-labels-col"
          ref={labelsRef}
          onScroll={(e) => (scrollRef.current.scrollTop = e.currentTarget.scrollTop)}
        >
          <div className="timeline-ruler-corner">ট্র্যাক</div>
          <div className="timeline-actor-label scene-track-label">
            <ImageIcon size={13} className="accent-icon" />
            <span className="actor-label-name">দৃশ্য ({scenes.length})</span>
            {!phone && <button type="button" className="add-block-mini-btn" title="নতুন দৃশ্য যোগ করুন" onClick={onAddSceneClipBtn}>
              <Plus size={13} />
              <span className="add-blk-txt">দৃশ্য</span>
            </button>}
          </div>
          {actors.map((actor) => (
            <div
              key={actor.instanceId}
              className={`timeline-actor-label ${(phone ? trackId : selectedActorId) === actor.instanceId ? 'selected' : ''}`}
              onClick={() => {
                if (phone) {
                  setSelection(NO_KEYS);
                  setTrackId(trackId === actor.instanceId ? null : actor.instanceId);
                } else onSelectClip({ kind: 'block', actorId: actor.instanceId, id: actor.blocks?.[0]?.id || null }, null);
              }}
            >
              <span className="actor-dot" style={{ background: actor.colors?.top || '#38bdf8' }} />
              <span className="actor-label-name">{actor.name}</span>
              {phone && (actor.muted || actor.hidden || actor.locked) && (
                <span className="track-flags">
                  {actor.muted && <VolumeX size={12} />}
                  {actor.hidden && <EyeOff size={12} />}
                  {actor.locked && <Lock size={12} />}
                </span>
              )}
              {!phone && <span className="track-toggles" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={actor.muted ? 'on' : ''}
                  title={actor.muted ? 'ভয়েস চালু করুন' : 'ভয়েস বন্ধ করুন'}
                  aria-pressed={Boolean(actor.muted)}
                  onClick={() => onToggleTrack(actor.instanceId, 'muted')}
                >
                  {actor.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
                <button
                  type="button"
                  className={actor.hidden ? 'on' : ''}
                  title={actor.hidden ? 'চরিত্র দেখান' : 'চরিত্র লুকান'}
                  aria-pressed={Boolean(actor.hidden)}
                  onClick={() => onToggleTrack(actor.instanceId, 'hidden')}
                >
                  {actor.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  type="button"
                  className={actor.locked ? 'on' : ''}
                  title={actor.locked ? 'ট্র্যাক খুলুন' : 'ট্র্যাক লক করুন'}
                  aria-pressed={Boolean(actor.locked)}
                  onClick={() => onToggleTrack(actor.instanceId, 'locked')}
                >
                  {actor.locked ? <Lock size={13} /> : <LockOpen size={13} />}
                </button>
                <button type="button" title="নতুন কাজ যোগ করুন" onClick={() => onAddBlock(actor.instanceId)}>
                  <Plus size={14} />
                </button>
              </span>}
            </div>
          ))}
          {actors.length === 0 && <div className="timeline-empty-msg">"তালিকা" থেকে একটা চরিত্র আনুন</div>}
        </div>

        <div
          className="timeline-tracks-scroll"
          ref={scrollRef}
          onScroll={(e) => (labelsRef.current.scrollTop = e.currentTarget.scrollTop)}
        >
          <div
            className="timeline-tracks-col"
            ref={innerRef}
            data-seconds={span}
            style={{ width: `${zoom * 100}%` }}
            onPointerDown={startBox}
          >
            <TimelinePlayhead
              totalDuration={span}
              isPlaying={isPlaying}
              zoomLevel={zoom}
              scrollRef={scrollRef}
              innerRef={innerRef}
              onPointerDown={startScrub}
            />
            <div className="tl-after-end" style={{ left: `${pct(total)}%` }} />
            {drag && drag.guide !== null && <div className="tl-snap-line" style={{ left: `${pct(drag.guide)}%` }} />}
            {box && <div className="tl-select-box" style={box} />}
            {dropTime !== null && (
              <div className="drop-preview-line" style={{ left: `${pct(dropTime)}%` }}>
                <span className="drop-preview-tag">{formatTimeMMSS(dropTime)}</span>
              </div>
            )}

            <div className="timeline-ruler" onPointerDown={startScrub}>
              {ticks.map((sec) => (
                <div key={sec} className="ruler-tick" style={{ left: `${pct(sec)}%` }}>
                  <span>{formatTickLabel(sec)}</span>
                </div>
              ))}
            </div>

            <div className="timeline-track-row scene-track-row">
              {scenes.map((clip, i) => (
                <SceneClip
                  key={clip.id}
                  clip={clip}
                  scene={sceneMap[clip.sceneId]}
                  timeOfDay={clip.timeOfDay || project?.timeOfDay || 'day'}
                  left={pct(clip.startTime)}
                  width={pct(clip.duration)}
                  px={Math.round(clip.duration * pxPerSec)}
                  first={i === 0}
                  selected={selected.includes(edit.sceneKey(clip.id))}
                  onStart={onStart}
                />
              ))}
              {drag?.floating && (
                <SceneClip
                  clip={drag.floating}
                  scene={sceneMap[drag.floating.sceneId]}
                  timeOfDay={drag.floating.timeOfDay || project?.timeOfDay || 'day'}
                  left={pct(drag.floating.startTime)}
                  width={pct(drag.floating.duration)}
                  floating
                  selected
                  onStart={onStart}
                />
              )}
            </div>

            {actors.map((actor) => (
              <div
                key={actor.instanceId}
                className={`timeline-track-row ${actor.hidden ? 'track-hidden' : ''}`}
                data-actor={actor.instanceId}
              >
                {(actor.blocks || []).map((blk) => (
                  <ActionBlock
                    key={blk.id}
                    block={blk}
                    actorId={actor.instanceId}
                    left={pct(blk.startTime)}
                    width={pct(blk.duration)}
                    px={Math.round(blk.duration * pxPerSec)}
                    locked={actor.locked}
                    muted={actor.muted}
                    // A block dragged to another character still counts as the selected one
                    selected={
                      selected.includes(edit.blockKey(actor.instanceId, blk.id)) ||
                      (drag?.key?.startsWith('b:') && edit.parseKey(drag.key).id === blk.id)
                    }
                    onStart={onStart}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {phone && (
        <div className="tl-phone-bar" role="toolbar" aria-label="ক্লিপের কাজ">
          {renderPhoneBar()}
        </div>
      )}
    </div>
  );
});

export default TimelinePanel;
