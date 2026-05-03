export function prefersTouchControls(): boolean {
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) < 760;

  return coarsePointer || smallViewport || (hasTouch && !window.matchMedia);
}
