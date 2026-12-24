import React from 'react';
import { CRIES } from '../engine/animals';

const PACE = [
  { id: 'slow', label: 'ধীরে', speed: 45 },
  { id: 'walk', label: 'হাঁটা', speed: 85 },
  { id: 'run', label: 'দৌড়', speed: 210 },
];
const round = (n) => Number(n.toFixed(1));

/** Where and how fast an animal goes, and whether it can be heard. */
export default function AnimalMoves({ prop, now, onChange }) {
  const moving = prop.moveX !== undefined;
  const way = moving ? Math.max(20, Math.hypot(prop.moveX - prop.x, prop.moveY - prop.y)) : 0;
  const from = prop.moveStart ?? 0;
  const pace = moving ? way / Math.max(0.3, (prop.moveEnd ?? from + 4) - from) : 0;
  const nearest = PACE.reduce((a, b) => (Math.abs(b.speed - pace) < Math.abs(a.speed - pace) ? b : a));

  const start = () => {
    const goRight = prop.x < 480;
    const moveX = goRight ? Math.min(900, prop.x + 380) : Math.max(60, prop.x - 380);
    const moveStart = round(now());
    onChange({ moveX, moveY: prop.y, moveStart, moveEnd: round(moveStart + Math.abs(moveX - prop.x) / 85) });
  };

  return (
    <div className="animal-moves">
      {!moving ? (
        <button type="button" className="btn-secondary btn-sm btn-full" onClick={start}>
          🐾 চলতে দিন
        </button>
      ) : (
        <>
          <p>মঞ্চের সবুজ বিন্দুটা টেনে দেখান কোথায় যাবে।</p>
          <div className="prop-timing-row" role="group" aria-label="গতি">
            {PACE.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn-secondary btn-xs${nearest.id === p.id ? ' active' : ''}`}
                aria-pressed={nearest.id === p.id}
                onClick={() => onChange({ moveEnd: round(from + way / p.speed) })}
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="field-label" htmlFor="animal-start">কত সেকেন্ডে চলা শুরু করবে</label>
          <input
            id="animal-start"
            type="number"
            className="studio-input"
            min={0}
            step={0.1}
            value={from}
            onChange={(e) => {
              const at = Math.max(0, Number(e.target.value) || 0);
              onChange({ moveStart: at, moveEnd: round(at + (prop.moveEnd ?? from + 4) - from) });
            }}
          />
          <label className="animal-check">
            <input type="checkbox" checked={Boolean(prop.moveLoop)} onChange={(e) => onChange({ moveLoop: e.target.checked })} />
            বারবার যাবে আর আসবে
          </label>
          <button
            type="button"
            className="btn-secondary btn-xs"
            onClick={() => onChange({ moveX: undefined, moveY: undefined, moveStart: undefined, moveEnd: undefined, moveLoop: undefined })}
          >
            দাঁড় করিয়ে রাখুন
          </button>
        </>
      )}
      {CRIES[prop.propId] && (
        <label className="animal-check">
          <input type="checkbox" checked={!prop.quiet} onChange={(e) => onChange({ quiet: !e.target.checked })} />
          ডাক শোনা যাবে
        </label>
      )}
    </div>
  );
}
