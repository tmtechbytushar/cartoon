// Voice Engine:
// 1. Free Prompt-to-Voice via Browser Native TTS (window.speechSynthesis) + Phonetic Auto Lip-Sync
// 2. Live Microphone Recorder with 25-FPS Frequency-to-Viseme Lip-Sync
// 3. Audio File Upload & Formant Synth Fallback

const ENVELOPE_FPS = 30;

// Live Real-Time Browser TTS Utterance State for Word-Locked Zero-Drift Lip-Sync
let liveBrowserTTSState = null;

// ---------------------------------------------------------------------------
// 1. Browser Built-in Free TTS (window.speechSynthesis) & Prompt-to-Voice
// ---------------------------------------------------------------------------

export function isBrowserTTSSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getBrowserTTSVoices() {
  if (!isBrowserTTSSupported()) return [];
  const raw = window.speechSynthesis.getVoices() || [];
  // Sort Bangla, Hindi/South-Asian & Natural voices first for convenience
  return [...raw].sort((a, b) => {
    const score = (v) => {
      const l = (v.lang || '').toLowerCase();
      const n = (v.name || '').toLowerCase();
      let s = 0;
      if (l.startsWith('bn')) s += 100;
      else if (l.includes('in')) s += 50;
      else if (l.startsWith('en')) s += 30;
      if (n.includes('natural') || n.includes('online') || n.includes('google')) s += 20;
      return s;
    };
    return score(b) - score(a);
  });
}

export function subscribeBrowserTTSVoices(callback) {
  if (!isBrowserTTSSupported()) return () => {};
  const emit = () => callback(getBrowserTTSVoices());
  emit();
  window.speechSynthesis.addEventListener?.('voiceschanged', emit);
  return () => {
    window.speechSynthesis.removeEventListener?.('voiceschanged', emit);
  };
}

export function pickBestVoiceForCharacter(voices, charMeta, preferredLang = 'auto', text = '') {
  if (!voices || voices.length === 0) return null;
  const hasBanglaScript = /[\u0980-\u09FF]/.test(text);
  const isFemale = charMeta?.gender === 'female';

  let pool = voices;
  if (preferredLang === 'bn' || (preferredLang === 'auto' && hasBanglaScript)) {
    const bnVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('bn'));
    if (bnVoices.length > 0) pool = bnVoices;
  } else if (preferredLang === 'en') {
    const enVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('en'));
    if (enVoices.length > 0) pool = enVoices;
  }

  const femaleHints = ['female', 'zira', 'hazel', 'susan', 'heera', 'tanishaa', 'nabanita', 'kalpana', 'aria', 'jenny', 'sonia'];
  const maleHints = ['male', 'david', 'mark', 'ravi', 'pradeep', 'bashkar', 'guy', 'ryan', 'george'];
  const hints = isFemale ? femaleHints : maleHints;

  const genderMatch = pool.find((v) => {
    const n = (v.name || '').toLowerCase();
    // "female" also holds the word "male"
    return hints.some((h) => (h === 'male' ? /(^|[^e])male/.test(n) : n.includes(h)));
  });

  return genderMatch || pool[0];
}

/**
 * Expands a short user Prompt / Topic into natural spoken character dialogue
 * (Supports Bangla Unicode, Banglish, or English!)
 */
export function generateDialogueFromPrompt({
  prompt = '',
  actorName = 'Rahim',
  characterRole = '',
  sceneName = 'Village',
  language = 'bn', // 'bn' | 'banglish' | 'en'
}) {
  const clean = prompt.trim();
  const lower = clean.toLowerCase();

  // Smart contextual templates keyed by common story topics + user prompt keywords
  if (language === 'bn') {
    if (!clean) {
      return `আসসালামু আলাইকুম, আমি ${actorName}। আজ আমাদের এই সুন্দর জায়গায় আপনাদের সবাইকে স্বাগতম!`;
    }
    if (lower.includes('cha') || lower.includes('চা') || lower.includes('bazar') || lower.includes('adda')) {
      return `এই যে ভাই, গরম গরম এক কাপ চা নিন! ${clean} নিয়ে আজকে জমিয়ে আড্ডা দেওয়া যাক।`;
    }
    if (lower.includes('school') || lower.includes('class') || lower.includes('পড়া') || lower.includes('exam')) {
      return `সবাই মনোযোগ দিয়ে শোনো, আজ আমরা ${clean} বিষয়ে খুব সহজ ও মজার কিছু কথা শিখব।`;
    }
    if (lower.includes('doctor') || lower.includes('hospital') || lower.includes('সুস্থ') || lower.includes('health')) {
      return `চিন্তার কোনো কারণ নেই। নিয়মিত বিশ্রাম নিলে এবং সঠিক নিয়ম মানলে ${clean} খুব দ্রুত ঠিক হয়ে যাবে।`;
    }
    if (lower.includes('biye') || lower.includes('বিয়ে') || lower.includes('dawat') || lower.includes('উৎসব')) {
      return `আজ আমাদের সবার জন্য দারুণ আনন্দের দিন! ${clean} উপলক্ষে আপনাদের সবাইকে আন্তরিক শুভেচ্ছা ও অভিনন্দন।`;
    }
    if (lower.includes('river') || lower.includes('নদী') || lower.includes('beach') || lower.includes('সমুদ্র') || lower.includes('বৃষ্টি')) {
      return `দেখো, চারপাশের প্রকৃতি আর ঠান্ডা বাতাস কী দারুণ লাগছে! ${clean} আমাদের মনটা একদম ভালো করে দেয়।`;
    }
    // If user typed a prompt topic, craft natural expressive Bangla speech around it
    if (clean.split(/\s+/).length <= 5 && !/[।?!]/.test(clean)) {
      return `শোনো সবাই, আজ আমি তোমাদের সাথে ${clean} নিয়ে খুব জরুরি ও দারুণ একটা কথা বলতে চাই!`;
    }
    return clean;
  }

  if (language === 'en') {
    if (!clean) {
      return `Hello everyone! I am ${actorName}. Welcome to ${sceneName}, let's start our story today!`;
    }
    if (clean.split(/\s+/).length <= 5 && !/[.?!]/.test(clean)) {
      return `Hey everyone, listen up! Today let's talk about ${clean} and see why it matters so much to all of us.`;
    }
    return clean;
  }

  // Banglish
  if (!clean) {
    return `Assalamu Alaikum shobai! Ami ${actorName}. Cholo ajke amader notun golpo shuru kori!`;
  }
  if (clean.split(/\s+/).length <= 5 && !/[.?!]/.test(clean)) {
    return `Shono bondhura, ajke amra ${clean} niye khub mojar ebong dorkari kichu kotha bolbo!`;
  }
  return clean;
}

/**
 * Parses Bangla Unicode, Banglish, and English text into a character-indexed
 * syllable viseme map + a 30-FPS natural phonetic lip-sync envelope.
 * Visemes: 'closed' | 'mm' | 'slight' | 'ee' | 'oh' | 'ah'
 */
function buildCharVisemeMap(text = '') {
  const n = text.length;
  const charVisemes = new Array(n).fill('slight');

  const isBanglaConsonant = (c) => /[\u0995-\u09B9\u09DC-\u09DF]/.test(c);
  const isBanglaBilabial = (c) => /[পফবভম]/.test(c);
  const isBanglaSibilant = (c) => /[চছজঝশষস]/.test(c);
  const isBanglaVowelSign = (c) => /[\u09BE-\u09CC\u09D7]/.test(c);

  for (let i = 0; i < n; i++) {
    const ch = text[i];
    const lower = ch.toLowerCase();
    const next = i + 1 < n ? text[i + 1] : '';
    const nextLower = next.toLowerCase();

    if (/\s/.test(ch)) {
      charVisemes[i] = 'closed';
      continue;
    }
    if (/[,.?!।;:\-—()[\]"']/.test(ch)) {
      charVisemes[i] = 'closed';
      continue;
    }

    // 1. Bangla Unicode Independent Vowels & Vowel Signs (কার)
    if (/[আা]/.test(ch)) {
      charVisemes[i] = 'ah';
      continue;
    }
    if (/[অ]/.test(ch)) {
      charVisemes[i] = 'oh';
      continue;
    }
    if (/[ইঈিীএেঐৈ]/.test(ch)) {
      charVisemes[i] = 'ee';
      continue;
    }
    if (/[উঊুূওোঔৌৃ]/.test(ch)) {
      charVisemes[i] = 'oh';
      continue;
    }
    if (ch === '্') {
      // Hasanta suppresses inherent vowel
      charVisemes[i] = 'slight';
      continue;
    }

    // 2. Bangla Consonants (with inherent vowel or upcoming কার!)
    if (isBanglaConsonant(ch)) {
      if (isBanglaBilabial(ch)) {
        // Bilabials press lips ('mm') before opening into the vowel
        charVisemes[i] = 'mm';
      } else if (isBanglaSibilant(ch)) {
        charVisemes[i] = 'ee';
      } else if (!isBanglaVowelSign(next) && next !== '্' && !/\s|[,.?!।]/.test(next)) {
        // Inherent Bangla vowel 'অ/ও' inside word
        charVisemes[i] = i % 2 === 0 ? 'ah' : 'oh';
      } else {
        charVisemes[i] = 'slight';
      }
      continue;
    }

    // 3. English / Banglish Letters & Digraphs
    if (/[mbpfv]/.test(lower)) {
      charVisemes[i] = 'mm';
    } else if (lower === 'a') {
      charVisemes[i] = 'ah';
    } else if (lower === 'o' || lower === 'u' || lower === 'w') {
      charVisemes[i] = 'oh';
    } else if (lower === 'e' || lower === 'i' || lower === 'y') {
      // Silent trailing 'e' in English words (like "make", "time")
      if (lower === 'e' && (/\s|[,.?!]/.test(nextLower) || next === '') && i > 1) {
        charVisemes[i] = 'slight';
      } else {
        charVisemes[i] = 'ee';
      }
    } else if (/[szcj]/.test(lower) || ((lower === 's' || lower === 'c') && nextLower === 'h')) {
      charVisemes[i] = 'ee';
    } else {
      charVisemes[i] = 'slight';
    }
  }

  return charVisemes;
}

export function buildPhoneticLipSyncEnvelope(text = '', rate = 1.0) {
  const clean = (text || '').trim();
  if (!clean) {
    return { duration: 2.0, fps: ENVELOPE_FPS, lipSyncEnvelope: Array(60).fill('closed') };
  }

  const hasBangla = /[\u0980-\u09FF]/.test(clean);
  const pauseMatches = clean.match(/[,.?!।;:\n]/g) || [];
  const wordCount = clean.split(/\s+/).filter(Boolean).length;

  // Accurate speech duration calibration for Bangla & English TTS voices
  const baseCharsPerSec = hasBangla ? 11.2 : 13.0;
  const speed = Math.max(0.5, Math.min(2.0, Number(rate) || 1.0));
  const rawSec = clean.length / (baseCharsPerSec * speed) + pauseMatches.length * 0.28 + wordCount * 0.03;
  const duration = Number(Math.max(1.2, rawSec).toFixed(2));
  const totalFrames = Math.max(15, Math.ceil(duration * ENVELOPE_FPS));

  // Expand characters into rich timed phoneme stream with natural consonant dips
  const charMap = buildCharVisemeMap(clean);
  const stream = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const v = charMap[i];
    if (/[,.?!।;:\n]/.test(ch)) {
      stream.push('closed', 'closed', 'closed', 'closed');
    } else if (/\s/.test(ch)) {
      stream.push('closed');
    } else if (v === 'mm') {
      // Clear bilabial lip closure
      stream.push('mm', 'mm');
    } else if (v === 'ah' || v === 'oh' || v === 'ee') {
      // If previous phoneme was the exact same open vowel, insert a quick syllable pulse
      if (stream.length > 0 && stream[stream.length - 1] === v) {
        stream.push('slight', v, v);
      } else {
        stream.push(v, v);
      }
    } else {
      stream.push(v);
    }
  }

  const envelope = [];
  const activeFrames = Math.max(1, totalFrames - 3);
  for (let f = 0; f < totalFrames; f++) {
    if (f >= activeFrames) {
      envelope.push('closed');
      continue;
    }
    const idx = Math.min(stream.length - 1, Math.floor((f / activeFrames) * stream.length));
    envelope.push(stream[idx] || 'closed');
  }

  return {
    duration,
    fps: ENVELOPE_FPS,
    lipSyncEnvelope: envelope,
  };
}

/**
 * Returns the exact real-time mouth viseme for a currently speaking Browser TTS clip.
 * Locks directly to SpeechSynthesisUtterance onboundary word events & closes immediately on onend!
 */
export function getLiveBrowserTTSViseme(key) {
  const st = liveBrowserTTSState;
  if (!st || !key || st.key !== key) return null;

  const synthSpeaking =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    window.speechSynthesis.speaking;

  if (st.ended || (st.started && !synthSpeaking)) {
    return 'closed';
  }

  const now = performance.now();
  if (!st.started) {
    // Waiting briefly for browser voice engine to emit first audio sample
    if (now - st.createdPerf < 450) return 'closed';
  }

  const charsPerSec = st.charsPerSec;
  let charPos = 0;

  if (st.hasBoundaryEvents) {
    // Word-locked mode: advance smoothly through current spoken word from last onboundary charIndex!
    const elapsedInWord = Math.max(0, (now - st.boundaryPerf) / 1000);
    const wordAdvance = Math.floor(elapsedInWord * charsPerSec);
    // Cap at current word's end (+1 space) until next word boundary event fires!
    charPos = Math.min(st.currentWordEndIdx, st.boundaryCharIdx + wordAdvance);
  } else {
    // Smooth elapsed-time fallback for mobile voices without onboundary events
    const elapsed = Math.max(0, (now - st.startPerf) / 1000);
    charPos = Math.floor(elapsed * charsPerSec);
  }

  if (charPos >= st.charVisemes.length) {
    return synthSpeaking ? 'slight' : 'closed';
  }

  const rawVis = st.charVisemes[Math.max(0, charPos)] || 'closed';
  // Add subtle natural jaw pulse on sustained vowels every ~140ms
  if ((rawVis === 'ah' || rawVis === 'oh' || rawVis === 'ee') && Math.floor(now / 75) % 4 === 0) {
    return 'slight';
  }
  return rawVis;
}

/**
 * Speaks a Browser TTS voice clip immediately via window.speechSynthesis
 * and attaches real-time word-boundary & completion lip-sync listeners.
 */
export function speakBrowserTTSClip(clip, { key = null, onEnd, offsetSec = 0 } = {}) {
  if (!isBrowserTTSSupported() || !clip?.text) return null;

  try {
    window.speechSynthesis.cancel();
  } catch {}
  liveBrowserTTSState = null;

  let speakText = clip.text;
  // If scrubbing mid-dialogue, slice approximate remaining words
  if (offsetSec > 0.35 && clip.duration > 0.5) {
    const ratio = Math.min(0.9, offsetSec / clip.duration);
    const words = speakText.split(/\s+/);
    const startWord = Math.floor(words.length * ratio);
    speakText = words.slice(startWord).join(' ');
  }
  if (!speakText.trim()) return null;

  const rate = Math.max(0.5, Math.min(2.0, Number(clip.ttsRate ?? 1.0)));
  const hasBangla = /[\u0980-\u09FF]/.test(speakText);
  const now = performance.now();

  const findWordEnd = (txt, fromIdx) => {
    let idx = Math.max(0, Math.min(txt.length - 1, fromIdx));
    while (idx < txt.length && !/\s/.test(txt[idx])) idx++;
    return Math.min(txt.length - 1, idx);
  };

  const stateObj = {
    key,
    text: speakText,
    charVisemes: buildCharVisemeMap(speakText),
    charsPerSec: (hasBangla ? 11.8 : 13.5) * rate,
    createdPerf: now,
    startPerf: now,
    boundaryPerf: now,
    boundaryCharIdx: 0,
    currentWordEndIdx: findWordEnd(speakText, 0),
    hasBoundaryEvents: false,
    started: false,
    ended: false,
  };
  liveBrowserTTSState = stateObj;

  const utter = new SpeechSynthesisUtterance(speakText);
  const voices = getBrowserTTSVoices();
  if (clip.voiceURI) {
    const matched = voices.find((v) => v.voiceURI === clip.voiceURI || v.name === clip.voiceName);
    if (matched) {
      utter.voice = matched;
      utter.lang = matched.lang;
    }
  }
  if (!utter.lang && clip.lang) {
    utter.lang = clip.lang;
  }

  utter.pitch = Math.max(0.4, Math.min(2.0, Number(clip.ttsPitch ?? 1.0)));
  utter.rate = rate;

  utter.onstart = () => {
    if (liveBrowserTTSState === stateObj) {
      const t = performance.now();
      stateObj.started = true;
      stateObj.startPerf = t;
      stateObj.boundaryPerf = t;
    }
  };

  utter.onboundary = (ev) => {
    if (liveBrowserTTSState === stateObj && typeof ev.charIndex === 'number') {
      stateObj.started = true;
      stateObj.hasBoundaryEvents = true;
      stateObj.boundaryCharIdx = ev.charIndex;
      stateObj.boundaryPerf = performance.now();
      stateObj.currentWordEndIdx = findWordEnd(speakText, ev.charIndex);
    }
  };

  const handleFinish = () => {
    if (liveBrowserTTSState === stateObj) {
      stateObj.ended = true;
    }
    if (onEnd) onEnd();
  };

  utter.onend = handleFinish;
  utter.onerror = handleFinish;

  window.speechSynthesis.speak(utter);
  return utter;
}

export function stopBrowserTTS() {
  liveBrowserTTSState = null;
  if (!isBrowserTTSSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
}

// ---------------------------------------------------------------------------
// 2. Audio PCM / Microphone / Upload Auto Lip-Sync Analyzer
// ---------------------------------------------------------------------------

export function classifySamplesToViseme(samples, sampleRate = 44100) {
  if (!samples || samples.length === 0) return { viseme: 'closed', rms: 0, zcr: 0, highRatio: 0 };

  let sumSq = 0;
  let lowSq = 0;
  let highSq = 0;
  let lp = 0;
  // 1-pole low-pass filter (~850 Hz cutoff) splits F1 open-jaw energy vs F2/fricative energy
  const alpha = Math.min(0.5, (2 * Math.PI * 850) / Math.max(8000, sampleRate));
  let zeroCrossings = 0;

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sumSq += s * s;
    lp += alpha * (s - lp);
    const hp = s - lp;
    lowSq += lp * lp;
    highSq += hp * hp;
    if (i > 0 && ((samples[i - 1] >= 0 && s < 0) || (samples[i - 1] < 0 && s >= 0))) {
      zeroCrossings++;
    }
  }

  const rms = Math.sqrt(sumSq / samples.length);
  const zcr = (zeroCrossings * sampleRate) / (2 * samples.length);
  const highRatio = highSq / Math.max(1e-9, lowSq + highSq);

  if (rms < 0.011) return { viseme: 'closed', rms, zcr, highRatio };
  if (rms < 0.026) return { viseme: 'mm', rms, zcr, highRatio };
  if (rms < 0.055) {
    return { viseme: highRatio > 0.42 || zcr > 1350 ? 'ee' : 'slight', rms, zcr, highRatio };
  }
  if (highRatio > 0.48 || zcr > 1550) return { viseme: 'ee', rms, zcr, highRatio };
  if (highRatio < 0.16 && zcr < 720) return { viseme: 'oh', rms, zcr, highRatio };
  return { viseme: 'ah', rms, zcr, highRatio };
}

export function extractLipSyncEnvelopeFromBuffer(audioBuffer) {
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const samplesPerFrame = Math.max(1, Math.floor(sampleRate / ENVELOPE_FPS));
  const totalFrames = Math.ceil(channelData.length / samplesPerFrame);

  // Pass 1: Extract raw acoustic features per 30-FPS frame
  const features = [];
  for (let f = 0; f < totalFrames; f++) {
    const start = f * samplesPerFrame;
    const end = Math.min(channelData.length, start + samplesPerFrame);
    const slice = channelData.subarray(start, end);
    features.push(classifySamplesToViseme(slice, sampleRate));
  }

  if (features.length === 0) return ['closed'];

  // Pass 2: Peak-Normalize Amplitude so soft mics & loud AI TTS voices both articulate crisply
  const sortedRms = features.map((x) => x.rms).sort((a, b) => a - b);
  const peakRms = Math.max(0.035, sortedRms[Math.floor(sortedRms.length * 0.94)] || 0.1);
  const floorRms = Math.min(0.012, sortedRms[Math.floor(sortedRms.length * 0.12)] || 0.004);
  const dynRange = Math.max(0.02, peakRms - floorRms);

  const envelope = [];
  for (let f = 0; f < features.length; f++) {
    const cur = features[f];
    const prev = f > 0 ? features[f - 1] : cur;
    const next = f + 1 < features.length ? features[f + 1] : cur;
    const norm = Math.max(0, Math.min(1.2, (cur.rms - floorRms) / dynRange));
    const prevNorm = Math.max(0, (prev.rms - floorRms) / dynRange);
    const nextNorm = Math.max(0, (next.rms - floorRms) / dynRange);

    if (norm < 0.075) {
      envelope.push('closed');
      continue;
    }

    // Detect consonant dip / syllable valley between two louder vowel frames!
    const neighborPeak = Math.max(prevNorm, nextNorm);
    const isSyllableDip = cur.rms < prev.rms * 0.76 && cur.rms < next.rms * 0.82 && neighborPeak > 0.25;
    if (norm < 0.17 || isSyllableDip) {
      if (cur.highRatio > 0.48 || cur.zcr > 1600) {
        envelope.push('ee');
      } else if (norm < 0.13 || cur.highRatio < 0.22) {
        envelope.push('mm');
      } else {
        envelope.push('slight');
      }
      continue;
    }

    if (norm < 0.34) {
      envelope.push(cur.highRatio > 0.4 || cur.zcr > 1350 ? 'ee' : 'slight');
      continue;
    }

    // Strong vowel nuclei: distinguish wide 'ah', rounded 'oh', and bright 'ee'
    if (cur.highRatio > 0.46 || cur.zcr > 1500) {
      envelope.push('ee');
    } else if (cur.highRatio < 0.18 && cur.zcr < 760) {
      envelope.push('oh');
    } else {
      // Prevent mouth freezing on 'ah' for > 5 consecutive frames without jaw articulation
      const recentSame =
        envelope.length >= 4 &&
        envelope[envelope.length - 1] === 'ah' &&
        envelope[envelope.length - 2] === 'ah' &&
        envelope[envelope.length - 3] === 'ah' &&
        envelope[envelope.length - 4] === 'ah';
      envelope.push(recentSame ? (cur.highRatio < 0.25 ? 'oh' : 'slight') : 'ah');
    }
  }

  return envelope;
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function analyzeAudioBlob(blob) {
  const arrayBuf = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
    const lipSyncEnvelope = extractLipSyncEnvelopeFromBuffer(decoded);
    const audioBase64 = await blobToBase64(blob);
    return {
      duration: Number(decoded.duration.toFixed(2)),
      lipSyncEnvelope,
      fps: ENVELOPE_FPS,
      audioBase64,
      mimeType: blob.type || 'audio/webm',
    };
  } finally {
    audioCtx.close().catch(() => {});
  }
}

export async function createLiveMicRecorder({ onLiveFrame }) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Browser microphone API is not supported in this context.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);

  const timeDomainBuf = new Float32Array(analyser.fftSize);
  let rafId = null;
  let active = true;

  const tick = () => {
    if (!active) return;
    analyser.getFloatTimeDomainData(timeDomainBuf);
    const { viseme, rms } = classifySamplesToViseme(timeDomainBuf, audioCtx.sampleRate);
    if (onLiveFrame) {
      onLiveFrame({
        viseme,
        level: Math.min(1, rms * 5.5),
      });
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : MediaRecorder.isTypeSupported('audio/webm')
    ? 'audio/webm'
    : '';

  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  recorder.start(100);

  return {
    stop: () =>
      new Promise((resolve, reject) => {
        active = false;
        if (rafId) cancelAnimationFrame(rafId);

        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          audioCtx.close().catch(() => {});
          try {
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            const analyzed = await analyzeAudioBlob(blob);
            resolve({ blob, ...analyzed });
          } catch (err) {
            reject(err);
          }
        };

        recorder.onerror = (err) => {
          stream.getTracks().forEach((t) => t.stop());
          audioCtx.close().catch(() => {});
          reject(err);
        };

        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }),
    cancel: () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
      audioCtx.close().catch(() => {});
    },
  };
}
