import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { propBox, renderProp } from '../engine/sceneRenderer';

const SIZE = 64;

/** The prop itself, drawn small. */
const PropThumb = memo(function PropThumb({ prop }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '200px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  useEffect(() => {
    if (!seen) return;
    const c = ref.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = SIZE * dpr;
    c.height = SIZE * dpr;
    const g = c.getContext('2d');
    const b = propBox({ propId: prop.id });
    const k = Math.min(2, (SIZE - 8) / Math.max(b.r - b.l, b.b - b.t));
    g.scale(dpr, dpr);
    g.translate(SIZE / 2 - ((b.l + b.r) / 2) * k, SIZE / 2 - ((b.t + b.b) / 2) * k);
    g.scale(k, k);
    renderProp(g, { propId: prop.id, x: 0, y: 0, scale: 1 }, { [prop.id]: prop }, false, 1.3);
  }, [prop, seen]);
  return <canvas ref={ref} className="prop-thumb" aria-hidden="true" />;
});

function PropsPanel({ props, onDragStart, onAdd }) {
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map();
    props
      .filter((p) => !q || `${p.name} ${p.id} ${p.group || ''}`.toLowerCase().includes(q))
      .forEach((p) => {
        const key = p.group || 'অন্যান্য';
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(p);
      });
    return [...map];
  }, [props, query]);

  return (
    <div className="props-panel">
      <input
        type="search"
        className="studio-input"
        placeholder="জিনিস খুঁজুন (যেমন: গরু, fish)"
        aria-label="জিনিস খুঁজুন"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {groups.map(([name, list]) => (
        <section key={name}>
          <h5 className="props-group">{name}</h5>
          <div className="props-grid">
            {list.map((pr) => (
              <button
                key={pr.id}
                type="button"
                className="prop-tile"
                onPointerDown={onDragStart('prop', pr.id, `${pr.emoji} ${pr.name}`)}
                onClick={() => onAdd(pr)}
              >
                <PropThumb prop={pr} />
                <span>{pr.name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {groups.length === 0 && <p className="props-empty">এই নামে কিছু পাওয়া যায়নি</p>}
    </div>
  );
}

export default PropsPanel;
