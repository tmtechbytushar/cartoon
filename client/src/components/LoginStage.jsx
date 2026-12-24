import React, { useEffect, useMemo, useRef, useState } from 'react';
import { renderSceneBackground, renderSceneForegroundAndAtmosphere } from '../engine/sceneRenderer';
import { evaluateActorAtTime, renderCharacter } from '../engine/characterRenderer';

const SHOT = 7; // seconds per scene
const FADE = 0.45;

const block = (id, action, startTime, duration, fromX, toX, y, extra = {}) => ({
  id, action, startTime, duration, fromX, toX, fromY: y, toY: y, expression: 'happy', dialogue: '', ...extra,
});

/** A few short moments made with the studio's own scenes and characters. */
const SHOTS = [
  {
    id: 'uthan', tod: 'day', label: 'বাড়ির উঠান', groundY: 442,
    line: 'রিমা, আজ একটা নতুন গল্প বানাবো!',
    actors: [
      ['rahim', false, [block('a', 'walk', 0, 1.8, 300, 412, 448), block('b', 'talk', 1.8, 3.4, 412, 412, 448, { dialogue: 'রিমা, আজ একটা নতুন গল্প বানাবো!' }), block('c', 'wave', 5.2, 3, 412, 412, 448)]],
      ['rima', true, [block('a', 'idle', 0, 5.2, 566, 566, 446), block('b', 'clap', 5.2, 3, 566, 566, 446)]],
    ],
  },
  {
    id: 'highway', tod: 'sunset', label: 'মহাসড়ক', groundY: 474,
    line: 'এই গাড়িটা ধরতে হবে, চলো!',
    actors: [
      ['sajid', false, [block('a', 'talk', 0, 3.2, 404, 404, 480, { dialogue: 'এই গাড়িটা ধরতে হবে, চলো!' }), block('b', 'walk', 3.2, 5, 404, 640, 480)]],
      ['nadia', false, [block('a', 'idle', 0, 3.4, 540, 540, 478), block('b', 'walk', 3.4, 5, 540, 780, 478)]],
    ],
  },
  {
    id: 'bhuter-ghor', tod: 'night', label: 'ভূতুড়ে ঘর', groundY: 446,
    line: 'ছবির চোখ দুটো কি নড়ে উঠলো?',
    actors: [
      ['arafat', false, [block('a', 'walk', 0, 2.2, 330, 486, 450, { expression: 'surprised' }), block('b', 'talk', 2.2, 2.6, 486, 486, 450, { dialogue: 'ছবির চোখ দুটো কি নড়ে উঠলো?', expression: 'surprised' }), block('c', 'scared', 4.8, 3, 486, 486, 450, { expression: 'surprised' })]],
    ],
  },
  {
    id: 'pukur-ghat', tod: 'day', label: 'পুকুর ঘাট', groundY: 446,
    line: 'দাদু, আরেকটা গল্প বলো না!',
    actors: [
      ['abdul-dada', false, [block('a', 'idle', 0, 3.6, 408, 408, 450), block('b', 'laugh', 3.6, 4, 408, 408, 450)]],
      ['mimi', true, [block('a', 'talk', 0.4, 3.2, 540, 540, 452, { dialogue: 'দাদু, আরেকটা গল্প বলো না!' }), block('b', 'happy', 3.6, 4, 540, 540, 452)]],
    ],
  },
];

export default function LoginStage({ characters }) {
  const canvasRef = useRef(null);
  const barsRef = useRef([]);
  const clockRef = useRef(0);
  const charsRef = useRef({});
  const [current, setCurrent] = useState(0);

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
      <canvas ref={canvasRef} className="login-stage-canvas" aria-hidden="true" />
      <div className="login-stage-foot">
        <p key={current} className="login-line">{SHOTS[current].line}</p>
        <div className="login-shots">
          {SHOTS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={i === current ? 'active' : ''}
              aria-current={i === current}
              onClick={() => {
                clockRef.current = i * SHOT + FADE;
              }}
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
