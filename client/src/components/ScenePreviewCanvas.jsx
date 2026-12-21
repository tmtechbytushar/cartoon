import React, { memo, useEffect, useRef } from 'react';
import { renderSceneBackground, STAGE_WIDTH, STAGE_HEIGHT } from '../engine/sceneRenderer';

const ScenePreviewCanvas = memo(function ScenePreviewCanvas({
  scene,
  timeOfDay = 'day',
  sceneSettings = null,
  width = 200,
  height = 112,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.scale(width / STAGE_WIDTH, height / STAGE_HEIGHT);
    renderSceneBackground(ctx, scene, timeOfDay, 2.5, sceneSettings || undefined);
    ctx.restore();
  }, [scene, timeOfDay, sceneSettings, width, height]);

  return <canvas ref={canvasRef} width={width} height={height} className="scene-thumb-canvas" />;
});

export default ScenePreviewCanvas;
