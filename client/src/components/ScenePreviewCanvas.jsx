import React, { useEffect, useRef } from 'react';
import { renderSceneBackground, STAGE_WIDTH, STAGE_HEIGHT } from '../engine/sceneRenderer';

export default function ScenePreviewCanvas({ scene, timeOfDay = 'day', width = 200, height = 112 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.scale(width / STAGE_WIDTH, height / STAGE_HEIGHT);
    renderSceneBackground(ctx, scene, timeOfDay, 2.5);
    ctx.restore();
  }, [scene, timeOfDay, width, height]);

  return <canvas ref={canvasRef} width={width} height={height} className="scene-thumb-canvas" />;
}
