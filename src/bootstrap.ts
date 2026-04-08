function resolveWorldMode(): 'valley' | 'review' {
  const mode = new URL(window.location.href).searchParams.get('world');
  return mode === 'review' ? 'review' : 'valley';
}

function renderFatalError(error: unknown): void {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  const overlay = document.createElement('pre');
  overlay.style.position = 'fixed';
  overlay.style.inset = '16px';
  overlay.style.zIndex = '9999';
  overlay.style.padding = '16px';
  overlay.style.borderRadius = '18px';
  overlay.style.background = 'rgba(45, 8, 8, 0.92)';
  overlay.style.color = '#ffe1d6';
  overlay.style.font = '12px/1.6 ui-monospace, SFMono-Regular, monospace';
  overlay.style.whiteSpace = 'pre-wrap';
  overlay.textContent = `Bloombound failed to boot.\n\n${message}`;
  document.body.appendChild(overlay);
}

export async function bootstrap(): Promise<void> {
  const root = document.querySelector<HTMLDivElement>('#app');

  if (!root) {
    throw new Error('Missing #app root');
  }

  window.addEventListener('error', (event) => {
    renderFatalError(event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    renderFatalError(event.reason);
  });

  try {
    const worldMode = resolveWorldMode();
    const { Game } = await import('./core/Game');
    const sceneRuntimeFactory =
      worldMode === 'review'
        ? (
            await import('./render/review/createReviewGardenRuntime')
          ).createReviewGardenRuntime
        : (await import('./render/SceneFactory')).createValleySceneRuntime;
    const game = new Game(root, {
      worldMode,
      sceneRuntimeFactory,
    });
    game.start();
  } catch (error) {
    renderFatalError(error);
  }
}
