import React, { memo, useEffect, useRef, useState } from 'react';
import { renderSceneBackground, STAGE_WIDTH, STAGE_HEIGHT } from '../engine/sceneRenderer';

const ScenePreviewCanvas = memo(function ScenePreviewCanvas({
  scene,
  timeOfDay = 'day',
  sceneSettings = null,
  width = 200,
  height = 112,
}) {
  const canvasRef = useRef(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');

  // The list is long: paint a picture only when it is about to be scrolled into view
  useEffect(() => {
    if (seen || !canvasRef.current) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '250px' });
    io.observe(canvasRef.current);
    return () => io.disconnect();
  }, [seen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene || !seen) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.scale(width / STAGE_WIDTH, height / STAGE_HEIGHT);
    renderSceneBackground(ctx, scene, timeOfDay, 2.5, sceneSettings || undefined);
    ctx.restore();
  }, [seen, scene, timeOfDay, sceneSettings, width, height]);

  return <canvas ref={canvasRef} width={width} height={height} className="scene-thumb-canvas" />;
});

export default ScenePreviewCanvas;
