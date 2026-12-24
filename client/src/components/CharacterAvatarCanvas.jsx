import React, { memo, useEffect, useRef, useState } from 'react';
import { renderCharacter, subscribeCharacterImageLoad } from '../engine/characterRenderer';

const CharacterAvatarCanvas = memo(function CharacterAvatarCanvas({
  character,
  customColors,
  width = 76,
  height = 86,
}) {
  const canvasRef = useRef(null);
  const [imgTick, setImgTick] = useState(0);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');

  // The list is long: paint a face only when it is about to be scrolled into view
  useEffect(() => {
    if (seen || !canvasRef.current) return undefined;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '250px' });
    io.observe(canvasRef.current);
    return () => io.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!character?.isCustom) return undefined;
    return subscribeCharacterImageLoad(() => {
      setImgTick((t) => t + 1);
    });
  }, [character?.isCustom, character?.imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !character || !seen) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    // Subtle soft studio backdrop circle
    const grad = ctx.createRadialGradient(width / 2, height / 2, 6, width / 2, height / 2, width / 1.8);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const isFullSprite = character.isCustom && character.importType !== 'head-rig';
    const dummyActor = {
      name: character.name,
      // Drawn characters are framed from the head to the chest
      scale: height / (isFullSprite ? 165 : character.headwear ? 128 : 112),
      flipX: false,
      colors: customColors || character.defaultColors,
    };

    const evalState = {
      x: width / 2 - (isFullSprite ? 0 : 2),
      y: isFullSprite ? height - 4 : height * (character.headwear ? 1.43 : 1.5),
      action: 'idle',
      expression: 'happy',
      activeBlock: null,
      localTime: 0,
      autoFlip: false,
    };

    renderCharacter(ctx, dummyActor, character, evalState, 1.2, { isSelected: false });
  }, [seen, character, customColors, width, height, imgTick]);

  return <canvas ref={canvasRef} width={width} height={height} className="avatar-canvas" />;
});

export default CharacterAvatarCanvas;
