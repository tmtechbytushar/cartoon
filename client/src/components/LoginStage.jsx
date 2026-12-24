import React, { useEffect, useMemo, useRef, useState } from 'react';
import { renderSceneBackground, renderSceneForegroundAndAtmosphere } from '../engine/sceneRenderer';
import { evaluateActorAtTime, renderCharacter } from '../engine/characterRenderer';
import { Volume2, VolumeX } from 'lucide-react';
import { createSoundscape, prepareSounds } from '../engine/soundscape';
import { LOGIN_VOICES } from './loginVoices';

const SHOT = 7; // seconds per scene
const FADE = 0.45;

/** A spoken line, as long as its voice. */
const say = (shotId, startTime, x, y, extra = {}) => ({
  id: 'say', action: 'talk', startTime, duration: LOGIN_VOICES[shotId].duration + 0.15, fromX: x, toX: x, fromY: y, toY: y,
  expression: 'happy', dialogue: ' ', voiceClip: LOGIN_VOICES[shotId], ...extra,
});

const block = (id, action, startTime, duration, fromX, toX, y, extra = {}) => ({
  id, action, startTime, duration, fromX, toX, fromY: y, toY: y, expression: 'happy', dialogue: '', ...extra,
});

/** A few short moments made with the studio's own scenes and characters. */
const SHOTS = [
  {
    id: 'uthan', tod: 'day', label: 'বাড়ির উঠান', groundY: 442,
    line: 'রিমা, আজ একটা নতুন গল্প বানাবো!',
    actors: [
      ['rahim', false, [block('a', 'walk', 0, 1.8, 300, 412, 448), say('uthan', 1.8, 412, 448), block('c', 'wave', 4.5, 4, 412, 412, 448)]],
      ['rima', true, [block('a', 'idle', 0, 4.5, 566, 566, 446), block('b', 'clap', 4.5, 4, 566, 566, 446)]],
    ],
  },
  {
    id: 'highway', tod: 'sunset', label: 'মহাসড়ক', groundY: 474,
    line: 'এই গাড়িটা ধরতে হবে, চলো!',
    actors: [
      ['sajid', false, [block('a', 'idle', 0, 0.8, 404, 404, 480), say('highway', 0.8, 404, 480), block('b', 'walk', 2.89, 5.3, 404, 640, 480)]],
      ['nadia', false, [block('a', 'idle', 0, 3.4, 540, 540, 478), block('b', 'walk', 3.4, 5, 540, 780, 478)]],
    ],
  },
  {
    id: 'bhuter-ghor', tod: 'night', label: 'ভূতুড়ে ঘর', groundY: 446,
    line: 'ছবির চোখ দুটো কি নড়ে উঠলো?',
    actors: [
      ['arafat', false, [block('a', 'walk', 0, 2.2, 330, 486, 450, { expression: 'surprised' }), say('bhuter-ghor', 2.2, 486, 450, { expression: 'surprised' }), block('c', 'scared', 4.48, 4, 486, 486, 450, { expression: 'surprised' })]],
    ],
  },
  {
    id: 'pukur-ghat', tod: 'day', label: 'পুকুর ঘাট', groundY: 446,
    line: 'দাদু, আরেকটা গল্প বলো না!',
    actors: [
      ['abdul-dada', false, [block('a', 'idle', 0, 3.3, 408, 408, 450), block('b', 'laugh', 3.3, 5, 408, 408, 450)]],
      ['mimi', true, [block('a', 'idle', 0, 0.9, 540, 540, 452), say('pukur-ghat', 0.9, 540, 452), block('b', 'happy', 3.08, 5, 540, 540, 452)]],
    ],
  },
];

/** When each shot's line is spoken. */
const LINE_AT = SHOTS.map((s) => s.actors.flatMap(([, , blocks]) => blocks).find((b) => b.id === 'say').startTime);

/** Is the line being spoken, and when does somebody get a fright? */
const LINE_END = SHOTS.map((s, i) => LINE_AT[i] + LOGIN_VOICES[s.id].duration);
const FRIGHTS = SHOTS.map((s) => s.actors.flatMap(([, , blocks]) => blocks.filter((b) => b.action === 'scared').map((b) => b.startTime)));

export default function LoginStage({ characters }) {
  const canvasRef = useRef(null);
  const barsRef = useRef([]);
  const clockRef = useRef(0);
  const spokenRef = useRef(-1);
  const charsRef = useRef({});
  const [current, setCurrent] = useState(0);
  // On by default. Turns false when the browser refuses sound before the visitor's first tap
  const [sounding, setSounding] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const audioRef = useRef(null);
  const wantRef = useRef(true);
  const tokenRef = useRef(0);
  const speakRef = useRef(() => {});
  const effectsRef = useRef(null);
  const soundingRef = useRef(sounding);
  soundingRef.current = sounding;

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    // One file at a time and only when it is needed; the device keeps them afterwards
    speakRef.current = (index, offset = 0) => {
      const token = ++tokenRef.current;
      const url = LOGIN_VOICES[SHOTS[index].id].audioUrl;
      if (!audio.src.endsWith(url)) audio.src = url;
      audio.currentTime = offset;
      audio.play().then(
        () => token === tokenRef.current && setSounding(true),
        (err) => token === tokenRef.current && err.name === 'NotAllowedError' && setSounding(false)
      );
    };
    const hush = () => {
      if (document.hidden || !document.hasFocus()) audio.pause();
    };
    document.addEventListener('visibilitychange', hush);
    // Also when the Google window opens
    window.addEventListener('blur', hush);
    return () => {
      document.removeEventListener('visibilitychange', hush);
      window.removeEventListener('blur', hush);
      tokenRef.current += 1;
      audio.pause();
      audio.removeAttribute('src');
    };
  }, []);

  // Buses, birds and creaking doors: made on the device, nothing is downloaded for them
  useEffect(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return undefined;
    const ctx = new AudioCtx();
    effectsRef.current = { ctx, player: createSoundscape(ctx, ctx.destination) };
    prepareSounds(SHOTS.map((s) => ({ sceneId: s.id, timeOfDay: s.tod })));
    const wake = () => {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    };
    document.addEventListener('click', wake, true);
    document.addEventListener('keydown', wake, true);
    const hush = () => {
      if (document.hidden) effectsRef.current?.player.stop();
    };
    document.addEventListener('visibilitychange', hush);
    return () => {
      document.removeEventListener('click', wake, true);
      document.removeEventListener('keydown', wake, true);
      document.removeEventListener('visibilitychange', hush);
      effectsRef.current = null;
      ctx.close().catch(() => {});
    };
  }, []);

  /** Goes to a shot; with sound on, straight to its line (phones only allow sound that starts in the tap itself). */
  const goTo = (index) => {
    if (wantRef.current) {
      clockRef.current = index * SHOT + LINE_AT[index];
      spokenRef.current = index;
      speakRef.current(index);
    } else {
      clockRef.current = index * SHOT + FADE;
    }
  };

  // Refused so far: the first tap or key press anywhere on the page starts the sound
  useEffect(() => {
    if (sounding) return undefined;
    const start = (e) => {
      // These have a job of their own: the Google window, another page, the stage's own buttons
      if (wantRef.current && !e.target.closest?.('button, a, .login-stage-canvas')) goTo(current);
    };
    document.addEventListener('click', start);
    document.addEventListener('keydown', start);
    return () => {
      document.removeEventListener('click', start);
      document.removeEventListener('keydown', start);
    };
  }, [sounding, current]);

  const toggleSound = () => {
    wantRef.current = !sounding;
    if (wantRef.current) {
      goTo(current);
    } else {
      tokenRef.current += 1;
      audioRef.current?.pause();
      setSounding(false);
    }
  };

  charsRef.current = useMemo(() => Object.fromEntries((characters || []).map((c) => [c.id, c])), [characters]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia?.('(max-width: 860px)').matches;
    let raf = 0;
    let last = 0;
    let shown = -1;

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      // Sharp enough for artwork, light enough for phones
      const k = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2, 1600 / Math.max(1, width));
      canvas.width = Math.max(1, Math.round(width * k));
      canvas.height = Math.max(1, Math.round(height * k));
    };

    const draw = () => {
      const total = clockRef.current % (SHOT * SHOTS.length);
      const index = Math.floor(total / SHOT);
      const t = still ? 2.6 : total % SHOT;
      const shot = SHOTS[index];
      const scene = { id: shot.id, groundY: shot.groundY };
      const since = t - LINE_AT[index];
      if (!still && since < 0) {
        if (spokenRef.current !== -1) {
          spokenRef.current = -1;
          audioRef.current?.pause();
        }
      } else if (!still && since < 0.4 && spokenRef.current !== index) {
        spokenRef.current = index;
        if (wantRef.current && !document.hidden && document.hasFocus()) speakRef.current(index, since);
      }
      const effects = effectsRef.current;
      if (effects) {
        if (soundingRef.current && effects.ctx.state === 'running' && !document.hidden && document.hasFocus()) {
          effects.player.update({
            scene: shot, timeOfDay: shot.tod, local: t, length: SHOT, frights: FRIGHTS[index],
            speaking: t >= LINE_AT[index] && t < LINE_END[index],
          });
        } else if (effects.player.active) effects.player.stop();
      }
      const { width, height } = canvas;
      const k = Math.max(width / 960, height / 540);

      ctx.setTransform(k, 0, 0, k, (width - 960 * k) / 2, height - 540 * k);
      renderSceneBackground(ctx, scene, shot.tod, t + index * 20, {}, { clock: { local: t, length: SHOT } });
      shot.actors.forEach(([characterId, flipX, blocks]) => {
        const meta = charsRef.current[characterId];
        if (!meta) return;
        const actor = { instanceId: characterId, characterId, x: blocks[0].fromX, y: blocks[0].fromY, scale: 1.08, flipX, colors: {}, blocks };
        renderCharacter(ctx, actor, meta, evaluateActorAtTime(actor, t), t, {});
      });
      renderSceneForegroundAndAtmosphere(ctx, scene, shot.tod, t, {});

      const dark = still ? 0 : Math.max(0, 1 - Math.min(t, SHOT - t) / FADE);
      if (dark > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(9, 13, 22, ${dark})`;
        ctx.fillRect(0, 0, width, height);
      }
      barsRef.current.forEach((el, i) => {
        if (el) el.style.transform = `scaleX(${i < index ? 1 : i > index ? 0 : still ? 1 : t / SHOT})`;
      });
      if (index !== shown) {
        shown = index;
        setCurrent(index);
      }
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      // 30 pictures a second is plenty here and saves battery
      if (now - last < 31) return;
      if (!still) clockRef.current += Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      draw();
    };

    resize();
    const watch = new ResizeObserver(resize);
    watch.observe(canvas);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, []);

  return (
    <section className="login-stage" aria-label="ToonGram দিয়ে বানানো দৃশ্যের নমুনা">
      <canvas ref={canvasRef} className="login-stage-canvas" aria-hidden="true" onClick={() => !sounding && toggleSound()} />
      <button type="button" className={`login-sound${sounding ? ' on' : ''}`} onClick={toggleSound}>
        {sounding ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
        {sounding ? 'শব্দ বন্ধ করুন' : 'শব্দ চালু করুন'}
      </button>
      <div className="login-stage-foot">
        <p key={current} className="login-line">{SHOTS[current].line}</p>
        <div className="login-shots">
          {SHOTS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={i === current ? 'active' : ''}
              aria-current={i === current}
              onClick={() => goTo(i)}
            >
              <i><b ref={(el) => { barsRef.current[i] = el; }} /></i>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
