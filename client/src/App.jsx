import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Save,
  Download,
  Code2,
  Sparkles,
  Image as ImageIcon,
  Users,
  Package,
  Mic,
  Proportions,
  Square,
  Upload,
  Volume2,
  Trash2,
  FlipHorizontal,
  Plus,
  FolderOpen,
  FilePlus2,
  Sun,
  Sunset,
  Moon,
  Subtitles,
  Wand2,
  RefreshCw,
  Sliders,
  KeyRound,
  CheckCircle2,
  CloudRain,
  Eye,
  EyeOff,
  Clock,
  Maximize2,
  Minimize2,
  UserPlus,
  LogOut,
  ShieldCheck,
  Bell,
  HardDrive,
  HelpCircle,
  MoreHorizontal,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Undo2,
  Redo2,
} from 'lucide-react';
import {
  fetchCatalog,
  fetchProjects,
  fetchProjectById,
  updateProject,
  deleteProject,
  uploadVoiceClip,
  fetchOpenRouterModels,
  generateOpenRouterTTS,
  fetchTtsConfig,
  generateAiVoice,
  normalizeAudioBlob,
  fetchCurrentUser,
  logoutUserSession,
  deleteCustomCharacter,
  fetchUserNotifications,
  markNotificationsRead,
} from './api';
import { getDeviceStorageStats, newProjectId, summarizeProject } from './localDeviceStore';
import {
  initFirebasePushForUser,
  requestAndRegisterFcmToken,
} from './firebasePushClient';
import {
  renderSceneBackground,
  renderTraffic,
  trafficDepth,
  renderSceneForegroundAndAtmosphere,
  renderProp,
  propAt,
  propBox,
  DEFAULT_SCENE_SETTINGS,
  STAGE_WIDTH,
  STAGE_HEIGHT,
} from './engine/sceneRenderer';
import { HAS_LETTERS, ITEMS } from './engine/items';
import PropsPanel from './components/PropsPanel';
import StudioAd from './components/StudioAd';
import NewStoryModal from './components/NewStoryModal';
import { createSoundscape, frightsOf, prepareSounds } from './engine/soundscape';
import AnimalMoves from './components/AnimalMoves';
import { createStageScale } from './engine/stageScale';
import { createCamera, drawBackdrop, frameOf, placeStage, savedFrame, saveFrame, subtitleStyle } from './engine/videoFrame';
import VideoFrameModal from './components/VideoFrameModal';
import { evaluateActorAtTime, renderCharacter, MOVABLE_ACTIONS } from './engine/characterRenderer';
import {
  createLiveMicRecorder,
  analyzeAudioBlob,
  subscribeBrowserTTSVoices,
  pickBestVoiceForCharacter,
  generateDialogueFromPrompt,
  buildPhoneticLipSyncEnvelope,
  speakBrowserTTSClip,
  stopBrowserTTS,
  getLiveBrowserTTSViseme,
} from './engine/voiceLipSync';
import CharacterAvatarCanvas from './components/CharacterAvatarCanvas';
import ScenePreviewCanvas from './components/ScenePreviewCanvas';
import { PlayheadPercent, PlayheadScrubber, PlayheadText } from './components/PlayheadViews';
import { playhead } from './engine/playhead';
import { useProjectHistory } from './engine/projectHistory';
import { ACTION_NAMES, CATEGORY_NAMES, inBangla } from './labels';
import StudioGuide from './components/StudioGuide';
import AiStoryModal from './components/AiStoryModal';
import { addVoices, knownVoices, lineKey, linesOf, silentLines, speakLines } from './engine/storyVoices';
import { MAX_DURATION, freeSpot, getScenes, parseKey, pasteClips, splitAt } from './engine/timelineEdit';
import * as storyEdit from './engine/storyLines';
import TimelinePanel, { formatTimeMMSS, usePhone } from './components/TimelinePanel';
import PhoneStory from './components/PhoneStory';
import { AddSheet, BeforeVideo, StageTools, VideoReady } from './components/PhoneSheets';
import ApiExplorerModal from './components/ApiExplorerModal';
import LoginScreen from './components/LoginScreen';
import CharacterImportModal from './components/CharacterImportModal';
import { AzureGuide, CartesiaGuide, OpenRouterGuide } from './components/VoiceKeyGuide';
import { CARTESIA_PREFIX, fetchCartesiaVoices, generateCartesiaVoice } from './cartesia';

const QUICK_COLOR_SWATCHES = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#16a34a',
  '#0d9488',
  '#0284c7',
  '#4f46e5',
  '#9333ea',
  '#e11d48',
  '#f8fafc',
  '#1e293b',
];

const OPENROUTER_VOICES = [
  { id: 'auto', label: '✨ মডেলের নিজের ভয়েস' },
  { id: 'alloy', label: 'Alloy (স্বাভাবিক)' },
  { id: 'nova', label: 'Nova (নারী, কোমল)' },
  { id: 'shimmer', label: 'Shimmer (নারী, স্পষ্ট)' },
  { id: 'echo', label: 'Echo (পুরুষ, মসৃণ)' },
  { id: 'onyx', label: 'Onyx (পুরুষ, ভারী)' },
  { id: 'fable', label: 'Fable (গল্প বলার মতো)' },
  { id: 'coral', label: 'Coral (আবেগী)' },
  { id: 'sage', label: 'Sage (শান্ত)' },
];

const WEATHER_OPTIONS = [
  { id: 'clear', label: '☀️ পরিষ্কার আকাশ' },
  { id: 'rain', label: '🌧️ বৃষ্টি' },
  { id: 'fog', label: '🌫️ কুয়াশা' },
  { id: 'fireflies', label: '✨ জোনাকি' },
  { id: 'petals', label: '🌸 ফুলের বৃষ্টি' },
];

const MOOD_TINTS = [
  { id: 'none', label: 'স্বাভাবিক' },
  { id: 'warm', label: 'সোনালি' },
  { id: 'cool', label: 'সিনেমার নীল' },
  { id: 'vintage', label: 'পুরোনো দিনের' },
  { id: 'vibrant', label: 'ঝলমলে' },
];

const VEHICLE_OPTIONS = [
  { id: 'auto', label: '✨ দৃশ্য অনুযায়ী' },
  { id: 'micro', label: '🚐 মাইক্রো' },
  { id: 'bus', label: '🚌 বাস' },
  { id: 'truck', label: '🚚 ট্রাক' },
  { id: 'train', label: '🚆 ট্রেন' },
  { id: 'cng', label: '🛺 সিএনজি' },
  { id: 'road-mix', label: '🚌+🛺 বাস ও সিএনজি' },
  { id: 'jam', label: '🚦 জ্যাম (দাঁড়ানো গাড়ি)' },
  { id: 'none', label: '🚫 গাড়ি নেই' },
];

const VEHICLE_MOTIONS = [
  { id: 'moving', label: '🟢 চলতে থাকবে' },
  { id: 'arrive', label: '🛬 এসে থামবে' },
  { id: 'visit', label: '🔁 এসে থেমে চলে যাবে' },
  { id: 'depart', label: '🛫 ছেড়ে যাবে' },
  { id: 'stopped', label: '🟠 থেমে থাকবে' },
];

/** Things higher up lie on tables and counters and are drawn last. */
const standsOnGround = (p) => p.y >= 426 || Boolean(ITEMS[p.propId]?.stage);

// Only admins need this part, so other visitors do not download it
const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').catch(() => ({
    default: ({ isOpen }) => (isOpen ? <div className="studio-toast error">অ্যাডমিন প্যানেল খোলা যায়নি। পাতাটি রিফ্রেশ করুন।</div> : null),
  }))
);

/** Messages are checked at most this often; push notifications still arrive at once. */
const INBOX_GAP_MS = 10 * 60 * 1000;

const MAX_VIDEO_DURATION = MAX_DURATION;
/** About this many seconds of decoded voice stay in memory (roughly 50 MB). */
const VOICE_MEMORY_SEC = 240;

/** Every recorded or AI voice of a story, in the order they are heard. */
function getVoiceBlocks(proj) {
  const list = [];
  (proj?.actors || []).forEach((actor) => {
    if (actor.muted) return;
    (actor.blocks || []).forEach((blk) => {
      const src = blk.voiceClip?.audioUrl || blk.voiceClip?.audioBase64;
      if (src && blk.voiceClip.mode !== 'browser-tts') list.push({ actor, blk, src });
    });
  });
  return list.sort((a, b) => a.blk.startTime - b.blk.startTime);
}

/** True when the search words are in one of the texts (or nothing is typed). */
function matches(search, ...texts) {
  const q = search.trim().toLowerCase().normalize('NFC');
  return !q || texts.some((t) => t && t.toLowerCase().normalize('NFC').includes(q));
}

function connectVoiceNodeWithFx(audioCtx, srcNode, destNode, clip, characterId) {
  srcNode.connect(destNode);
  if (clip?.voiceFx === 'ghost-echo' || ['nishir-bhoot', 'petni', 'jinn'].includes(characterId)) {
    try {
      const delay = audioCtx.createDelay(0.5);
      delay.delayTime.value = 0.14;
      const fb = audioCtx.createGain();
      fb.gain.value = 0.32;
      const wet = audioCtx.createGain();
      wet.gain.value = 0.38;
      srcNode.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(destNode);
    } catch {}
  }
}

/** A prop that was dragged to x, y. One that is on its way takes its whole path along. */
function movedProp(p, x, y, time) {
  if (p.moveX === undefined) return { ...p, x, y };
  const here = propAt(p, time);
  const [dx, dy] = [x - here.x, y - here.y];
  return { ...p, x: p.x + dx, y: p.y + dy, moveX: p.moveX + dx, moveY: p.moveY + dy };
}

/** Effects of the scene for this moment of the story, following the picture. */
function playSceneSounds(soundscape, proj, time, sceneMap, frights) {
  const clip = getActiveSceneClipAtTime(proj, time);
  const speaking = (proj.actors || []).some(
    (a) => !a.muted && (a.blocks || []).some((b) => b.voiceClip && time >= b.startTime && time < b.startTime + (Number(b.voiceClip.duration) || b.duration))
  );
  soundscape.update({
    scene: sceneMap[clip?.sceneId] || sceneMap[proj.sceneId],
    timeOfDay: clip?.timeOfDay || proj.timeOfDay || 'day',
    settings: { ...(proj.sceneSettings || {}), ...(clip?.sceneSettings || {}) },
    local: Math.max(0, time - (Number(clip?.startTime) || 0)),
    length: Number(clip?.duration) || 0,
    time,
    speaking,
    frights,
    props: proj.props,
  });
}

const VOICE_MODEL_STORAGE = 'toongram_voice_model';
const cartesiaKeyStorage = (userId) => `toongram_cartesia_voice:${userId || 'guest'}`;
const azureKeyStorage = (userId) => `toongram_azure_voice:${userId || 'guest'}`;

function getNormalizedSceneClips(proj) {
  if (Array.isArray(proj?.sceneClips) && proj.sceneClips.length > 0) return proj.sceneClips;
  return [
    {
      id: 'sc-clip-main',
      sceneId: proj?.sceneId || 'village',
      startTime: 0,
      duration: Number(proj?.duration) || 12,
    },
  ];
}

function getActiveSceneClipAtTime(proj, t) {
  const clips = [...getNormalizedSceneClips(proj)].sort((a, b) => a.startTime - b.startTime);
  let hit = null;
  for (const c of clips) {
    if (t >= c.startTime && t < c.startTime + c.duration) hit = c;
  }
  if (hit) return hit;
  const before = clips.filter((c) => c.startTime <= t);
  return before.length ? before[before.length - 1] : clips[0];
}

const GUIDE_SEEN = 'toongram_guide_seen';
const NO_MP4 = 'toongram_no_mp4';
const NARRATOR_CARD = { id: 'karim-chacha', name: storyEdit.NARRATOR, offstage: true };
const lastProjectKey = (userId) => `toongram_last_project:${userId}`;

/** A story of the user's own, made from a ready one. */
function copyOfTemplate(tpl) {
  return {
    ...JSON.parse(JSON.stringify(tpl)),
    ...savedFrame(),
    id: newProjectId(),
    isTemplate: false,
    createdAt: new Date().toISOString(),
  };
}

export default function App() {
  // Google Authentication, Admin Panel & Firebase Notification State
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [accessDeniedInfo, setAccessDeniedInfo] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  // The admin panel covers the studio, so nothing behind it needs drawing meanwhile
  const studioCoveredRef = useRef(false);
  studioCoveredRef.current = adminModalOpen && Boolean(currentUser?.isAdmin);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [siteAnnouncement, setSiteAnnouncement] = useState('');
  const [siteAd, setSiteAd] = useState(null);
  const [deviceStorageMB, setDeviceStorageMB] = useState(0);

  const [catalog, setCatalog] = useState({
    scenes: [],
    characters: [],
    actions: [],
    expressions: [],
    props: [],
    templates: [],
  });
  const [customCharacters, setCustomCharacters] = useState([]);
  const [charImportOpen, setCharImportOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState([]);
  const [newStoryOpen, setNewStoryOpen] = useState(false);
  const [aiStoryOpen, setAiStoryOpen] = useState(false);
  const storedRef = useRef(null); // the project as it was last written to the device
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'dirty' | 'failed'
  const [moreOpen, setMoreOpen] = useState(false);
  const [frameOpen, setFrameOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(() => !localStorage.getItem(GUIDE_SEEN));
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);

  // Studio Navigation State
  const [leftTab, setLeftTab] = useState('templates');
  const [inspectorTab, setInspectorTab] = useState('character'); // 'character' | 'scene'
  const phone = usePhone();
  const [mobilePanel, setMobilePanel] = useState('story'); // 'story' | 'assets' | 'timeline' | 'character' | 'scene' | 'preview'
  const [inspectorPart, setInspectorPart] = useState('voice'); // phone: 'voice' | 'action' | 'look'
  const panelBeforePreviewRef = useRef('story');
  const [sceneIntent, setSceneIntent] = useState({ add: true, after: null }); // phone: what a tap on a scene does
  const [addOpen, setAddOpen] = useState(false);
  const [stagePick, setStagePick] = useState(null); // phone: { kind, id } of what was tapped on the stage
  const [storyKey, setStoryKey] = useState(null); // the open line of the phone's story
  const [storyTarget, setStoryTarget] = useState(null); // where the next line goes: { sceneId } | { afterKey }
  const [lastLine, setLastLine] = useState(null);
  const [storyFocus, setStoryFocus] = useState(0);
  const [voicingKeys, setVoicingKeys] = useState(() => new Set());
  const voiceQueueRef = useRef(Promise.resolve());
  const [recordFor, setRecordFor] = useState(null); // { key } | { compose, actorId }
  const playUntilRef = useRef(null); // stop here when only one line is played
  const [beforeVideo, setBeforeVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(null);
  const [mobileStageCompact, setMobileStageCompact] = useState(false);
  const [voiceTab, setVoiceTab] = useState('ai'); // 'ai' | 'mic'
  const [sceneCategory, setSceneCategory] = useState('All');
  const [genderFilter, setGenderFilter] = useState('all');
  const [charSearch, setCharSearch] = useState('');
  const [sceneSearch, setSceneSearch] = useState('');
  const [selectedActorId, setSelectedActorId] = useState(null);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [selectedPropId, setSelectedPropId] = useState(null);
  const [selectedSceneClipId, setSelectedSceneClipId] = useState(null);
  const [assetDrag, setAssetDrag] = useState(null);
  const justDraggedRef = useRef(false);
  const projectRef = useRef(null);
  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;
  projectRef.current = project;
  const history = useProjectHistory(project, setProject);
  const [loadCount, setLoadCount] = useState(0); // counts opened projects
  const keepProjectRef = useRef(null);

  // Changes are kept by themselves: shortly after the last one, and when the page is left
  useEffect(() => {
    if (!project || project === storedRef.current) return undefined;
    setSaveState('dirty');
    const timer = setTimeout(() => keepProjectRef.current(), 1200);
    return () => clearTimeout(timer);
  }, [project]);
  useEffect(() => {
    const keep = () => {
      if (document.visibilityState === 'hidden') keepProjectRef.current?.();
    };
    const leave = (e) => {
      const unsaved = projectRef.current && projectRef.current !== storedRef.current;
      keepProjectRef.current?.();
      if (unsaved && saveStateRef.current === 'failed') e.preventDefault();
    };
    document.addEventListener('visibilitychange', keep);
    window.addEventListener('beforeunload', leave);
    return () => {
      document.removeEventListener('visibilitychange', keep);
      window.removeEventListener('beforeunload', leave);
    };
  }, []);

  // Playback State (ambientClock kept in ref so idle canvas never triggers 60fps React DOM re-renders on mobile!)
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopPlayback, setLoopPlayback] = useState(true);
  // Committed time only: while playing this changes on scene change/stop, the live value is in `playhead`.
  const [currentTime, setCommittedTime] = useState(0);
  const ambientClockRef = useRef(0);
  const currentTimeRef = useRef(0);
  const setCurrentTime = useCallback((t) => {
    currentTimeRef.current = t;
    playhead.set(t);
    setCommittedTime(t);
  }, []);
  const activeClipIdRef = useRef(null);
  const bgLayerRef = useRef({ canvas: null, key: '', at: 0 });
  const [stageScale] = useState(createStageScale);
  const cameraRef = useRef({}); // the camera for one version of the story
  const stagePlaceRef = useRef(null); // where the stage lies in the picture that is shown
  const drawCostRef = useRef(0);
  const frameGapRef = useRef(16);
  const lowPowerRef = useRef(false);
  const subtitleCacheRef = useRef({ text: '', lines: [], widest: 0 });
  const lastTouchRef = useRef(0);
  const lastUiTimeCommitRef = useRef(0);
  const sharedAudioCtxRef = useRef(null);
  const audioBufferCacheRef = useRef(new Map());
  const audioBufferLoadingRef = useRef(new Map());
  const drawStageFrameRef = useRef(null);

  // Modals, Notifications, Export
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [projectsMenuOpen, setProjectsMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  // Voice & Browser Free TTS State
  const [browserVoices, setBrowserVoices] = useState([]);
  const [voicePrompt, setVoicePrompt] = useState('');
  const [promptLang, setPromptLang] = useState('bn');
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [ttsPitch, setTtsPitch] = useState(1.0);
  const [ttsRate, setTtsRate] = useState(1.0);

  // Bangla AI voice (Azure). Until the server has a key, the browser voice is used.
  const [aiVoice, setAiVoice] = useState({ enabled: false, voices: [], maxChars: 500, remainingToday: 0 });
  const [aiVoiceId, setAiVoiceId] = useState('');
  // The user's own Azure key, kept in this browser only and per account
  const [ownAzure, setOwnAzure] = useState(null);
  const [azureKeyInput, setAzureKeyInput] = useState('');
  const [azureRegionInput, setAzureRegionInput] = useState('centralindia');
  const [azureKeyError, setAzureKeyError] = useState('');
  const [checkingAzureKey, setCheckingAzureKey] = useState(false);
  // The user's own Cartesia key with the voices it offers: { key, voices }
  const [ownCartesia, setOwnCartesia] = useState(null);
  const [cartesiaKeyInput, setCartesiaKeyInput] = useState('');
  const [cartesiaKeyError, setCartesiaKeyError] = useState('');
  const [checkingCartesiaKey, setCheckingCartesiaKey] = useState(false);

  const azureOn = aiVoice.enabled || Boolean(ownAzure);
  // OpenRouter API Key & Free-First Voice Models State
  const [openRouterKey, setOpenRouterKey] = useState(
    () => localStorage.getItem('toongram_openrouter_key') || ''
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [orModels, setOrModels] = useState([]);
  const [orLoadingModels, setOrLoadingModels] = useState(false);
  const [orConnectedInfo, setOrConnectedInfo] = useState(null);
  const [orErrorMsg, setOrErrorMsg] = useState('');
  const [orKeyModalOpen, setOrKeyModalOpen] = useState(false);
  const [selectedOrVoice, setSelectedOrVoice] = useState('auto');
  const [customOrVoiceId, setCustomOrVoiceId] = useState('');

  // Every voice model that works right now, in one list. OpenRouter ids get an "or:" prefix.
  const [voiceModel, setVoiceModel] = useState(() => localStorage.getItem(VOICE_MODEL_STORAGE) || '');
  const voiceModelGroups = useMemo(() => {
    const orOptions = (keep) =>
      orModels.filter(keep).map((m) => ({ id: `or:${m.id}`, label: m.name }));
    const speaks = (m) => m.voiceCapability === 'speech' || m.voiceCapability === 'audio';
    return [
      { label: '🟢 ফ্রি ভয়েস (OpenRouter)', options: orOptions((m) => speaks(m) && m.isFree) },
      {
        label: 'আপনার চালু ভয়েস',
        options: [
          ...(ownCartesia ? [{ id: 'cartesia', label: 'Cartesia Sonic 3.6' }] : []),
          ...(azureOn ? [{ id: 'azure', label: 'Azure — বাংলা ভয়েস' }] : []),
        ],
      },
      { label: 'ব্রাউজার', options: [{ id: 'browser', label: 'ব্রাউজারের ফ্রি ভয়েস (key লাগে না)' }] },
      { label: '💳 পেইড ভয়েস (OpenRouter, টাকা কাটে)', options: orOptions((m) => speaks(m) && !m.isFree) },
      { label: '✍️ AI সংলাপ লিখে দেয়', options: orOptions((m) => !speaks(m)) },
    ].filter((g) => g.options.length > 0);
  }, [orModels, ownCartesia, azureOn]);
  // A saved choice whose key is gone (or still loading) falls back to the first model
  const activeVoiceModel = voiceModelGroups.some((g) => g.options.some((o) => o.id === voiceModel))
    ? voiceModel
    : voiceModelGroups[0].options[0].id;
  const selectedOrModelId = activeVoiceModel.startsWith('or:') ? activeVoiceModel.slice(3) : '';

  const chooseVoiceModel = (id) => {
    localStorage.setItem(VOICE_MODEL_STORAGE, id);
    setVoiceModel(id);
    setOrErrorMsg('');
  };

  const voiceChoices = useMemo(() => {
    const cartesia = ownCartesia?.voices || [];
    const azure = azureOn ? aiVoice.voices : [];
    if (activeVoiceModel === 'browser') return [];
    if (activeVoiceModel === 'cartesia') return cartesia;
    // Also reads out the lines written by an OpenRouter text model
    return azure.length > 0 ? azure : cartesia;
  }, [activeVoiceModel, ownCartesia, azureOn, aiVoice.voices]);
  const aiVoiceOn = voiceChoices.length > 0;
  const isCartesiaVoice = aiVoiceId.startsWith(CARTESIA_PREFIX);

  // Mic Recording State
  /** Voices that can speak a whole pasted story, the best first. */
  const storyVoiceSources = useMemo(() => {
    if (currentUser?.permissions?.canAiVoice === false) return [];
    const clipOf = async (blob, voice, more) => {
      const heard = await analyzeAudioBlob(blob);
      return {
        id: `voice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        mode: 'ai-voice', voiceId: voice.id, ttsPitch: 1, ttsRate: 1, audioUrl: heard.audioBase64,
        duration: heard.duration, fps: heard.fps, pitchRate: 1, lipSyncEnvelope: heard.lipSyncEnvelope, ...more,
      };
    };
    const bangla = browserVoices.filter((v) => (v.lang || '').toLowerCase().startsWith('bn'));
    const list = [];
    if (ownCartesia) {
      list.push({
        id: 'cartesia', label: 'Cartesia Sonic 3.6 (আপনার key)', voices: ownCartesia.voices, atOnce: 2,
        // Played a little faster or slower for a child or an elder, and spoken the other way round: the tempo stays normal
        make: async (text, voice, pitch) =>
          clipOf(await generateCartesiaVoice({ key: ownCartesia.key, text, voice: voice.id, rate: 1 / pitch }), voice, { pitchRate: pitch }),
      });
    }
    if (azureOn && aiVoice.voices.length > 0) {
      const local = aiVoice.voices.filter((v) => v.lang?.startsWith('bn'));
      list.push({
        id: 'azure', label: 'Azure বাংলা ভয়েস', voices: local.length > 0 ? local : aiVoice.voices, atOnce: 1,
        make: async (text, voice, pitch) => {
          const made = await generateAiVoice({ text, voice: voice.id, rate: 1, pitch, ...(ownAzure ? { azureKey: ownAzure.key, azureRegion: ownAzure.region } : {}) });
          if (made.remainingToday !== null) setAiVoice((prev) => ({ ...prev, remainingToday: made.remainingToday }));
          return clipOf(made.blob, voice, { ttsPitch: pitch });
        },
      });
    }
    if (bangla.length > 0) {
      list.push({
        id: 'browser', label: 'ব্রাউজারের বাংলা ভয়েস (ফ্রি)', atOnce: 1,
        voices: bangla.map((v) => ({ id: v.voiceURI, label: v.name, voice: v, gender: /pradeep|bashkar|(?:^|[^e])male/i.test(v.name) ? 'male' : 'female' })),
        make: async (text, { voice }, pitch) => {
          const heard = buildPhoneticLipSyncEnvelope(text, 1);
          return {
            id: `tts-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            mode: 'browser-tts', text, voiceURI: voice.voiceURI, voiceName: voice.name, lang: voice.lang,
            ttsPitch: pitch, ttsRate: 1, duration: heard.duration, fps: heard.fps, lipSyncEnvelope: heard.lipSyncEnvelope,
          };
        },
      });
    }
    return list;
  }, [currentUser?.permissions?.canAiVoice, ownCartesia, ownAzure, azureOn, aiVoice.voices, browserVoices]);

  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [liveMicFrame, setLiveMicFrame] = useState({ viseme: 'closed', level: 0 });

  const canvasRef = useRef(null);
  const micRecorderRef = useRef(null);
  const activeAudioMapRef = useRef(new Map());
  const activeTTSKeyRef = useRef(null);
  const dragStateRef = useRef(null);
  const exportRecorderRef = useRef(null);
  const exportClockRef = useRef(null); // { audioCtx, dest, start, planned }
  const lastTendRef = useRef(0);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    if (!currentUser?.id) return undefined;
    let active = true;
    fetchTtsConfig()
      .then((cfg) => active && setAiVoice(cfg))
      .catch(() => {});
    return () => {
      active = false;
    };
    // Also runs when the admin panel closes, as the key may have changed there
  }, [currentUser?.id, adminModalOpen]);

  useEffect(() => {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(azureKeyStorage(currentUser?.id)));
    } catch {}
    setOwnAzure(saved?.key && saved?.region ? saved : null);
    if (saved?.region) setAzureRegionInput(saved.region);

    let cartesia = null;
    try {
      cartesia = JSON.parse(localStorage.getItem(cartesiaKeyStorage(currentUser?.id)));
    } catch {}
    setOwnCartesia(cartesia?.key && Array.isArray(cartesia.voices) ? cartesia : null);
  }, [currentUser?.id]);

  // Subscribe to Browser Native TTS Voices
  useEffect(() => {
    const unsub = subscribeBrowserTTSVoices((voices) => {
      setBrowserVoices(voices);
    });
    return () => {
      unsub();
      stopBrowserTTS();
    };
  }, []);

  // Auto-load OpenRouter models if user previously saved an API key
  useEffect(() => {
    const savedKey = localStorage.getItem('toongram_openrouter_key');
    if (savedKey && savedKey.trim().length > 12) {
      handleConnectOpenRouter(savedKey, true);
    }
  }, []);

  // 1. Check Google Login Session on Initial Visit (Auto-open Admin Panel for tusharmehmed1@gmail.com)
  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((usr) => {
        if (!active) return;
        if (usr?.blocked || usr?.maintenance) {
          setAccessDeniedInfo(usr);
          setCurrentUser(null);
          return;
        }
        setCurrentUser(usr);
        // On a phone the studio comes first; the panel is in the menu
        const backFromGoogle = new URLSearchParams(window.location.search).has('drive');
        if (usr?.isAdmin && (backFromGoogle || !window.matchMedia('(max-width: 1024px)').matches)) {
          setAdminModalOpen(true);
        }
      })
      .catch(() => {
        if (active) setCurrentUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // 2. Bootstrap Studio Catalog, Local Phone/Browser IndexedDB Projects & Firebase Notifications
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    async function initStudio() {
      setLoading(true);
      try {
        const [cat, projs, storageEst] = await Promise.all([
          fetchCatalog(),
          fetchProjects(),
          getDeviceStorageStats(),
        ]);
        if (!active) return;
        setCatalog(inBangla(cat));
        setCustomCharacters(cat.customCharacters || []);
        setSavedProjects(projs);
        setDeviceStorageMB(storageEst.usedMB || 0);

        // Go on with the story of last time, or show the first ready one
        const lastId = localStorage.getItem(lastProjectKey(currentUser.id));
        const last = projs.some((p) => p.id === lastId) ? await fetchProjectById(lastId).catch(() => null) : null;
        if (!active) return;
        if (last) openProject(last);
        else if (cat.templates?.length > 0) openProject(copyOfTemplate(cat.templates[0]));
      } catch (err) {
        if (active) showToast('স্টুডিও লোড হয়নি। ইন্টারনেট দেখে আবার খুলুন।', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    initStudio();
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  // 3. Firebase Push Subscription & Lightweight Notification Sync (Only when tab visible!)
  useEffect(() => {
    if (!currentUser?.id) return undefined;
    let cancelled = false;
    let latestTopId = null;

    let lastCheck = 0;
    const refreshInbox = async (notifyOnNew = false) => {
      lastCheck = Date.now();
      const data = await fetchUserNotifications().catch(() => null);
      if (cancelled || !data) return;
      if (data.denied) {
        // Written down first: the studio closes now
        await keepProjectRef.current?.();
        stopAllAudio();
        setIsPlaying(false);
        setAccessDeniedInfo(data.denied);
        setCurrentUser(null);
        return;
      }

      if (data.user) {
        if (data.user.status === 'blocked' && !data.user.isAdmin) {
          setAccessDeniedInfo({ blocked: true, error: data.user.blockReason });
          setCurrentUser(null);
          return;
        }
        setCurrentUser((prev) => (prev ? { ...prev, ...data.user } : prev));
      }
      if (data.siteSettings) {
        setSiteAnnouncement(data.siteSettings.announcementBanner || '');
        setSiteAd(data.siteSettings.ad || null);
      }

      const list = data.notifications || [];
      setNotifications(list);
      setUnreadNotifCount(data.unreadCount || 0);

      if (list.length > 0) {
        const top = list[0];
        if (notifyOnNew && latestTopId && top.id !== latestTopId) {
          showToast(`🔔 ${top.title}: ${top.body}`);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(top.title, { body: top.body });
            } catch {}
          }
        }
        latestTopId = top.id;
      }
    };

    refreshInbox(false);

    initFirebasePushForUser({
      onForegroundNotification: (notif) => {
        if (cancelled) return;
        setNotifications((prev) => [notif, ...prev.filter((n) => n.id !== notif.id)]);
        setUnreadNotifCount((c) => c + 1);
        showToast(`🔔 ${notif.title}: ${notif.body}`);
      },
    }).then((res) => {
      if (!cancelled && res?.subscribed) setPushSubscribed(true);
    });

    const onVis = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheck > INBOX_GAP_MS) refreshInbox(true);
    };
    document.addEventListener('visibilitychange', onVis);
    const interval = setInterval(onVis, 60000);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(interval);
    };
  }, [currentUser?.id]);

  // Lookup maps (Built-in + User Imported Custom Characters)
  const sceneMap = useMemo(() => {
    const m = {};
    catalog.scenes.forEach((s) => (m[s.id] = s));
    return m;
  }, [catalog.scenes]);

  const sceneMapRef = useRef(sceneMap);
  sceneMapRef.current = sceneMap;

  const allCharacters = useMemo(
    () => [...customCharacters, ...(catalog.characters || [])],
    [customCharacters, catalog.characters]
  );

  const characterMap = useMemo(() => {
    const m = {};
    allCharacters.forEach((c) => (m[c.id] = c));
    return m;
  }, [allCharacters]);

  const propsMap = useMemo(() => {
    const m = {};
    catalog.props.forEach((p) => (m[p.id] = p));
    return m;
  }, [catalog.props]);

  const selectedActor = useMemo(
    () => project?.actors?.find((a) => a.instanceId === selectedActorId) || null,
    [project, selectedActorId]
  );

  const selectedBlock = useMemo(() => {
    if (!selectedActor) return null;
    return (
      selectedActor.blocks?.find((b) => b.id === selectedBlockId) ||
      selectedActor.blocks?.[0] ||
      null
    );
  }, [selectedActor, selectedBlockId]);

  const activeSceneClip = useMemo(
    () => (project ? getActiveSceneClipAtTime(project, currentTime) : null),
    [project, currentTime]
  );

  const effectiveTimeOfDay = activeSceneClip?.timeOfDay || project?.timeOfDay || 'day';

  const currentSceneSettings = useMemo(
    () => ({
      ...DEFAULT_SCENE_SETTINGS,
      ...(project?.sceneSettings || {}),
      ...(activeSceneClip?.sceneSettings || {}),
    }),
    [project?.sceneSettings, activeSceneClip]
  );

  const updateSceneSettings = (patch) => {
    setProject((prev) => {
      if (!prev) return prev;
      const clips = Array.isArray(prev.sceneClips) ? prev.sceneClips : [];
      if (clips.length > 1) {
        const target =
          clips.find((c) => c.id === selectedSceneClipId) ||
          getActiveSceneClipAtTime(prev, currentTimeRef.current);
        const nextClips = clips.map((c) =>
          c.id === target?.id
            ? {
                ...c,
                sceneSettings: {
                  ...DEFAULT_SCENE_SETTINGS,
                  ...(prev.sceneSettings || {}),
                  ...(c.sceneSettings || {}),
                  ...patch,
                },
              }
            : c
        );
        return {
          ...prev,
          sceneClips: nextClips,
          ...(target?.id === nextClips[0]?.id
            ? {
                sceneSettings: {
                  ...DEFAULT_SCENE_SETTINGS,
                  ...(prev.sceneSettings || {}),
                  ...patch,
                },
              }
            : {}),
        };
      }
      const nextBase = {
        ...DEFAULT_SCENE_SETTINGS,
        ...(prev.sceneSettings || {}),
        ...patch,
      };
      return {
        ...prev,
        sceneSettings: nextBase,
        ...(clips.length === 1
          ? { sceneClips: [{ ...clips[0], sceneSettings: { ...(clips[0].sceneSettings || {}), ...patch } }] }
          : {}),
      };
    });
  };

  const handleSetTimeOfDay = (tod) => {
    setProject((prev) => {
      if (!prev) return prev;
      const clips = Array.isArray(prev.sceneClips) ? prev.sceneClips : [];
      if (clips.length > 1) {
        const target =
          clips.find((c) => c.id === selectedSceneClipId) ||
          getActiveSceneClipAtTime(prev, currentTimeRef.current);
        const nextClips = clips.map((c) => (c.id === target?.id ? { ...c, timeOfDay: tod } : c));
        return {
          ...prev,
          sceneClips: nextClips,
          ...(target?.id === nextClips[0]?.id ? { timeOfDay: tod } : {}),
        };
      }
      return {
        ...prev,
        timeOfDay: tod,
        ...(clips.length === 1 ? { sceneClips: [{ ...clips[0], timeOfDay: tod }] } : {}),
      };
    });
  };

  // Auto-select sensible Browser TTS voice & OpenRouter voice persona per character
  useEffect(() => {
    if (!selectedActor) return;
    const charMeta = characterMap[selectedActor.characterId];
    if (String(selectedOrModelId).toLowerCase().startsWith('openai/')) {
      setSelectedOrVoice(charMeta?.gender === 'female' ? 'nova' : 'echo');
    } else {
      setSelectedOrVoice('auto');
    }

    if (aiVoiceOn) {
      const clip = selectedBlock?.voiceClip?.mode === 'ai-voice' ? selectedBlock.voiceClip : null;
      const gender = charMeta?.gender === 'female' ? 'female' : 'male';
      const known = voiceChoices.find((v) => v.id === clip?.voiceId);
      setAiVoiceId((known || voiceChoices.find((v) => v.gender === gender) || voiceChoices[0]).id);
      setTtsPitch(clip?.ttsPitch ?? charMeta?.voicePreset?.pitchRate ?? 1.0);
      setTtsRate(clip?.ttsRate ?? 1.0);
      return;
    }

    if (browserVoices.length === 0) return;
    if (selectedBlock?.voiceClip?.mode === 'browser-tts') {
      if (selectedBlock.voiceClip.voiceURI) setSelectedVoiceURI(selectedBlock.voiceClip.voiceURI);
      setTtsPitch(selectedBlock.voiceClip.ttsPitch ?? 1.0);
      setTtsRate(selectedBlock.voiceClip.ttsRate ?? 1.0);
      return;
    }
    const best = pickBestVoiceForCharacter(
      browserVoices,
      charMeta,
      'auto',
      selectedBlock?.dialogue || ''
    );
    if (best) setSelectedVoiceURI(best.voiceURI);
    setTtsPitch(charMeta?.voicePreset?.pitchRate || 1.0);
    setTtsRate(1.0);
  }, [selectedActor?.instanceId, selectedBlock?.id, browserVoices, characterMap, voiceChoices]);

  const ensureUnlockedAudioCtx = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtxRef.current || sharedAudioCtxRef.current.state === 'closed') {
      sharedAudioCtxRef.current = new AudioCtx();
    }
    if (sharedAudioCtxRef.current.state === 'suspended') {
      sharedAudioCtxRef.current.resume().catch(() => {});
    }
    return sharedAudioCtxRef.current;
  };

  /** Decodes a voice for instant playback; resolves to null when it cannot be loaded. */
  const loadVoice = (src) => {
    const ready = audioBufferCacheRef.current.get(src);
    if (ready) return Promise.resolve(ready);
    const underway = audioBufferLoadingRef.current.get(src);
    if (underway) return underway;
    const job = (async () => {
      try {
        const resp = await fetch(src);
        if (!resp.ok) return null;
        const arr = await resp.arrayBuffer();
        const decoded = await ensureUnlockedAudioCtx()?.decodeAudioData(arr);
        if (decoded) audioBufferCacheRef.current.set(src, decoded);
        return decoded || null;
      } catch {
        return null;
      } finally {
        audioBufferLoadingRef.current.delete(src);
      }
    })();
    audioBufferLoadingRef.current.set(src, job);
    return job;
  };

  /** Keeps the voices around the playhead decoded. All of a 20 minute video would not fit in a phone's memory. */
  const tendVoices = (time, proj) => {
    const cache = audioBufferCacheRef.current;
    const near = new Set();
    getVoiceBlocks(proj).forEach(({ blk, src }) => {
      const end = blk.startTime + blk.duration;
      if (blk.startTime < 20 || (end > time - 5 && blk.startTime < time + 60)) near.add(src);
      if (end > time && blk.startTime < time + 30) loadVoice(src);
    });
    let seconds = 0;
    cache.forEach((b) => { seconds += b.duration; });
    if (seconds > VOICE_MEMORY_SEC) {
      cache.forEach((b, src) => {
        if (!near.has(src)) cache.delete(src);
      });
    }
  };

  // Voices are decoded in story order, until enough of them are in memory; the play loop fetches the rest
  useEffect(() => {
    if (!project?.actors) return;
    let cancelled = false;
    (async () => {
      let seconds = 0;
      for (const { src } of getVoiceBlocks(project)) {
        if (cancelled || seconds > VOICE_MEMORY_SEC * 0.75) break;
        seconds += (await loadVoice(src))?.duration || 0;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [project]);

  // An export runs in real time: keep the screen on, and pause while the tab is hidden,
  // because the browser stops drawing there and the picture would be missing
  useEffect(() => {
    if (!isExporting) return undefined;
    let lock = null;
    let over = false;
    const stayAwake = () =>
      navigator.wakeLock?.request('screen').then((l) => {
        if (over) l.release();
        else lock = l;
      }).catch(() => {});
    const onVisibility = async () => {
      const { audioCtx } = exportClockRef.current || {};
      const recorder = exportRecorderRef.current;
      if (!audioCtx || !recorder || recorder.state === 'inactive') return;
      if (document.hidden) {
        recorder.pause();
        audioCtx.suspend().catch(() => {});
      } else {
        await audioCtx.resume().catch(() => {});
        if (recorder.state === 'paused') recorder.resume();
        stayAwake();
      }
    };
    stayAwake();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', onVisibility);
      lock?.release().catch(() => {});
    };
  }, [isExporting]);

  // Scene effects: one player for watching, another one that feeds the exported video
  const soundscapeRef = useRef(null);
  const exportSoundscapeRef = useRef(null);
  const frights = useMemo(
    () =>
      frightsOf(project, (t) => {
        const clip = getActiveSceneClipAtTime(project, t);
        return clip && { ...clip, timeOfDay: clip.timeOfDay || project.timeOfDay, sceneSettings: { ...(project.sceneSettings || {}), ...(clip.sceneSettings || {}) } };
      }),
    [project]
  );
  const soundClips = useMemo(
    () =>
      project
        ? getNormalizedSceneClips(project).map((c) => ({
            sceneId: c.sceneId,
            timeOfDay: c.timeOfDay || project.timeOfDay || 'day',
            sceneSettings: { ...(project.sceneSettings || {}), ...(c.sceneSettings || {}) },
          }))
        : [],
    [project?.sceneClips, project?.sceneId, project?.timeOfDay, project?.sceneSettings]
  );
  useEffect(() => {
    if (soundClips.length && project?.soundEffects !== false) prepareSounds(soundClips, project?.props);
  }, [soundClips, project?.soundEffects]);
  const frightsRef = useRef(frights);
  frightsRef.current = frights;

  const syncSceneSounds = (time, proj, exporting) => {
    try {
      let player = exporting ? exportSoundscapeRef.current : soundscapeRef.current;
      if (proj.soundEffects === false) {
        if (player?.active) player.stop();
        return;
      }
      if (!exporting) {
        const audioCtx = sharedAudioCtxRef.current;
        if (audioCtx?.state !== 'running') return;
        if (!player) {
          player = createSoundscape(audioCtx, audioCtx.destination);
          soundscapeRef.current = player;
        }
      }
      if (player) playSceneSounds(player, proj, time, sceneMapRef.current, frightsRef.current);
    } catch (err) {
      // Effects are extras: the story goes on without them
      console.warn('Scene sounds:', err);
    }
  };

  // The picture stands still in a hidden tab, so the engine must not run on
  useEffect(() => {
    const hush = () => document.hidden && soundscapeRef.current?.stop();
    document.addEventListener('visibilitychange', hush);
    return () => {
      document.removeEventListener('visibilitychange', hush);
      soundscapeRef.current?.stop();
    };
  }, []);

  const stopAllAudio = () => {
    soundscapeRef.current?.stop();
    activeAudioMapRef.current.forEach((entry) => {
      try {
        if (entry?.kind === 'webaudio') {
          entry.source?.stop?.();
          entry.source?.disconnect?.();
        } else if (entry?.audio) {
          entry.audio.pause();
        } else if (entry?.pause) {
          entry.pause();
        }
      } catch {}
    });
    activeAudioMapRef.current.clear();
    if (activeTTSKeyRef.current) {
      stopBrowserTTS();
      activeTTSKeyRef.current = null;
    }
  };

  // Commit the live playhead to React state once playback stops
  useEffect(() => {
    if (!isPlaying) setCurrentTime(currentTimeRef.current);
  }, [isPlaying, setCurrentTime]);

  // Remember recent scroll/touch so idle canvas drawing yields to it
  useEffect(() => {
    const mark = () => {
      lastTouchRef.current = performance.now();
    };
    const opts = { capture: true, passive: true };
    window.addEventListener('scroll', mark, opts);
    window.addEventListener('touchmove', mark, opts);
    return () => {
      window.removeEventListener('scroll', mark, opts);
      window.removeEventListener('touchmove', mark, opts);
    };
  }, []);

  const syncAudioAtTime = (playTime, proj, exporting) => {
    if (!proj) return;
    let currentActiveTTSKey = null;
    let currentActiveTTSClip = null;
    let currentActiveTTSOffset = 0;

    (proj.actors || []).forEach((actor) => {
      (actor.blocks || []).forEach((blk) => {
        const clip = blk.voiceClip;
        if (!clip) return;
        const trimStart = Number(clip.trimStart) || 0;

        const key = `${actor.instanceId}:${blk.id}`;
        const inWindow =
          !actor.muted &&
          playTime >= blk.startTime &&
          playTime < blk.startTime + blk.duration &&
          playTime - blk.startTime + trimStart >= 0;

        if (clip.mode === 'browser-tts') {
          if (inWindow && !currentActiveTTSKey) {
            currentActiveTTSKey = key;
            currentActiveTTSClip = clip;
            currentActiveTTSOffset = Math.max(0, playTime - blk.startTime + trimStart);
          }
          return;
        }

        if (exporting) return;
        const srcUrl = clip.audioUrl || clip.audioBase64;
        if (!srcUrl) return;

        if (inWindow) {
          if (!activeAudioMapRef.current.has(key)) {
            const rate = Number(clip.pitchRate) || 1.0;
            const offset = Math.max(0, (playTime - blk.startTime + trimStart) * rate);
            const cachedBuf = audioBufferCacheRef.current.get(srcUrl);
            const audioCtx = sharedAudioCtxRef.current;

            if (cachedBuf && audioCtx && audioCtx.state === 'running') {
              if (offset < cachedBuf.duration - 0.04) {
                try {
                  const srcNode = audioCtx.createBufferSource();
                  srcNode.buffer = cachedBuf;
                  srcNode.playbackRate.value = rate;
                  connectVoiceNodeWithFx(
                    audioCtx,
                    srcNode,
                    audioCtx.destination,
                    clip,
                    actor.characterId
                  );
                  const entry = {
                    kind: 'webaudio',
                    source: srcNode,
                    audioCtx,
                    startedAtCtx: audioCtx.currentTime,
                    startOffset: offset,
                    rate,
                    duration: cachedBuf.duration,
                    ended: false,
                  };
                  srcNode.onended = () => {
                    entry.ended = true;
                  };
                  srcNode.start(0, offset);
                  activeAudioMapRef.current.set(key, entry);
                  return;
                } catch {}
              } else {
                return;
              }
            }

            // Fallback to HTML5 Audio element if buffer not yet decoded
            if (offset < (clip.duration || blk.duration)) {
              const audio = new Audio(srcUrl);
              audio.preservesPitch = false;
              audio.mozPreservesPitch = false;
              audio.webkitPreservesPitch = false;
              audio.playbackRate = rate;
              audio.currentTime = offset;
              audio.play().catch(() => {});
              activeAudioMapRef.current.set(key, { kind: 'html5', audio, rate });
            }
          }
        } else if (activeAudioMapRef.current.has(key)) {
          const existing = activeAudioMapRef.current.get(key);
          try {
            if (existing?.kind === 'webaudio') {
              existing.source?.stop?.();
              existing.source?.disconnect?.();
            } else if (existing?.audio) {
              existing.audio.pause();
            }
          } catch {}
          activeAudioMapRef.current.delete(key);
        }
      });
    });

    if (currentActiveTTSKey) {
      if (activeTTSKeyRef.current !== currentActiveTTSKey) {
        activeTTSKeyRef.current = currentActiveTTSKey;
        speakBrowserTTSClip(currentActiveTTSClip, {
          key: currentActiveTTSKey,
          offsetSec: currentActiveTTSOffset,
        });
      }
    } else if (activeTTSKeyRef.current) {
      stopBrowserTTS();
      activeTTSKeyRef.current = null;
    }
  };

  /** Puts the voices of the next half minute into the video that is being recorded. */
  const scheduleExportVoices = (time, proj) => {
    const run = exportClockRef.current;
    if (!run) return;
    getVoiceBlocks(proj).forEach(({ actor, blk, src }) => {
      const key = `${actor.instanceId}:${blk.id}`;
      if (run.planned.has(key) || blk.startTime > time + 30) return;
      run.planned.add(key);
      loadVoice(src).then((buffer) => {
        if (!buffer || run.audioCtx.state === 'closed') return;
        const node = run.audioCtx.createBufferSource();
        node.buffer = buffer;
        const rate = Number(blk.voiceClip.pitchRate) || 1.0;
        node.playbackRate.value = rate;
        connectVoiceNodeWithFx(run.audioCtx, node, run.dest, blk.voiceClip, actor.characterId);
        // Same part of the voice as in the preview: from trimStart until the block ends
        const trimStart = Number(blk.voiceClip.trimStart) || 0;
        const wait = Math.max(0, -trimStart);
        const at = run.start + blk.startTime + wait;
        const late = Math.max(0, run.audioCtx.currentTime - at);
        const offset = (Math.max(0, trimStart) + late) * rate;
        const play = (blk.duration - wait - late) * rate;
        if (play > 0 && offset < buffer.duration) node.start(at + late, offset, play);
      });
    });
  };

  /** First stage column in the picture at a moment, for shapes that show only a part of the scene. */
  const cameraLeftAt = (proj, frame, t) => {
    const kept = cameraRef.current;
    if (kept.proj !== proj || kept.frame !== frame) {
      const sceneAt = (at) => {
        const clip = getActiveSceneClipAtTime(proj, at);
        const start = Math.min(at, Number(clip?.startTime) || 0);
        return { start, end: Math.max(at + 0.01, start + (Number(clip?.duration) || 12)), clip };
      };
      const peopleAt = (at) => {
        const cfg = { ...(proj.sceneSettings || {}), ...(sceneAt(at).clip?.sceneSettings || {}) };
        const zoom = Number(cfg.cameraZoom) || 1;
        const panX = Number(cfg.cameraPanX) || 0;
        return (proj.actors || []).filter((a) => !a.hidden).flatMap((a) => {
          const s = evaluateActorAtTime(a, at);
          if (s.action === 'hide') return [];
          return [{
            key: a.instanceId,
            x: (s.x - STAGE_WIDTH / 2 - panX) * zoom + STAGE_WIDTH / 2,
            speaking: Boolean(s.activeBlock?.dialogue),
            moving: MOVABLE_ACTIONS.has(s.action),
          }];
        });
      };
      cameraRef.current = { proj, frame, at: createCamera({ width: (STAGE_HEIGHT * frame.w) / frame.h, peopleAt, sceneAt }) };
    }
    return cameraRef.current.at(t);
  };

  // Direct Canvas Renderer Function (Updated with latest studio state, invoked by 60fps RAF without React re-renders!)
  drawStageFrameRef.current = (renderTime, ambTime) => {
    const canvas = canvasRef.current;
    const proj = projectRef.current;
    if (!canvas || !proj) return;
    const ctx = canvas.getContext('2d');

    const activeClip = getActiveSceneClipAtTime(proj, renderTime);
    const scene = sceneMap[activeClip?.sceneId] || sceneMap[proj.sceneId] || catalog.scenes[0];
    const frameTimeOfDay = activeClip?.timeOfDay || proj.timeOfDay || 'day';
    const frameSceneSettings = {
      ...DEFAULT_SCENE_SETTINGS,
      ...(proj.sceneSettings || {}),
      ...(activeClip?.sceneSettings || {}),
    };
    const animT = isPlaying ? renderTime : ambTime;
    // Traffic follows the scene clip: it drives in when the clip starts
    const clock = {
      local: Math.max(0, renderTime - (Number(activeClip?.startTime) || 0)),
      length: Number(activeClip?.duration) || 0,
    };

    // Drawn at a higher pixel size; every coordinate below stays in 960x540 stage units
    const px = stageScale({ gap: frameGapRef.current, isPlaying, isExporting });
    const frame = frameOf(proj);
    if (canvas.width !== Math.round(frame.w * px) || canvas.height !== Math.round(frame.h * px)) {
      canvas.width = Math.round(frame.w * px);
      canvas.height = Math.round(frame.h * px);
    }
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.clearRect(0, 0, frame.w, frame.h);
    // While something is dragged the camera holds still, or it would run after the finger
    const held = dragStateRef.current && stagePlaceRef.current?.frame === frame ? stagePlaceRef.current : null;
    const place = held || { ...placeStage(frame, proj.frameFit, frame.id === '16:9' || proj.frameFit === 'whole' ? 0 : cameraLeftAt(proj, frame, renderTime)), frame };
    stagePlaceRef.current = place;
    ctx.save();
    ctx.translate(place.x, place.y);
    ctx.scale(place.k, place.k);
    if (place.whole) {
      ctx.beginPath();
      ctx.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
      ctx.clip();
    }

    // Apply Camera Zoom & Pan
    ctx.save();
    const zoom = Number(frameSceneSettings.cameraZoom) || 1.0;
    const panX = Number(frameSceneSettings.cameraPanX) || 0;
    ctx.translate(STAGE_WIDTH / 2, STAGE_HEIGHT / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-STAGE_WIDTH / 2 - panX, -STAGE_HEIGHT / 2);

    // 1. Rich Background Scene + Controllable Vehicles + Calibrated Furniture
    // Low-power mode: reuse a cached background for a few frames, characters are drawn every frame
    if (isPlaying && !isExporting && lowPowerRef.current) {
      const layer = bgLayerRef.current;
      if (!layer.canvas) {
        layer.canvas = document.createElement('canvas');
      }
      // Always the whole stage: the camera may move on before it is drawn again
      if (layer.canvas.width !== Math.round(STAGE_WIDTH * px)) {
        layer.canvas.width = Math.round(STAGE_WIDTH * px);
        layer.canvas.height = Math.round(STAGE_HEIGHT * px);
        layer.key = '';
      }
      const key = `${scene?.id}|${frameTimeOfDay}|${JSON.stringify(frameSceneSettings)}`;
      const nowMs = performance.now();
      if (layer.key !== key || nowMs - layer.at >= Math.min(200, Math.max(66, frameGapRef.current * 3))) {
        layer.key = key;
        layer.at = nowMs;
        const bctx = layer.canvas.getContext('2d');
        bctx.setTransform(px, 0, 0, px, 0, 0);
        bctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
        bctx.save();
        bctx.translate(STAGE_WIDTH / 2, STAGE_HEIGHT / 2);
        bctx.scale(zoom, zoom);
        bctx.translate(-STAGE_WIDTH / 2 - panX, -STAGE_HEIGHT / 2);
        renderSceneBackground(bctx, scene, frameTimeOfDay, animT, frameSceneSettings, { clock, traffic: false });
        bctx.restore();
      }
      ctx.save();
      ctx.setTransform(px * place.k, 0, 0, px * place.k, px * place.x, px * place.y);
      ctx.drawImage(layer.canvas, 0, 0, STAGE_WIDTH, STAGE_HEIGHT);
      ctx.restore();
    } else {
      renderSceneBackground(ctx, scene, frameTimeOfDay, animT, frameSceneSettings, { clock, traffic: false });
    }

    // 2. Movement Path Preview in Edit Mode
    const roaming = !isPlaying && !isExporting && (proj.props || []).find((p) => p.instanceId === selectedPropId && p.moveX !== undefined);
    if (roaming) {
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(roaming.x, roaming.y + 14);
      ctx.lineTo(roaming.moveX, roaming.moveY + 14);
      ctx.stroke();
      ctx.restore();
    }
    // Marks for editing never belong in the video, whose first picture is taken before it plays
    const editing = !isPlaying && !isExporting;
    if (editing && selectedActor && selectedBlock) {
      const isMoveAction = MOVABLE_ACTIONS.has(selectedBlock.action);
      if (isMoveAction) {
        const fx = selectedBlock.fromX ?? selectedActor.x;
        const fy = selectedBlock.fromY ?? selectedActor.y;
        const tx = selectedBlock.toX ?? fx;
        const ty = selectedBlock.toY ?? fy;

        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(fx, fy - 20);
        ctx.lineTo(tx, ty - 20);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(fx, fy - 20, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(tx, ty - 20, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('END', tx, ty - 35);
        ctx.restore();
      }
    }

    // 3. Furniture Props (Behind characters so characters sit naturally on draggable benches/chairs!)
    const allProps = (proj.props || [])
      .filter((p) => renderTime >= (p.startTime ?? 0) && renderTime < (p.endTime ?? Infinity))
      .map((p) => propAt(p, renderTime));
    allProps
      .filter((p) => p.propId?.startsWith('wooden-'))
      .forEach((prop) => {
        renderProp(ctx, prop, propsMap, editing && selectedPropId === prop.instanceId, animT);
      });

    // 4. Lifelike Rigged Characters
    const evaluatedActors = (proj.actors || []).filter((a) => !a.hidden).map((actor) => {
      const evalState = evaluateActorAtTime(actor, renderTime);
      return { actor, evalState };
    });
    evaluatedActors.sort((a, b) => a.evalState.y - b.evalState.y);
    const drawProp = (prop) =>
      renderProp(ctx, prop, propsMap, editing && selectedPropId === prop.instanceId, animT);
    // Everything standing on the ground is drawn from far to near: traffic, things, people
    const waiting = allProps
      .filter((p) => !p.propId?.startsWith('wooden-') && standsOnGround(p))
      .map((p) => ({ y: p.y + 12, draw: () => drawProp(p) }));
    const lane = trafficDepth(scene, frameSceneSettings);
    if (lane !== null) {
      waiting.push({
        y: lane,
        draw: () => renderTraffic(ctx, scene, frameTimeOfDay, animT, frameSceneSettings, clock),
      });
    }
    waiting.sort((a, b) => a.y - b.y);
    const drawUpTo = (y) => {
      while (waiting.length && waiting[0].y <= y) waiting.shift().draw();
    };
    const speaking = evaluatedActors.filter(
      ({ evalState: s }) =>
        s.action !== 'hide' &&
        s.activeBlock?.dialogue &&
        s.localTime < (Number(s.activeBlock.voiceClip?.duration) || s.activeBlock.duration)
    );

    const activeDialogues = [];

    evaluatedActors.forEach(({ actor, evalState }) => {
      if (evalState.action === 'hide') {
        // An off-screen voice (narrator, phone) still gets its subtitle
        const off = evalState.activeBlock;
        if (off?.dialogue) {
          activeDialogues.push({
            speaker: actor.name,
            text: off.dialogue,
            progress: Math.min(0.999, evalState.localTime / Math.max(0.2, off.duration)),
          });
        }
        return;
      }
      drawUpTo(evalState.y);
      const charMeta = characterMap[actor.characterId];
      const isSel = !isPlaying && !isExporting && actor.instanceId === selectedActorId;
      const liveViseme =
        isRecordingMic && actor.instanceId === selectedActorId ? liveMicFrame.viseme : null;

      const blkId = evalState.activeBlock?.id;
      const clipKey = blkId ? `${actor.instanceId}:${blkId}` : '';
      const activeEntry =
        !isExporting && clipKey ? activeAudioMapRef.current.get(clipKey) : null;
      const liveTtsViseme = isPlaying && clipKey ? getLiveBrowserTTSViseme(clipKey) : null;

      let hasAudioElement = false;
      let audioPlaying = false;
      let exactAudioTime = 0;

      if (activeEntry?.kind === 'webaudio') {
        hasAudioElement = true;
        const elapsed =
          activeEntry.startOffset +
          (activeEntry.audioCtx.currentTime - activeEntry.startedAtCtx) * activeEntry.rate;
        audioPlaying = !activeEntry.ended && elapsed < activeEntry.duration;
        exactAudioTime = elapsed;
      } else if (activeEntry?.kind === 'html5' && activeEntry.audio) {
        hasAudioElement = true;
        const a = activeEntry.audio;
        audioPlaying = Boolean(!a.paused && !a.ended && a.readyState >= 2);
        exactAudioTime = a.currentTime;
      }

      const syncOpts = {
        liveTtsViseme,
        hasAudioElement,
        audioPlaying,
        exactAudioTime,
      };

      renderCharacter(ctx, actor, charMeta, evalState, animT, {
        isSelected: isSel,
        liveViseme,
        syncOpts,
        listening: speaking.some((s) => s.actor !== actor),
      });

      if (evalState.activeBlock?.dialogue) {
        const blkDur = Math.max(0.2, Number(evalState.activeBlock.duration) || 3);
        const prog = Math.min(0.999, Math.max(0, evalState.localTime / blkDur));
        activeDialogues.push({
          speaker: actor.name,
          text: evalState.activeBlock.dialogue,
          progress: prog,
        });
      }
    });

    drawUpTo(Infinity);

    // Things on tables and counters
    allProps
      .filter((p) => !p.propId?.startsWith('wooden-') && !standsOnGround(p))
      .forEach((prop) => {
        renderProp(ctx, prop, propsMap, editing && selectedPropId === prop.instanceId, animT);
      });

    // 5. Foreground Parallax Layer, Weather & Mood Tint
    renderSceneForegroundAndAtmosphere(ctx, scene, frameTimeOfDay, animT, frameSceneSettings);

    if (roaming) {
      // Handle for where the animal goes
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(roaming.moveX, roaming.moveY + 14, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
    if (place.whole) drawBackdrop(ctx, frame, place, px);

    // 6. Screen-Space Progressive 2-Line Cinema Subtitles
    if (proj.showSubtitles !== false && activeDialogues.length > 0) {
      const latest = activeDialogues[activeDialogues.length - 1];
      const allWords = String(latest.text || '').trim().split(/\s+/).filter(Boolean);

      if (allWords.length > 0) {
        const look = subtitleStyle(frame, place);
        // Even parts, so no single word is left alone at the end
        const wordsPerChunk = Math.ceil(allWords.length / Math.ceil(allWords.length / look.words));
        const chunks = [];
        for (let i = 0; i < allWords.length; i += wordsPerChunk) {
          chunks.push(allWords.slice(i, i + wordsPerChunk).join(' '));
        }
        const chunkIdx = Math.min(
          chunks.length - 1,
          Math.floor((latest.progress || 0) * chunks.length)
        );
        const chunkText = `${latest.speaker}: "${chunks[chunkIdx]}"`;

        ctx.save();
        ctx.font = `600 ${look.font}px "Hind Siliguri", Inter, sans-serif`;
        const maxLineW = look.width;

        const chunkWords = chunkText.split(' ');
        const cached = subtitleCacheRef.current;
        const isCached = cached.text === chunkText && cached.frame === frame;
        const lines = isCached ? [...cached.lines] : [];
        let curLine = '';
        for (const w of isCached ? [] : chunkWords) {
          const test = curLine ? `${curLine} ${w}` : w;
          if (ctx.measureText(test).width > maxLineW && curLine) {
            lines.push(curLine);
            curLine = w;
          } else {
            curLine = test;
          }
        }
        if (curLine) lines.push(curLine);
        const visibleLines = lines.slice(0, look.rows);

        const widestLine = isCached
          ? cached.widest
          : Math.max(...visibleLines.map((ln) => ctx.measureText(ln).width));
        if (!isCached) {
          subtitleCacheRef.current = { text: chunkText, frame, lines: visibleLines, widest: widestLine };
        }
        const boxW = Math.min(look.box, widestLine + 38);
        const lineH = look.line;
        const boxH = visibleLines.length * lineH + 16;
        const boxX = (frame.w - boxW) / 2;
        const boxY = look.top ?? look.bottom - boxH;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 10);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        visibleLines.forEach((ln, idx) => {
          ctx.fillText(ln, frame.w / 2, boxY + 10 + idx * lineH + lineH / 2 - 2);
        });
        ctx.restore();
      }
    }
  };

  // Immediate canvas paint when user edits state while paused
  useEffect(() => {
    if (!isPlaying) {
      drawStageFrameRef.current?.(currentTimeRef.current, ambientClockRef.current);
    }
  }, [
    project,
    currentSceneSettings,
    currentTime,
    isPlaying,
    selectedActorId,
    selectedBlock,
    selectedPropId,
    isRecordingMic,
    liveMicFrame,
  ]);

  // Ultra-Smooth Mobile-Optimized 60FPS Engine Loop (Zero React Re-renders When Idle!)
  useEffect(() => {
    if (!isPlaying) stopAllAudio();
    let rafId;
    let lastTs = performance.now();
    let idleAccum = 0;
    let lastDrawTs = 0;

    // Draw and keep a running average of how long a frame costs on this device
    const drawFrame = () => {
      const started = performance.now();
      drawStageFrameRef.current?.(currentTimeRef.current, ambientClockRef.current);
      drawCostRef.current = drawCostRef.current * 0.9 + (performance.now() - started) * 0.1;
    };

    const loop = (now) => {
      // Follow the real clock on slow phones too, or the picture falls behind the voice
      const dt = Math.min(isPlaying ? 0.5 : 0.08, (now - lastTs) / 1000);
      const rawGap = Math.min(250, now - lastTs);
      lastTs = now;

      if (document.hidden && !isExporting) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      ambientClockRef.current += dt;
      const proj = projectRef.current;

      if (isPlaying && proj) {
        const total = Math.min(MAX_VIDEO_DURATION, Math.max(5, Number(proj.duration) || 12));
        const exportClock = isExporting ? exportClockRef.current : null;
        let next = exportClock
          ? Math.max(currentTimeRef.current, exportClock.audioCtx.currentTime - exportClock.start)
          : currentTimeRef.current + dt;

        if (!isExporting && playUntilRef.current !== null && next >= playUntilRef.current) {
          stopAllAudio();
          const end = Math.max(0, playUntilRef.current - 0.02);
          playUntilRef.current = null;
          setCurrentTime(end);
          setIsPlaying(false);
          return;
        }

        if (next >= total) {
          stopAllAudio();
          if (isExporting && exportRecorderRef.current) {
            currentTimeRef.current = total;
            setCurrentTime(total);
            drawStageFrameRef.current?.(total, ambientClockRef.current);
            if (exportRecorderRef.current.state !== 'inactive') {
              exportRecorderRef.current.stop();
            }
            setIsPlaying(false);
            return;
          }
          if (loopPlayback) {
            next = 0;
            currentTimeRef.current = 0;
            setCurrentTime(0);
          } else {
            currentTimeRef.current = total;
            setCurrentTime(total);
            drawStageFrameRef.current?.(total, ambientClockRef.current);
            setIsPlaying(false);
            return;
          }
        } else {
          currentTimeRef.current = next;
          const clipId = getActiveSceneClipAtTime(proj, next)?.id ?? null;
          if (clipId !== activeClipIdRef.current) {
            // Scene changed: the panels that show the active scene need a real re-render
            activeClipIdRef.current = clipId;
            setCurrentTime(next);
          } else if (now - lastUiTimeCommitRef.current >= 66) {
            lastUiTimeCommitRef.current = now;
            playhead.set(next);
          }
        }

        if (now - lastTendRef.current > 1000) {
          lastTendRef.current = now;
          if (exportClock) scheduleExportVoices(currentTimeRef.current, proj);
          tendVoices(currentTimeRef.current, proj);
        }
        syncAudioAtTime(currentTimeRef.current, proj, isExporting);
        syncSceneSounds(currentTimeRef.current, proj, isExporting);

        // A device that cannot hold ~45fps gets low-power mode: steady 30fps and a cached background
        if (!isExporting) {
          frameGapRef.current = frameGapRef.current * 0.95 + rawGap * 0.05;
          if (frameGapRef.current > 22) lowPowerRef.current = true;
        }
        if (isExporting || !lowPowerRef.current || now - lastDrawTs >= 30) {
          lastDrawTs = now;
          drawFrame();
        }
      } else {
        // Paused / Idle mode: zero React setState calls! Gentle ~25fps ambient canvas draw on mobile to save battery
        const isBusy = Boolean(dragStateRef.current) || isRecordingMic;
        idleAccum += dt;
        // Idle drawing may use at most ~1/5 of the CPU, and waits while the user scrolls
        const idleStep = Math.max(
          window.innerWidth <= 900 ? 0.04 : 0.025,
          Math.min(0.25, (drawCostRef.current * 5) / 1000)
        );
        const isScrolling = now - lastTouchRef.current < 200;
        const isVisible = canvasRef.current?.offsetParent !== null && !studioCoveredRef.current;
        if (isBusy ? idleAccum >= 0.016 : isVisible && !isScrolling && idleAccum >= idleStep) {
          idleAccum = 0;
          drawFrame();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, loopPlayback, isExporting, isRecordingMic]);

  useEffect(() => {
    if (isPlaying) setStagePick(null);
    else playUntilRef.current = null;
  }, [isPlaying]);

  // Camera-aware Canvas Pointer/Touch/Mouse Coordinates
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ptSrc = e.touches?.[0] || e.changedTouches?.[0] || e;
    const place = stagePlaceRef.current || { ...placeStage(frameOf(project), 'follow', 0), frame: frameOf(project) };
    const rawX = (((ptSrc.clientX - rect.left) / Math.max(1, rect.width)) * place.frame.w - place.x) / place.k;
    const rawY = (((ptSrc.clientY - rect.top) / Math.max(1, rect.height)) * place.frame.h - place.y) / place.k;
    const zoom = Number(currentSceneSettings.cameraZoom) || 1.0;
    const panX = Number(currentSceneSettings.cameraPanX) || 0;
    return {
      x: Math.round((rawX - STAGE_WIDTH / 2) / zoom + STAGE_WIDTH / 2 + panX),
      y: Math.round((rawY - STAGE_HEIGHT / 2) / zoom + STAGE_HEIGHT / 2),
    };
  };

  /** The middle of what is seen: a tall video shows only a part of the stage. */
  const middleOfView = () => {
    const place = stagePlaceRef.current;
    if (!place?.k) return STAGE_WIDTH / 2;
    const raw = (place.frame.w / 2 - place.x) / place.k;
    const zoom = Number(currentSceneSettings.cameraZoom) || 1;
    const x = (raw - STAGE_WIDTH / 2) / zoom + STAGE_WIDTH / 2 + (Number(currentSceneSettings.cameraPanX) || 0);
    return Math.round(Math.min(STAGE_WIDTH - 60, Math.max(60, x)));
  };

  const handleCanvasPointerDown = (e) => {
    if (!project || isPlaying || isExporting) return;
    if (e.button !== undefined && e.button !== 0) return;
    const isTouch = e.pointerType === 'touch';
    const pt = getCanvasCoords(e);

    const capture = () => {
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {}
    };

    if (
      selectedActor &&
      !selectedActor.locked &&
      selectedBlock &&
      MOVABLE_ACTIONS.has(selectedBlock.action)
    ) {
      const tx = selectedBlock.toX ?? selectedActor.x;
      const ty = (selectedBlock.toY ?? selectedActor.y) - 20;
      if (Math.hypot(pt.x - tx, pt.y - ty) <= (isTouch ? 30 : 18)) {
        capture();
        dragStateRef.current = {
          pointerId: e.pointerId,
          type: 'walk-target',
          actorId: selectedActor.instanceId,
          blockId: selectedBlock.id,
        };
        return;
      }
    }

    const roamer = (project.props || []).find((p) => p.instanceId === selectedPropId && p.moveX !== undefined);
    if (roamer && Math.hypot(pt.x - roamer.moveX, pt.y - roamer.moveY - 14) <= (isTouch ? 32 : 20)) {
      capture();
      dragStateRef.current = { pointerId: e.pointerId, type: 'prop-target', propInstanceId: roamer.instanceId };
      return;
    }

    // Small things win over people, big ones (cow, bed, bicycle) only where nobody stands
    const grabProp = (big) => {
      const pad = isTouch ? 14 : 5;
      const now = currentTimeRef.current;
      for (let i = (project.props || []).length - 1; i >= 0; i--) {
        const pr = project.props[i];
        if (Boolean(ITEMS[pr.propId]?.stage) !== big) continue;
        if (now < (pr.startTime ?? 0) || now >= (pr.endTime ?? Infinity)) continue;
        const here = propAt(pr, now);
        const b = propBox(here);
        const [dx, dy] = [pt.x - here.x, pt.y - here.y];
        if (dx < b.l - pad || dx > b.r + pad || dy < b.t - pad || dy > b.b + pad) continue;
        capture();
        setSelectedPropId(pr.instanceId);
        setStagePick({ kind: 'prop', id: pr.instanceId });
        dragStateRef.current = {
          pointerId: e.pointerId,
          type: 'prop',
          propInstanceId: pr.instanceId,
          offsetX: dx,
          offsetY: dy,
        };
        return true;
      }
      return false;
    };
    if (grabProp(false)) return;

    // Only people who can be seen, the one in front first
    const people = (project.actors || [])
      .filter((a) => !a.hidden)
      .map((actor) => ({ actor, ev: evaluateActorAtTime(actor, currentTimeRef.current) }))
      .filter(({ ev }) => ev.action !== 'hide')
      .sort((a, b) => a.ev.y - b.ev.y)
      .reverse();
    for (const { actor, ev } of people) {
      const scale = actor.scale || 1;
      const hitW = (isTouch ? 54 : 42) * scale;
      const hitH = (isTouch ? 168 : 154) * scale;

      if (
        pt.x >= ev.x - hitW &&
        pt.x <= ev.x + hitW &&
        pt.y >= ev.y - hitH &&
        pt.y <= ev.y + (isTouch ? 22 : 12)
      ) {
        capture();
        setSelectedPropId(null);
        setStagePick({ kind: 'actor', id: actor.instanceId });
        setSelectedActorId(actor.instanceId);
        const targetBlk = ev.activeBlock || actor.blocks?.[0] || null;
        setSelectedBlockId(targetBlk?.id || null);
        setInspectorTab('character');
        setMobilePanel((prev) => (prev === 'scene' ? 'character' : prev));
        if (actor.locked) return;

        dragStateRef.current = {
          pointerId: e.pointerId,
          type: 'actor',
          actorId: actor.instanceId,
          offsetX: pt.x - ev.x,
          offsetY: pt.y - ev.y,
        };
        return;
      }
    }

    if (grabProp(true)) return;
    setSelectedPropId(null);
    setStagePick(null);
  };

  const handleCanvasPointerMove = (e) => {
    const drag = dragStateRef.current;
    if (!drag || !project) return;
    if (drag.pointerId !== undefined && e.pointerId !== undefined && drag.pointerId !== e.pointerId) {
      return;
    }
    const pt = getCanvasCoords(e);

    if (drag.type === 'walk-target') {
      const clampedX = Math.max(40, Math.min(STAGE_WIDTH - 40, pt.x));
      const clampedY = Math.max(250, Math.min(STAGE_HEIGHT - 18, pt.y + 20));
      updateBlockField(drag.actorId, drag.blockId, { toX: clampedX, toY: clampedY });
    } else if (drag.type === 'prop-target') {
      const moveX = Math.max(-120, Math.min(STAGE_WIDTH + 120, pt.x));
      const moveY = Math.max(40, Math.min(STAGE_HEIGHT - 15, pt.y - 14));
      setProject((prev) => ({
        ...prev,
        props: prev.props.map((p) => (p.instanceId === drag.propInstanceId ? { ...p, moveX, moveY } : p)),
      }));
    } else if (drag.type === 'prop') {
      const nx = Math.max(25, Math.min(STAGE_WIDTH - 25, pt.x - drag.offsetX));
      const ny = Math.max(40, Math.min(STAGE_HEIGHT - 15, pt.y - drag.offsetY));
      setProject((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.instanceId === drag.propInstanceId ? movedProp(p, nx, ny, currentTimeRef.current) : p
        ),
      }));
    } else if (drag.type === 'actor') {
      const nx = Math.max(45, Math.min(STAGE_WIDTH - 45, pt.x - drag.offsetX));
      const ny = Math.max(260, Math.min(STAGE_HEIGHT - 14, pt.y - drag.offsetY));
      setProject((prev) => storyEdit.putActor(prev, drag.actorId, currentTimeRef.current, nx, ny));
    }
  };

  const handleCanvasPointerUp = (e) => {
    if (dragStateRef.current && e?.currentTarget?.releasePointerCapture && e.pointerId !== undefined) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
    dragStateRef.current = null;
  };

  // Project & Actor Mutation Helpers
  const openProject = (next) => {
    const opened = { ...next, sceneSettings: { ...DEFAULT_SCENE_SETTINGS, ...(next.sceneSettings || {}) } };
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    history.reset();
    storedRef.current = opened;
    setSaveState('saved');
    setProject(opened);
    setLoadCount((n) => n + 1);
    setSelectedPropId(null);
    setStagePick(null);
    setStoryKey(null);
    setStoryTarget(null);
    setLastLine(null);
    setSelectedSceneClipId(opened.sceneClips?.[0]?.id || null);
    const first = opened.actors?.[0];
    setSelectedActorId(first?.instanceId || null);
    setSelectedBlockId(first?.blocks?.[0]?.id || null);
  };

  const handleLoadTemplate = async (tpl, opts = {}) => {
    if (isExporting) return;
    if (opts.autoPlay) ensureUnlockedAudioCtx();
    if (!(await leaveProject())) return;
    openProject(copyOfTemplate(tpl));
    setMobilePanel((now) => (now === 'preview' && !opts.openTimeline ? now : 'story'));
    if (opts.autoPlay) {
      setTimeout(() => setIsPlaying(true), 60);
    }
    showToast(`খোলা হয়েছে: ${tpl.title}`);
  };

  // Picked from a list that was opened from the phone's story or timeline: go back there
  const listFromRef = useRef(null); // 'story' | 'timeline'
  const backFromList = () => {
    const from = listFromRef.current;
    listFromRef.current = null;
    if (from) setMobilePanel(from);
    return from;
  };
  const openList = (what, from = 'story') => {
    // A computer has no story panel to go back to
    listFromRef.current = from === 'story' && !phone ? null : from;
    setStoryKey(null);
    setLeftTab(what);
    setMobilePanel('assets');
  };

  const handleAddCharacterToScene = (charMeta, dropAt = 0) => {
    if (!project) return;
    const from = backFromList();
    const startAt = from ? dropAt || currentTimeRef.current : dropAt;
    const scene = sceneMap[project.sceneId];
    const blkStart = Math.max(0, Math.min(MAX_VIDEO_DURATION - 2, Number(startAt) || 0));
    const groundY = scene?.groundY || 440;
    const count = project.actors?.length || 0;
    const spawnX = Math.min(820, 240 + (count % 5) * 130);
    const instanceId = `actor-${Date.now().toString(36)}`;
    const blockId = `blk-${Date.now().toString(36)}`;
    // In the phone's story people simply stand there until they get something to say or do
    const toStory = from === 'story' || Boolean(charMeta.offstage);
    const here = getScenes(project).filter((c) => c.startTime <= currentTimeRef.current + 0.01).pop();

    const newActor = {
      instanceId,
      characterId: charMeta.id,
      name: charMeta.name,
      x: spawnX,
      y: groundY,
      scale: charMeta.defaultScale || 1.0,
      flipX: count % 2 === 1,
      colors: { ...(charMeta.defaultColors || {}) },
      ...(charMeta.offstage ? { offstage: true } : {}),
      ...(charMeta.isCustom
        ? {
            customCharMeta: charMeta,
            mouthOverlay: { ...(charMeta.mouthOverlay || { enabled: true, x: 0, y: 0, scale: 1 }) },
          }
        : {}),
      blocks: toStory ? (charMeta.offstage ? [] : storyEdit.joinIn(project, here?.id, { x: spawnX, y: groundY })) : [
        {
          id: blockId,
          action: 'wave',
          expression: 'happy',
          startTime: blkStart,
          duration: 5,
          fromX: spawnX,
          fromY: groundY,
          toX: spawnX,
          toY: groundY,
          dialogue: '',
          voiceClip: null,
        },
      ],
    };

    history.mark();
    setProject((prev) => ({
      ...prev,
      ...(toStory ? {} : { duration: Math.min(MAX_VIDEO_DURATION, Math.max(Number(prev.duration) || 12, Math.ceil(blkStart + 5))) }),
      actors: [...(prev.actors || []), newActor],
    }));
    setSelectedActorId(instanceId);
    setSelectedBlockId(toStory ? null : blockId);
    setInspectorTab('character');
    showToast(charMeta.offstage ? 'কথক এসেছে, শুধু গলা শোনা যাবে' : toStory ? `${charMeta.name} এসেছে। মঞ্চে টেনে জায়গায় বসান` : `${charMeta.name} মঞ্চে এসেছে`);
  };

  const handleAddPropToScene = (propMeta) => {
    const instanceId = `prop-${Date.now().toString(36)}`;
    // On a phone a thing belongs to the scene that is on the stage
    const home = phone && getScenes(project).length > 1 ? getActiveSceneClipAtTime(project, currentTimeRef.current) : null;
    if (phone) backFromList();
    history.mark();
    setProject((prev) => ({
      ...prev,
      props: [
        ...(prev.props || []),
        {
          instanceId,
          propId: propMeta.id,
          x: middleOfView(),
          y: ITEMS[propMeta.id]?.stage || ITEMS[propMeta.id]?.animal ? 440 : 425,
          scale: propMeta.defaultScale || 1,
          ...(home ? { inScene: home.id, startTime: home.startTime, endTime: Number((home.startTime + home.duration).toFixed(2)) } : {}),
        },
      ],
    }));
    setSelectedPropId(instanceId);
    if (phone) {
      setStagePick({ kind: 'prop', id: instanceId });
      showToast('মঞ্চে এসেছে। আঙুল দিয়ে টেনে জায়গায় বসান');
    }
  };

  const selectedProp = (project?.props || []).find((p) => p.instanceId === selectedPropId);
  const updateSelectedProp = (patch) =>
    setProject((prev) => ({
      ...prev,
      props: prev.props.map((p) => (p.instanceId === selectedPropId ? { ...p, ...patch } : p)),
    }));

  const updateSelectedActor = (patch) => {
    if (!selectedActorId) return;
    setProject((prev) => ({
      ...prev,
      actors: prev.actors.map((a) =>
        a.instanceId === selectedActorId ? { ...a, ...patch } : a
      ),
    }));
  };

  const updateActorColor = (colorKey, value) => {
    if (!selectedActor) return;
    updateSelectedActor({
      colors: {
        ...selectedActor.colors,
        [colorKey]: value,
      },
    });
  };

  const updateBlockField = (actorId, blockId, patch) => {
    setProject((prev) => ({
      ...prev,
      actors: prev.actors.map((a) => {
        if (a.instanceId !== actorId) return a;
        return {
          ...a,
          blocks: (a.blocks || []).map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
        };
      }),
    }));
  };

  const handleSelectActionType = (actionId) => {
    if (!selectedActor || !selectedBlock) return;
    const patch = { action: actionId };

    if (MOVABLE_ACTIONS.has(actionId)) {
      const fx = selectedBlock.fromX ?? selectedActor.x;
      const fy = selectedBlock.fromY ?? selectedActor.y;
      const tx = selectedBlock.toX ?? fx;
      if (Math.abs(tx - fx) < 10) {
        patch.fromX = fx;
        patch.fromY = fy;
        patch.toX = fx > 640 ? fx - 220 : fx + 220;
        patch.toY = fy;
      }
    }

    updateBlockField(selectedActor.instanceId, selectedBlock.id, patch);
  };

  const handleAddBlockToActor = (actorId, at = null) => {
    history.mark();
    setProject((prev) => {
      const currentTotal = Math.min(MAX_VIDEO_DURATION, Number(prev.duration) || 12);
      let newBlkId = null;

      const nextActors = prev.actors.map((a) => {
        if (a.instanceId !== actorId) return a;
        const sorted = [...(a.blocks || [])].sort((x, y) => x.startTime - y.startTime);
        const last = sorted[sorted.length - 1];
        const rawEnd = last ? Number((last.startTime + last.duration).toFixed(2)) : 0;
        const gap = at === null ? null : freeSpot(sorted, at);
        const startT = Math.min(MAX_VIDEO_DURATION - 1, gap ? gap.start : rawEnd);
        const dur = Math.min(gap ? gap.room : 5, 5, Math.max(2, MAX_VIDEO_DURATION - startT));
        const before = gap ? sorted.filter((b) => b.startTime < startT).pop() : last;
        const startX = before ? before.toX ?? a.x : a.x;
        const startY = before ? before.toY ?? a.y : a.y;

        newBlkId = `blk-${Date.now().toString(36)}`;
        const created = {
          id: newBlkId,
          action: 'talk',
          expression: 'happy',
          startTime: startT,
          duration: dur,
          fromX: startX,
          fromY: startY,
          toX: startX,
          toY: startY,
          dialogue: '',
          voiceClip: null,
        };
        return { ...a, blocks: [...(a.blocks || []), created] };
      });

      const maxEnd = nextActors.reduce((acc, a) => {
        const end = (a.blocks || []).reduce((m, b) => Math.max(m, b.startTime + b.duration), 0);
        return Math.max(acc, end);
      }, currentTotal);

      setTimeout(() => {
        setSelectedActorId(actorId);
        if (newBlkId) setSelectedBlockId(newBlkId);
      }, 0);

      return {
        ...prev,
        duration: Math.min(MAX_VIDEO_DURATION, Math.ceil(maxEnd)),
        actors: nextActors,
      };
    });
  };

  const handleRemoveBlock = () => {
    if (!selectedActor || !selectedBlock) return;
    if (selectedActor.locked) {
      showToast('এই ট্র্যাক লক করা', 'error');
      return;
    }
    history.mark();
    const remaining = selectedActor.blocks.filter((b) => b.id !== selectedBlock.id);
    updateSelectedActor({ blocks: remaining });
    setSelectedBlockId(remaining[0]?.id || null);
  };

  const handleDeleteSelectedActor = () => {
    if (!selectedActor) return;
    if (selectedActor.locked) {
      showToast('এই ট্র্যাক লক করা', 'error');
      return;
    }
    history.mark();
    const remaining = project.actors.filter((a) => a.instanceId !== selectedActor.instanceId);
    setProject((prev) => ({ ...prev, actors: remaining }));
    setSelectedActorId(remaining[0]?.instanceId || null);
    setSelectedBlockId(remaining[0]?.blocks?.[0]?.id || null);
  };

  // -------------------------------------------------------------------------
  // 1. Free Browser Built-in TTS + Phonetic Lip-Sync
  // -------------------------------------------------------------------------
  const applyPhoneticBrowserTTS = (finalText) => {
    if (!selectedActor || !selectedBlock) return;
    const charMeta = characterMap[selectedActor.characterId];
    let voiceObj = browserVoices.find((v) => v.voiceURI === selectedVoiceURI);
    if (!voiceObj && browserVoices.length > 0) {
      voiceObj = pickBestVoiceForCharacter(browserVoices, charMeta, promptLang, finalText);
    }

    const phonetic = buildPhoneticLipSyncEnvelope(finalText, ttsRate);

    const ttsClip = {
      id: `tts-${Date.now().toString(36)}`,
      mode: 'browser-tts',
      text: finalText,
      voiceURI: voiceObj?.voiceURI || '',
      voiceName: voiceObj?.name || 'Browser Default Voice',
      lang: voiceObj?.lang || (promptLang === 'bn' ? 'bn-BD' : 'en-US'),
      ttsPitch: Number(ttsPitch) || 1.0,
      ttsRate: Number(ttsRate) || 1.0,
      duration: phonetic.duration,
      fps: phonetic.fps,
      lipSyncEnvelope: phonetic.lipSyncEnvelope,
    };

    const effectiveDuration = Math.min(
      MAX_VIDEO_DURATION - selectedBlock.startTime,
      Math.max(1.5, Number((phonetic.duration + 0.3).toFixed(2)))
    );

    updateBlockField(selectedActor.instanceId, selectedBlock.id, {
      dialogue: finalText,
      voiceClip: ttsClip,
      action: selectedBlock.action === 'idle' ? 'talk' : selectedBlock.action,
      duration: effectiveDuration,
    });

    const neededTotal = Math.min(
      MAX_VIDEO_DURATION,
      Math.ceil(selectedBlock.startTime + effectiveDuration)
    );
    if (neededTotal > (project.duration || 12)) {
      setProject((prev) => ({ ...prev, duration: neededTotal }));
    }

    stopAllAudio();
    setCurrentTime(selectedBlock.startTime);
    setIsPlaying(true);
    return phonetic;
  };

  // Real audio file: it plays the same on every device and is part of exported videos
  const applyAiVoice = async (finalText) => {
    let blob;
    if (isCartesiaVoice) {
      blob = await generateCartesiaVoice({
        key: ownCartesia.key,
        text: finalText,
        voice: aiVoiceId,
        rate: ttsRate,
      });
    } else {
      const result = await generateAiVoice({
        text: finalText,
        voice: aiVoiceId,
        rate: ttsRate,
        pitch: ttsPitch,
        ...(ownAzure ? { azureKey: ownAzure.key, azureRegion: ownAzure.region } : {}),
      });
      blob = result.blob;
      if (result.remainingToday !== null) {
        setAiVoice((prev) => ({ ...prev, remainingToday: result.remainingToday }));
      }
    }
    const analyzed = await analyzeAudioBlob(blob);
    const saved = await uploadVoiceClip({
      ...analyzed,
      pitchRate: 1,
      transcript: finalText,
      actorName: selectedActor.name,
    });

    const effectiveDuration = Math.min(
      MAX_VIDEO_DURATION - selectedBlock.startTime,
      Math.max(1.5, Number((analyzed.duration + 0.25).toFixed(2)))
    );
    updateBlockField(selectedActor.instanceId, selectedBlock.id, {
      dialogue: finalText,
      voiceClip: {
        id: saved.id,
        mode: 'ai-voice',
        voiceId: aiVoiceId,
        ttsPitch: Number(ttsPitch) || 1,
        ttsRate: Number(ttsRate) || 1,
        audioUrl: saved.audioUrl,
        duration: analyzed.duration,
        fps: analyzed.fps,
        pitchRate: 1,
        lipSyncEnvelope: analyzed.lipSyncEnvelope,
      },
      action: selectedBlock.action === 'idle' ? 'talk' : selectedBlock.action,
      duration: effectiveDuration,
    });

    const neededTotal = Math.min(
      MAX_VIDEO_DURATION,
      Math.ceil(selectedBlock.startTime + effectiveDuration)
    );
    setProject((prev) => (neededTotal > (prev.duration || 12) ? { ...prev, duration: neededTotal } : prev));
    stopAllAudio();
    setCurrentTime(selectedBlock.startTime);
    setIsPlaying(true);
    return analyzed;
  };

  const handleSaveOwnAzure = async (e) => {
    e.preventDefault();
    const key = azureKeyInput.trim();
    const region = azureRegionInput.trim().toLowerCase().replace(/\s+/g, '');
    setAzureKeyError('');
    setCheckingAzureKey(true);
    try {
      // A real, very short voice proves the key works before it is saved
      await generateAiVoice({ text: 'সালাম', voice: 'bn-BD-NabanitaNeural', azureKey: key, azureRegion: region });
      localStorage.setItem(azureKeyStorage(currentUser?.id), JSON.stringify({ key, region }));
      setOwnAzure({ key, region });
      setAzureKeyInput('');
      chooseVoiceModel('azure');
      setVoiceTab('ai');
      showToast('আপনার Azure key চালু হয়েছে!');
    } catch (err) {
      setAzureKeyError(err.message);
    } finally {
      setCheckingAzureKey(false);
    }
  };

  const handleRemoveOwnAzure = () => {
    localStorage.removeItem(azureKeyStorage(currentUser?.id));
    setOwnAzure(null);
    showToast('Azure key সরানো হয়েছে');
  };

  const handleSaveOwnCartesia = async (e) => {
    e.preventDefault();
    const key = cartesiaKeyInput.trim();
    setCartesiaKeyError('');
    setCheckingCartesiaKey(true);
    try {
      const saved = { key, voices: await fetchCartesiaVoices(key) };
      localStorage.setItem(cartesiaKeyStorage(currentUser?.id), JSON.stringify(saved));
      setOwnCartesia(saved);
      setCartesiaKeyInput('');
      chooseVoiceModel('cartesia');
      setVoiceTab('ai');
      showToast(`Cartesia চালু হয়েছে! ${saved.voices.length}টি ভয়েস পাওয়া গেছে।`);
    } catch (err) {
      setCartesiaKeyError(err.message);
    } finally {
      setCheckingCartesiaKey(false);
    }
  };

  const handleRemoveOwnCartesia = () => {
    localStorage.removeItem(cartesiaKeyStorage(currentUser?.id));
    setOwnCartesia(null);
    showToast('Cartesia key সরানো হয়েছে');
  };

  const handleGenerateAiVoice = async () => {
    if (!selectedActor || !selectedBlock || isProcessingVoice) return;
    if (currentUser?.permissions?.canAiVoice === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    let finalText = (selectedBlock.dialogue || '').trim();
    if (!finalText || voicePrompt.trim()) finalText = handlePromptToDialogue();

    ensureUnlockedAudioCtx();
    setIsProcessingVoice(true);
    try {
      const { duration } = await applyAiVoice(finalText);
      setVoicePrompt('');
      showToast(`ভয়েস তৈরি হয়েছে (${duration} সেকেন্ড)`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsProcessingVoice(false);
    }
  };

  const handlePromptToDialogue = () => {
    if (!selectedActor || !selectedBlock) return '';
    const charMeta = characterMap[selectedActor.characterId];
    const scene = sceneMap[project?.sceneId];
    const generated = generateDialogueFromPrompt({
      prompt: voicePrompt,
      actorName: selectedActor.name,
      characterRole: charMeta?.roleEn || charMeta?.role || '',
      sceneName: scene?.name || 'Scene',
      language: promptLang,
    });
    updateBlockField(selectedActor.instanceId, selectedBlock.id, {
      dialogue: generated,
    });
    return generated;
  };

  const handleApplyBrowserTTSVoice = () => {
    if (!selectedActor || !selectedBlock) return;
    if (currentUser?.permissions?.canAiVoice === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    let finalText = (selectedBlock.dialogue || '').trim();
    if (!finalText || voicePrompt.trim()) {
      finalText = handlePromptToDialogue();
    }
    const phonetic = applyPhoneticBrowserTTS(finalText);
    setVoicePrompt('');
    if (phonetic) {
      showToast(`ভয়েস বসেছে (${phonetic.duration} সেকেন্ড)`);
    }
  };

  // -------------------------------------------------------------------------
  // 2. OpenRouter API Key Connection & Free-First Model Voice Generation
  // -------------------------------------------------------------------------
  const handleConnectOpenRouter = async (keyOverride, silent = false) => {
    const rawKey = typeof keyOverride === 'string' ? keyOverride : openRouterKey;
    const keyToUse = rawKey.trim().replace(/^["']+|["']+$/g, '').replace(/^bearer\s+/i, '').trim();
    setOrErrorMsg('');

    if (!keyToUse) {
      const msg = 'অনুগ্রহ করে আপনার OpenRouter API Key পেস্ট করুন (sk-or-v1-...)';
      setOrErrorMsg(msg);
      if (!silent) showToast(msg, 'error');
      return;
    }

    setOrLoadingModels(true);
    try {
      const data = await fetchOpenRouterModels(keyToUse);
      setOpenRouterKey(keyToUse);
      localStorage.setItem('toongram_openrouter_key', keyToUse);
      setOrModels(data.models || []);
      setOrConnectedInfo({
        freeCount: data.freeCount || 0,
        voiceNativeCount: data.voiceNativeCount || 0,
        totalCount: data.totalCount || 0,
      });
      setOrErrorMsg('');
      if (!silent) {
        // The recommended free voice comes first in the list
        if (data.models?.length > 0) chooseVoiceModel(`or:${data.models[0].id}`);
        setVoiceTab('ai');
        showToast('OpenRouter চালু হয়েছে! এবার "ভয়েস মডেল" তালিকা থেকে মডেল বাছুন।');
      }
    } catch (err) {
      setOrConnectedInfo(null);
      setOrErrorMsg(err.message || 'API Key connect করা যায়নি। আবার চেক করুন।');
      if (!silent) showToast(err.message, 'error');
    } finally {
      setOrLoadingModels(false);
    }
  };

  const handleDisconnectOpenRouter = () => {
    localStorage.removeItem('toongram_openrouter_key');
    setOpenRouterKey('');
    setOrModels([]);
    setOrConnectedInfo(null);
    setOrErrorMsg('');
    showToast('OpenRouter API Key সরানো হয়েছে');
  };

  const selectedOrModelMeta = useMemo(
    () => orModels.find((m) => m.id === selectedOrModelId) || null,
    [orModels, selectedOrModelId]
  );

  // Models that list their voices need one of them; the others have a voice of their own
  const defaultOrVoice = selectedOrModelMeta?.voices?.[0]?.id || 'auto';
  const orVoice = selectedOrVoice === 'auto' ? defaultOrVoice : selectedOrVoice;

  const handleGenerateWithOpenRouter = async () => {
    if (!selectedActor || !selectedBlock) return;
    if (currentUser?.permissions?.canAiVoice === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    if (!openRouterKey.trim()) {
      showToast('আগে OpenRouter API key বসান', 'error');
      return;
    }
    if (!selectedOrModelId) {
      showToast('আগে তালিকা থেকে একটা ভয়েস মডেল বাছুন', 'error');
      return;
    }

    const charMeta = characterMap[selectedActor.characterId];
    const scene = sceneMap[project?.sceneId];
    const effectiveVoice =
      selectedOrVoice === 'custom' ? customOrVoiceId.trim() || defaultOrVoice : orVoice;

    setOrErrorMsg('');
    setIsProcessingVoice(true);
    stopAllAudio();

    try {
      const resp = await generateOpenRouterTTS({
        apiKey: openRouterKey.trim(),
        modelId: selectedOrModelId,
        voiceCapability: selectedOrModelMeta?.voiceCapability || 'speech',
        voice: effectiveVoice,
        text: selectedBlock.dialogue || '',
        prompt: voicePrompt || '',
        actorName: selectedActor.name,
        characterRole: charMeta?.roleEn || charMeta?.role || '',
        sceneName: scene?.name || 'Scene',
        language: promptLang,
      });

      // A) Native OpenRouter Audio Stream/Speech returned! Decode exact 25fps audio lip-sync
      if (resp.mode === 'openrouter-audio' && resp.audioBase64) {
        const resFetch = await fetch(resp.audioBase64);
        const rawBlob = await resFetch.blob();
        const audioBlob = await normalizeAudioBlob(rawBlob, resp.mimeType || '');
        // Keep the audio itself: a blob: link would stop working after a reload
        const playableUrl = resp.audioUrl || resp.audioBase64;

        let analyzed;
        try {
          analyzed = await analyzeAudioBlob(audioBlob);
        } catch (decodeErr) {
          // Browser can't decode for analysis -> read duration via <audio> and use phonetic lip-sync
          const durSec = await new Promise((resolve) => {
            const a = new Audio();
            a.preload = 'metadata';
            a.onloadedmetadata = () =>
              resolve(Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 0);
            a.onerror = () => resolve(0);
            a.src = playableUrl;
            setTimeout(() => resolve(0), 4000);
          });
          const textForSync = resp.dialogue || selectedBlock.dialogue || '';
          const phon = buildPhoneticLipSyncEnvelope(textForSync, 1.0);
          const finalDur = durSec > 0 ? Number(durSec.toFixed(2)) : phon.duration;
          const frames = Math.max(12, Math.ceil(finalDur * 25));
          const env = Array.from(
            { length: frames },
            (_, i) =>
              phon.lipSyncEnvelope[
                Math.min(
                  phon.lipSyncEnvelope.length - 1,
                  Math.floor((i / frames) * phon.lipSyncEnvelope.length)
                )
              ]
          );
          analyzed = { duration: finalDur, fps: 25, lipSyncEnvelope: env };
        }

        const clipObj = {
          id: `or-${Date.now().toString(36)}`,
          mode: 'openrouter-audio',
          modelId: selectedOrModelId,
          audioUrl: playableUrl,
          duration: analyzed.duration,
          fps: analyzed.fps || 25,
          pitchRate: 1.0,
          lipSyncEnvelope: analyzed.lipSyncEnvelope,
        };

        const effectiveDuration = Math.min(
          MAX_VIDEO_DURATION - selectedBlock.startTime,
          Math.max(1.5, Number((analyzed.duration + 0.25).toFixed(2)))
        );

        updateBlockField(selectedActor.instanceId, selectedBlock.id, {
          dialogue: resp.dialogue || selectedBlock.dialogue,
          voiceClip: clipObj,
          action: selectedBlock.action === 'idle' ? 'talk' : selectedBlock.action,
          duration: effectiveDuration,
        });

        const neededTotal = Math.min(
          MAX_VIDEO_DURATION,
          Math.ceil(selectedBlock.startTime + effectiveDuration)
        );
        if (neededTotal > (project.duration || 12)) {
          setProject((prev) => ({ ...prev, duration: neededTotal }));
        }

        setVoicePrompt('');
        setCurrentTime(selectedBlock.startTime);
        setIsPlaying(true);
        showToast('ভয়েস তৈরি হয়েছে, মুখও মিলবে');
      } else {
        // B) Free OpenRouter AI Model generated dialogue -> voice & lip-sync via Browser TTS!
        const aiLine = resp.dialogue || selectedBlock.dialogue || 'Hello!';
        if (aiVoiceOn) await applyAiVoice(aiLine);
        else applyPhoneticBrowserTTS(aiLine);
        setVoicePrompt('');
        showToast('সংলাপ আর ভয়েস তৈরি হয়েছে');
      }
    } catch (err) {
      setOrErrorMsg(err.message);
      showToast(err.message, 'error');
    } finally {
      setIsProcessingVoice(false);
    }
  };

  // -------------------------------------------------------------------------
  // 3. Mic Recording & Audio File Upload Auto Lip-Sync
  // -------------------------------------------------------------------------
  const attachAnalyzedVoiceToSelectedBlock = async (analyzed, pitchRateOverride) => {
    if (!selectedActor || !selectedBlock) return;
    if (currentUser?.permissions?.canAiVoice === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    const charMeta = characterMap[selectedActor.characterId];
    const defaultPitch = pitchRateOverride || charMeta?.voicePreset?.pitchRate || 1.0;

    setIsProcessingVoice(true);
    try {
      const savedVoice = await uploadVoiceClip({
        audioBase64: analyzed.audioBase64,
        mimeType: analyzed.mimeType,
        duration: analyzed.duration,
        lipSyncEnvelope: analyzed.lipSyncEnvelope,
        pitchRate: defaultPitch,
        transcript: selectedBlock.dialogue || '',
        actorName: selectedActor.name,
      });

      const clipObj = {
        id: savedVoice.id,
        mode: 'recorded-audio',
        audioUrl: savedVoice.audioUrl,
        duration: analyzed.duration,
        fps: analyzed.fps || 25,
        pitchRate: defaultPitch,
        lipSyncEnvelope: analyzed.lipSyncEnvelope,
      };

      const effectiveDuration = Math.min(
        MAX_VIDEO_DURATION - selectedBlock.startTime,
        Math.max(
          selectedBlock.duration,
          Number((analyzed.duration / defaultPitch + 0.2).toFixed(2))
        )
      );

      updateBlockField(selectedActor.instanceId, selectedBlock.id, {
        voiceClip: clipObj,
        action: selectedBlock.action === 'idle' ? 'talk' : selectedBlock.action,
        duration: effectiveDuration,
      });

      const neededTotal = Math.min(
        MAX_VIDEO_DURATION,
        Math.ceil(selectedBlock.startTime + effectiveDuration)
      );
      if (neededTotal > (project.duration || 12)) {
        setProject((prev) => ({ ...prev, duration: neededTotal }));
      }

      showToast('ভয়েস বসেছে, মুখও মিলবে');
    } catch (err) {
      showToast('ভয়েস সেভ হয়নি। আবার চেষ্টা করুন।', 'error');
    } finally {
      setIsProcessingVoice(false);
    }
  };

  const handleStartMicRecord = async () => {
    if (!selectedActor || !selectedBlock) {
      showToast('আগে টাইমলাইনে চরিত্রের একটা কাজ বাছুন', 'error');
      return;
    }
    stopAllAudio();
    setIsPlaying(false);
    setCurrentTime(selectedBlock.startTime + 0.05);

    try {
      const rec = await createLiveMicRecorder({
        onLiveFrame: (frame) => setLiveMicFrame(frame),
      });
      micRecorderRef.current = rec;
      setIsRecordingMic(true);
    } catch (err) {
      showToast('মাইক চালু হয়নি। ব্রাউজারে মাইকের অনুমতি দিন, অথবা অডিও ফাইল দিন।', 'error');
    }
  };

  const handleStopMicRecord = async () => {
    if (!micRecorderRef.current) return;
    setIsRecordingMic(false);
    setLiveMicFrame({ viseme: 'closed', level: 0 });
    try {
      const recorder = micRecorderRef.current;
      micRecorderRef.current = null;
      const result = await recorder.stop();
      await attachAnalyzedVoiceToSelectedBlock(result, 1.0);
    } catch (err) {
      showToast('রেকর্ডিং পড়া যায়নি। আবার চেষ্টা করুন।', 'error');
    }
  };

  const handleAudioFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingVoice(true);
    try {
      const analyzed = await analyzeAudioBlob(file);
      await attachAnalyzedVoiceToSelectedBlock(analyzed, 1.0);
    } catch (err) {
      setIsProcessingVoice(false);
      showToast('এই অডিও ফাইল চলবে না। MP3 বা WAV দিন।', 'error');
    }
  };

  const handlePreviewVoiceClip = () => {
    const clip = selectedBlock?.voiceClip;
    if (!clip) return;
    stopAllAudio();
    setCurrentTime(selectedBlock.startTime);
    setIsPlaying(true);
  };

  // -------------------------------------------------------------------------
  // Save / Load Project via REST Web API
  // -------------------------------------------------------------------------
  /** Writes the project to the device if it has changed. Returns true when it is safe there. */
  const keepProject = async ({ always = false } = {}) => {
    const now = projectRef.current;
    const before = storedRef.current;
    if (!now || (now === before && !always)) return true;
    storedRef.current = now;
    try {
      const saved = await updateProject(now.id, now);
      localStorage.setItem(lastProjectKey(currentUser?.id), now.id);
      setSavedProjects((list) => [summarizeProject(saved), ...list.filter((p) => p.id !== saved.id)]);
      if (projectRef.current === now) setSaveState('saved');
      return true;
    } catch (err) {
      if (storedRef.current === now) storedRef.current = before;
      setSaveState('failed');
      showToast('সেভ হয়নি। ডিভাইসে জায়গা আছে কি না দেখুন।', 'error');
      return false;
    }
  };
  keepProjectRef.current = keepProject;

  /** Before another story is opened. */
  const leaveProject = async () =>
    (await keepProject()) || window.confirm('এই গল্পের শেষ বদলগুলো সেভ হয়নি। তবু অন্য গল্প খুলবেন?');

  const handleSaveProject = async () => {
    if (await keepProject({ always: true })) showToast('এই ডিভাইসে সেভ হয়েছে');
  };

  const openSavedMenu = () => {
    setMoreOpen(false);
    setProjectsMenuOpen((o) => !o);
    getDeviceStorageStats().then((s) => setDeviceStorageMB(s.usedMB || 0));
  };

  const openVoiceKeys = () => {
    if (!selectedActorId && project?.actors?.length > 0) {
      setSelectedActorId(project.actors[0].instanceId);
      setSelectedBlockId(project.actors[0].blocks?.[0]?.id || null);
    }
    setInspectorTab('character');
    setInspectorPart('voice');
    if (!phone) setMobilePanel('character');
    setVoiceTab('ai');
    setOrKeyModalOpen(true);
  };

  /** The timeline's buttons on a phone lead straight to the right place in the other panels. */
  const openFromTimeline = (what, actorId) => {
    if (what === 'scenes' || what === 'new-scene' || what === 'characters') {
      if (what !== 'characters') setSceneIntent({ add: what === 'new-scene', after: null });
      openList(what === 'characters' ? what : 'scenes', 'timeline');
      return;
    }
    if (what === 'scene') {
      setInspectorTab('scene');
      setMobilePanel('scene');
      return;
    }
    const actor = project.actors.find((a) => a.instanceId === actorId);
    if (!actor) return;
    if (what === 'new-block') {
      if (actor.locked) {
        showToast('এই ট্র্যাক লক করা', 'error');
        return;
      }
      stopAllAudio();
      setIsPlaying(false);
      const at = currentTimeRef.current;
      handleAddBlockToActor(actorId, at);
      // The stage shows the moment the new block starts
      setCurrentTime(Math.min(MAX_VIDEO_DURATION - 1, freeSpot(actor.blocks || [], at).start));
    } else if (actorId !== selectedActorId) {
      setSelectedActorId(actorId);
      setSelectedBlockId(actor.blocks?.[0]?.id || null);
    }
    setInspectorTab('character');
    setInspectorPart({ action: 'action', actor: 'look' }[what] || 'voice');
    setMobilePanel('character');
  };

  // -------------------------------------------------------------------------
  // The phone's story: every step takes the newest project, also when two follow at once
  // -------------------------------------------------------------------------
  const showLine = (proj, key) => {
    const { actorId, id } = parseKey(key);
    const block = proj.actors.find((a) => a.instanceId === actorId)?.blocks.find((b) => b.id === id);
    if (!block) return null;
    setSelectedActorId(actorId);
    setSelectedBlockId(id);
    setInspectorTab('character');
    setCurrentTime(Math.min(block.startTime + 0.05, (Number(proj.duration) || 12) - 0.05));
    return block;
  };

  const applyStory = (next, key = null) => {
    if (!next) return false;
    stopAllAudio();
    setIsPlaying(false);
    history.mark();
    projectRef.current = next;
    setProject(next);
    if (key) showLine(next, key);
    return true;
  };

  const findStoryLine = (key) => storyEdit.storyOf(projectRef.current).flatMap((s) => s.lines).find((l) => l.key === key);

  const playStoryLine = (key) => {
    const block = showLine(projectRef.current, key);
    if (!block) return;
    ensureUnlockedAudioCtx();
    stopAllAudio();
    setCurrentTime(block.startTime);
    playUntilRef.current = block.startTime + block.duration;
    setIsPlaying(true);
  };

  /** Makes the voice of one line, one after the other. Without `asked` it is only a helpful extra. */
  const speakStoryLine = (key, { asked = false } = {}) => {
    const source = storyVoiceSources[0];
    if (!source) {
      if (asked && currentUser?.permissions?.canAiVoice === false) showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।', 'error');
      else if (asked) setOrKeyModalOpen(true);
      return;
    }
    const wanted = findStoryLine(key);
    if (!wanted?.block.dialogue?.trim() || (!asked && wanted.block.voiceClip)) return;
    ensureUnlockedAudioCtx();
    const storyId = projectRef.current.id;
    setVoicingKeys((keys) => new Set(keys).add(key));
    voiceQueueRef.current = voiceQueueRef.current.then(async () => {
      const line = projectRef.current?.id === storyId && findStoryLine(key);
      const text = line && line.block.dialogue.trim();
      if (text && (asked || !line.block.voiceClip)) {
        const said = { name: line.actor.name, characterId: line.actor.characterId, text };
        const everyone = projectRef.current.actors.filter((a) => a.blocks?.some((b) => b.dialogue)).map((a) => ({ name: a.name, characterId: a.characterId, text: '' }));
        const { clips, error } = await speakLines({ lines: [said], everyone, known: knownVoices(projectRef.current), source, characters: catalog.characters });
        const clip = clips.get(lineKey(said.name, text));
        const now = projectRef.current?.id === storyId && findStoryLine(key);
        // The words may have changed in the meantime
        if (clip && now && now.block.dialogue.trim() === text) {
          const next = storyEdit.changeLine(projectRef.current, key, { voiceClip: clip });
          if (next) {
            if (asked) history.mark();
            else history.ignoreNext();
            projectRef.current = next;
            setProject(next);
            if (asked) playStoryLine(key);
          }
        }
        if (error) showToast(error.message, 'error');
      }
      setVoicingKeys((keys) => {
        const left = new Set(keys);
        left.delete(key);
        return left;
      });
    }).catch(() => setVoicingKeys(new Set()));
  };

  const addStoryLine = (line) => {
    const actor = projectRef.current.actors.find((a) => a.instanceId === line.actorId);
    if (actor?.locked) {
      showToast(`${actor.name} লক করা। টাইমলাইনে নামে চেপে লক খুলুন।`, 'error');
      return false;
    }
    const made = storyEdit.addLine(projectRef.current, { ...line, ...(storyTarget || {}) });
    if (!made) {
      showToast('ভিডিও সর্বোচ্চ ২০ মিনিট, আর জায়গা নেই', 'error');
      return false;
    }
    let next = made.project;
    if (MOVABLE_ACTIONS.has(line.action)) next = storyEdit.sendTo(next, made.key, walkGoal(next, made.key)) || next;
    applyStory(next, made.key);
    setLastLine(made.key);
    if (storyTarget?.afterKey) setStoryTarget({ afterKey: made.key });
    if (line.voiceClip || !line.text) playStoryLine(made.key);
    else speakStoryLine(made.key);
    return true;
  };

  /** Where someone walks to when nothing was chosen: across the stage. */
  const walkGoal = (proj, key) => {
    const { actorId, id } = parseKey(key);
    const block = proj.actors.find((a) => a.instanceId === actorId).blocks.find((b) => b.id === id);
    return block.fromX > 480 ? Math.max(110, block.fromX - 320) : Math.min(850, block.fromX + 320);
  };

  const addStoryScene = (sceneId) => {
    const made = storyEdit.addScene(projectRef.current, sceneId, sceneIntent.after);
    if (!made) {
      showToast('ভিডিও সর্বোচ্চ ২০ মিনিট, আর দৃশ্য যোগ করা যাবে না', 'error');
      return;
    }
    applyStory(made.project);
    setSelectedSceneClipId(made.id);
    setCurrentTime(made.project.sceneClips.find((c) => c.id === made.id).startTime + 0.02);
    setStoryTarget(made.project.sceneClips.at(-1).id === made.id ? null : { sceneId: made.id });
    if (!backFromList()) setMobilePanel('story');
    showToast('নতুন দৃশ্য এসেছে। এবার কে কী বলবে লিখুন');
  };

  const showStoryScene = (scene) => {
    stopAllAudio();
    setIsPlaying(false);
    setSelectedSceneClipId(scene.id);
    setCurrentTime(scene.startTime + 0.02);
  };

  const recordForStory = async (what) => {
    if (micRecorderRef.current) return;
    if (currentUser?.permissions?.canAiVoice === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভয়েস ফিচার সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    stopAllAudio();
    setIsPlaying(false);
    try {
      micRecorderRef.current = await createLiveMicRecorder({ onLiveFrame: setLiveMicFrame });
      if (what.actorId) setSelectedActorId(what.actorId);
      setRecordFor(what);
      setIsRecordingMic(true);
    } catch {
      showToast('মাইক চালু হয়নি। ব্রাউজারে মাইকের অনুমতি দিন।', 'error');
    }
  };

  const endStoryRecording = async (keep) => {
    const recorder = micRecorderRef.current;
    const what = recordFor;
    micRecorderRef.current = null;
    setRecordFor(null);
    setIsRecordingMic(false);
    setLiveMicFrame({ viseme: 'closed', level: 0 });
    if (!recorder) return;
    if (!keep) {
      recorder.cancel();
      return;
    }
    try {
      const heard = await recorder.stop();
      if (heard.duration < 0.3) throw new Error('short');
      const saved = await uploadVoiceClip({ ...heard, blob: undefined, pitchRate: 1, transcript: '', actorName: '' });
      const voiceClip = {
        id: saved.id, mode: 'recorded-audio', audioUrl: saved.audioUrl, duration: heard.duration,
        fps: heard.fps || 25, pitchRate: 1, lipSyncEnvelope: heard.lipSyncEnvelope,
      };
      if (what.compose) addStoryLine({ actorId: what.actorId, action: 'talk', voiceClip });
      else if (applyStory(storyEdit.changeLine(projectRef.current, what.key, { voiceClip }), what.key)) playStoryLine(what.key);
    } catch {
      showToast('রেকর্ডিং পাওয়া যায়নি। আবার বলুন, একটু জোরে।', 'error');
    }
  };

  const storyDoes = {
    open: (key) => {
      setStoryKey(key);
      setStoryTarget(null);
      if (!key) return;
      stopAllAudio();
      setIsPlaying(false);
      showLine(projectRef.current, key);
    },
    speaker: (actor) => {
      setSelectedActorId(actor.instanceId);
      setSelectedBlockId(null);
    },
    add: addStoryLine,
    aim: (target) => {
      setStoryTarget(target);
      if (target) setStoryFocus(Date.now());
    },
    addAfter: (key) => {
      setStoryKey(null);
      setStoryTarget({ afterKey: key });
      setStoryFocus(Date.now());
    },
    rewrite: (key, dialogue) => {
      const line = findStoryLine(key);
      if (!line) return;
      // A made voice says the old words; a recorded one is the user's own business
      const old = line.block.voiceClip && line.block.voiceClip.mode !== 'recorded-audio';
      const next = storyEdit.changeLine(projectRef.current, key, { dialogue, ...(old ? { voiceClip: null } : {}) });
      if (!next) return;
      projectRef.current = next;
      setProject(next);
    },
    speakIfSilent: (key) => speakStoryLine(key),
    speak: (key) => speakStoryLine(key, { asked: true }),
    playLine: playStoryLine,
    record: recordForStory,
    recordDone: () => endStoryRecording(true),
    recordCancel: () => endStoryRecording(false),
    act: (key, action) => {
      const line = findStoryLine(key);
      if (!line || line.block.action === action) return;
      let next = storyEdit.changeLine(projectRef.current, key, { action });
      const [walked, walks] = [MOVABLE_ACTIONS.has(line.block.action), MOVABLE_ACTIONS.has(action)];
      if (next && walks !== walked) next = storyEdit.sendTo(next, key, walks ? walkGoal(next, key) : line.block.fromX) || next;
      if (applyStory(next, key)) playStoryLine(key);
    },
    send: (key, x) => {
      if (applyStory(storyEdit.sendTo(projectRef.current, key, x), key)) playStoryLine(key);
    },
    give: (key, actorId) => {
      const made = storyEdit.giveLine(projectRef.current, key, actorId);
      if (!made) {
        showToast('ওই সময়ে সে আরেকটা কথা বলছে', 'error');
        return;
      }
      applyStory(made.project, made.key);
      setStoryKey(made.key);
      speakStoryLine(made.key);
    },
    move: (key, dir) => applyStory(storyEdit.moveLine(projectRef.current, key, dir), key),
    more: (key) => {
      showLine(projectRef.current, key);
      setInspectorPart('action');
      setMobilePanel('character');
    },
    remove: (key) => {
      if (!applyStory(storyEdit.removeLine(projectRef.current, key))) return;
      setStoryKey(null);
      showToast('মুছে ফেলা হয়েছে। ফেরাতে উপরের ↶ চাপুন');
    },
    showScene: showStoryScene,
    changeScene: (scene) => {
      showStoryScene(scene);
      setSceneIntent({ add: false, after: null });
      openList('scenes');
    },
    newScene: (after) => {
      setSceneIntent({ add: true, after: after?.id || null });
      openList('scenes');
    },
    dressScene: (scene) => {
      showStoryScene(scene);
      setInspectorTab('scene');
      setMobilePanel('scene');
    },
    setTime: (scene, timeOfDay) => {
      const p = projectRef.current;
      const scenes = getScenes(p);
      applyStory({ ...p, ...(scenes[0].id === scene.id ? { timeOfDay } : {}), sceneClips: scenes.map((c) => ({ ...c, timeOfDay: c.id === scene.id ? timeOfDay : c.timeOfDay || p.timeOfDay || 'day' })) });
    },
    dropScene: (scene) => {
      if (!applyStory(storyEdit.removeScene(projectRef.current, scene.id))) return;
      setStoryTarget(null);
      setCurrentTime(0);
      showToast('দৃশ্যটা মুছে ফেলা হয়েছে। ফেরাতে উপরের ↶ চাপুন');
    },
    setPresent: (scene, actor, here) => {
      if (applyStory(storyEdit.setInScene(projectRef.current, actor.instanceId, scene.id, here))) showStoryScene(scene);
      else showToast(`${actor.name} এই দৃশ্যে কিছু বলে বা করে, তাই বাদ দেওয়া যাবে না`, 'error');
    },
    newCharacter: () => openList('characters'),
    cutTail: () => applyStory(storyEdit.fitToStory(projectRef.current)) && showToast('শেষের খালি অংশ কেটে দেওয়া হয়েছে'),
  };

  // The list is long: it is drawn again when the story changes, not with every picture that plays
  const storyDoesRef = useRef(storyDoes);
  storyDoesRef.current = storyDoes;
  const steadyDoes = useMemo(() => Object.fromEntries(Object.keys(storyDoesRef.current).map((k) => [k, (...args) => storyDoesRef.current[k](...args)])), []);

  const openStory = (focus = false) => {
    setMobilePanel('story');
    if (focus) {
      setStoryKey(null);
      setStoryFocus(Date.now());
    }
  };

  const togglePreview = () => {
    if (mobilePanel === 'preview') setMobilePanel(panelBeforePreviewRef.current);
    else {
      panelBeforePreviewRef.current = mobilePanel;
      setMobilePanel('preview');
    }
  };

  const storyActions = useMemo(() => catalog.actions.map((a) => a.id).filter((id) => id !== 'hide' && id !== 'idle'), [catalog.actions]);

  // What the + button of the phone offers
  const addItems = [
    { icon: '💬', name: 'সংলাপ', about: 'কে কী বলবে', go: () => (project.actors?.length ? openStory(true) : openList('characters')) },
    { icon: '🧑‍🌾', name: 'চরিত্র', about: '২০০ জন থেকে', go: () => openList('characters') },
    { icon: '🏞️', name: 'দৃশ্য', about: 'গ্রাম, শহর, নদী', go: () => (setSceneIntent({ add: true, after: null }), openList('scenes')) },
    { icon: '🪑', name: 'জিনিস', about: 'গরু, চেয়ার, গাছ', go: () => openList('props') },
    { icon: '🖼️', name: 'নিজের চরিত্র', about: 'ছবি থেকে বানান', go: () => ((listFromRef.current = 'story'), openCharacterImporterGuarded()) },
    { icon: '🪄', name: 'গল্প থেকে কার্টুন', about: 'লেখা পেস্ট করুন', go: () => openAiStory() },
    { icon: '🎬', name: 'রেডি গল্প', about: 'খুলে বদলে নিন', go: () => openList('templates', null) },
    { icon: '📄', name: 'নতুন গল্প', about: 'খালি থেকে শুরু', go: () => openNewStory() },
  ];

  // The buttons on the stage for what was tapped there
  const pickedOnStage =
    phone && stagePick && !isPlaying && !isExporting && !isRecordingMic
      ? (stagePick.kind === 'actor' ? project?.actors : project?.props)?.find((x) => x.instanceId === stagePick.id)
      : null;
  const resizePicked = (step) => {
    const [min, max, field, usual] = stagePick.kind === 'actor' ? [0.65, 1.35, 'actors', 1] : [0.4, 2.5, 'props', 1];
    setProject((p) => ({
      ...p,
      [field]: p[field].map((x) => (x.instanceId === stagePick.id ? { ...x, scale: Number(Math.min(max, Math.max(min, (x.scale || usual) + step)).toFixed(2)) } : x)),
    }));
  };
  const flipPicked = () => {
    const field = stagePick.kind === 'actor' ? 'actors' : 'props';
    history.mark();
    setProject((p) => ({ ...p, [field]: p[field].map((x) => (x.instanceId === stagePick.id ? { ...x, flipX: !x.flipX } : x)) }));
  };
  const deletePicked = () => {
    if (stagePick.kind === 'actor') {
      if (pickedOnStage?.locked) {
        showToast('এই ট্র্যাক লক করা', 'error');
        return;
      }
      history.mark();
      setProject((p) => ({ ...p, actors: p.actors.filter((x) => x.instanceId !== stagePick.id) }));
      setSelectedActorId(null);
      setSelectedBlockId(null);
      setStoryKey(null);
    } else {
      history.mark();
      setProject((p) => ({ ...p, props: p.props.filter((x) => x.instanceId !== stagePick.id) }));
      setSelectedPropId(null);
    }
    setStagePick(null);
    showToast('মুছে ফেলা হয়েছে। ফেরাতে উপরের ↶ চাপুন');
  };

  const closeGuide = () => {
    localStorage.setItem(GUIDE_SEEN, '1');
    setGuideOpen(false);
  };
  const guideTo = (go) => () => {
    closeGuide();
    go();
  };
  const ownStory = !project?.isReadyStory;
  const guideSteps = [
    {
      title: 'দৃশ্য বাছুন',
      text: 'গ্রাম, শহর, স্কুল... পছন্দের দৃশ্যে চাপুন।',
      done: ownStory && Boolean(project?.sceneClips?.length),
      open: guideTo(() => {
        setSceneIntent({ add: false, after: null });
        openList('scenes');
      }),
    },
    {
      title: 'চরিত্র আনুন',
      text: phone ? 'যাকে চান তার ছবিতে চাপুন, তারপর আঙুল দিয়ে টেনে জায়গায় বসান।' : '"মঞ্চে আনুন" চাপুন, তারপর টেনে জায়গায় বসান।',
      done: ownStory && Boolean(project?.actors?.length),
      open: guideTo(() => openList('characters')),
    },
    {
      title: 'সংলাপ ও ভয়েস দিন',
      text: phone ? 'কে বলবে বাছুন, তারপর লিখুন বা মাইকে বলুন। একটার পর একটা নিজে বসবে।' : 'কী বলবে লিখে "ভয়েস তৈরি করুন" চাপুন, অথবা নিজের গলা রেকর্ড করুন।',
      done: ownStory && Boolean(project?.actors?.some((a) => a.blocks?.some((b) => b.voiceClip))),
      open: guideTo(() => {
        const actor = selectedActor || project?.actors?.[0];
        if (!actor) {
          openList('characters');
          showToast('আগে একটা চরিত্র আনুন');
          return;
        }
        if (phone) {
          openStory(true);
          return;
        }
        if (!selectedActor) {
          setSelectedActorId(actor.instanceId);
          setSelectedBlockId(actor.blocks?.[0]?.id || null);
        }
        setInspectorTab('character');
        setMobilePanel('character');
        setTimeout(() => document.querySelector('.voice-card')?.scrollIntoView({ block: 'start' }), 80);
      }),
    },
    {
      title: 'ভিডিও বানান',
      text: 'চালিয়ে দেখে নিন, তারপর উপরের "ভিডিও বানান" চাপুন। ভিডিও ডাউনলোড হবে।',
      done: false,
      open: guideTo(() => {
        setMobilePanel('preview');
        showToast('চালিয়ে দেখুন। ঠিক থাকলে উপরের "ভিডিও বানান" চাপুন।');
      }),
    },
  ];

  const openNewStory = () => {
    if (isExporting) return;
    stopAllAudio();
    setIsPlaying(false);
    setProjectsMenuOpen(false);
    setNewStoryOpen(true);
  };

  const openAiStory = () => {
    if (isExporting) return;
    stopAllAudio();
    setIsPlaying(false);
    setNewStoryOpen(false);
    setAiStoryOpen(true);
  };

  // Voices for every line of the open story that has none: { ready, total } while they are made
  const [voicingAll, setVoicingAll] = useState(null);
  const voicingRef = useRef(null);
  const missingVoices = useMemo(() => silentLines(project), [project]);

  const handleVoiceAll = async () => {
    if (voicingRef.current || isExporting) return;
    const source = storyVoiceSources[0];
    if (!source) {
      openVoiceKeys();
      return;
    }
    ensureUnlockedAudioCtx();
    const id = project.id;
    const lines = linesOf(project);
    const abort = new AbortController();
    voicingRef.current = abort;
    setVoicingAll({ ready: 0, total: lines.length });
    const { clips, error } = await speakLines({
      lines, source, known: knownVoices(project), characters: catalog.characters, signal: abort.signal,
      onProgress: (ready, total) => setVoicingAll({ ready, total }),
    });
    voicingRef.current = null;
    setVoicingAll(null);
    // Another story may have been opened in the meantime
    if (projectRef.current?.id !== id) return;
    if (clips.size > 0) {
      stopAllAudio();
      setIsPlaying(false);
      history.mark();
      setProject((prev) => (prev?.id === id ? addVoices(prev, clips) : prev));
    }
    if (error) showToast(`${lines.length.toLocaleString('bn-BD')}টির মধ্যে ${clips.size.toLocaleString('bn-BD')}টিতে কণ্ঠ বসেছে। ${error.message}`, 'error');
    else if (clips.size > 0) showToast(`${clips.size.toLocaleString('bn-BD')}টি সংলাপে কণ্ঠ বসেছে। চালিয়ে শুনুন!`);
  };

  /** Opens what the AI made of a story. Returns false when the user stays with the old one. */
  const handleCreateAiStory = async ({ project: made, scenes, people, cut, voiceError }) => {
    if (!(await leaveProject())) return false;
    openProject({ ...made, ...savedFrame(), id: newProjectId(), createdAt: new Date().toISOString() });
    storedRef.current = null; // kept from the start, like every new story
    setMobilePanel('preview');
    setAiStoryOpen(false);
    if (voiceError) showToast(voiceError, 'error');
    else if (cut) showToast('গল্পের শেষ অংশটা আসেনি। দৈর্ঘ্য কমিয়ে বা অন্য মডেল দিয়ে আবার বানাতে পারেন।', 'error');
    else showToast(`${scenes.toLocaleString('bn-BD')}টি দৃশ্য আর ${people.toLocaleString('bn-BD')}টি চরিত্র বসেছে। চালিয়ে দেখুন!`);
    return true;
  };

  /** Opens an empty story. Returns false when the user stays with the old one. */
  const handleCreateStory = async ({ title, sceneId, duration, autoLength }) => {
    if (!(await leaveProject())) return false;
    openProject({
      id: newProjectId(),
      createdAt: new Date().toISOString(),
      isTemplate: false,
      title,
      description: '',
      sceneId,
      timeOfDay: 'day',
      duration,
      ...(autoLength ? { autoLength } : {}),
      showSubtitles: true,
      ...savedFrame(),
      sceneSettings: { ...DEFAULT_SCENE_SETTINGS },
      sceneClips: [{ id: 'sc-1', sceneId, startTime: 0, duration }],
      props: [],
      actors: [],
    });
    storedRef.current = null; // a new story is kept from the start
    openList('characters');
    setNewStoryOpen(false);
    showToast('নতুন গল্প তৈরি। এবার একটা চরিত্র বেছে নিন');
    return true;
  };

  const handleOpenSavedProject = async (projId) => {
    try {
      if (isExporting || !(await leaveProject())) return;
      const full = await fetchProjectById(projId);
      openProject(full);
      localStorage.setItem(lastProjectKey(currentUser?.id), projId);
      setProjectsMenuOpen(false);
      showToast(`খোলা হয়েছে: ${full.title}`);
    } catch (err) {
      showToast('গল্পটা খোলা যায়নি', 'error');
    }
  };

  const handleDeleteSavedProject = async (e, { id, title }) => {
    e.stopPropagation();
    if (isExporting || !window.confirm(`"${title}" গল্পটা মুছে ফেলবেন? আর ফেরত আনা যাবে না।`)) return;
    const isOpen = projectRef.current?.id === id;
    // Or the open story would be written again
    if (isOpen) storedRef.current = projectRef.current;
    try {
      await deleteProject(id);
      setSavedProjects((prev) => prev.filter((p) => p.id !== id));
      if (isOpen) {
        localStorage.removeItem(lastProjectKey(currentUser?.id));
        openProject(copyOfTemplate(catalog.templates[0]));
      }
      showToast('গল্পটা মুছে ফেলা হয়েছে');
    } catch {
      showToast('মোছা যায়নি। আবার চেষ্টা করুন।', 'error');
    }
  };

  // -------------------------------------------------------------------------
  // Video Export (.webm / .mp4 Canvas + Mixed AI Audio Tracks up to 20 Minutes)
  // -------------------------------------------------------------------------
  const browserVoiceLines = useMemo(() => (project?.actors || []).flatMap((a) => a.blocks || []).filter((b) => b.voiceClip?.mode === 'browser-tts').length, [project]);
  const emptyEnd = useMemo(() => (project ? storyEdit.emptyTail(project) : 0), [project]);
  const videoProblems = [
    !(project?.actors || []).some((a) => (a.blocks || []).some(storyEdit.isLine)) && { text: 'গল্পে এখনো কেউ কিছু বলে না বা করে না।' },
    emptyEnd >= 4 && {
      text: `শেষে ${Math.round(emptyEnd).toLocaleString('bn-BD')} সেকেন্ড কিছু হয় না, শুধু দৃশ্য দেখা যাবে।`,
      label: 'খালি অংশ কেটে দিন',
      fix: () => applyStory(storyEdit.fitToStory(projectRef.current)),
    },
    missingVoices > 0 && {
      text: `${missingVoices.toLocaleString('bn-BD')}টি সংলাপে কণ্ঠ নেই, ভিডিওতে শুধু লেখা দেখা যাবে।`,
      label: 'সব কণ্ঠ বানান',
      fix: () => (setBeforeVideo(false), handleVoiceAll()),
    },
    browserVoiceLines > 0 && {
      text: `${browserVoiceLines.toLocaleString('bn-BD')}টি সংলাপে ব্রাউজারের ফ্রি ভয়েস। এটা শুধু এখানে শোনা যায়, ভিডিওতে যায় না। মাইকে নিজে বলুন, অথবা ভয়েসের key বসান।`,
      label: 'ভয়েসের key বসান',
      fix: () => (setBeforeVideo(false), openVoiceKeys()),
    },
  ].filter(Boolean);

  const handleExportVideo = () => {
    if (!project || isExporting) return;
    if (phone && videoProblems.length > 0) setBeforeVideo(true);
    else makeVideo();
  };

  const makeVideo = async () => {
    const canvas = canvasRef.current;
    setBeforeVideo(false);
    if (!canvas || !project || isExporting) return;
    if (currentUser?.permissions?.canExport === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ভিডিও এক্সপোর্ট সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      showToast('এই ব্রাউজারে সরাসরি ভিডিও রেকর্ডিং সাপোর্টেড নয় — Chrome বা Edge ব্যবহার করুন।', 'error');
      return;
    }

    stopAllAudio();
    setIsPlaying(false);
    setIsExporting(true);
    currentTimeRef.current = 0;
    setCurrentTime(0);

    try {
      const isMobileDevice =
        window.innerWidth <= 900 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const canvasStream = canvas.captureStream(isMobileDevice ? 25 : 30);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      const dest = audioCtx.createMediaStreamDestination();
      // Silent keepalive oscillator ensures MediaRecorder audio track stays clocked from 0.0s
      const keepAliveGain = audioCtx.createGain();
      keepAliveGain.gain.value = 0.00001;
      const keepAliveOsc = audioCtx.createOscillator();
      keepAliveOsc.connect(keepAliveGain);
      keepAliveGain.connect(dest);
      keepAliveOsc.start();
      if (project.soundEffects !== false) await prepareSounds(soundClips, project?.props);
      exportSoundscapeRef.current = createSoundscape(audioCtx, dest);

      // The picture follows this clock, so voice and mouth stay together for the whole video
      const clockRun = { audioCtx, dest, start: 0, planned: new Set() };
      await Promise.all(getVoiceBlocks(project).filter(({ blk }) => blk.startTime < 30).map(({ src }) => loadVoice(src)));

      const combinedTracks = [
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ];
      const combinedStream = new MediaStream(combinedTracks);

      // Pick hardware-accelerated mobile-friendly codec first on phones, high-quality VP9 on desktop, MP4 fallback on Safari
      const candidates = isMobileDevice
        ? [
            // Facebook, WhatsApp and the gallery know MP4 best
            ...(localStorage.getItem(NO_MP4) ? [] : ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2']),
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
          ]
        : [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4',
          ];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      // HD frames need more data per second than the browser's default; a long video must still fit in memory
      const long = (Number(project.duration) || 12) > 5 * 60;
      const quality = { videoBitsPerSecond: (isMobileDevice ? 5_000_000 : 9_000_000) * (long ? 0.55 : 1) };
      const recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType, ...quality })
        : new MediaRecorder(combinedStream, quality);
      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      let broken = false;
      recorder.onerror = () => {
        broken = true;
      };
      recorder.onstop = () => {
        try {
          exportSoundscapeRef.current?.stop();
          keepAliveOsc.stop();
        } catch {}
        exportSoundscapeRef.current = null;
        exportClockRef.current = null;
        audioCtx.close().catch(() => {});
        const finalMime = recorder.mimeType || mimeType || 'video/webm';
        const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: finalMime });
        setIsExporting(false);
        exportRecorderRef.current = null;
        // Some graphics chips promise H.264 and leave the picture out: then there is little more than the sound (16 KB/s)
        const seconds = Math.max(1, currentTimeRef.current);
        const noPicture = ext === 'mp4' && !localStorage.getItem(NO_MP4) && blob.size / seconds < 30_000;
        if (broken || noPicture || blob.size < 2000) {
          stopAllAudio();
          setIsPlaying(false);
          // This phone promises MP4 but cannot make it: from now on the other kind
          if (ext === 'mp4') localStorage.setItem(NO_MP4, '1');
          showToast(ext === 'mp4' ? 'ভিডিও মাঝপথে থেমে গেছে। আবার "ভিডিও বানান" চাপুন, এবার হবে।' : 'ভিডিও তৈরি হয়নি। আবার চেষ্টা করুন।', 'error');
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeName =
          (project.title || 'toongram-story')
            .replace(/[^\u0980-\u09FFa-zA-Z0-9\s\-]/g, '')
            .trim()
            .replace(/\s+/g, '-')
            .toLowerCase() || 'toongram-story';
        a.download = `${safeName}.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        if (isMobileDevice) setVideoReady({ blob, name: a.download, title: project.title });
        else showToast(`✅ ভিডিও তৈরি হয়ে ডাউনলোড হয়েছে (.${ext})`);
      };

      exportRecorderRef.current = recorder;
      clockRun.start = audioCtx.currentTime;
      exportClockRef.current = clockRun;
      scheduleExportVoices(0, project);
      recorder.start(1000);
      setIsPlaying(true);
    } catch (err) {
      exportClockRef.current = null;
      setIsExporting(false);
      showToast('ভিডিও তৈরি হয়নি: ' + err.message, 'error');
    }
  };

  const sceneCategories = useMemo(() => {
    const cats = new Set(['All']);
    catalog.scenes.forEach((s) => {
      if (s.category) cats.add(s.category);
    });
    return Array.from(cats);
  }, [catalog.scenes]);

  const filteredScenes = useMemo(() => {
    return catalog.scenes.filter(
      (s) => (sceneCategory === 'All' || s.category === sceneCategory) && matches(sceneSearch, s.name, s.nameEn, s.description, s.id)
    );
  }, [catalog.scenes, sceneCategory, sceneSearch]);

  const handleCharacterImported = (createdChar) => {
    setCustomCharacters((prev) => [createdChar, ...prev]);
    setLeftTab('characters');
    setGenderFilter('all');
    if (project) {
      handleAddCharacterToScene(createdChar);
    } else {
      showToast(`চরিত্র যোগ হয়েছে: ${createdChar.name}`);
    }
  };

  const handleDeleteCustomCharacter = async (e, charObj) => {
    e.stopPropagation();
    if (!window.confirm(`"${charObj.name}" চরিত্রটা মুছে ফেলবেন? আর ফেরত আনা যাবে না।`)) return;
    try {
      await deleteCustomCharacter(charObj.id);
      setCustomCharacters((prev) => prev.filter((c) => c.id !== charObj.id));
      showToast(`চরিত্র মুছে ফেলা হয়েছে: ${charObj.name}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExportCustomCharacterJson = async (e, charObj) => {
    e.stopPropagation();
    try {
      let imageDataUrl = charObj.imageUrl;
      if (imageDataUrl && !imageDataUrl.startsWith('data:')) {
        const resp = await fetch(imageDataUrl);
        const blob = await resp.blob();
        imageDataUrl = await new Promise((resolve) => {
          const r = new FileReader();
          r.onloadend = () => resolve(r.result);
          r.readAsDataURL(blob);
        });
      }
      const payload = {
        name: charObj.name,
        role: charObj.role,
        gender: charObj.gender,
        importType: charObj.importType,
        outfitStyle: charObj.outfitStyle,
        mouthOverlay: charObj.mouthOverlay,
        spriteHeight: charObj.spriteHeight,
        headScale: charObj.headScale,
        defaultScale: charObj.defaultScale,
        defaultColors: charObj.defaultColors,
        imageDataUrl,
        talkImageDataUrl: charObj.talkImageUrl || null,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${charObj.name.replace(/\s+/g, '-').toLowerCase()}.toongram-char.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('চরিত্রের ফাইল তৈরি হয়নি', 'error');
    }
  };

  const handleLogout = async () => {
    stopAllAudio();
    setIsPlaying(false);
    if (!(await leaveProject())) return;
    await logoutUserSession();
    setCurrentUser(null);
    setProject(null);
  };

  const filteredCharacters = useMemo(() => {
    const list = genderFilter === 'custom' ? customCharacters : allCharacters;
    return list.filter(
      (c) =>
        (['all', 'custom', c.gender, c.group].includes(genderFilter)) &&
        matches(charSearch, c.name, c.role, c.nameEn, c.roleEn)
    );
  }, [allCharacters, customCharacters, genderFilter, charSearch]);

  const activeSceneMeta =
    sceneMap[activeSceneClip?.sceneId] || sceneMap[project?.sceneId] || catalog.scenes[0];

  // ---------------- Multi-Scene Timeline Helpers ----------------
  const handleSelectSceneCard = (sceneId) => {
    if (phone && sceneIntent.add) {
      addStoryScene(sceneId);
      return;
    }
    backFromList();
    history.mark();
    setProject((prev) => {
      const clips = getNormalizedSceneClips(prev);
      const target =
        clips.find((c) => c.id === selectedSceneClipId) ||
        getActiveSceneClipAtTime(prev, currentTimeRef.current);
      const next = clips.map((c) => (c.id === target?.id ? { ...c, sceneId } : c));
      return { ...prev, sceneId: next[0]?.sceneId || sceneId, sceneClips: next };
    });
  };

  // Dropped on a scene, a new one takes the rest of it; added at the end, the video gets longer
  const handleAddOrDropSceneOnTimeline = (sceneId, dropTimeSec = null) => {
    const total = Math.min(MAX_VIDEO_DURATION, Number(project.duration) || 12);
    let next = null;
    if (dropTimeSec !== null && dropTimeSec < total - 0.5) {
      const under = getScenes(project).find((c) => dropTimeSec < c.startTime + c.duration);
      const cut = splitAt(project, [`s:${under.id}`], dropTimeSec);
      const base = cut?.project || project;
      const id = cut ? cut.keys[0].slice(2) : under.id;
      next = {
        project: {
          ...base,
          sceneClips: getScenes(base).map((c) => (c.id === id ? { id, sceneId, startTime: c.startTime, duration: c.duration } : c)),
        },
        keys: [`s:${id}`],
      };
    } else {
      const duration = Math.min(5, MAX_VIDEO_DURATION - total);
      if (duration >= 1) {
        next = pasteClips(project, { scenes: [{ sceneId, startTime: 0, duration }], blocks: [] }, total);
      }
    }
    if (!next) {
      showToast('ভিডিও সর্বোচ্চ ২০ মিনিট, আর দৃশ্য যোগ করা যাবে না', 'error');
      return;
    }
    const clip = next.project.sceneClips.find((c) => `s:${c.id}` === next.keys[0]);
    history.mark();
    setProject({ ...next.project, sceneId: next.project.sceneClips[0].sceneId });
    setSelectedSceneClipId(clip.id);
    setCurrentTime(clip.startTime);
    backFromList();
    showToast('দৃশ্য টাইমলাইনে যোগ হয়েছে');
  };

  const handleTimelineEdit = (next) => {
    history.mark();
    // Pulled longer by hand: from now on the length does not follow the story
    const pulled = next?.autoLength && next.duration > project.duration && storyEdit.emptyTail(next) > 1.5;
    // A scene cut in two: its things stay in both halves
    const more = next && getScenes(next).length > getScenes(project).length && next.props?.some((p) => p.inScene);
    const tied = !next ? next : more ? { ...next, props: next.props.map((p) => ({ ...p, inScene: undefined })) } : storyEdit.tieProps(next);
    setProject(pulled ? { ...tied, autoLength: false } : tied);
  };

  const handleUndoRedo = (step) => {
    stopAllAudio();
    setIsPlaying(false);
    step();
  };

  const handleTogglePlay = () => {
    ensureUnlockedAudioCtx();
    playUntilRef.current = null;
    if (isPlaying) {
      stopAllAudio();
    } else if (currentTimeRef.current >= (Number(project.duration) || 12) - 0.05) {
      setCurrentTime(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleToggleTrack = (actorId, field) => {
    if (field === 'muted') stopAllAudio();
    history.mark();
    setProject((prev) => ({
      ...prev,
      actors: prev.actors.map((a) => (a.instanceId === actorId ? { ...a, [field]: !a[field] } : a)),
    }));
  };

  const handleDropAsset = (asset, dropSec = null) => {
    if (!asset?.id) return;
    if (asset.type === 'scene') {
      if (dropSec === null) handleSelectSceneCard(asset.id);
      else handleAddOrDropSceneOnTimeline(asset.id, dropSec);
    } else if (asset.type === 'character' && characterMap[asset.id]) {
      handleAddCharacterToScene(characterMap[asset.id], dropSec || 0);
    } else if (asset.type === 'prop' && propsMap[asset.id]) {
      handleAddPropToScene(propsMap[asset.id]);
    }
  };

  // Pointer-based Drag (works with Mouse + Touch, unlike HTML5 drag)
  const findDropTarget = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const tl = el.closest('.timeline-panel');
    if (tl) {
      const col = tl.querySelector('.timeline-tracks-col');
      if (!col) return null;
      const r = col.getBoundingClientRect();
      const total = Number(col.dataset.seconds) || 12;
      const ratio = Math.min(1, Math.max(0, (x - r.left) / Math.max(1, r.width)));
      return { kind: 'timeline', sec: Number((ratio * total).toFixed(2)) };
    }
    if (el.closest('.canvas-frame-wrap')) return { kind: 'stage' };
    return null;
  };

  const startAssetDrag = (type, id, label) => (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('button')) return;
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const sx = e.clientX;
    const sy = e.clientY;
    const pid = e.pointerId;
    let started = false;
    let timer = null;

    const begin = (x, y) => {
      started = true;
      document.body.classList.add('asset-dragging');
      if (navigator.vibrate) navigator.vibrate(20);
      setAssetDrag({ type, id, label, x, y, target: findDropTarget(x, y) });
    };
    const blockTouchScroll = (ev) => {
      if (started) ev.preventDefault();
    };
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('touchmove', blockTouchScroll);
      document.body.classList.remove('asset-dragging');
      setAssetDrag(null);
    };
    const onMove = (ev) => {
      if (ev.pointerId !== pid) return;
      const dist = Math.hypot(ev.clientX - sx, ev.clientY - sy);
      if (!started) {
        if (isTouch) {
          if (dist > 10) cleanup(); // user is scrolling
          return;
        }
        if (dist < 6) return;
        begin(ev.clientX, ev.clientY);
      }
      ev.preventDefault();
      const target = findDropTarget(ev.clientX, ev.clientY);
      setAssetDrag((p) => (p ? { ...p, x: ev.clientX, y: ev.clientY, target } : p));
    };
    const onUp = (ev) => {
      if (ev.pointerId !== pid) return;
      if (started) {
        justDraggedRef.current = true;
        setTimeout(() => (justDraggedRef.current = false), 50);
        const target = findDropTarget(ev.clientX, ev.clientY);
        if (target?.kind === 'timeline') handleDropAsset({ type, id }, target.sec);
        else if (target?.kind === 'stage') handleDropAsset({ type, id }, null);
      }
      cleanup();
    };
    const onCancel = (ev) => {
      if (ev.pointerId === pid) cleanup();
    };

    if (isTouch) timer = setTimeout(() => begin(sx, sy), 280);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('touchmove', blockTouchScroll, { passive: false });
  };

  const videoFrame = frameOf(project);
  const handleFrameChange = (choice) => {
    saveFrame(choice);
    history.mark();
    setProject((p) => ({ ...p, ...choice }));
  };

  const handleStageDrop = (e) => {
    e.preventDefault();
    const raw =
      e.dataTransfer.getData('application/x-toongram-asset') ||
      e.dataTransfer.getData('text/plain');
    try {
      handleDropAsset(JSON.parse(raw), null);
    } catch {}
  };

  const openCharacterImporterGuarded = () => {
    if (currentUser?.permissions?.canImportChar === false) {
      showToast('অ্যাডমিন আপনার অ্যাকাউন্টে ক্যারেক্টার ইমপোর্ট সীমাবদ্ধ করেছেন।', 'error');
      return;
    }
    setCharImportOpen(true);
  };

  const handleEnablePushNotifications = async () => {
    try {
      await requestAndRegisterFcmToken();
      setPushSubscribed(true);
      showToast('🔔 নোটিফিকেশন চালু হয়েছে');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleNotifMenu = () => {
    const next = !notifMenuOpen;
    setNotifMenuOpen(next);
    if (next && unreadNotifCount > 0) {
      setUnreadNotifCount(0);
      markNotificationsRead();
    }
  };

  if (authChecking) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <h2>ToonGram 2D Studio</h2>
        <p>একটু অপেক্ষা করুন...</p>
      </div>
    );
  }

  if (accessDeniedInfo) {
    return (
      <div className="auth-gate-screen">
        <div className="auth-card">
          <h2 style={{ marginBottom: 10 }}>
            {accessDeniedInfo.blocked ? '🚫 অ্যাকাউন্ট বন্ধ আছে' : '🛠️ সাইটের কাজ চলছে'}
          </h2>
          <p className="auth-subtitle">{accessDeniedInfo.error}</p>
          <button
            type="button"
            className="btn-primary"
            onClick={async () => {
              await logoutUserSession();
              setAccessDeniedInfo(null);
            }}
          >
            লগইন পাতায় ফিরুন
          </button>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLoginSuccess={(usr) => {
          setAccessDeniedInfo(null);
          setCurrentUser(usr);
          // Auto-open Admin Panel immediately when tusharmehmed1@gmail.com logs in!
          if (usr?.isAdmin && !phone) {
            setAdminModalOpen(true);
          }
        }}
      />
    );
  }

  if (loading || !project) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <h2>স্বাগতম, {currentUser.name}!</h2>
        <p>আপনার স্টুডিও খুলছে...</p>
      </div>
    );
  }

  return (
    <div
      className={`studio-shell mobile-mode-${mobilePanel} ${
        mobileStageCompact ? 'stage-compact' : ''
      }`}
    >
      {/* Top Studio Header */}
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-logo">2D</div>
          <div className="brand-text-wrap">
            <h1>ToonGram Studio</h1>
            <span className="api-pill">
              {catalog.scenes.length} দৃশ্য • {allCharacters.length} চরিত্র
            </span>
          </div>
        </div>

        <div className="project-title-box">
          <input
            type="text"
            className="project-title-input"
            value={project?.title || ''}
            onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))}
            placeholder="গল্পের নাম"
            aria-label="গল্পের নাম"
          />
        </div>

        <div className="header-controls">
          <div className="segmented-ctrl hdr-extra" title="দৃশ্যের সময়">
            <button
              className={effectiveTimeOfDay === 'day' ? 'active' : ''}
              onClick={() => handleSetTimeOfDay('day')}
            >
              <Sun size={14} /> দিন
            </button>
            <button
              className={effectiveTimeOfDay === 'sunset' ? 'active' : ''}
              onClick={() => handleSetTimeOfDay('sunset')}
            >
              <Sunset size={14} /> বিকেল
            </button>
            <button
              className={effectiveTimeOfDay === 'night' ? 'active' : ''}
              onClick={() => handleSetTimeOfDay('night')}
            >
              <Moon size={14} /> রাত
            </button>
          </div>

          <button
            className={`btn-secondary or-header-btn hdr-extra ${orConnectedInfo || ownAzure || ownCartesia ? 'connected' : ''}`}
            onClick={openVoiceKeys}
            title="ভালো ভয়েসের জন্য নিজের API key বসান"
          >
            <KeyRound size={14} />
            <span>ভয়েস API</span>
          </button>

          <button
            className={`btn-ghost subtitle-btn hdr-extra ${project?.showSubtitles !== false ? 'active-toggle' : ''}`}
            onClick={() =>
              setProject((p) => ({ ...p, showSubtitles: p.showSubtitles === false }))
            }
            title="ভিডিওতে সংলাপের লেখা"
            aria-label="ভিডিওতে সংলাপের লেখা"
            aria-pressed={project?.showSubtitles !== false}
          >
            <Subtitles size={15} />
          </button>

          <button type="button" className="btn-primary btn-new-story" onClick={openNewStory} disabled={isExporting} title="খালি একটা গল্প শুরু করুন">
            <FilePlus2 size={15} /> নতুন গল্প
          </button>

          <button className="btn-secondary hdr-extra" onClick={openSavedMenu}>
            <FolderOpen size={15} /> আমার গল্প ({savedProjects.length})
          </button>

          <button type="button" className="btn-secondary btn-step" aria-label="আগের অবস্থায় ফিরুন" disabled={!history.canUndo || isExporting} onClick={() => handleUndoRedo(history.undo)}>
            <Undo2 size={18} />
          </button>
          <button type="button" className="btn-secondary btn-step" aria-label="আবার করুন" disabled={!history.canRedo || isExporting} onClick={() => handleUndoRedo(history.redo)}>
            <Redo2 size={18} />
          </button>

          <button
            className={`btn-secondary btn-save-hdr ${saveState === 'failed' ? 'is-failed' : ''}`}
            onClick={handleSaveProject}
            title="বদলগুলো নিজে নিজেই এই ডিভাইসে সেভ হয়"
            aria-label="সেভ"
          >
            {saveState === 'saved' ? <CheckCircle2 size={15} className="saved-tick" /> : <Save size={15} />}
            <span className={saveState === 'failed' ? 'save-failed' : 'btn-word'}>{saveState === 'failed' ? 'সেভ হয়নি' : 'সেভ'}</span>
          </button>

          <button
            className="btn-primary btn-export-hdr"
            onClick={handleExportVideo}
            disabled={isExporting}
          >
            <Download size={15} /> {isExporting ? 'তৈরি হচ্ছে...' : 'ভিডিও বানান'}
          </button>

          {/* Super Admin Panel Button (Visible only to tusharmehmed1@gmail.com / Admins) */}
          {currentUser.isAdmin && (
            <button
              type="button"
              className="btn-admin-hdr hdr-extra"
              onClick={() => setAdminModalOpen(true)}
              title="অ্যাডমিন প্যানেল"
              aria-label="অ্যাডমিন প্যানেল"
            >
              <ShieldCheck size={15} /> <span>অ্যাডমিন</span>
            </button>
          )}

          {/* Firebase & Live Notification Bell */}
          <button
            type="button"
            className="notif-bell-btn hdr-extra"
            onClick={handleToggleNotifMenu}
            title="নোটিফিকেশন"
            aria-label="নোটিফিকেশন"
          >
            <Bell size={16} />
            {unreadNotifCount > 0 && (
              <span className="notif-unread-badge">{unreadNotifCount}</span>
            )}
          </button>

          <div className="user-profile-chip hdr-extra" title={currentUser.email}>
            {currentUser.picture ? (
              <img
                src={currentUser.picture}
                alt={currentUser.name}
                className="user-avatar-img"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="user-avatar-fallback">
                {(currentUser.name || 'U').slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="user-first-name">
              {(currentUser.name || 'User').split(' ')[0]}
            </span>
            <button
              type="button"
              className="user-logout-btn"
              title="লগআউট"
              aria-label="লগআউট"
              onClick={handleLogout}
            >
              <LogOut size={13} />
            </button>
          </div>

          <button type="button" className="btn-secondary btn-more" aria-expanded={moreOpen} aria-label="আরও" onClick={() => setMoreOpen((o) => !o)}>
            <MoreHorizontal size={16} /> <span className="btn-word">আরও</span>
            {unreadNotifCount > 0 && <i className="more-dot" />}
          </button>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="studio-main">
        {/* LEFT PANEL */}
        <aside className="left-sidebar">
          <div className="sidebar-nav">
            <button
              className={leftTab === 'templates' ? 'active' : ''}
              onClick={() => setLeftTab('templates')}
            >
              <Sparkles size={16} />
              <span>রেডি গল্প</span>
            </button>
            <button
              className={leftTab === 'scenes' ? 'active' : ''}
              onClick={() => setLeftTab('scenes')}
            >
              <ImageIcon size={16} />
              <span>দৃশ্য ({catalog.scenes.length})</span>
            </button>
            <button
              className={leftTab === 'characters' ? 'active' : ''}
              onClick={() => setLeftTab('characters')}
            >
              <Users size={16} />
              <span>চরিত্র ({allCharacters.length})</span>
            </button>
            <button
              className={leftTab === 'props' ? 'active' : ''}
              onClick={() => setLeftTab('props')}
            >
              <Package size={16} />
              <span>জিনিস</span>
            </button>
          </div>

          <div className="sidebar-content">
            {leftTab === 'templates' && (
              <div className="asset-list">
                <div className="panel-section-head">
                  <h4>🎬 রেডি গল্প</h4>
                  <p>AI ভয়েসসহ ২ মিনিটের ৪টা আর ১ মিনিটের ৩টা গল্প। চালিয়ে দেখুন, নিজের মতো বদলাতেও পারবেন।</p>
                </div>
                <button type="button" className="btn-primary new-story-wide" onClick={openNewStory} disabled={isExporting}>
                  <FilePlus2 size={15} /> নতুন গল্প বানান
                </button>
                <button type="button" className="btn-ai-story" onClick={openAiStory} disabled={isExporting}>
                  <Wand2 size={17} />
                  <span><strong>গল্প থেকে কার্টুন</strong><small>গল্প পেস্ট করলেই সাজানো হয়ে যাবে</small></span>
                </button>
                {catalog.templates.map((tpl) => {
                  const sceneCount = Array.isArray(tpl.sceneClips) ? tpl.sceneClips.length : 1;
                  return (
                    <div
                      key={tpl.id}
                      className={`template-card ${tpl.isReadyStory ? 'ready-story-card' : ''}`}
                    >
                      <div className="template-thumb-wrap">
                        <ScenePreviewCanvas
                          scene={sceneMap[tpl.sceneId]}
                          timeOfDay={tpl.timeOfDay}
                          sceneSettings={tpl.sceneClips?.[0]?.sceneSettings || tpl.sceneSettings}
                          width={224}
                          height={110}
                        />
                        {tpl.storyBadge && (
                          <span className="ready-story-badge">{tpl.storyBadge}</span>
                        )}
                      </div>
                      <div className="template-card-body">
                        <h5>{tpl.title}</h5>
                        <p>{tpl.description}</p>
                        <div className="template-meta">
                          <span>{sceneCount} দৃশ্য • {tpl.actors?.length || 0} চরিত্র</span>
                          <span>{formatTimeMMSS(tpl.duration)}</span>
                        </div>
                        {tpl.isReadyStory ? (
                          <div className="ready-story-actions">
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => handleLoadTemplate(tpl, { autoPlay: true })}
                            >
                              <Play size={13} /> দেখুন
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => handleLoadTemplate(tpl, { openTimeline: true })}
                              title="টাইমলাইনে খুলে বদলান"
                            >
                              <Clock size={13} /> বদলান
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary btn-full btn-sm"
                            onClick={() => handleLoadTemplate(tpl)}
                          >
                            ব্যবহার করুন
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {leftTab === 'scenes' && (
              <div className="asset-list">
                <div className="panel-section-head">
                  {phone && (
                    <div className="scene-intent" role="radiogroup" aria-label="দৃশ্যে চাপলে কী হবে">
                      <button type="button" role="radio" aria-checked={sceneIntent.add} className={sceneIntent.add ? 'on' : ''} onClick={() => setSceneIntent({ add: true, after: null })}>
                        <Plus size={16} /> নতুন দৃশ্য যোগ
                      </button>
                      <button type="button" role="radio" aria-checked={!sceneIntent.add} className={sceneIntent.add ? '' : 'on'} onClick={() => setSceneIntent({ add: false, after: null })}>
                        <RefreshCw size={15} /> এখনকারটা বদলান
                      </button>
                    </div>
                  )}
                  <div className="row-between desk-only">
                    <h4>{catalog.scenes.length}টি দৃশ্য</h4>
                    <button
                      className="btn-secondary btn-xs"
                      onClick={() => {
                        setInspectorTab('scene');
                        setMobilePanel('scene');
                      }}
                    >
                      <Sliders size={11} /> দৃশ্য সাজান
                    </button>
                  </div>
                  <input
                    type="search"
                    className="list-search"
                    placeholder="দৃশ্যের নাম লিখে খুঁজুন"
                    aria-label="দৃশ্য খুঁজুন"
                    value={sceneSearch}
                    onChange={(e) => setSceneSearch(e.target.value)}
                  />
                  <div className="filter-pills wrap-pills">
                    {sceneCategories.map((cat) => (
                      <button
                        key={cat}
                        className={sceneCategory === cat ? 'active' : ''}
                        onClick={() => setSceneCategory(cat)}
                      >
                        {CATEGORY_NAMES[cat] || cat}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="drag-hint desk-only">🎬 ছবিতে চাপলে এখনকার দৃশ্য বদলাবে। “টাইমলাইনে” চাপলে নতুন দৃশ্য যোগ হবে।</p>
                {filteredScenes.map((sc) => (
                  <div
                    key={sc.id}
                    className={`scene-card ${activeSceneMeta?.id === sc.id ? 'selected' : ''}`}
                    onPointerDown={startAssetDrag('scene', sc.id, sc.name)}
                    onClick={() => {
                      if (!justDraggedRef.current) handleSelectSceneCard(sc.id);
                    }}
                  >
                    <ScenePreviewCanvas
                      scene={sc}
                      timeOfDay={project?.timeOfDay || 'day'}
                      width={224}
                      height={114}
                    />
                    <div className="scene-card-info">
                      <div>
                        <strong>{sc.name}</strong>
                      </div>
                      <span className="cat-tag">{CATEGORY_NAMES[sc.category] || sc.category}</span>
                    </div>
                    <div className="scene-card-actions desk-only">
                      <button
                        type="button"
                        className="btn-secondary btn-xs btn-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddOrDropSceneOnTimeline(sc.id, null);
                        }}
                      >
                        <Plus size={12} /> টাইমলাইনে
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'characters' && (
              <div className="asset-list">
                <div className="panel-section-head">
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <h4>চরিত্র</h4>
                    <button
                      type="button"
                      className="btn-primary btn-xs"
                      onClick={openCharacterImporterGuarded}
                    >
                      <UserPlus size={12} /> নিজের চরিত্র
                    </button>
                  </div>
                  <input
                    type="search"
                    className="list-search"
                    placeholder="নাম বা পেশা লিখে খুঁজুন"
                    aria-label="চরিত্র খুঁজুন"
                    value={charSearch}
                    onChange={(e) => setCharSearch(e.target.value)}
                  />
                  <div className="filter-pills wrap-pills">
                    {[
                      { id: 'all', label: `সব (${allCharacters.length})` },
                      { id: 'custom', label: `নিজের (${customCharacters.length})` },
                      { id: 'male', label: 'পুরুষ' },
                      { id: 'female', label: 'নারী' },
                      { id: 'kids', label: 'শিশু' },
                      { id: 'elder', label: 'প্রবীণ' },
                      { id: 'village', label: 'গ্রাম' },
                      { id: 'city', label: 'শহর' },
                      { id: 'work', label: 'পেশা' },
                      { id: 'festive', label: 'বিয়ে ও উৎসব' },
                      { id: 'fantasy', label: 'রূপকথা ও ভূত' },
                    ].map((g) => (
                      <button
                        key={g.id}
                        className={genderFilter === g.id ? 'active' : ''}
                        onClick={() => setGenderFilter(g.id)}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                {genderFilter === 'custom' && customCharacters.length === 0 && (
                  <div className="empty-custom-chars">
                    <p>এখনো নিজের কোনো চরিত্র যোগ করেননি।</p>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={openCharacterImporterGuarded}
                    >
                      <UserPlus size={14} /> ছবি থেকে চরিত্র বানান
                    </button>
                  </div>
                )}

                {charSearch && filteredCharacters.length === 0 && <p className="list-empty">এই নামে কোনো চরিত্র নেই।</p>}

                {phone && !charSearch && genderFilter === 'all' && !project.actors?.some(storyEdit.isVoiceOnly) && (
                  <button
                    type="button"
                    className="narrator-card"
                    onClick={() => handleAddCharacterToScene({ ...characterMap[NARRATOR_CARD.id], ...NARRATOR_CARD })}
                  >
                    <span aria-hidden="true">🎙️</span>
                    <span><b>কথক</b><small>গল্প বলবে, শুধু গলা শোনা যাবে</small></span>
                    <Plus size={20} />
                  </button>
                )}
                <div className="char-grid">
                  {filteredCharacters.map((ch) => (
                    <div
                      key={ch.id}
                      className={`char-card ${ch.isCustom ? 'is-custom' : ''}`}
                      onPointerDown={startAssetDrag('character', ch.id, ch.name)}
                      onClick={(e) => {
                        // On a phone the whole card is the button
                        if (phone && !justDraggedRef.current && !e.target.closest('button')) handleAddCharacterToScene(ch);
                      }}
                    >
                      {ch.isCustom && (
                        <div className="custom-char-card-top">
                          <span className="custom-badge">নিজের</span>
                          <div className="custom-card-actions">
                            <button
                              type="button"
                              className="icon-tiny-btn"
                              title="চরিত্রের ফাইল নামান"
                              aria-label="চরিত্রের ফাইল নামান"
                              onClick={(e) => handleExportCustomCharacterJson(e, ch)}
                            >
                              <Download size={11} />
                            </button>
                            <button
                              type="button"
                              className="icon-tiny-btn danger"
                              title="চরিত্র মুছুন"
                              aria-label="চরিত্র মুছুন"
                              onClick={(e) => handleDeleteCustomCharacter(e, ch)}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      )}
                      <CharacterAvatarCanvas character={ch} />
                      <div className="char-card-meta">
                        <strong>{ch.name}</strong>
                        <small>{ch.role}</small>
                        <button
                          className="btn-secondary btn-xs btn-full"
                          onClick={() => handleAddCharacterToScene(ch)}
                        >
                          <Plus size={12} /> মঞ্চে আনুন
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {leftTab === 'props' && (
              <div className="asset-list">
                <div className="panel-section-head">
                  <h4>মঞ্চের জিনিস</h4>
                  <p>চাপলে মঞ্চে আসবে, টেনে জায়গায় বসান।</p>
                </div>
                {selectedProp && (
                  <div className="prop-timing prop-selected">
                    <strong>{propsMap[selectedProp.propId]?.name}</strong>
                    <label className="field-label" htmlFor="prop-size">
                      সাইজ: {(selectedProp.scale || 1).toFixed(2)}x
                    </label>
                    <div className="prop-timing-row">
                      <input
                        id="prop-size"
                        type="range"
                        min={0.4}
                        max={2.5}
                        step={0.05}
                        value={selectedProp.scale || 1}
                        onChange={(e) => updateSelectedProp({ scale: Number(e.target.value) })}
                      />
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        disabled={HAS_LETTERS.has(selectedProp.propId)}
                        onClick={() => updateSelectedProp({ flipX: !selectedProp.flipX })}
                      >
                        উল্টে দিন
                      </button>
                    </div>
                    <label className="field-label">কখন দেখা যাবে (সেকেন্ড)</label>
                    <div className="prop-timing-row">
                      <input
                        type="number"
                        className="studio-input"
                        min={0}
                        step={0.1}
                        aria-label="শুরু"
                        value={selectedProp.startTime ?? 0}
                        onChange={(e) =>
                          updateSelectedProp({ inScene: undefined, startTime: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                      <span>থেকে</span>
                      <input
                        type="number"
                        className="studio-input"
                        min={0}
                        step={0.1}
                        aria-label="শেষ"
                        value={selectedProp.endTime ?? project?.duration ?? 12}
                        onChange={(e) =>
                          updateSelectedProp({ inScene: undefined, endTime: Math.max(0.1, Number(e.target.value) || 0.1) })
                        }
                      />
                    </div>
                    <div className="prop-timing-row">
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => {
                          const clip = getActiveSceneClipAtTime(project, currentTimeRef.current);
                          updateSelectedProp({
                            inScene: clip.id,
                            startTime: clip.startTime,
                            endTime: Number((clip.startTime + clip.duration).toFixed(2)),
                          });
                        }}
                      >
                        শুধু এই দৃশ্যে
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => updateSelectedProp({ inScene: undefined, startTime: undefined, endTime: undefined })}
                      >
                        পুরো ভিডিওতে
                      </button>
                    </div>
                    {ITEMS[selectedProp.propId]?.animal && (
                      <AnimalMoves prop={selectedProp} now={() => currentTimeRef.current} onChange={updateSelectedProp} />
                    )}
                  </div>
                )}
                {selectedPropId && (
                  <button
                    className="btn-danger btn-sm btn-full"
                    style={{ marginTop: 12 }}
                    onClick={() => {
                      setProject((p) => ({
                        ...p,
                        props: p.props.filter((x) => x.instanceId !== selectedPropId),
                      }));
                      setSelectedPropId(null);
                    }}
                  >
                    <Trash2 size={14} /> বাছাই করা জিনিস মুছুন
                  </button>
                )}
                <PropsPanel
                  props={catalog.props}
                  onDragStart={startAssetDrag}
                  onAdd={(pr) => {
                    if (!justDraggedRef.current) handleAddPropToScene(pr);
                  }}
                />
              </div>
            )}
            {siteAd && <StudioAd key={siteAd.slot} client={siteAd.client} slot={siteAd.slot} />}
          </div>
        </aside>

        {/* CENTER STAGE */}
        <main className="stage-workspace">
          <div className="stage-fit" style={{ '--ar': videoFrame.w / videoFrame.h }}>
          <div
            className={`canvas-frame-wrap ${videoFrame.id === '16:9' ? '' : 'narrow'}`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={handleStageDrop}
          >
            {isExporting && (
              <div className="live-mic-banner export-progress-banner">
                <span className="rec-dot" />
                <span>
                  🎬 ভিডিও তৈরি হচ্ছে:{' '}
                  <strong>
                    <PlayheadPercent duration={project?.duration || 60} />
                  </strong>{' '}
                  (<PlayheadText format={formatTimeMMSS} duration={project?.duration || 60} />)
                  {' '}শেষ না হওয়া পর্যন্ত এই ট্যাব খোলা রাখুন
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-xs"
                  onClick={() => {
                    stopAllAudio();
                    if (exportRecorderRef.current?.state !== 'inactive') {
                      exportRecorderRef.current?.stop();
                    }
                    setIsPlaying(false);
                  }}
                >
                  এখানেই শেষ করুন
                </button>
              </div>
            )}
            {isRecordingMic && (
              <div className="live-mic-banner">
                <span className="rec-dot" />
                <span>
                  রেকর্ড হচ্ছে, এখন কথা বলুন
                </span>
                <div className="live-level-bar">
                  <div
                    className="live-level-fill"
                    style={{ width: `${Math.round(liveMicFrame.level * 100)}%` }}
                  />
                </div>
              </div>
            )}
            <canvas
              ref={canvasRef}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              className="stage-canvas"
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
            />
          </div>
            {pickedOnStage && (
              <StageTools
                narrow={videoFrame.w <= videoFrame.h}
                name={pickedOnStage.name || propsMap[pickedOnStage.propId]?.name || 'জিনিস'}
                onSmaller={() => resizePicked(-0.07)}
                onBigger={() => resizePicked(0.07)}
                onFlip={stagePick.kind === 'prop' && HAS_LETTERS.has(pickedOnStage.propId) ? null : flipPicked}
                onDelete={deletePicked}
                onClose={() => setStagePick(null)}
              />
            )}
          </div>

          <div className="stage-transport-bar">
            <div className="transport-left">
              <button
                className="icon-btn from-start-btn"
                title="শুরু থেকে"
                aria-label="শুরু থেকে"
                onClick={() => {
                  stopAllAudio();
                  currentTimeRef.current = 0;
                  setCurrentTime(0);
                }}
              >
                <RotateCcw size={17} />
              </button>
              <button
                className="play-main-btn"
                onClick={handleTogglePlay}
              >
                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                <span className="play-btn-txt">{isPlaying ? 'থামান' : 'চালান'}</span>
              </button>
              <span className="time-readout">
                <PlayheadText format={formatTimeMMSS} duration={project?.duration || 12} />
              </span>
            </div>

            <PlayheadScrubber
              duration={project?.duration || 12}
              onSeek={(t) => {
                stopAllAudio();
                setIsPlaying(false);
                setCurrentTime(t);
              }}
            />

            <div className="transport-right">
              <button type="button" className="frame-btn" title="ভিডিওর মাপ বদলান" aria-label={`ভিডিওর মাপ ${videoFrame.id}, বদলান`} disabled={isExporting} onClick={() => setFrameOpen(true)}>
                <Proportions size={15} /> {videoFrame.id}
              </button>
              <label className="loop-check hdr-extra">
                <input
                  type="checkbox"
                  checked={loopPlayback}
                  onChange={(e) => setLoopPlayback(e.target.checked)}
                />
                <span>বারবার</span>
              </label>
              <label className="loop-check hdr-extra" title="গাড়ি, পাখি, ভূতুড়ে শব্দ। ভিডিওতেও থাকবে">
                <input
                  type="checkbox"
                  checked={project?.soundEffects !== false}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setProject((p) => ({ ...p, soundEffects: on }));
                  }}
                />
                <span>শব্দ</span>
              </label>
              <button
                type="button"
                className="icon-btn stage-big-btn"
                aria-label={mobilePanel === 'preview' ? 'সম্পাদনায় ফিরুন' : 'বড় পর্দায় দেখুন'}
                onClick={togglePreview}
              >
                {mobilePanel === 'preview' ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
              {mobilePanel === 'timeline' && (
                <button
                  type="button"
                  className="icon-btn mobile-stage-size-btn"
                  title={mobileStageCompact ? 'পর্দা বড় করুন' : 'পর্দা ছোট করুন'}
                  aria-label={mobileStageCompact ? 'পর্দা বড় করুন' : 'পর্দা ছোট করুন'}
                  onClick={() => setMobileStageCompact((c) => !c)}
                >
                  {mobileStageCompact ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                </button>
              )}
            </div>
          </div>

          {(voicingAll || (missingVoices > 0 && !(phone && (voicingKeys.size > 0 || storyVoiceSources.length === 0)))) && currentUser?.permissions?.canAiVoice !== false && (
            <div className="voice-all-bar">
              {voicingAll ? (
                <>
                  <span className="spinner spinner-sm" />
                  <span role="status">কণ্ঠ তৈরি হচ্ছে: {voicingAll.ready.toLocaleString('bn-BD')} / {voicingAll.total.toLocaleString('bn-BD')}</span>
                  <button type="button" className="btn-secondary" onClick={() => voicingRef.current?.abort()}>থামান</button>
                </>
              ) : (
                <>
                  <Mic size={16} />
                  <span>{missingVoices.toLocaleString('bn-BD')}টি সংলাপে কণ্ঠ নেই</span>
                  <button type="button" className="btn-primary" onClick={handleVoiceAll} disabled={isExporting}>
                    {storyVoiceSources.length > 0 ? 'সব কণ্ঠ বানান' : 'কণ্ঠের key বসান'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* 1-Click Ready Stories Quick Bar (Visible on Mobile & Desktop!) */}
          {(catalog.templates || []).some((t) => t.isReadyStory) && (
            <div className="ready-stories-quickbar">
              <span className="rs-quick-label">🎬 রেডি গল্প:</span>
              {catalog.templates
                .filter((t) => t.isReadyStory)
                .map((st) => {
                  const isActiveStory = project?.title === st.title;
                  const shortIcon =
                    st.storyCategory?.startsWith('ভূতের গল্প')
                      ? '👻'
                      : st.storyCategory === 'শহরের গল্প'
                      ? '🏙️'
                      : '🌾';
                  return (
                    <button
                      key={st.id}
                      type="button"
                      className={`rs-quick-pill ${isActiveStory ? 'active' : ''}`}
                      onClick={() => handleLoadTemplate(st)}
                      title={`${st.title} খুলুন`}
                    >
                      <span>{shortIcon}</span>
                      <span>{st.storyCategory || st.title}</span>
                      <small>{formatTimeMMSS(st.duration).replace(/\.0$/, '')}</small>
                    </button>
                  );
                })}
            </div>
          )}
        </main>

        {/* RIGHT INSPECTOR: Dual Mode (Character & Voice  |  Scene Customizer) */}
        <aside className="right-inspector">
          <div className="inspector-top-tabs">
            <button
              className={inspectorTab === 'character' ? 'active' : ''}
              onClick={() => {
                setInspectorTab('character');
                setMobilePanel('character');
              }}
            >
              <Users size={14} /> চরিত্র ও ভয়েস
            </button>
            <button
              className={inspectorTab === 'scene' ? 'active' : ''}
              onClick={() => {
                setInspectorTab('scene');
                setMobilePanel('scene');
              }}
            >
              <Sliders size={14} /> দৃশ্য সাজান
            </button>
          </div>

          {inspectorTab === 'scene' ? (
            /* ================= SCENE CUSTOMIZER PANEL ================= */
            <div className="inspector-scroll">
              {phone && (
                <section className="inspector-card sc-first">
                  <button
                    type="button"
                    className="btn-primary btn-full"
                    onClick={() => {
                      setSceneIntent({ add: false, after: null });
                      openList('scenes', null);
                    }}
                  >
                    <ImageIcon size={17} /> অন্য দৃশ্য বসান
                  </button>
                  <div className="ps-chips">
                    {[['day', '☀️ দিন'], ['sunset', '🌇 বিকেল'], ['night', '🌙 রাত']].map(([id, label]) => (
                      <button key={id} type="button" className={effectiveTimeOfDay === id ? 'on' : ''} onClick={() => handleSetTimeOfDay(id)}>
                        {label}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>
                    <ImageIcon size={15} className="accent-icon" />{' '}
                    {activeSceneMeta?.name || 'দৃশ্য'}
                  </h5>
                  <button
                    className="link-reset-btn"
                    onClick={() => updateSceneSettings({ ...DEFAULT_SCENE_SETTINGS })}
                  >
                    <RefreshCw size={11} /> আগের মতো
                  </button>
                </div>

                <label className="field-label">
                  সাইনবোর্ড বা ব্যানারের লেখা
                </label>
                <input
                  type="text"
                  className="studio-input"
                  placeholder="যেমন: বন্ধু চায়ের দোকান"
                  value={currentSceneSettings.customSignText || ''}
                  onChange={(e) =>
                    updateSceneSettings({ customSignText: e.target.value })
                  }
                />
                <small className="helper-note">
                  দৃশ্যের সাইনবোর্ড, স্টেশনের নাম বা ব্ল্যাকবোর্ডে দেখা যাবে।
                </small>
              </section>

              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>🚐 যানবাহন ও আসবাব</h5>
                </div>

                <label className="field-label">
                  দৃশ্যে কোন গাড়ি থাকবে
                </label>
                <div className="actions-grid">
                  {VEHICLE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`action-chip ${
                        (currentSceneSettings.vehicleType || 'auto') === v.id ? 'active-sky' : ''
                      }`}
                      onClick={() => updateSceneSettings({ vehicleType: v.id })}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <label className="field-label" style={{ marginTop: 8 }}>
                  গাড়ি বা ট্রেন চলবে নাকি থেমে থাকবে?
                </label>
                <div className="vehicle-motion-toggle">
                  {VEHICLE_MOTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={(currentSceneSettings.vehicleMotion || 'moving') === m.id ? 'active' : ''}
                      onClick={() => updateSceneSettings({ vehicleMotion: m.id })}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="toggle-list" style={{ marginTop: 8 }}>
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={currentSceneSettings.showFurniture !== false}
                      onChange={(e) => updateSceneSettings({ showFurniture: e.target.checked })}
                    />
                    <span>🪑 দৃশ্যের টেবিল, চেয়ার ও বেঞ্চি</span>
                  </label>
                </div>
              </section>

              <section className="inspector-card sc-weather">
                <div className="inspector-card-head">
                  <h5>
                    <CloudRain size={15} className="accent-icon" /> আবহাওয়া
                  </h5>
                </div>
                <div className="actions-grid">
                  {WEATHER_OPTIONS.map((w) => (
                    <button
                      key={w.id}
                      className={`action-chip ${
                        currentSceneSettings.weather === w.id ? 'active-sky' : ''
                      }`}
                      onClick={() => updateSceneSettings({ weather: w.id })}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>

                <label className="field-label" style={{ marginTop: 8 }}>
                  ভিডিওর রং
                </label>
                <div className="filter-pills wrap-pills">
                  {MOOD_TINTS.map((m) => (
                    <button
                      key={m.id}
                      className={currentSceneSettings.moodTint === m.id ? 'active' : ''}
                      onClick={() => updateSceneSettings({ moodTint: m.id })}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="inspector-card sc-camera">
                <div className="inspector-card-head">
                  <h5>ক্যামেরা</h5>
                  <button
                    className="link-reset-btn"
                    onClick={() =>
                      updateSceneSettings({ cameraZoom: 1.0, cameraPanX: 0 })
                    }
                  >
                    মাঝখানে ফেরান
                  </button>
                </div>

                <div className="tts-sliders-row">
                  <div>
                    <span>জুম: {Number(currentSceneSettings.cameraZoom).toFixed(2)}x</span>
                    <input
                      type="range"
                      min={0.85}
                      max={1.45}
                      step={0.03}
                      value={currentSceneSettings.cameraZoom}
                      onChange={(e) =>
                        updateSceneSettings({ cameraZoom: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <span>ডানে-বাঁয়ে: {currentSceneSettings.cameraPanX}</span>
                    <input
                      type="range"
                      min={-160}
                      max={160}
                      step={5}
                      value={currentSceneSettings.cameraPanX}
                      onChange={(e) =>
                        updateSceneSettings({ cameraPanX: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>
              </section>

              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>দৃশ্যের খুঁটিনাটি</h5>
                </div>

                <div className="toggle-list">
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={currentSceneSettings.extraDetails !== false}
                      onChange={(e) =>
                        updateSceneSettings({ extraDetails: e.target.checked })
                      }
                    />
                    <span>বাড়তি জিনিস (রিকশা, ঘাট, ফ্যান, তাক)</span>
                  </label>

                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={currentSceneSettings.showForeground !== false}
                      onChange={(e) =>
                        updateSceneSettings({ showForeground: e.target.checked })
                      }
                    />
                    <span>সামনের ঘাস, ফুল ও বাতি</span>
                  </label>

                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={currentSceneSettings.showWildlife !== false}
                      onChange={(e) =>
                        updateSceneSettings({ showWildlife: e.target.checked })
                      }
                    />
                    <span>পাখি ও প্রজাপতি</span>
                  </label>
                </div>

                <div className="scale-inline" style={{ marginTop: 8 }}>
                  <span>
                    মেঘ ও বাতাসের গতি: {Number(currentSceneSettings.cloudSpeed).toFixed(1)}x
                  </span>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.1}
                    value={currentSceneSettings.cloudSpeed}
                    onChange={(e) =>
                      updateSceneSettings({ cloudSpeed: Number(e.target.value) })
                    }
                  />
                </div>
              </section>
            </div>
          ) : !selectedActor ? (
            <div className="inspector-empty">
              <Users size={32} />
              <h4>একটা চরিত্র বাছুন</h4>
              <p>মঞ্চে কোনো চরিত্রে চাপুন, অথবা তালিকা থেকে নতুন আনুন।</p>
              {(project?.actors?.length || 0) > 0 && (
                <div className="quick-actor-pills" style={{ justifyContent: 'center', marginTop: 6 }}>
                  {project.actors.map((act) => (
                    <button
                      key={act.instanceId}
                      type="button"
                      className="quick-actor-pill"
                      onClick={() => {
                        setSelectedActorId(act.instanceId);
                        setSelectedBlockId(act.blocks?.[0]?.id || null);
                      }}
                    >
                      <span
                        className="actor-dot"
                        style={{ background: act.colors?.top || '#38bdf8' }}
                      />
                      {act.name}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="btn-secondary btn-sm"
                style={{ marginTop: 6 }}
                onClick={() => {
                  setLeftTab('characters');
                  setMobilePanel('assets');
                }}
              >
                <Plus size={14} /> চরিত্রের তালিকা
              </button>
            </div>
          ) : (
            /* ================= CHARACTER & VOICE INSPECTOR ================= */
            <div className={`inspector-scroll part-${inspectorPart}`}>
              {/* Quick Stage Character & Timeline Block Switcher (Great for Mobile & Desktop) */}
              <div className="quick-switcher-bar">
                <div className="quick-actor-pills">
                  {(project?.actors || []).map((act) => (
                    <button
                      key={act.instanceId}
                      type="button"
                      className={`quick-actor-pill ${
                        act.instanceId === selectedActor.instanceId ? 'active' : ''
                      }`}
                      onClick={() => {
                        setSelectedActorId(act.instanceId);
                        setSelectedBlockId(act.blocks?.[0]?.id || null);
                      }}
                    >
                      <span
                        className="actor-dot"
                        style={{ background: act.colors?.top || '#38bdf8' }}
                      />
                      <span>{act.name}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="quick-actor-pill add-pill"
                    onClick={() => {
                      setLeftTab('characters');
                      setMobilePanel('assets');
                    }}
                    title="তালিকা থেকে চরিত্র আনুন"
                  >
                    <Plus size={12} /> চরিত্র
                  </button>
                  <button
                    type="button"
                    className="quick-actor-pill add-pill"
                    onClick={openCharacterImporterGuarded}
                    title="নিজের চরিত্র যোগ করুন"
                  >
                    <UserPlus size={12} /> নিজের
                  </button>
                </div>

                {(selectedActor.blocks?.length || 0) > 0 && (
                  <div className="quick-block-pills">
                    {selectedActor.blocks.map((blk, idx) => (
                      <button
                        key={blk.id}
                        type="button"
                        className={`quick-block-pill ${
                          selectedBlock?.id === blk.id ? 'active' : ''
                        }`}
                        onClick={() => {
                          setSelectedBlockId(blk.id);
                          if (!isPlaying) setCurrentTime(blk.startTime);
                        }}
                      >
                        {idx + 1}. {ACTION_NAMES[blk.action] || blk.action} ({formatTimeMMSS(blk.startTime)})
                      </button>
                    ))}
                    <button
                      type="button"
                      className="quick-block-pill add-pill"
                      onClick={() => handleAddBlockToActor(selectedActor.instanceId)}
                      title="এর পরের কাজ যোগ করুন"
                    >
                      <Plus size={11} /> কাজ
                    </button>
                  </div>
                )}
              </div>

              {phone && (
                <div className="part-tabs" role="tablist" aria-label="কী বদলাবেন">
                  {[['voice', '💬 সংলাপ'], ['action', '🏃 কাজ'], ['look', '👕 চেহারা']].map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={inspectorPart === id} className={inspectorPart === id ? 'on' : ''} onClick={() => setInspectorPart(id)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {phone && !selectedBlock && inspectorPart !== 'look' && (
                <div className="no-block">
                  <p>{selectedActor.name} এখনো কিছু বলে না বা করে না।</p>
                  <button type="button" className="btn-primary btn-full" onClick={() => openStory(true)}>
                    <MessageSquare size={17} /> কী বলবে লিখুন
                  </button>
                </div>
              )}

              {/* 1. Character Identity & Dress Color Customization */}
              <section className="inspector-card identity-card">
                <div className="inspector-card-head">
                  <div className="actor-mini-head">
                    <CharacterAvatarCanvas
                      character={
                        characterMap[selectedActor.characterId] ||
                        selectedActor.customCharMeta
                      }
                      customColors={selectedActor.colors}
                      width={46}
                      height={52}
                    />
                    <div>
                      <input
                        type="text"
                        className="actor-name-input"
                        aria-label="চরিত্রের নাম"
                        value={selectedActor.name}
                        onChange={(e) => updateSelectedActor({ name: e.target.value })}
                      />
                      <small>
                        {(
                          characterMap[selectedActor.characterId] ||
                          selectedActor.customCharMeta
                        )?.role || 'চরিত্র'}
                      </small>
                    </div>
                  </div>
                  <button
                    className="icon-danger-sm"
                    title="চরিত্রটা গল্প থেকে সরান"
                    aria-label="চরিত্রটা গল্প থেকে সরান"
                    onClick={handleDeleteSelectedActor}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="control-row-split">
                  <button
                    className="btn-secondary btn-xs"
                    onClick={() => updateSelectedActor({ flipX: !selectedActor.flipX })}
                  >
                    <FlipHorizontal size={13} /> মুখ ঘোরান
                  </button>
                  <div className="scale-inline">
                    <span>আকার: {Number(selectedActor.scale || 1).toFixed(2)}x</span>
                    <input
                      type="range"
                      min={0.65}
                      max={1.35}
                      step={0.03}
                      value={selectedActor.scale || 1}
                      onChange={(e) =>
                        updateSelectedActor({ scale: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>

                {/* Show Dress Color Pickers for Rigged Characters & Head-Rig Custom Characters */}
                {(!(
                  characterMap[selectedActor.characterId] || selectedActor.customCharMeta
                )?.isCustom ||
                  (characterMap[selectedActor.characterId] || selectedActor.customCharMeta)
                    ?.importType === 'head-rig') && (
                  <div className="outfit-colors-box">
                    <div className="outfit-label-row">
                      <span>পোশাক ও চুলের রং</span>
                      <button
                        className="link-reset-btn"
                        onClick={() =>
                          updateSelectedActor({
                            colors: {
                              ...(
                                characterMap[selectedActor.characterId] ||
                                selectedActor.customCharMeta
                              )?.defaultColors,
                            },
                          })
                        }
                      >
                        <RefreshCw size={11} /> আগের মতো
                      </button>
                    </div>

                    <div className="color-pickers-row">
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.top || '#16a34a'}
                          onChange={(e) => updateActorColor('top', e.target.value)}
                        />
                        <span>জামা</span>
                      </label>
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.bottom || '#1d4ed8'}
                          onChange={(e) => updateActorColor('bottom', e.target.value)}
                        />
                        <span>প্যান্ট/শাড়ি</span>
                      </label>
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.accent || '#facc15'}
                          onChange={(e) => updateActorColor('accent', e.target.value)}
                        />
                        <span>বাড়তি</span>
                      </label>
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.hair || '#1c1917'}
                          onChange={(e) => updateActorColor('hair', e.target.value)}
                        />
                        <span>চুল</span>
                      </label>
                    </div>

                    <div className="quick-swatches">
                      {QUICK_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          className="swatch-dot"
                          style={{ backgroundColor: hex }}
                          title="জামার রং"
                          aria-label={`জামার রং ${hex}`}
                          onClick={() => updateActorColor('top', hex)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Live Lip-Sync Mouth Position Fine-Tuning for Imported Custom Characters */}
                {(characterMap[selectedActor.characterId] || selectedActor.customCharMeta)
                  ?.isCustom && (
                  <div className="outfit-colors-box" style={{ marginTop: 8 }}>
                    <div className="outfit-label-row">
                      <label className="toggle-row" style={{ fontSize: 11 }}>
                        <input
                          type="checkbox"
                          checked={
                            (
                              selectedActor.mouthOverlay ||
                              (
                                characterMap[selectedActor.characterId] ||
                                selectedActor.customCharMeta
                              )?.mouthOverlay
                            )?.enabled !== false
                          }
                          onChange={(e) => {
                            const base =
                              selectedActor.mouthOverlay ||
                              (
                                characterMap[selectedActor.characterId] ||
                                selectedActor.customCharMeta
                              )?.mouthOverlay || { x: 0, y: 0, scale: 1 };
                            updateSelectedActor({
                              mouthOverlay: { ...base, enabled: e.target.checked },
                            });
                          }}
                        />
                        <span>কথা বলার মুখ</span>
                      </label>
                    </div>

                    {(
                      selectedActor.mouthOverlay ||
                      (
                        characterMap[selectedActor.characterId] ||
                        selectedActor.customCharMeta
                      )?.mouthOverlay
                    )?.enabled !== false && (
                      <div className="mouth-sliders-grid">
                        {(() => {
                          const mCfg = selectedActor.mouthOverlay ||
                            (
                              characterMap[selectedActor.characterId] ||
                              selectedActor.customCharMeta
                            )?.mouthOverlay || { x: 0, y: 0, scale: 1 };
                          return (
                            <>
                              <div>
                                <span>ডানে-বাঁয়ে ({mCfg.x || 0})</span>
                                <input
                                  type="range"
                                  min={-40}
                                  max={40}
                                  value={mCfg.x || 0}
                                  onChange={(e) =>
                                    updateSelectedActor({
                                      mouthOverlay: {
                                        ...mCfg,
                                        enabled: true,
                                        x: Number(e.target.value),
                                      },
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <span>উপরে-নিচে ({mCfg.y || 0})</span>
                                <input
                                  type="range"
                                  min={-55}
                                  max={55}
                                  value={mCfg.y || 0}
                                  onChange={(e) =>
                                    updateSelectedActor({
                                      mouthOverlay: {
                                        ...mCfg,
                                        enabled: true,
                                        y: Number(e.target.value),
                                      },
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <span>আকার ({Number(mCfg.scale || 1).toFixed(1)}x)</span>
                                <input
                                  type="range"
                                  min={0.5}
                                  max={1.8}
                                  step={0.1}
                                  value={mCfg.scale || 1}
                                  onChange={(e) =>
                                    updateSelectedActor({
                                      mouthOverlay: {
                                        ...mCfg,
                                        enabled: true,
                                        scale: Number(e.target.value),
                                      },
                                    })
                                  }
                                />
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* 2. Selected Action Block Customization */}
              {selectedBlock && (
                <section className="inspector-card action-card">
                  <div className="inspector-card-head">
                    <h5>
                      কী করবে ({formatTimeMMSS(selectedBlock.startTime)} –{' '}
                      {formatTimeMMSS(selectedBlock.startTime + selectedBlock.duration)})
                    </h5>
                    <button
                      className="link-danger-btn"
                      onClick={handleRemoveBlock}
                      title="এই কাজটা মুছুন"
                    >
                      মুছুন
                    </button>
                  </div>

                  <div className="actions-grid">
                    {catalog.actions.map((act) => (
                      <button
                        key={act.id}
                        className={`action-chip ${
                          selectedBlock.action === act.id ? 'active' : ''
                        }`}
                        style={
                          selectedBlock.action === act.id
                            ? { borderColor: act.color, background: `${act.color}28` }
                            : {}
                        }
                        onClick={() => handleSelectActionType(act.id)}
                      >
                        <span
                          className="action-dot"
                          style={{ backgroundColor: act.color }}
                        />
                        {act.label}
                      </button>
                    ))}
                  </div>

                  {MOVABLE_ACTIONS.has(selectedBlock.action) && (
                    <div className="walk-hint-box">
                      মঞ্চের সবুজ <strong>END</strong> গোলটা টেনে ঠিক করুন কোথায় গিয়ে থামবে।
                    </div>
                  )}

                  <div className="field-row-2col hold-row">
                    <div>
                      <label className="field-label">হাতে কী আছে</label>
                      <select
                        className="studio-select"
                        value={selectedBlock.hold || ''}
                        onChange={(e) =>
                          updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                            hold: e.target.value || undefined,
                          })
                        }
                      >
                        <option value="">কিছু না</option>
                        {(catalog.props || [])
                          .filter((p) => ITEMS[p.id] && !ITEMS[p.id].stage && p.id !== 'papers')
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.emoji} {p.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="field-label">কোন দিকে তাকাবে</label>
                      <select
                        className="studio-select"
                        value={selectedBlock.face || ''}
                        onChange={(e) =>
                          updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                            face: e.target.value || undefined,
                          })
                        }
                      >
                        <option value="">যেমন আছে</option>
                        <option value="left">বাঁ দিকে</option>
                        <option value="right">ডান দিকে</option>
                      </select>
                    </div>
                  </div>

                  <div className="field-row-3col">
                    <div>
                      <label className="field-label">মুখের ভাব</label>
                      <select
                        className="studio-select"
                        value={selectedBlock.expression || 'auto'}
                        onChange={(e) =>
                          updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                            expression: e.target.value,
                          })
                        }
                      >
                        {catalog.expressions.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="field-label">শুরু (সেকেন্ড)</label>
                      <input
                        type="number"
                        className="studio-input"
                        min={0}
                        max={Math.max(0, (project?.duration || 12) - 0.5)}
                        step={0.5}
                        value={selectedBlock.startTime}
                        onChange={(e) =>
                          updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                            startTime: Math.min(
                              Math.max(0, (project?.duration || 12) - 0.5),
                              Math.max(0, Number(e.target.value) || 0)
                            ),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="field-label">কতক্ষণ (সেকেন্ড)</label>
                      <input
                        type="number"
                        className="studio-input"
                        min={0.5}
                        max={MAX_VIDEO_DURATION}
                        step={0.5}
                        value={selectedBlock.duration}
                        onChange={(e) =>
                          updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                            duration: Math.min(
                              MAX_VIDEO_DURATION,
                              Math.max(0.5, Number(e.target.value) || 1)
                            ),
                          })
                        }
                      />
                    </div>
                  </div>
                </section>
              )}

              {/* 3. Voice Studio: Browser Free TTS | OpenRouter API TTS | Mic & Upload */}
              {selectedBlock && (
                <section className="inspector-card voice-card">
                  <div className="inspector-card-head">
                    <h5>
                      <Volume2 size={15} className="accent-icon" /> সংলাপ ও ভয়েস
                    </h5>
                    {selectedBlock.voiceClip && (
                      <span className="lipsync-ready-pill">ভয়েস আছে</span>
                    )}
                  </div>

                  <div className="voice-engine-tabs">
                    <button
                      className={voiceTab === 'ai' ? 'active' : ''}
                      onClick={() => setVoiceTab('ai')}
                    >
                      লেখা থেকে ভয়েস
                    </button>
                    <button
                      className={voiceTab === 'mic' ? 'active' : ''}
                      onClick={() => setVoiceTab('mic')}
                    >
                      মাইক বা ফাইল
                    </button>
                  </div>

                  {voiceTab === 'ai' && (
                    <div className="voice-model-box">
                      <div className="row-between">
                        <label className="field-label" htmlFor="voice-model">
                          ভয়েস মডেল
                        </label>
                        <button type="button" className="link-btn" onClick={() => setOrKeyModalOpen(true)}>
                          <KeyRound size={11} /> API key বসান
                        </button>
                      </div>
                      <select
                        id="voice-model"
                        className="studio-select"
                        value={activeVoiceModel}
                        onChange={(e) => {
                          chooseVoiceModel(e.target.value);
                          setSelectedOrVoice('auto');
                        }}
                      >
                        {voiceModelGroups.map((g) => (
                          <optgroup key={g.label} label={g.label}>
                            {g.options.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {orLoadingModels && <small className="helper-note">OpenRouter-এর মডেল লোড হচ্ছে...</small>}
                      {orErrorMsg && <div className="or-error-banner">{orErrorMsg}</div>}
                    </div>
                  )}

                  {/* Shared Prompt & Dialogue Input */}
                  {voiceTab === 'ai' && (
                    <div className="prompt-tts-box">
                      <div className="prompt-header-row">
                        <label className="field-label">আইডিয়া দিন (সংলাপ নিজে লিখলে লাগবে না)</label>
                        <div className="lang-mini-tabs">
                          {[
                            { id: 'bn', label: 'বাংলা' },
                            { id: 'banglish', label: 'Banglish' },
                            { id: 'en', label: 'English' },
                          ].map((l) => (
                            <button
                              key={l.id}
                              className={promptLang === l.id ? 'active' : ''}
                              onClick={() => setPromptLang(l.id)}
                            >
                              {l.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="prompt-input-row">
                        <input
                          type="text"
                          className="studio-input"
                          placeholder="যেমন: বৃষ্টির দিনে চায়ের আড্ডা"
                          value={voicePrompt}
                          onChange={(e) => setVoicePrompt(e.target.value)}
                        />
                        {!selectedOrModelId && (
                          <button
                            className="btn-secondary btn-xs"
                            onClick={handlePromptToDialogue}
                          >
                            সংলাপ লিখুন
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <label className="field-label" htmlFor="dialogue">চরিত্র কী বলবে</label>
                  <textarea
                    id="dialogue"
                    rows={2}
                    className="studio-textarea"
                    placeholder="সংলাপ এখানে লিখুন"
                    value={selectedBlock.dialogue || ''}
                    onChange={(e) =>
                      updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                        dialogue: e.target.value,
                      })
                    }
                  />

                  {/* MODE A: BANGLA AI VOICE, OR THE BROWSER VOICE UNTIL IT IS SET UP */}
                  {voiceTab === 'ai' && !selectedOrModelId && aiVoiceOn && (
                    <>
                      <div className="tts-settings-box">
                        <label className="field-label">ভয়েস</label>
                        <select
                          className="studio-select"
                          value={aiVoiceId}
                          onChange={(e) => setAiVoiceId(e.target.value)}
                        >
                          {voiceChoices.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </select>

                        <div className="tts-sliders-row">
                          {!isCartesiaVoice && (
                            <div>
                              <span>গলা চিকন-মোটা: {Number(ttsPitch).toFixed(2)}</span>
                              <input
                                type="range"
                                min={0.7}
                                max={1.4}
                                step={0.05}
                                value={ttsPitch}
                                onChange={(e) => setTtsPitch(Number(e.target.value))}
                              />
                            </div>
                          )}
                          <div>
                            <span>গতি: {Number(ttsRate).toFixed(2)}x</span>
                            <input
                              type="range"
                              min={0.65}
                              max={1.5}
                              step={0.05}
                              value={ttsRate}
                              onChange={(e) => setTtsRate(Number(e.target.value))}
                            />
                          </div>
                        </div>
                        <small className="helper-note">
                          বাংলা হরফে লিখলে উচ্চারণ সবচেয়ে ভালো হয়।{' '}
                          {isCartesiaVoice
                            ? 'আপনার নিজের Cartesia key চলছে।'
                            : ownAzure
                            ? 'আপনার নিজের Azure key চলছে।'
                            : `আজ আর ${aiVoice.remainingToday} অক্ষর বাকি।`}
                        </small>
                      </div>

                      <button
                        className="btn-ai-voice btn-full"
                        onClick={handleGenerateAiVoice}
                        disabled={isProcessingVoice}
                      >
                        <Wand2 size={14} /> {isProcessingVoice ? 'ভয়েস তৈরি হচ্ছে...' : 'ভয়েস তৈরি করুন'}
                      </button>
                    </>
                  )}
                  {voiceTab === 'ai' && activeVoiceModel === 'browser' && (
                    <>
                      {voiceModelGroups.length === 1 && (
                        <button
                          type="button"
                          className="btn-connect-key btn-full"
                          onClick={() => setOrKeyModalOpen(true)}
                        >
                          <KeyRound size={14} /> ভালো বাংলা ভয়েস চালু করুন
                        </button>
                      )}
                      <div className="tts-settings-box">
                        <label className="field-label">
                          ব্রাউজারের ফ্রি ভয়েস ({browserVoices.length}টি)
                        </label>
                        <select
                          className="studio-select"
                          value={selectedVoiceURI}
                          onChange={(e) => setSelectedVoiceURI(e.target.value)}
                        >
                          {browserVoices.length === 0 && (
                            <option value="">ডিভাইসের নিজের ভয়েস</option>
                          )}
                          {browserVoices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              [{v.lang}] {v.name}
                            </option>
                          ))}
                        </select>

                        <div className="tts-sliders-row">
                          <div>
                            <span>গলা চিকন-মোটা: {Number(ttsPitch).toFixed(2)}</span>
                            <input
                              type="range"
                              min={0.5}
                              max={1.6}
                              step={0.05}
                              value={ttsPitch}
                              onChange={(e) => setTtsPitch(Number(e.target.value))}
                            />
                          </div>
                          <div>
                            <span>গতি: {Number(ttsRate).toFixed(2)}x</span>
                            <input
                              type="range"
                              min={0.65}
                              max={1.5}
                              step={0.05}
                              value={ttsRate}
                              onChange={(e) => setTtsRate(Number(e.target.value))}
                            />
                          </div>
                        </div>
                      </div>

                      <button
                        className="btn-ai-voice btn-full"
                        onClick={handleApplyBrowserTTSVoice}
                      >
                        <Wand2 size={14} /> ভয়েস তৈরি করুন
                      </button>
                    </>
                  )}

                  {/* MODE B: THE CHOSEN OPENROUTER MODEL */}
                  {voiceTab === 'ai' && selectedOrModelId && (
                    <>
                      {selectedOrModelMeta?.voiceCapability !== 'prompt-tts' && (
                        <div className="tts-settings-box">
                          <label className="field-label" htmlFor="or-voice">
                            ভয়েস
                          </label>
                          <select
                            id="or-voice"
                            className="studio-select"
                            value={orVoice}
                            onChange={(e) => setSelectedOrVoice(e.target.value)}
                          >
                            {defaultOrVoice === 'auto' && <option value="auto">✨ মডেলের নিজের ভয়েস</option>}
                            {(selectedOrModelMeta?.voices || []).map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                            {(selectedOrModelId.toLowerCase().startsWith('openai/') ||
                              selectedOrModelMeta?.voiceCapability === 'audio') &&
                              OPENROUTER_VOICES.filter((v) => v.id !== 'auto').map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label}
                                </option>
                              ))}
                            <option value="custom">অন্য Voice ID...</option>
                          </select>
                          {selectedOrVoice === 'custom' && (
                            <input
                              type="text"
                              className="studio-input"
                              style={{ marginTop: 5 }}
                              placeholder="Voice ID পেস্ট করুন"
                              value={customOrVoiceId}
                              onChange={(e) => setCustomOrVoiceId(e.target.value)}
                            />
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        className="btn-ai-voice btn-full"
                        onClick={handleGenerateWithOpenRouter}
                        disabled={isProcessingVoice}
                      >
                        <Wand2 size={14} /> {isProcessingVoice ? 'ভয়েস তৈরি হচ্ছে...' : 'ভয়েস তৈরি করুন'}
                      </button>
                    </>
                  )}

                  {/* MODE C: LIVE MIC RECORDING OR AUDIO UPLOAD */}
                  {voiceTab === 'mic' && (
                    <div className="voice-btn-group">
                      {!isRecordingMic ? (
                        <button
                          className="btn-record"
                          onClick={handleStartMicRecord}
                          disabled={isProcessingVoice}
                        >
                          <Mic size={14} /> রেকর্ড করুন
                        </button>
                      ) : (
                        <button className="btn-record stop" onClick={handleStopMicRecord}>
                          <Square size={14} /> থামান
                        </button>
                      )}

                      <label className="btn-secondary btn-upload-label">
                        <Upload size={14} /> অডিও ফাইল দিন
                        <input
                          type="file"
                          accept="audio/*"
                          hidden
                          onChange={handleAudioFileUpload}
                        />
                      </label>
                    </div>
                  )}

                  {/* Attached Voice Clip Preview & Viseme Strip */}
                  {selectedBlock.voiceClip && (
                    <div className="attached-voice-box">
                      <div className="voice-clip-top">
                        <button
                          className="btn-secondary btn-xs"
                          onClick={handlePreviewVoiceClip}
                        >
                          <Volume2 size={13} /> শুনুন ({selectedBlock.voiceClip.duration} সে.)
                        </button>
                        <span className="voice-mode-label">
                          {selectedBlock.voiceClip.mode === 'ai-voice'
                            ? `AI: ${voiceChoices.find((v) => v.id === selectedBlock.voiceClip.voiceId)?.label || 'ভয়েস'}`
                            : selectedBlock.voiceClip.mode === 'openrouter-audio'
                            ? `OR: ${selectedBlock.voiceClip.modelId?.split('/').pop()}`
                            : selectedBlock.voiceClip.mode === 'browser-tts'
                            ? selectedBlock.voiceClip.voiceName?.slice(0, 18) || 'ব্রাউজারের ভয়েস'
                            : 'রেকর্ড করা'}
                        </span>
                        <button
                          className="icon-danger-sm"
                          title="ভয়েস মুছুন"
                          aria-label="ভয়েস মুছুন"
                          onClick={() => {
                            stopAllAudio();
                            updateBlockField(selectedActor.instanceId, selectedBlock.id, {
                              voiceClip: null,
                            });
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div className="viseme-strip" title="মুখের নড়াচড়া">
                        {(selectedBlock.voiceClip.lipSyncEnvelope || [])
                          .slice(0, 48)
                          .map((v, i) => {
                            const h =
                              v === 'ah'
                                ? 22
                                : v === 'oh'
                                ? 18
                                : v === 'ee'
                                ? 15
                                : v === 'slight'
                                ? 10
                                : v === 'mm'
                                ? 6
                                : 3;
                            return (
                              <span
                                key={i}
                                className={`viseme-bar v-${v}`}
                                style={{ height: `${h}px` }}
                              />
                            );
                          })}
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* BOTTOM ZOOMABLE 3-MINUTE TIMELINE */}
      <TimelinePanel
        project={project}
        loadCount={loadCount}
        sceneMap={sceneMap}
        isPlaying={isPlaying}
        disabled={isExporting}
        selectedSceneClipId={selectedSceneClipId}
        selectedActorId={selectedActorId}
        selectedBlockId={selectedBlock?.id}
        onSelectClip={(clip, scene) => {
          if (clip.kind === 'scene') {
            setSelectedSceneClipId(clip.id);
            const t = currentTimeRef.current;
            // The stage shows the scene that is being edited
            if (scene && (t < scene.startTime || t >= scene.startTime + scene.duration)) {
              stopAllAudio();
              setIsPlaying(false);
              setCurrentTime(scene.startTime);
            }
            return;
          }
          setSelectedActorId(clip.actorId);
          setSelectedBlockId(clip.id);
          setInspectorTab('character');
        }}
        onSeek={(t) => {
          stopAllAudio();
          setIsPlaying(false);
          setCurrentTime(t);
        }}
        onTogglePlay={handleTogglePlay}
        onEdit={handleTimelineEdit}
        onUndo={() => handleUndoRedo(history.undo)}
        onRedo={() => handleUndoRedo(history.redo)}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onNotify={(msg) => showToast(msg)}
        onAddSceneClipBtn={() => handleAddOrDropSceneOnTimeline(activeSceneMeta?.id || project.sceneId, null)}
        onAddBlock={handleAddBlockToActor}
        onToggleTrack={handleToggleTrack}
        onDropAssetOnTimeline={handleDropAsset}
        onOpen={openFromTimeline}
      />

      {phone && mobilePanel === 'story' && (
        <PhoneStory
          key={loadCount}
          project={project}
          sceneMap={sceneMap}
          characterMap={characterMap}
          actions={storyActions}
          speakerId={selectedActorId}
          openKey={storyKey}
          target={storyTarget}
          voicingKeys={voicingKeys}
          recordFor={recordFor}
          micLevel={recordFor ? liveMicFrame.level : 0}
          disabled={isExporting}
          lastKey={lastLine}
          focusAt={storyFocus}
          does={steadyDoes}
        />
      )}

      {/* The phone's main menu */}
      <nav className="mobile-bottom-nav" aria-label="স্টুডিওর মেনু" onClick={() => (listFromRef.current = null)}>
        {[
          ['story', MessageSquare, 'গল্প'],
          ['timeline', Clock, 'টাইমলাইন'],
          ['add', Plus, 'যোগ করুন'],
          ['character', Users, 'চরিত্র'],
          ['scene', Sliders, 'দৃশ্য'],
        ].map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            className={`${id === 'add' ? 'nav-add' : ''} ${mobilePanel === id || (id === 'add' && mobilePanel === 'assets') ? 'active' : ''}`}
            aria-haspopup={id === 'add' ? 'dialog' : undefined}
            disabled={id === 'add' && isExporting}
            onClick={() => {
              if (id === 'add') {
                setAddOpen(true);
                return;
              }
              if (id === 'character' || id === 'scene') setInspectorTab(id);
              setMobilePanel(id);
            }}
          >
            <Icon size={id === 'add' ? 24 : 20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {addOpen && <AddSheet items={addItems} onClose={() => setAddOpen(false)} />}
      {beforeVideo && <BeforeVideo problems={videoProblems} onMake={makeVideo} onClose={() => setBeforeVideo(false)} />}
      {videoReady && <VideoReady video={videoReady} onClose={() => setVideoReady(null)} onError={(msg) => showToast(msg, 'error')} />}

      {moreOpen && (
        <>
          <div className="dropdown-backdrop" onClick={() => setMoreOpen(false)} />
          <div className="projects-dropdown more-menu" role="menu" onClick={(e) => e.target.closest('[role=menuitem]') && setMoreOpen(false)}>
            <button type="button" role="menuitem" className="phone-only" onClick={openNewStory} disabled={isExporting}>
              <FilePlus2 size={18} /> নতুন গল্প
            </button>
            <button type="button" role="menuitem" className="phone-only" onClick={openSavedMenu}>
              <FolderOpen size={18} /> আমার গল্প ({savedProjects.length})
            </button>
            <button type="button" role="menuitem" onClick={() => setFrameOpen(true)} disabled={isExporting}>
              <Proportions size={18} /> ভিডিওর মাপ ({videoFrame.id})
            </button>
            <div className="more-row phone-only">
              <span>দৃশ্যের সময়</span>
              <div className="segmented-ctrl">
                {[
                  ['day', 'দিন'],
                  ['sunset', 'বিকেল'],
                  ['night', 'রাত'],
                ].map(([id, label]) => (
                  <button key={id} type="button" className={effectiveTimeOfDay === id ? 'active' : ''} onClick={() => handleSetTimeOfDay(id)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <label className="more-row phone-only">
              <span>ভিডিওতে সংলাপের লেখা</span>
              <input
                type="checkbox"
                checked={project?.showSubtitles !== false}
                onChange={(e) => {
                  const on = e.target.checked;
                  setProject((p) => ({ ...p, showSubtitles: on }));
                }}
              />
            </label>
            <label className="more-row phone-only">
              <span>বারবার চলবে</span>
              <input type="checkbox" checked={loopPlayback} onChange={(e) => setLoopPlayback(e.target.checked)} />
            </label>
            <label className="more-row phone-only">
              <span>দৃশ্যের শব্দ (গাড়ি, পাখি)</span>
              <input
                type="checkbox"
                checked={project?.soundEffects !== false}
                onChange={(e) => {
                  const on = e.target.checked;
                  setProject((p) => ({ ...p, soundEffects: on }));
                }}
              />
            </label>
            <button type="button" role="menuitem" className="phone-only" onClick={openVoiceKeys}>
              <KeyRound size={18} /> ভয়েস API key
            </button>
            <button type="button" role="menuitem" className="phone-only" onClick={handleToggleNotifMenu}>
              <Bell size={18} /> নোটিফিকেশন {unreadNotifCount > 0 && <b>({unreadNotifCount})</b>}
            </button>
            {currentUser.isAdmin && (
              <button type="button" role="menuitem" className="phone-only" onClick={() => setAdminModalOpen(true)}>
                <ShieldCheck size={18} /> অ্যাডমিন প্যানেল
              </button>
            )}
            <button type="button" role="menuitem" onClick={() => setGuideOpen(true)}>
              <HelpCircle size={18} /> কীভাবে বানাবেন
            </button>
            <button type="button" role="menuitem" onClick={() => setApiModalOpen(true)}>
              <Code2 size={18} /> Web API (ডেভেলপারদের জন্য)
            </button>
            <button type="button" role="menuitem" className="phone-only" onClick={handleLogout}>
              <LogOut size={18} /> লগআউট ({(currentUser.name || 'User').split(' ')[0]})
            </button>
          </div>
        </>
      )}

      {guideOpen && !adminModalOpen && <StudioGuide steps={guideSteps} onNewStory={() => (closeGuide(), openNewStory())} onClose={closeGuide} />}

      {/* Saved Projects Floating Popover (Never clipped by mobile overflow) */}
      {projectsMenuOpen && (
        <>
          <div
            className="dropdown-backdrop"
            onClick={() => setProjectsMenuOpen(false)}
          />
          <div className="projects-dropdown">
            <div className="dropdown-head">
              <span>
                <HardDrive size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                আমার গল্প (এই ডিভাইসে {deviceStorageMB} MB)
              </span>
              <button
                type="button"
                className="icon-danger-sm"
                onClick={() => setProjectsMenuOpen(false)}
              >
                ✕
              </button>
            </div>
            <button type="button" className="btn-primary new-story-wide" onClick={openNewStory} disabled={isExporting}>
              <FilePlus2 size={15} /> নতুন গল্প
            </button>
            {savedProjects.length === 0 && (
              <div className="dropdown-empty">এখনো কোনো গল্প নেই। কিছু বদলালেই নিজে নিজে সেভ হবে।</div>
            )}
            {savedProjects.map((sp) => (
              <div
                key={sp.id}
                className="saved-proj-item"
                onClick={() => handleOpenSavedProject(sp.id)}
              >
                <div>
                  <strong>{sp.title}</strong>
                  <small>
                    {sceneMap[sp.sceneId]?.name || sp.sceneId} • {formatTimeMMSS(sp.duration)} • {sp.characterCount} চরিত্র
                  </small>
                </div>
                <button
                  className="icon-danger-sm"
                  title="গল্পটা মুছুন"
                  aria-label={`${sp.title} মুছুন`}
                  onClick={(e) => handleDeleteSavedProject(e, sp)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {frameOpen && project && !isExporting && (
        <VideoFrameModal frame={videoFrame.id} fit={project.frameFit === 'whole' ? 'whole' : 'follow'} onChange={handleFrameChange} onClose={() => setFrameOpen(false)} />
      )}

      {newStoryOpen && (
        <NewStoryModal
          scenes={catalog.scenes}
          phone={phone}
          onCreate={handleCreateStory}
          onAi={openAiStory}
          onClose={() => setNewStoryOpen(false)}
        />
      )}

      {aiStoryOpen && (
        <AiStoryModal
          catalog={catalog}
          userId={currentUser?.id}
          voiceSources={storyVoiceSources}
          onVoiceKeys={() => setOrKeyModalOpen(true)}
          onCreate={handleCreateAiStory}
          onClose={() => setAiStoryOpen(false)}
        />
      )}

      {/* OpenRouter API Key Connect Popup Modal */}
      {orKeyModalOpen && (
        <div className="modal-backdrop" onClick={() => setOrKeyModalOpen(false)}>
          <div
            className="modal-card modal-card-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <KeyRound size={20} className="accent-icon" />
                <div>
                  <h3>ভয়েস API</h3>
                  <p>নিজের API key বসান। key শুধু এই ব্রাউজারে থাকে, সাইটে জমা হয় না।</p>
                </div>
              </div>
              <button className="icon-btn" onClick={() => setOrKeyModalOpen(false)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              {(orConnectedInfo || ownCartesia || ownAzure) && (
                <button
                  type="button"
                  className="btn-primary btn-full"
                  style={{ marginBottom: 14 }}
                  onClick={() => {
                    setInspectorTab('character');
                    setInspectorPart('voice');
                    setMobilePanel(phone ? 'story' : 'character');
                    setVoiceTab('ai');
                    setOrKeyModalOpen(false);
                  }}
                >
                  মডেল বেছে ভয়েস তৈরি করুন →
                </button>
              )}
              <h4>Fish Audio ও অন্য ফ্রি ভয়েস (OpenRouter)</h4>
              <OpenRouterGuide />
              <label className="field-label">OpenRouter API Key (sk-or-v1-...)</label>
              <div className="or-key-row" style={{ marginBottom: 10 }}>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  className="studio-input or-key-input"
                  style={{ padding: '9px 11px', fontSize: 13 }}
                  placeholder="sk-or-v1-..."
                  value={openRouterKey}
                  onChange={(e) => {
                    setOpenRouterKey(e.target.value);
                    if (orErrorMsg) setOrErrorMsg('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConnectOpenRouter();
                  }}
                />
                <button
                  type="button"
                  className="icon-btn"
                  title="key দেখান বা লুকান"
                  aria-label="key দেখান বা লুকান"
                  onClick={() => setShowApiKey((s) => !s)}
                >
                  {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-connect-key btn-full"
                  style={{ padding: '10px 14px', fontSize: 13 }}
                  onClick={() => handleConnectOpenRouter()}
                  disabled={orLoadingModels}
                >
                  <KeyRound size={15} />
                  {orLoadingModels
                    ? 'যাচাই হচ্ছে...'
                    : 'যাচাই করে সেভ করুন'}
                </button>
                {orConnectedInfo && (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleDisconnectOpenRouter}
                  >
                    সরান
                  </button>
                )}
              </div>

              {orErrorMsg && <div className="or-error-banner">{orErrorMsg}</div>}

              {orConnectedInfo && (
                <div className="or-connected-banner" style={{ marginTop: 12, padding: '9px 11px' }}>
                  <span className="or-ok">
                    <CheckCircle2 size={15} /> চালু আছে। {orConnectedInfo.freeCount}টি ফ্রি মডেল পাওয়া গেছে।
                  </span>
                </div>
              )}

              <form className="voice-key-section" onSubmit={handleSaveOwnCartesia}>
                <div className="row-between">
                  <h4>Cartesia Sonic — AI ভয়েস</h4>
                  <span className={`admin-tag ${ownCartesia ? 'push' : ''}`}>
                    {ownCartesia ? '✓ আপনার key চলছে' : 'key নেই'}
                  </span>
                </div>
                <CartesiaGuide />
                <label className="field-label" htmlFor="own-cartesia-key">
                  Cartesia API Key (sk_car_...)
                </label>
                <input
                  id="own-cartesia-key"
                  type="password"
                  className="studio-input"
                  autoComplete="new-password"
                  placeholder={ownCartesia ? 'বদলাতে চাইলে নতুন key পেস্ট করুন' : 'sk_car_...'}
                  value={cartesiaKeyInput}
                  onChange={(e) => setCartesiaKeyInput(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button type="submit" className="btn-connect-key btn-full" disabled={checkingCartesiaKey}>
                    <KeyRound size={15} /> {checkingCartesiaKey ? 'Key যাচাই হচ্ছে...' : 'যাচাই করে সেভ করুন'}
                  </button>
                  {ownCartesia && (
                    <button type="button" className="btn-danger" onClick={handleRemoveOwnCartesia}>
                      সরান
                    </button>
                  )}
                </div>
                {cartesiaKeyError && <div className="or-error-banner">{cartesiaKeyError}</div>}
              </form>

              <form className="voice-key-section" onSubmit={handleSaveOwnAzure}>
                <div className="row-between">
                  <h4>Azure — বাংলা AI ভয়েস</h4>
                  <span className={`admin-tag ${azureOn ? 'push' : ''}`}>
                    {ownAzure ? '✓ আপনার key চলছে' : aiVoice.enabled ? '✓ সাইটের ভয়েস চলছে' : 'key নেই'}
                  </span>
                </div>
                <AzureGuide />
                <label className="field-label" htmlFor="own-azure-key">
                  Azure Speech Key (KEY 1)
                </label>
                <input
                  id="own-azure-key"
                  type="password"
                  className="studio-input"
                  autoComplete="new-password"
                  placeholder={ownAzure ? 'বদলাতে চাইলে নতুন key পেস্ট করুন' : 'Speech service → Keys and Endpoint → KEY 1'}
                  value={azureKeyInput}
                  onChange={(e) => setAzureKeyInput(e.target.value)}
                  required
                />
                <label className="field-label" htmlFor="own-azure-region">
                  Region
                </label>
                <input
                  id="own-azure-region"
                  type="text"
                  className="studio-input"
                  placeholder="centralindia"
                  value={azureRegionInput}
                  onChange={(e) => setAzureRegionInput(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button type="submit" className="btn-connect-key btn-full" disabled={checkingAzureKey}>
                    <KeyRound size={15} /> {checkingAzureKey ? 'Key যাচাই হচ্ছে...' : 'যাচাই করে সেভ করুন'}
                  </button>
                  {ownAzure && (
                    <button type="button" className="btn-danger" onClick={handleRemoveOwnAzure}>
                      সরান
                    </button>
                  )}
                </div>
                {azureKeyError && <div className="or-error-banner">{azureKeyError}</div>}
              </form>
            </div>
          </div>
        </div>
      )}

      {/* User Notifications Floating Drawer (Firebase Push + Live Inbox) */}
      {notifMenuOpen && (
        <>
          <div className="dropdown-backdrop" onClick={() => setNotifMenuOpen(false)} />
          <div className="projects-dropdown notif-dropdown">
            <div className="dropdown-head">
              <span>🔔 নোটিফিকেশন ({notifications.length})</span>
              <button
                type="button"
                className="icon-danger-sm"
                onClick={() => setNotifMenuOpen(false)}
              >
                ✕
              </button>
            </div>

            {!pushSubscribed &&
              typeof Notification !== 'undefined' &&
              Notification.permission !== 'granted' && (
                <div className="enable-push-banner">
                  <span>নতুন খবর সাথে সাথে পেতে চালু করুন:</span>
                  <button
                    type="button"
                    className="btn-primary btn-xs btn-full"
                    onClick={handleEnablePushNotifications}
                  >
                    <Bell size={12} /> নোটিফিকেশন চালু করুন
                  </button>
                </div>
              )}

            {siteAnnouncement && (
              <div className="notif-announcement-card">
                <strong>📢 ঘোষণা:</strong> {siteAnnouncement}
              </div>
            )}

            {notifications.length === 0 ? (
              <div className="dropdown-empty">এখনো কোনো নোটিফিকেশন আসেনি</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`user-notif-item type-${n.type || 'info'}`}>
                  <strong>{n.title}</strong>
                  <p>{n.body}</p>
                  <div className="row-between">
                    <small>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</small>
                    {n.link && (
                      <a href={n.link} target="_blank" rel="noreferrer" className="notif-link">
                        খুলুন →
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Super Admin Control Panel Modal (Auto-opens on login for tusharmehmed1@gmail.com) */}
      {currentUser?.isAdmin && (
        <Suspense fallback={null}>
          <AdminPanelModal
            isOpen={adminModalOpen}
            onClose={() => setAdminModalOpen(false)}
            currentUser={currentUser}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      <CharacterImportModal
        isOpen={charImportOpen}
        onClose={() => setCharImportOpen(false)}
        onImported={handleCharacterImported}
      />

      <ApiExplorerModal
        isOpen={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        currentProject={project}
      />

      {assetDrag && (
        <div
          className={`asset-drag-ghost ${assetDrag.target ? 'can-drop' : ''}`}
          style={{ left: assetDrag.x, top: assetDrag.y }}
        >
          <strong>{assetDrag.label}</strong>
          <span>
            {assetDrag.target?.kind === 'timeline'
              ? `Drop @ ${formatTimeMMSS(assetDrag.target.sec)}`
              : assetDrag.target?.kind === 'stage'
              ? 'Drop on Stage'
              : 'Timeline / Stage-e chharun'}
          </span>
        </div>
      )}

      {toast && <div className={`studio-toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
