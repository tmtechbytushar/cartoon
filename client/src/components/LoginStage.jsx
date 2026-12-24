import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { FILM_AUDIO } from './loginVoices';
import { FILM_LENGTH, LINES, SHOTS } from './loginFilm';
import { paintFilm } from './filmPainter';

const shotAt = (time) => Math.max(0, SHOTS.findIndex((s) => time < s.to));
const lineAt = (time) => LINES.findIndex((l) => time >= l.at && time < l.end + 0.7);

/** A short film that shows what the studio can do, played live beside the sign-in panel. */
export default function LoginStage({ characters }) {
  const canvasRef = useRef(null);
  const glowRef = useRef(null);
  const barsRef = useRef([]);
  const clockRef = useRef(0);
  const charsRef = useRef(null);
  const audioRef = useRef(null);
  const wantRef = useRef(true);
  const [still] = useState(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  const [current, setCurrent] = useState(0);
  const [line, setLine] = useState(-1);
  // On by default. Turns false when the browser refuses sound before the visitor's first tap
  const [sounding, setSounding] = useState(!still);

  if (!charsRef.current && characters?.length) charsRef.current = Object.fromEntries(characters.map((c) => [c.id, c]));
  const ready = Boolean(charsRef.current);

  /** Starts the film's sound where the picture is. Phones only allow this inside a tap. */
  const play = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.src) audio.src = FILM_AUDIO;
    audio.currentTime = clockRef.current;
    audio.play().then(
      () => setSounding(true),
      (err) => err.name === 'NotAllowedError' && setSounding(false)
    );
  };

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.loop = true;
    audioRef.current = audio;
    // Quiet when the visitor looks elsewhere, also when the Google window opens
    const hush = () => {
      if (document.hidden || !document.hasFocus()) audio.pause();
    };
    const back = () => {
      if (audio.src && audio.paused && wantRef.current && !document.hidden) play();
    };
    document.addEventListener('visibilitychange', hush);
    window.addEventListener('blur', hush);
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', hush);
      window.removeEventListener('blur', hush);
      window.removeEventListener('focus', back);
      audio.pause();
      audio.removeAttribute('src');
      audioRef.current = null;
    };
  }, []);

  // The film begins when its actors are here
  useEffect(() => {
    if (ready && !still && !document.hidden && document.hasFocus()) play();
  }, [ready, still]);

  const goTo = (index) => {
    clockRef.current = SHOTS[index].from;
    if (wantRef.current) play();
  };

  // Refused so far: the first tap or key press anywhere on the page starts the sound
  useEffect(() => {
    if (sounding || still) return undefined;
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
  }, [sounding, still, current]);

  const toggleSound = () => {
    wantRef.current = !sounding;
    if (wantRef.current) {
      goTo(current);
    } else {
      audioRef.current?.pause();
      setSounding(false);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const small = window.matchMedia?.('(max-width: 860px)').matches;
    let raf = 0;
    let last = 0;
    let shown = -1;
    let read = -1;
    let lit = -1;
    // The film's light on the whole page: a few soft pixels, stretched. Costs next to nothing
    const glow = glowRef.current.getContext('2d');
    // Halved again and again, so that every pixel is a true average of its corner of the picture
    const steps = [[160, 96], [80, 48], [40, 24], [20, 12], [10, 6]].map(([w, h]) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [w, h];
      return c.getContext('2d');
    });
    glow.imageSmoothingQuality = 'high';
    const shine = (now) => {
      if (now - lit < 120) return;
      steps.forEach((g, i) => g.drawImage(i ? steps[i - 1].canvas : canvas, 0, 0, g.canvas.width, g.canvas.height));
      glow.globalAlpha = lit < 0 || still ? 1 : 0.14;
      glow.drawImage(steps[4].canvas, 0.5, 0.5, 9, 5, 0, 0, 64, 36);
      lit = now;
    };

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      // Sharp enough for artwork, light enough for phones
      const k = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2, 1600 / Math.max(1, width));
      canvas.width = Math.max(1, Math.round(width * k));
      canvas.height = Math.max(1, Math.round(height * k));
    };

    const draw = () => {
      const time = clockRef.current;
      const index = shotAt(time);
      const shot = SHOTS[index];
      const t = time - shot.from;
      paintFilm(ctx, shot, still ? shot.still : t, charsRef.current || {}, { still });
      const length = shot.to - shot.from;
      barsRef.current.forEach((el, i) => {
        if (el) el.style.transform = `scaleX(${i < index ? 1 : i > index ? 0 : still ? 1 : t / length})`;
      });
      if (index !== shown) setCurrent((shown = index));
      const words = lineAt(time);
      if (words !== read) setLine((read = words));
    };

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      // 30 pictures a second is plenty here and saves battery
      if (now - last < 31) return;
      const step = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      const audio = audioRef.current;
      const heard = audio && !audio.paused && audio.readyState > 2;
      if (heard || !still) {
        if (charsRef.current) clockRef.current = (clockRef.current + step) % FILM_LENGTH;
        // The mouths follow the sound, never the other way round
        if (heard && Math.abs(audio.currentTime - clockRef.current) > 0.07) clockRef.current = audio.currentTime % FILM_LENGTH;
      }
      draw();
      if (charsRef.current) shine(now);
    };

    resize();
    const watch = new ResizeObserver(resize);
    watch.observe(canvas);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [still]);

  const words = LINES[line];
  return (
    <section className="login-stage" aria-label="ToonGram দিয়ে বানানো গল্পের নমুনা">
      <canvas ref={glowRef} width={64} height={36} className="login-glow" aria-hidden="true" />
      <div className="login-film">
        <canvas ref={canvasRef} className="login-stage-canvas" aria-hidden="true" onClick={() => !sounding && toggleSound()} />
        <button type="button" className={`login-sound${sounding ? ' on' : ''}`} onClick={toggleSound} aria-label={sounding ? 'শব্দ বন্ধ করুন' : 'শব্দ চালু করুন'}>
          {sounding ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
          <span>{sounding ? 'শব্দ বন্ধ করুন' : 'শব্দ চালু করুন'}</span>
        </button>
      </div>
      <div className="login-stage-foot">
        <p key={line} className="login-line">
          {words?.who && <b>{words.who}: </b>}
          {words?.text}
        </p>
        <div className="login-shots">
          {SHOTS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={i === current ? 'active' : ''}
              aria-current={i === current}
              aria-label={s.label}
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
