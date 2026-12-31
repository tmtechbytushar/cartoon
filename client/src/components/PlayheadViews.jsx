import React, { useEffect, useRef } from 'react';
import { usePlayheadTime } from '../engine/playhead';

export function PlayheadText({ format, duration }) {
  const time = usePlayheadTime();
  return (
    <>
      {format(time)} / {format(duration)}
    </>
  );
}

export function PlayheadPercent({ duration }) {
  const time = usePlayheadTime();
  return <>{Math.min(100, Math.round((time / Math.max(1, duration)) * 100))}%</>;
}

export function PlayheadScrubber({ duration, onSeek }) {
  const time = usePlayheadTime();
  return (
    <input
      type="range"
      className="stage-scrubber"
      min={0}
      max={duration}
      step={0.05}
      value={time}
      onChange={(e) => onSeek(Number(e.target.value))}
    />
  );
}

export function TimelinePlayhead({ totalDuration, isPlaying, zoomLevel, scrollRef, innerRef, onPointerDown }) {
  const time = usePlayheadTime();

  // Keep playhead in view during zoomed playback, and when the time is changed elsewhere
  const lastTime = useRef(time);
  useEffect(() => {
    const moved = lastTime.current !== time;
    lastTime.current = time;
    if (!moved || zoomLevel <= 1) return;
    const scroller = scrollRef.current;
    const inner = innerRef.current;
    if (!scroller || !inner) return;
    const playX = (time / Math.max(1, totalDuration)) * inner.offsetWidth;
    const viewLeft = scroller.scrollLeft;
    const viewW = scroller.clientWidth;
    if (viewW && (playX > viewLeft + viewW * (isPlaying ? 0.85 : 1) || playX < viewLeft)) {
      scroller.scrollLeft = Math.max(0, playX - viewW * 0.2);
    }
  }, [time, isPlaying, zoomLevel, totalDuration, scrollRef, innerRef]);

  const pct = Math.min(100, Math.max(0, (time / totalDuration) * 100));
  return (
    <div className="playhead-line" style={{ left: `${pct}%` }}>
      <div className="playhead-cap" onPointerDown={onPointerDown} />
    </div>
  );
}
