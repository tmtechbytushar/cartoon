// Voice Engine:
// 1. Free Prompt-to-Voice via Browser Native TTS (window.speechSynthesis) + Phonetic Auto Lip-Sync
// 2. Live Microphone Recorder with 25-FPS Frequency-to-Viseme Lip-Sync
// 3. Audio File Upload & Formant Synth Fallback

const ENVELOPE_FPS = 25;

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
    return hints.some((h) => n.includes(h));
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
 * Converts Bangla / Banglish / English text directly into a 25-FPS Phonetic Mouth Viseme array
 * ('closed' | 'mm' | 'slight' | 'ee' | 'oh' | 'ah')
 */
export function buildPhoneticLipSyncEnvelope(text = '', rate = 1.0) {
  const clean = (text || '').trim();
  if (!clean) {
    return { duration: 2.0, fps: ENVELOPE_FPS, lipSyncEnvelope: Array(50).fill('closed') };
  }

  // Estimate natural speech duration from character & punctuation count
  const pauseMatches = clean.match(/[,.?!।;:\n]/g) || [];
  const effectiveChars = clean.length + pauseMatches.length * 4;
  const charsPerSec = 11.5 * Math.max(0.5, Math.min(2.0, Number(rate) || 1.0));
  const duration = Number(Math.max(1.4, effectiveChars / charsPerSec).toFixed(2));
  const totalFrames = Math.max(12, Math.ceil(duration * ENVELOPE_FPS));

  // Build phoneme stream
  const tokens = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i].toLowerCase();
    if (/\s/.test(ch)) {
      tokens.push('closed');
    } else if (/[,.?!।;:\-]/.test(ch)) {
      tokens.push('closed', 'closed', 'closed');
    } else if (/[aআাঅ]/.test(ch)) {
      tokens.push('ah', 'ah');
    } else if (/[oouউঊুূওোঔৌw]/.test(ch)) {
      tokens.push('oh', 'oh');
    } else if (/[eeiyইঈিীএেঐৈ]/.test(ch)) {
      tokens.push('ee', 'ee');
    } else if (/[mbpমবপফভ]/.test(ch)) {
      tokens.push('mm');
    } else {
      tokens.push('slight');
    }
  }

  const envelope = [];
  for (let f = 0; f < totalFrames; f++) {
    if (f >= totalFrames - 3) {
      envelope.push('closed');
      continue;
    }
    const idx = Math.min(tokens.length - 1, Math.floor((f / totalFrames) * tokens.length));
    let vis = tokens[idx] || 'slight';
    // Natural syllable cadence closure every ~6 frames so lips articulate realistically
    if (vis !== 'closed' && f % 7 === 0) {
      vis = 'slight';
    }
    envelope.push(vis);
  }

  return {
    duration,
    fps: ENVELOPE_FPS,
    lipSyncEnvelope: envelope,
  };
}

/**
 * Speaks a Browser TTS voice clip immediately via window.speechSynthesis
 */
export function speakBrowserTTSClip(clip, { onEnd, offsetSec = 0 } = {}) {
  if (!isBrowserTTSSupported() || !clip?.text) return null;

  try {
    window.speechSynthesis.cancel();
  } catch {}

  let speakText = clip.text;
  // If scrubbing mid-dialogue, slice approximate remaining words
  if (offsetSec > 0.35 && clip.duration > 0.5) {
    const ratio = Math.min(0.9, offsetSec / clip.duration);
    const words = speakText.split(/\s+/);
    const startWord = Math.floor(words.length * ratio);
    speakText = words.slice(startWord).join(' ');
  }
  if (!speakText.trim()) return null;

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
  utter.rate = Math.max(0.5, Math.min(2.0, Number(clip.ttsRate ?? 1.0)));
  if (onEnd) {
    utter.onend = onEnd;
    utter.onerror = onEnd;
  }

  window.speechSynthesis.speak(utter);
  return utter;
}

export function stopBrowserTTS() {
  if (!isBrowserTTSSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
}

// ---------------------------------------------------------------------------
// 2. Audio PCM / Microphone / Upload Auto Lip-Sync Analyzer
// ---------------------------------------------------------------------------

export function classifySamplesToViseme(samples, sampleRate = 44100) {
  if (!samples || samples.length === 0) return { viseme: 'closed', rms: 0 };

  let sumSq = 0;
  let zeroCrossings = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sumSq += s * s;
    if (i > 0 && ((samples[i - 1] >= 0 && s < 0) || (samples[i - 1] < 0 && s >= 0))) {
      zeroCrossings++;
    }
  }

  const rms = Math.sqrt(sumSq / samples.length);
  const zcr = (zeroCrossings * sampleRate) / (2 * samples.length);

  if (rms < 0.014) return { viseme: 'closed', rms };
  if (rms < 0.032) return { viseme: 'mm', rms };
  if (rms < 0.065) {
    return { viseme: zcr > 1300 ? 'ee' : 'slight', rms };
  }
  if (rms > 0.145) {
    return { viseme: zcr < 750 ? 'oh' : 'ah', rms };
  }
  if (zcr > 1450) return { viseme: 'ee', rms };
  if (zcr < 680) return { viseme: 'oh', rms };
  return { viseme: 'ah', rms };
}

export function extractLipSyncEnvelopeFromBuffer(audioBuffer) {
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const samplesPerFrame = Math.max(1, Math.floor(sampleRate / ENVELOPE_FPS));
  const totalFrames = Math.ceil(channelData.length / samplesPerFrame);
  const envelope = [];

  for (let f = 0; f < totalFrames; f++) {
    const start = f * samplesPerFrame;
    const end = Math.min(channelData.length, start + samplesPerFrame);
    const slice = channelData.subarray(start, end);
    const { viseme } = classifySamplesToViseme(slice, sampleRate);
    envelope.push(viseme);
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
