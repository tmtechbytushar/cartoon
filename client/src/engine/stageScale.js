// Pixel size of the stage canvas: Full HD on computers, HD on phones, and a step
// smaller whenever playback cannot keep up. Other shapes of video have the same short side.

export const isPhone = () => window.innerWidth <= 900 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export function createStageScale() {
  let step = 0;
  let stepAt = 0;
  let exportScale;
  return function stageScale({ gap, isPlaying, isExporting }) {
    // The size must not change while a video is being recorded
    if (isExporting) return (exportScale ??= isPhone() ? 4 / 3 : 2);
    exportScale = undefined;
    const steps = isPhone() ? [4 / 3, 1] : [2, 1.5, 4 / 3, 1];
    const now = performance.now();
    if (!isPlaying) stepAt = now;
    else if (gap > 36 && now - stepAt > 2500 && step < steps.length - 1) {
      step++;
      stepAt = now;
    }
    return steps[Math.min(step, steps.length - 1)];
  };
}
