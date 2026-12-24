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
} from 'lucide-react';
import {
  fetchCatalog,
  fetchProjects,
  fetchProjectById,
  createProject,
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
import { getDeviceStorageStats } from './localDeviceStore';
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
import { createStageScale } from './engine/stageScale';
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
import { MAX_DURATION, getScenes, pasteClips, splitAt } from './engine/timelineEdit';
import TimelinePanel, { formatTimeMMSS } from './components/TimelinePanel';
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
  { id: 'auto', label: '✨ Auto / Model Default Voice (Recommended)' },
  { id: 'alloy', label: 'Alloy (OpenAI Balanced)' },
  { id: 'nova', label: 'Nova (OpenAI Warm Female)' },
  { id: 'shimmer', label: 'Shimmer (OpenAI Clear Female)' },
  { id: 'echo', label: 'Echo (OpenAI Smooth Male)' },
  { id: 'onyx', label: 'Onyx (OpenAI Deep Male)' },
  { id: 'fable', label: 'Fable (OpenAI Storyteller)' },
  { id: 'coral', label: 'Coral (OpenAI Expressive)' },
  { id: 'sage', label: 'Sage (OpenAI Calm)' },
];

const WEATHER_OPTIONS = [
  { id: 'clear', label: '☀️ Clear' },
  { id: 'rain', label: '🌧️ Brishti (Rain)' },
  { id: 'fog', label: '🌫️ Kuasha (Fog)' },
  { id: 'fireflies', label: '✨ Jonaki / Lights' },
  { id: 'petals', label: '🌸 Phul Brishti' },
];

const MOOD_TINTS = [
  { id: 'none', label: 'Natural' },
  { id: 'warm', label: 'Golden Warm' },
  { id: 'cool', label: 'Cinema Cool' },
  { id: 'vintage', label: 'Vintage Gram' },
  { id: 'vibrant', label: 'Vibrant Pop' },
];

const VEHICLE_OPTIONS = [
  { id: 'auto', label: '✨ Auto (Scene)' },
  { id: 'micro', label: '🚐 মাইক্রো (Micro)' },
  { id: 'bus', label: '🚌 বাস (Bus)' },
  { id: 'truck', label: '🚚 ট্রাক (Truck)' },
  { id: 'train', label: '🚆 ট্রেন (Train)' },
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

function connectVoiceNodeWithFx(audioCtx, srcNode, destNode, clip, characterId) {
  srcNode.connect(destNode);
  if (clip?.voiceFx === 'ghost-echo' || characterId === 'nishir-bhoot') {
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

export default function App() {
  // Google Authentication, Admin Panel & Firebase Notification State
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [accessDeniedInfo, setAccessDeniedInfo] = useState(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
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
  const lastSavedRef = useRef(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);

  // Studio Navigation State
  const [leftTab, setLeftTab] = useState('templates');
  const [inspectorTab, setInspectorTab] = useState('character'); // 'character' | 'scene'
  const [mobilePanel, setMobilePanel] = useState('timeline'); // 'assets' | 'timeline' | 'character' | 'scene' | 'preview'
  const [mobileStageCompact, setMobileStageCompact] = useState(false);
  const [voiceTab, setVoiceTab] = useState('ai'); // 'ai' | 'mic'
  const [sceneCategory, setSceneCategory] = useState('All');
  const [genderFilter, setGenderFilter] = useState('all');
  const [selectedActorId, setSelectedActorId] = useState(null);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [selectedPropId, setSelectedPropId] = useState(null);
  const [selectedSceneClipId, setSelectedSceneClipId] = useState(null);
  const [assetDrag, setAssetDrag] = useState(null);
  const justDraggedRef = useRef(false);
  const projectRef = useRef(null);
  projectRef.current = project;
  const history = useProjectHistory(project, setProject);
  const [loadCount, setLoadCount] = useState(0); // counts opened projects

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
  const [isSaving, setIsSaving] = useState(false);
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
      { label: 'ব্রাউজার', options: [{ id: 'browser', label: 'Free Browser Voice (key লাগে না)' }] },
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
        if (usr?.isAdmin) {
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
        setCatalog(cat);
        setCustomCharacters(cat.customCharacters || []);
        setSavedProjects(projs);
        setDeviceStorageMB(storageEst.usedMB || 0);

        if (cat.templates && cat.templates.length > 0) {
          const starter = JSON.parse(JSON.stringify(cat.templates[0]));
          starter.id = null;
          starter.isTemplate = false;
          starter.sceneSettings = {
            ...DEFAULT_SCENE_SETTINGS,
            ...(starter.sceneSettings || {}),
          };
          history.reset();
          setProject(starter);
          setLoadCount((n) => n + 1);
          const firstActor = starter.actors?.[0];
          setSelectedActorId(firstActor?.instanceId || null);
          setSelectedBlockId(firstActor?.blocks?.[0]?.id || null);
        }
      } catch (err) {
        if (active) showToast('Could not load studio catalog', 'error');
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
    if (soundClips.length && project?.soundEffects !== false) prepareSounds(soundClips);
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
    if (canvas.width !== Math.round(STAGE_WIDTH * px)) {
      canvas.width = Math.round(STAGE_WIDTH * px);
      canvas.height = Math.round(STAGE_HEIGHT * px);
    }
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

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
      if (layer.canvas.width !== canvas.width) {
        layer.canvas.width = canvas.width;
        layer.canvas.height = canvas.height;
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
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.restore();
    } else {
      renderSceneBackground(ctx, scene, frameTimeOfDay, animT, frameSceneSettings, { clock, traffic: false });
    }

    // 2. Movement Path Preview in Edit Mode
    if (!isPlaying && selectedActor && selectedBlock) {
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
    const allProps = (proj.props || []).filter(
      (p) => renderTime >= (p.startTime ?? 0) && renderTime < (p.endTime ?? Infinity)
    );
    allProps
      .filter((p) => p.propId?.startsWith('wooden-'))
      .forEach((prop) => {
        renderProp(ctx, prop, propsMap, !isPlaying && selectedPropId === prop.instanceId);
      });

    // 4. Lifelike Rigged Characters
    const evaluatedActors = (proj.actors || []).filter((a) => !a.hidden).map((actor) => {
      const evalState = evaluateActorAtTime(actor, renderTime);
      return { actor, evalState };
    });
    evaluatedActors.sort((a, b) => a.evalState.y - b.evalState.y);
    const drawProp = (prop) =>
      renderProp(ctx, prop, propsMap, !isPlaying && selectedPropId === prop.instanceId);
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
        renderProp(ctx, prop, propsMap, !isPlaying && selectedPropId === prop.instanceId);
      });

    // 5. Foreground Parallax Layer, Weather & Mood Tint
    renderSceneForegroundAndAtmosphere(ctx, scene, frameTimeOfDay, animT, frameSceneSettings);

    ctx.restore();

    // 6. Screen-Space Progressive 2-Line Cinema Subtitles
    if (proj.showSubtitles !== false && activeDialogues.length > 0) {
      const latest = activeDialogues[activeDialogues.length - 1];
      const allWords = String(latest.text || '').trim().split(/\s+/).filter(Boolean);

      if (allWords.length > 0) {
        // Even parts, so no single word is left alone at the end
        const wordsPerChunk = Math.ceil(allWords.length / Math.ceil(allWords.length / 14));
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
        ctx.font = '600 16.5px "Hind Siliguri", Inter, sans-serif';
        const maxLineW = 780;

        const chunkWords = chunkText.split(' ');
        const cached = subtitleCacheRef.current;
        const isCached = cached.text === chunkText;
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
        const visibleLines = lines.slice(0, 2);

        const widestLine = isCached
          ? cached.widest
          : Math.max(...visibleLines.map((ln) => ctx.measureText(ln).width));
        if (!isCached) {
          subtitleCacheRef.current = { text: chunkText, lines: visibleLines, widest: widestLine };
        }
        const boxW = Math.min(860, widestLine + 38);
        const lineH = 23;
        const boxH = visibleLines.length * lineH + 16;
        const boxX = (STAGE_WIDTH - boxW) / 2;
        const boxY = STAGE_HEIGHT - boxH - 16;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 10);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        visibleLines.forEach((ln, idx) => {
          ctx.fillText(ln, STAGE_WIDTH / 2, boxY + 10 + idx * lineH + lineH / 2 - 2);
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
        const isVisible = canvasRef.current?.offsetParent !== null;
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

  // Camera-aware Canvas Pointer/Touch/Mouse Coordinates
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ptSrc = e.touches?.[0] || e.changedTouches?.[0] || e;
    const rawX = ((ptSrc.clientX - rect.left) / Math.max(1, rect.width)) * STAGE_WIDTH;
    const rawY = ((ptSrc.clientY - rect.top) / Math.max(1, rect.height)) * STAGE_HEIGHT;
    const zoom = Number(currentSceneSettings.cameraZoom) || 1.0;
    const panX = Number(currentSceneSettings.cameraPanX) || 0;
    return {
      x: Math.round((rawX - STAGE_WIDTH / 2) / zoom + STAGE_WIDTH / 2 + panX),
      y: Math.round((rawY - STAGE_HEIGHT / 2) / zoom + STAGE_HEIGHT / 2),
    };
  };

  const handleCanvasPointerDown = (e) => {
    if (!project || isPlaying) return;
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

    // Small things win over people, big ones (cow, bed, bicycle) only where nobody stands
    const grabProp = (big) => {
      const pad = isTouch ? 14 : 5;
      const now = currentTimeRef.current;
      for (let i = (project.props || []).length - 1; i >= 0; i--) {
        const pr = project.props[i];
        if (Boolean(ITEMS[pr.propId]?.stage) !== big) continue;
        if (now < (pr.startTime ?? 0) || now >= (pr.endTime ?? Infinity)) continue;
        const b = propBox(pr);
        const [dx, dy] = [pt.x - pr.x, pt.y - pr.y];
        if (dx < b.l - pad || dx > b.r + pad || dy < b.t - pad || dy > b.b + pad) continue;
        capture();
        setSelectedPropId(pr.instanceId);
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

    for (let i = (project.actors || []).length - 1; i >= 0; i--) {
      const actor = project.actors[i];
      const ev = evaluateActorAtTime(actor, currentTimeRef.current);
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
        setSelectedActorId(actor.instanceId);
        const targetBlk = ev.activeBlock || actor.blocks?.[0] || null;
        setSelectedBlockId(targetBlk?.id || null);
        setInspectorTab('character');
        setMobilePanel((prev) => (prev === 'scene' ? 'character' : prev));

        dragStateRef.current = {
          pointerId: e.pointerId,
          type: 'actor',
          actorId: actor.instanceId,
          blockId: targetBlk?.id || null,
          offsetX: pt.x - ev.x,
          offsetY: pt.y - ev.y,
        };
        return;
      }
    }

    if (grabProp(true)) return;
    setSelectedPropId(null);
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
    } else if (drag.type === 'prop') {
      const nx = Math.max(25, Math.min(STAGE_WIDTH - 25, pt.x - drag.offsetX));
      const ny = Math.max(40, Math.min(STAGE_HEIGHT - 15, pt.y - drag.offsetY));
      setProject((prev) => ({
        ...prev,
        props: prev.props.map((p) =>
          p.instanceId === drag.propInstanceId ? { ...p, x: nx, y: ny } : p
        ),
      }));
    } else if (drag.type === 'actor') {
      const nx = Math.max(45, Math.min(STAGE_WIDTH - 45, pt.x - drag.offsetX));
      const ny = Math.max(260, Math.min(STAGE_HEIGHT - 14, pt.y - drag.offsetY));
      setProject((prev) => ({
        ...prev,
        actors: prev.actors.map((a) => {
          if (a.instanceId !== drag.actorId) return a;
          const updatedBlocks = (a.blocks || []).map((b) => {
            if (b.id !== drag.blockId) return b;
            const wasStationary =
              Math.abs((b.toX ?? b.fromX) - b.fromX) < 4 &&
              Math.abs((b.toY ?? b.fromY) - b.fromY) < 4;
            return {
              ...b,
              fromX: nx,
              fromY: ny,
              ...(wasStationary ? { toX: nx, toY: ny } : {}),
            };
          });
          return { ...a, x: nx, y: ny, blocks: updatedBlocks };
        }),
      }));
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
  const handleLoadTemplate = (tpl, opts = {}) => {
    stopAllAudio();
    setIsPlaying(false);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    const copy = JSON.parse(JSON.stringify(tpl));
    copy.id = null;
    copy.isTemplate = false;
    copy.sceneSettings = {
      ...DEFAULT_SCENE_SETTINGS,
      ...(copy.sceneSettings || {}),
    };
    history.reset();
    setProject(copy);
    setLoadCount((n) => n + 1);
    setSelectedSceneClipId(copy.sceneClips?.[0]?.id || null);
    const first = copy.actors?.[0];
    setSelectedActorId(first?.instanceId || null);
    setSelectedBlockId(first?.blocks?.[0]?.id || null);
    if (opts.openTimeline) {
      setMobilePanel('timeline');
    }
    if (opts.autoPlay) {
      ensureUnlockedAudioCtx();
      setTimeout(() => setIsPlaying(true), 60);
    }
    showToast(`Loaded: ${tpl.title}`);
  };

  const handleAddCharacterToScene = (charMeta, startAt = 0) => {
    if (!project) return;
    const scene = sceneMap[project.sceneId];
    const blkStart = Math.max(0, Math.min(MAX_VIDEO_DURATION - 2, Number(startAt) || 0));
    const groundY = scene?.groundY || 440;
    const count = project.actors?.length || 0;
    const spawnX = Math.min(820, 240 + (count % 5) * 130);
    const instanceId = `actor-${Date.now().toString(36)}`;
    const blockId = `blk-${Date.now().toString(36)}`;

    const newActor = {
      instanceId,
      characterId: charMeta.id,
      name: charMeta.name,
      x: spawnX,
      y: groundY,
      scale: charMeta.defaultScale || 1.0,
      flipX: count % 2 === 1,
      colors: { ...(charMeta.defaultColors || {}) },
      ...(charMeta.isCustom
        ? {
            customCharMeta: charMeta,
            mouthOverlay: { ...(charMeta.mouthOverlay || { enabled: true, x: 0, y: 0, scale: 1 }) },
          }
        : {}),
      blocks: [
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

    setProject((prev) => ({
      ...prev,
      duration: Math.min(
        MAX_VIDEO_DURATION,
        Math.max(Number(prev.duration) || 12, Math.ceil(blkStart + 5))
      ),
      actors: [...(prev.actors || []), newActor],
    }));
    setSelectedActorId(instanceId);
    setSelectedBlockId(blockId);
    setInspectorTab('character');
    showToast(`${charMeta.name} added to scene!`);
  };

  const handleAddPropToScene = (propMeta) => {
    const instanceId = `prop-${Date.now().toString(36)}`;
    setProject((prev) => ({
      ...prev,
      props: [
        ...(prev.props || []),
        {
          instanceId,
          propId: propMeta.id,
          x: 480,
          y: ITEMS[propMeta.id]?.stage ? 440 : 425,
          scale: propMeta.defaultScale || 1,
        },
      ],
    }));
    setSelectedPropId(instanceId);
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

  const handleAddBlockToActor = (actorId) => {
    history.mark();
    setProject((prev) => {
      const currentTotal = Math.min(MAX_VIDEO_DURATION, Number(prev.duration) || 12);
      let newBlkId = null;

      const nextActors = prev.actors.map((a) => {
        if (a.instanceId !== actorId) return a;
        const sorted = [...(a.blocks || [])].sort((x, y) => x.startTime - y.startTime);
        const last = sorted[sorted.length - 1];
        const rawEnd = last ? Number((last.startTime + last.duration).toFixed(2)) : 0;
        const startT = Math.min(MAX_VIDEO_DURATION - 1, rawEnd);
        const dur = Math.min(5, Math.max(2, MAX_VIDEO_DURATION - startT));
        const startX = last ? last.toX ?? a.x : a.x;
        const startY = last ? last.toY ?? a.y : a.y;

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
      characterRole: charMeta?.role || '',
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
      showToast(`Free Browser TTS Voice & Lip-Sync applied! (${phonetic.duration}s)`);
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
      showToast('Enter your OpenRouter API key first', 'error');
      return;
    }
    if (!selectedOrModelId) {
      showToast('Connect API key and select a model from the list', 'error');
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
        characterRole: charMeta?.role || '',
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
        showToast(`OpenRouter Voice Audio & Auto Lip-Sync generated!`);
      } else {
        // B) Free OpenRouter AI Model generated dialogue -> voice & lip-sync via Browser TTS!
        const aiLine = resp.dialogue || selectedBlock.dialogue || 'Hello!';
        if (aiVoiceOn) await applyAiVoice(aiLine);
        else applyPhoneticBrowserTTS(aiLine);
        setVoicePrompt('');
        showToast(`Free OpenRouter AI Dialogue + TTS Lip-Sync applied!`);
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

      showToast(`Mic Auto Lip-Sync ready! (${analyzed.lipSyncEnvelope.length} mouth frames)`);
    } catch (err) {
      showToast('Voice upload failed: ' + err.message, 'error');
    } finally {
      setIsProcessingVoice(false);
    }
  };

  const handleStartMicRecord = async () => {
    if (!selectedActor || !selectedBlock) {
      showToast('Select a character block first', 'error');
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
      showToast('Mic access unavailable — use Browser TTS, OpenRouter, or Upload Audio!', 'error');
    }
  };

  const handleStopMicRecord = async () => {
    if (!micRecorderRef.current) return;
    setIsRecordingMic(false);
    setLiveMicFrame({ viseme: 'closed', level: 0 });
    try {
      const result = await micRecorderRef.current.stop();
      micRecorderRef.current = null;
      await attachAnalyzedVoiceToSelectedBlock(result, 1.0);
    } catch (err) {
      showToast('Could not process recording: ' + err.message, 'error');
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
      showToast('Invalid audio file format', 'error');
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
  /** Returns true when the project is stored. */
  const handleSaveProject = async () => {
    if (!project) return false;
    setIsSaving(true);
    try {
      let saved;
      if (project.id && !project.isTemplate) {
        saved = await updateProject(project.id, project);
      } else {
        saved = await createProject(project);
      }
      history.ignoreNext();
      lastSavedRef.current = saved;
      setProject(saved);
      const [list, storageEst] = await Promise.all([fetchProjects(), getDeviceStorageStats()]);
      setSavedProjects(list);
      setDeviceStorageMB(storageEst.usedMB || 0);
      showToast('Saved locally on your Phone/Browser Storage (Zero Server Load)!');
      return true;
    } catch (err) {
      showToast('Save failed: ' + err.message, 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const openNewStory = () => {
    if (isExporting) return;
    stopAllAudio();
    setIsPlaying(false);
    setProjectsMenuOpen(false);
    setNewStoryOpen(true);
  };

  /** Opens an empty story. Returns false when the old one had to be saved first and could not be. */
  const handleCreateStory = async ({ title, sceneId, duration }, saveFirst) => {
    if (saveFirst && !(await handleSaveProject())) return false;
    history.reset();
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setProject({
      id: null,
      isTemplate: false,
      title,
      description: '',
      sceneId,
      timeOfDay: 'day',
      duration,
      showSubtitles: true,
      sceneSettings: { ...DEFAULT_SCENE_SETTINGS },
      sceneClips: [{ id: 'sc-1', sceneId, startTime: 0, duration }],
      props: [],
      actors: [],
    });
    setLoadCount((n) => n + 1);
    setSelectedSceneClipId('sc-1');
    setSelectedActorId(null);
    setSelectedBlockId(null);
    setLeftTab('characters');
    setMobilePanel('assets');
    setNewStoryOpen(false);
    showToast('নতুন গল্প তৈরি। এবার একটা চরিত্র বেছে নিন');
    return true;
  };

  const handleOpenSavedProject = async (projId) => {
    try {
      const full = await fetchProjectById(projId);
      stopAllAudio();
      setIsPlaying(false);
      setCurrentTime(0);
      full.sceneSettings = {
        ...DEFAULT_SCENE_SETTINGS,
        ...(full.sceneSettings || {}),
      };
      history.reset();
      setProject(full);
      setLoadCount((n) => n + 1);
      setSelectedActorId(full.actors?.[0]?.instanceId || null);
      setSelectedBlockId(full.actors?.[0]?.blocks?.[0]?.id || null);
      setProjectsMenuOpen(false);
      showToast(`Opened "${full.title}"`);
    } catch (err) {
      showToast('Failed to load project', 'error');
    }
  };

  const handleDeleteSavedProject = async (e, projId) => {
    e.stopPropagation();
    try {
      await deleteProject(projId);
      setSavedProjects((prev) => prev.filter((p) => p.id !== projId));
      showToast('Deleted project');
    } catch {}
  };

  // -------------------------------------------------------------------------
  // Video Export (.webm / .mp4 Canvas + Mixed AI Audio Tracks up to 20 Minutes)
  // -------------------------------------------------------------------------
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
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
      if (project.soundEffects !== false) await prepareSounds(soundClips);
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
        setIsExporting(false);
        exportRecorderRef.current = null;
        showToast(`✅ ভিডিও ও AI ভয়েস এক্সপোর্ট সম্পন্ন হয়েছে (.${ext})!`);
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
      showToast('Export failed: ' + err.message, 'error');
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
    if (sceneCategory === 'All') return catalog.scenes;
    return catalog.scenes.filter((s) => s.category === sceneCategory);
  }, [catalog.scenes, sceneCategory]);

  const handleCharacterImported = (createdChar) => {
    setCustomCharacters((prev) => [createdChar, ...prev]);
    setLeftTab('characters');
    setGenderFilter('all');
    if (project) {
      handleAddCharacterToScene(createdChar);
    } else {
      showToast(`Imported character "${createdChar.name}"!`);
    }
  };

  const handleDeleteCustomCharacter = async (e, charObj) => {
    e.stopPropagation();
    try {
      await deleteCustomCharacter(charObj.id);
      setCustomCharacters((prev) => prev.filter((c) => c.id !== charObj.id));
      showToast(`Deleted custom character "${charObj.name}"`);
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
        defaultColors: charObj.defaultColors,
        imageDataUrl,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${charObj.name.replace(/\s+/g, '-').toLowerCase()}.toongram-char.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Could not export character JSON', 'error');
    }
  };

  const handleLogout = async () => {
    stopAllAudio();
    setIsPlaying(false);
    await logoutUserSession();
    setCurrentUser(null);
    setProject(null);
  };

  const filteredCharacters = useMemo(() => {
    if (genderFilter === 'all') return allCharacters;
    if (genderFilter === 'custom') return customCharacters;
    return allCharacters.filter((c) => c.gender === genderFilter);
  }, [allCharacters, customCharacters, genderFilter]);

  const activeSceneMeta =
    sceneMap[activeSceneClip?.sceneId] || sceneMap[project?.sceneId] || catalog.scenes[0];

  // ---------------- Multi-Scene Timeline Helpers ----------------
  const handleSelectSceneCard = (sceneId) => {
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
    showToast('Scene added to timeline!');
  };

  const handleTimelineEdit = (next) => {
    history.mark();
    setProject(next);
  };

  const handleUndoRedo = (step) => {
    stopAllAudio();
    setIsPlaying(false);
    step();
  };

  const handleTogglePlay = () => {
    ensureUnlockedAudioCtx();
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
      showToast('🔔 Firebase Push Notifications সক্রিয় হয়েছে!');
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
        <p>Checking Google Account Session...</p>
      </div>
    );
  }

  if (accessDeniedInfo) {
    return (
      <div className="auth-gate-screen">
        <div className="auth-card">
          <h2 style={{ marginBottom: 10 }}>
            {accessDeniedInfo.blocked ? '🚫 Account Restricted' : '🛠️ Maintenance Mode'}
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
            Back to Google Sign-In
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
          if (usr?.isAdmin) {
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
        <h2>Welcome, {currentUser.name}!</h2>
        <p>Loading your 2D Animation Workspace & Custom Characters...</p>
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
              {catalog.scenes.length} Pro Scenes • {allCharacters.length} Chars • Auto Lip-Sync
            </span>
          </div>
        </div>

        <div className="project-title-box">
          <input
            type="text"
            className="project-title-input"
            value={project?.title || ''}
            onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))}
            placeholder="Animation Title..."
          />
        </div>

        <div className="header-controls">
          <div className="segmented-ctrl" title="Scene Lighting / Time of Day">
            <button
              className={effectiveTimeOfDay === 'day' ? 'active' : ''}
              onClick={() => handleSetTimeOfDay('day')}
            >
              <Sun size={14} /> Day
            </button>
            <button
              className={effectiveTimeOfDay === 'sunset' ? 'active' : ''}
              onClick={() => handleSetTimeOfDay('sunset')}
            >
              <Sunset size={14} /> Bikel
            </button>
            <button
              className={effectiveTimeOfDay === 'night' ? 'active' : ''}
              onClick={() => handleSetTimeOfDay('night')}
            >
              <Moon size={14} /> Night
            </button>
          </div>

          <button
            className={`btn-secondary or-header-btn ${orConnectedInfo || ownAzure || ownCartesia ? 'connected' : ''}`}
            onClick={() => {
              if (!selectedActorId && project?.actors?.length > 0) {
                setSelectedActorId(project.actors[0].instanceId);
                setSelectedBlockId(project.actors[0].blocks?.[0]?.id || null);
              }
              setInspectorTab('character');
              setMobilePanel('character');
              setVoiceTab('ai');
              setOrKeyModalOpen(true);
            }}
            title="Free Voice API: Azure ও OpenRouter key বসান"
          >
            <KeyRound size={14} />
            <span style={{ whiteSpace: 'nowrap' }}>Free Voice API</span>
          </button>

          <button
            className={`btn-ghost desktop-scene-btn ${
              inspectorTab === 'scene' ? 'active-toggle' : ''
            }`}
            onClick={() => {
              setInspectorTab('scene');
              setMobilePanel('scene');
            }}
            title="Customize Scene Weather, Signboard, Camera & Details"
          >
            <Sliders size={15} /> Scene Setup
          </button>

          <button
            className={`btn-ghost subtitle-btn ${project?.showSubtitles !== false ? 'active-toggle' : ''}`}
            onClick={() =>
              setProject((p) => ({ ...p, showSubtitles: p.showSubtitles === false }))
            }
            title="Toggle Dialogue Subtitles on Video"
          >
            <Subtitles size={15} /> <span>Subtitles</span>
          </button>

          <button type="button" className="btn-primary btn-new-story" onClick={openNewStory} disabled={isExporting} title="খালি একটা গল্প শুরু করুন">
            <FilePlus2 size={15} /> নতুন গল্প
          </button>

          <button
            className="btn-secondary"
            onClick={() => setProjectsMenuOpen((o) => !o)}
          >
            <FolderOpen size={15} /> Saved ({savedProjects.length})
          </button>

          <button
            className="btn-secondary btn-save-hdr"
            onClick={handleSaveProject}
            disabled={isSaving}
            title="Saves directly into your Phone / Browser IndexedDB Storage"
          >
            <Save size={15} /> {isSaving ? 'Saving...' : 'Save'}
          </button>

          <button className="btn-secondary web-api-btn" title="Web API" aria-label="Web API" onClick={() => setApiModalOpen(true)}>
            <Code2 size={15} /> <span>Web API</span>
          </button>

          <button
            className="btn-primary btn-export-hdr"
            onClick={handleExportVideo}
            disabled={isExporting}
          >
            <Download size={15} /> {isExporting ? 'Recording...' : 'Export Video'}
          </button>

          {/* Super Admin Panel Button (Visible only to tusharmehmed1@gmail.com / Admins) */}
          {currentUser.isAdmin && (
            <button
              type="button"
              className="btn-admin-hdr"
              onClick={() => setAdminModalOpen(true)}
              title="Open Super Admin Control Panel"
            >
              <ShieldCheck size={15} /> <span>Admin Panel</span>
            </button>
          )}

          {/* Firebase & Live Notification Bell */}
          <button
            type="button"
            className="notif-bell-btn"
            onClick={handleToggleNotifMenu}
            title="Notifications"
          >
            <Bell size={16} />
            {unreadNotifCount > 0 && (
              <span className="notif-unread-badge">{unreadNotifCount}</span>
            )}
          </button>

          <div className="user-profile-chip" title={currentUser.email}>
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
              title="Sign out of Google account"
              onClick={handleLogout}
            >
              <LogOut size={13} />
            </button>
          </div>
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
              <span>Defaults</span>
            </button>
            <button
              className={leftTab === 'scenes' ? 'active' : ''}
              onClick={() => setLeftTab('scenes')}
            >
              <ImageIcon size={16} />
              <span>Scenes ({catalog.scenes.length})</span>
            </button>
            <button
              className={leftTab === 'characters' ? 'active' : ''}
              onClick={() => setLeftTab('characters')}
            >
              <Users size={16} />
              <span>Chars ({allCharacters.length})</span>
            </button>
            <button
              className={leftTab === 'props' ? 'active' : ''}
              onClick={() => setLeftTab('props')}
            >
              <Package size={16} />
              <span>Props</span>
            </button>
          </div>

          <div className="sidebar-content">
            {leftTab === 'templates' && (
              <div className="asset-list">
                <div className="panel-section-head">
                  <h4>🎬 রেডি স্টোরি ও টেমপ্লেট</h4>
                  <p>AI ভয়েসসহ ২ মিনিটের ৪টা আর ১ মিনিটের ৩টা গল্প। Timeline চাপলে দেখবেন কীভাবে বানানো, নিজের মতো বদলাতেও পারবেন</p>
                </div>
                <button type="button" className="btn-primary new-story-wide" onClick={openNewStory} disabled={isExporting}>
                  <FilePlus2 size={15} /> নতুন গল্প বানান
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
                          <span>{sceneCount} Scenes • {tpl.actors?.length || 0} Chars</span>
                          <span>{formatTimeMMSS(tpl.duration)}</span>
                        </div>
                        {tpl.isReadyStory ? (
                          <div className="ready-story-actions">
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => handleLoadTemplate(tpl, { autoPlay: true })}
                            >
                              <Play size={13} /> Play Story
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => handleLoadTemplate(tpl, { openTimeline: true })}
                              title="Load & view the full editing tracks on timeline"
                            >
                              <Clock size={13} /> Timeline
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary btn-full btn-sm"
                            onClick={() => handleLoadTemplate(tpl)}
                          >
                            Use & Customize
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
                  <div className="row-between">
                    <h4>{catalog.scenes.length} Detailed 2D Scenes</h4>
                    <button
                      className="btn-secondary btn-xs"
                      onClick={() => {
                        setInspectorTab('scene');
                        setMobilePanel('scene');
                      }}
                    >
                      <Sliders size={11} /> Customize
                    </button>
                  </div>
                  <div className="filter-pills wrap-pills">
                    {sceneCategories.map((cat) => (
                      <button
                        key={cat}
                        className={sceneCategory === cat ? 'active' : ''}
                        onClick={() => setSceneCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="drag-hint">🎬 Scene টেনে Timeline-এ ছাড়ুন অথবা “+ Timeline” চাপুন</p>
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
                        <span className="bn-sub">{sc.nameBn}</span>
                      </div>
                      <span className="cat-tag">{sc.category}</span>
                    </div>
                    <div className="scene-card-actions">
                      <button
                        type="button"
                        className="btn-secondary btn-xs btn-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddOrDropSceneOnTimeline(sc.id, null);
                        }}
                      >
                        <Plus size={12} /> Timeline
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
                    <h4>Characters ({allCharacters.length})</h4>
                    <button
                      type="button"
                      className="btn-primary btn-xs"
                      onClick={openCharacterImporterGuarded}
                    >
                      <UserPlus size={12} /> Import Character
                    </button>
                  </div>
                  <div className="filter-pills wrap-pills">
                    {[
                      { id: 'all', label: `All (${allCharacters.length})` },
                      { id: 'custom', label: `Imported (${customCharacters.length})` },
                      { id: 'male', label: 'Male' },
                      { id: 'female', label: 'Female' },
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
                    <p>এখনো কোনো কাস্টম ক্যারেক্টার ইমপোর্ট করা হয়নি।</p>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={openCharacterImporterGuarded}
                    >
                      <UserPlus size={14} /> Import PNG / Face / JSON
                    </button>
                  </div>
                )}

                <div className="char-grid">
                  {filteredCharacters.map((ch) => (
                    <div
                      key={ch.id}
                      className={`char-card ${ch.isCustom ? 'is-custom' : ''}`}
                      onPointerDown={startAssetDrag('character', ch.id, ch.name)}
                    >
                      {ch.isCustom && (
                        <div className="custom-char-card-top">
                          <span className="custom-badge">Custom</span>
                          <div className="custom-card-actions">
                            <button
                              type="button"
                              className="icon-tiny-btn"
                              title="Export character as .json"
                              onClick={(e) => handleExportCustomCharacterJson(e, ch)}
                            >
                              <Download size={11} />
                            </button>
                            <button
                              type="button"
                              className="icon-tiny-btn danger"
                              title="Delete custom character"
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
                          <Plus size={12} /> Add to Stage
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
                  <h4>Draggable Stage Props</h4>
                  <p>Add props and drag them anywhere on canvas</p>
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
                          updateSelectedProp({ startTime: Math.max(0, Number(e.target.value) || 0) })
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
                          updateSelectedProp({ endTime: Math.max(0.1, Number(e.target.value) || 0.1) })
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
                        onClick={() => updateSelectedProp({ startTime: undefined, endTime: undefined })}
                      >
                        পুরো ভিডিওতে
                      </button>
                    </div>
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
                    <Trash2 size={14} /> Remove Selected Prop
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
          <div
            className="canvas-frame-wrap"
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
                  🎬 ভিডিও ও AI ভয়েস এক্সপোর্ট হচ্ছে:{' '}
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
                  Save Now
                </button>
              </div>
            )}
            {isRecordingMic && (
              <div className="live-mic-banner">
                <span className="rec-dot" />
                <span>
                  Recording Mic — Speak now! Mouth Viseme:{' '}
                  <strong>{liveMicFrame.viseme.toUpperCase()}</strong>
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

          <div className="stage-transport-bar">
            <div className="transport-left">
              <button
                className="icon-btn"
                title="Restart from 0s"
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
                <span className="play-btn-txt">{isPlaying ? 'Pause' : 'Play'}</span>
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
              <label className="loop-check">
                <input
                  type="checkbox"
                  checked={loopPlayback}
                  onChange={(e) => setLoopPlayback(e.target.checked)}
                />
                <span>Loop</span>
              </label>
              <label className="loop-check" title="গাড়ি, পাখি, ভূতুড়ে শব্দ। ভিডিওতেও থাকবে">
                <input
                  type="checkbox"
                  checked={project?.soundEffects !== false}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setProject((p) => ({ ...p, soundEffects: on }));
                  }}
                />
                <span>ইফেক্ট</span>
              </label>
              {mobilePanel !== 'preview' && (
                <button
                  type="button"
                  className="icon-btn mobile-stage-size-btn"
                  title={mobileStageCompact ? 'Expand Stage Canvas' : 'Compact Stage Canvas'}
                  onClick={() => setMobileStageCompact((c) => !c)}
                >
                  {mobileStageCompact ? <Maximize2 size={15} /> : <Minimize2 size={15} />}
                </button>
              )}
            </div>
          </div>

          {/* 1-Click Ready Stories Quick Bar (Visible on Mobile & Desktop!) */}
          {(catalog.templates || []).some((t) => t.isReadyStory) && (
            <div className="ready-stories-quickbar">
              <span className="rs-quick-label">🎬 রেডি স্টোরি:</span>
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
                      title={`${st.title} — টাইমলাইনে এডিট দেখুন ও প্লে করুন`}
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
              <Users size={14} /> Character & Voice
            </button>
            <button
              className={inspectorTab === 'scene' ? 'active' : ''}
              onClick={() => {
                setInspectorTab('scene');
                setMobilePanel('scene');
              }}
            >
              <Sliders size={14} /> Scene Customizer
            </button>
          </div>

          {inspectorTab === 'scene' ? (
            /* ================= SCENE CUSTOMIZER PANEL ================= */
            <div className="inspector-scroll">
              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>
                    <ImageIcon size={15} className="accent-icon" />{' '}
                    {activeSceneMeta?.name || 'Scene'}
                  </h5>
                  <button
                    className="link-reset-btn"
                    onClick={() => updateSceneSettings({ ...DEFAULT_SCENE_SETTINGS })}
                  >
                    <RefreshCw size={11} /> Reset Scene
                  </button>
                </div>

                <label className="field-label">
                  Custom Scene Signboard / Board / Banner Text
                </label>
                <input
                  type="text"
                  className="studio-input"
                  placeholder="e.g. 'বন্ধু চায়ের দোকান', 'শুভ বিবাহ', 'গণিত ক্লাস'..."
                  value={currentSceneSettings.customSignText || ''}
                  onChange={(e) =>
                    updateSceneSettings({ customSignText: e.target.value })
                  }
                />
                <small className="helper-note">
                  Scene-er signboard, station name, chalkboard ba wooden signpost-e live dekhabe!
                </small>
              </section>

              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>🚐 যানবাহন ও আসবাব (Vehicles & Furniture)</h5>
                </div>

                <label className="field-label">
                  সিনারিতে গাড়ি বা ট্রেন নির্বাচন করুন (Micro / Bus / Truck / Train)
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
                  গাড়ি বা ট্রেন চলবে নাকি থেমে থাকবে? (Motion State)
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
                    <span>🪑 সিনারির টেবিল, চেয়ার ও বেঞ্চি (Tables, Chairs & Benches)</span>
                  </label>
                </div>
              </section>

              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>
                    <CloudRain size={15} className="accent-icon" /> Weather & Atmosphere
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
                  Cinema Color Grading / Mood Tint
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

              <section className="inspector-card">
                <div className="inspector-card-head">
                  <h5>Camera Zoom & Framing</h5>
                  <button
                    className="link-reset-btn"
                    onClick={() =>
                      updateSceneSettings({ cameraZoom: 1.0, cameraPanX: 0 })
                    }
                  >
                    1.0x Center
                  </button>
                </div>

                <div className="tts-sliders-row">
                  <div>
                    <span>Zoom: {Number(currentSceneSettings.cameraZoom).toFixed(2)}x</span>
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
                    <span>Pan X: {currentSceneSettings.cameraPanX}px</span>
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
                  <h5>Rich Scene Details & Parallax Layers</h5>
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
                    <span>Extra Props & Architecture (Rickshaw, Ghat, Fan, Shelves)</span>
                  </label>

                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={currentSceneSettings.showForeground !== false}
                      onChange={(e) =>
                        updateSceneSettings({ showForeground: e.target.checked })
                      }
                    />
                    <span>Foreground Parallax Layer (Grass, Flowers, Lamps, Shells)</span>
                  </label>

                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={currentSceneSettings.showWildlife !== false}
                      onChange={(e) =>
                        updateSceneSettings({ showWildlife: e.target.checked })
                      }
                    />
                    <span>Flying Birds & Butterflies</span>
                  </label>
                </div>

                <div className="scale-inline" style={{ marginTop: 8 }}>
                  <span>
                    Cloud & Breeze Speed: {Number(currentSceneSettings.cloudSpeed).toFixed(1)}x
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
              <h4>Select or Add a Character</h4>
              <p>Canvas-er upore jekono character-e tap/click korun othoba Assets theke add korun.</p>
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
                <Plus size={14} /> Browse Characters
              </button>
            </div>
          ) : (
            /* ================= CHARACTER & VOICE INSPECTOR ================= */
            <div className="inspector-scroll">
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
                    title="Add character from library"
                  >
                    <Plus size={12} /> Char
                  </button>
                  <button
                    type="button"
                    className="quick-actor-pill add-pill"
                    onClick={openCharacterImporterGuarded}
                    title="Import your own custom character"
                  >
                    <UserPlus size={12} /> Import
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
                        #{idx + 1} {blk.action.toUpperCase()} ({formatTimeMMSS(blk.startTime)})
                      </button>
                    ))}
                    <button
                      type="button"
                      className="quick-block-pill add-pill"
                      onClick={() => handleAddBlockToActor(selectedActor.instanceId)}
                      title="Append next action block"
                    >
                      <Plus size={11} /> Action
                    </button>
                  </div>
                )}
              </div>

              {/* 1. Character Identity & Dress Color Customization */}
              <section className="inspector-card">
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
                        value={selectedActor.name}
                        onChange={(e) => updateSelectedActor({ name: e.target.value })}
                      />
                      <small>
                        {(
                          characterMap[selectedActor.characterId] ||
                          selectedActor.customCharMeta
                        )?.role || 'Character'}
                      </small>
                    </div>
                  </div>
                  <button
                    className="icon-danger-sm"
                    title="Remove character from scene"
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
                    <FlipHorizontal size={13} /> Flip Face
                  </button>
                  <div className="scale-inline">
                    <span>Size: {Number(selectedActor.scale || 1).toFixed(2)}x</span>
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
                      <span>Dress & Look Colors</span>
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
                        <RefreshCw size={11} /> Reset
                      </button>
                    </div>

                    <div className="color-pickers-row">
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.top || '#16a34a'}
                          onChange={(e) => updateActorColor('top', e.target.value)}
                        />
                        <span>Top</span>
                      </label>
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.bottom || '#1d4ed8'}
                          onChange={(e) => updateActorColor('bottom', e.target.value)}
                        />
                        <span>Bottom/Saree</span>
                      </label>
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.accent || '#facc15'}
                          onChange={(e) => updateActorColor('accent', e.target.value)}
                        />
                        <span>Accent</span>
                      </label>
                      <label>
                        <input
                          type="color"
                          value={selectedActor.colors?.hair || '#1c1917'}
                          onChange={(e) => updateActorColor('hair', e.target.value)}
                        />
                        <span>Hair</span>
                      </label>
                    </div>

                    <div className="quick-swatches">
                      {QUICK_COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          className="swatch-dot"
                          style={{ backgroundColor: hex }}
                          title="Quick apply dress top color"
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
                        <span>2D Lip-Sync Mouth Position</span>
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
                                <span>X ({mCfg.x || 0})</span>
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
                                <span>Y ({mCfg.y || 0})</span>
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
                                <span>Size ({Number(mCfg.scale || 1).toFixed(1)}x)</span>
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
                <section className="inspector-card">
                  <div className="inspector-card-head">
                    <h5>
                      Action ({formatTimeMMSS(selectedBlock.startTime)} –{' '}
                      {formatTimeMMSS(selectedBlock.startTime + selectedBlock.duration)})
                    </h5>
                    <button
                      className="link-danger-btn"
                      onClick={handleRemoveBlock}
                      title="Delete this timeline block"
                    >
                      Delete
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
                      Tip: Stage-er sobuj <strong>END</strong> circle-ta drag kore movement path set korun!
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
                      <label className="field-label">Expression</label>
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
                      <label className="field-label">Start (s)</label>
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
                      <label className="field-label">Duration (s)</label>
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
                      <Volume2 size={15} className="accent-icon" /> Voice & Auto Lip-Sync
                    </h5>
                    {selectedBlock.voiceClip && (
                      <span className="lipsync-ready-pill">Lip-Sync Ready</span>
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
                      Mic / File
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
                        <label className="field-label">Prompt / Idea</label>
                        <div className="lang-mini-tabs">
                          {[
                            { id: 'bn', label: 'বাংলা' },
                            { id: 'banglish', label: 'Banglish' },
                            { id: 'en', label: 'EN' },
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
                          placeholder="Topic: e.g. 'brishtir dine chayer adda'..."
                          value={voicePrompt}
                          onChange={(e) => setVoicePrompt(e.target.value)}
                        />
                        {!selectedOrModelId && (
                          <button
                            className="btn-secondary btn-xs"
                            onClick={handlePromptToDialogue}
                          >
                            Script
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <label className="field-label">Character Dialogue / Subtitle</label>
                  <textarea
                    rows={2}
                    className="studio-textarea"
                    placeholder="Character ki bolbe likhun..."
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
                              <span>Pitch: {Number(ttsPitch).toFixed(2)}</span>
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
                            <span>Speed: {Number(ttsRate).toFixed(2)}x</span>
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
                          Browser Free Voice ({browserVoices.length} available)
                        </label>
                        <select
                          className="studio-select"
                          value={selectedVoiceURI}
                          onChange={(e) => setSelectedVoiceURI(e.target.value)}
                        >
                          {browserVoices.length === 0 && (
                            <option value="">System Default Browser Voice</option>
                          )}
                          {browserVoices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              [{v.lang}] {v.name}
                            </option>
                          ))}
                        </select>

                        <div className="tts-sliders-row">
                          <div>
                            <span>Pitch: {Number(ttsPitch).toFixed(2)}</span>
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
                            <span>Speed: {Number(ttsRate).toFixed(2)}x</span>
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
                        <Wand2 size={14} /> Make Free Browser TTS Voice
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
                            <option value="custom">নিজের Voice ID...</option>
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
                          <Mic size={14} /> Record Mic
                        </button>
                      ) : (
                        <button className="btn-record stop" onClick={handleStopMicRecord}>
                          <Square size={14} /> Stop & Sync
                        </button>
                      )}

                      <label className="btn-secondary btn-upload-label">
                        <Upload size={14} /> Audio File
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
                          <Volume2 size={13} /> Preview ({selectedBlock.voiceClip.duration}s)
                        </button>
                        <span className="voice-mode-label">
                          {selectedBlock.voiceClip.mode === 'ai-voice'
                            ? `AI: ${voiceChoices.find((v) => v.id === selectedBlock.voiceClip.voiceId)?.label || 'ভয়েস'}`
                            : selectedBlock.voiceClip.mode === 'openrouter-audio'
                            ? `OR: ${selectedBlock.voiceClip.modelId?.split('/').pop()}`
                            : selectedBlock.voiceClip.mode === 'browser-tts'
                            ? selectedBlock.voiceClip.voiceName?.slice(0, 18) || 'Browser TTS'
                            : 'Mic / Audio'}
                        </span>
                        <button
                          className="icon-danger-sm"
                          title="Remove voice clip"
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

                      <div className="viseme-strip" title="25 FPS Extracted Mouth Shapes">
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
      />

      {/* MOBILE & TABLET BOTTOM STUDIO NAVIGATION */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Studio Navigation">
        <button
          type="button"
          className={mobilePanel === 'assets' ? 'active' : ''}
          onClick={() => setMobilePanel('assets')}
        >
          <Sparkles size={18} />
          <span>Assets</span>
        </button>
        <button
          type="button"
          className={mobilePanel === 'timeline' ? 'active' : ''}
          onClick={() => setMobilePanel('timeline')}
        >
          <Clock size={18} />
          <span>Timeline</span>
        </button>
        <button
          type="button"
          className={mobilePanel === 'character' ? 'active' : ''}
          onClick={() => {
            setInspectorTab('character');
            setMobilePanel('character');
          }}
        >
          <Users size={18} />
          <span>Character</span>
        </button>
        <button
          type="button"
          className={mobilePanel === 'scene' ? 'active' : ''}
          onClick={() => {
            setInspectorTab('scene');
            setMobilePanel('scene');
          }}
        >
          <Sliders size={18} />
          <span>Scene</span>
        </button>
        <button
          type="button"
          className={mobilePanel === 'preview' ? 'active' : ''}
          onClick={() =>
            setMobilePanel((prev) => (prev === 'preview' ? 'character' : 'preview'))
          }
        >
          <Maximize2 size={18} />
          <span>Stage</span>
        </button>
      </nav>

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
                Device Storage ({deviceStorageMB} MB)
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
              <div className="dropdown-empty">No saved projects yet</div>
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
                    {sp.sceneId} • {formatTimeMMSS(sp.duration)} • {sp.characterCount} chars
                  </small>
                </div>
                <button
                  className="icon-danger-sm"
                  onClick={(e) => handleDeleteSavedProject(e, sp.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {newStoryOpen && (
        <NewStoryModal
          scenes={catalog.scenes}
          unsaved={history.canUndo && project !== lastSavedRef.current}
          onCreate={handleCreateStory}
          onClose={() => setNewStoryOpen(false)}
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
                  <h3>Free Voice API</h3>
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
                    setMobilePanel('character');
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
                  title="Show/Hide Key"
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
                    ? 'Connecting & Loading Models...'
                    : 'Connect Key & Load Free Models'}
                </button>
                {orConnectedInfo && (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleDisconnectOpenRouter}
                  >
                    Disconnect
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
              <span>🔔 Notifications ({notifications.length})</span>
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
                  <span>ফোন বা ব্রাউজারে লাইভ Push Notification পেতে চালু করুন:</span>
                  <button
                    type="button"
                    className="btn-primary btn-xs btn-full"
                    onClick={handleEnablePushNotifications}
                  >
                    <Bell size={12} /> Enable Firebase Push
                  </button>
                </div>
              )}

            {siteAnnouncement && (
              <div className="notif-announcement-card">
                <strong>📢 Announcement:</strong> {siteAnnouncement}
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
                        Open →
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
