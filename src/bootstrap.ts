function resolveWorldMode(): 'valley' | 'review' {
  const mode = new URL(window.location.href).searchParams.get('world');
  return mode === 'review' ? 'review' : 'valley';
}

let fatalOverlay: HTMLPreElement | null = null;

function renderFatalError(error: unknown): void {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  if (fatalOverlay) {
    fatalOverlay.textContent += `\n\n---\n\n${message}`;
    return;
  }
  fatalOverlay = document.createElement('pre');
  fatalOverlay.style.position = 'fixed';
  fatalOverlay.style.inset = '16px';
  fatalOverlay.style.zIndex = '9999';
  fatalOverlay.style.padding = '16px';
  fatalOverlay.style.borderRadius = '18px';
  fatalOverlay.style.background = 'rgba(45, 8, 8, 0.92)';
  fatalOverlay.style.color = '#ffe1d6';
  fatalOverlay.style.font = '12px/1.6 ui-monospace, SFMono-Regular, monospace';
  fatalOverlay.style.whiteSpace = 'pre-wrap';
  fatalOverlay.style.overflow = 'auto';
  fatalOverlay.textContent = `Bloombound failed to boot.\n\n${message}`;
  document.body.appendChild(fatalOverlay);
}

function isMobileDevice(): boolean {
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) < 760;
  const mobileUserAgent = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  return hasTouch && smallViewport && (mobileUserAgent || coarsePointer);
}

function renderMobileNotice(root: HTMLElement): void {
  const notice = document.createElement('div');
  notice.style.cssText =
    'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#081120;color:#e8dcc8;font-family:sans-serif;text-align:center;padding:2rem;gap:1rem;';
  const title = document.createElement('h1');
  title.style.cssText = 'font-size:1.5rem;margin:0;';
  title.textContent = 'Bloombound';
  const body = document.createElement('p');
  body.style.cssText = 'font-size:1rem;max-width:28rem;line-height:1.6;margin:0;opacity:0.85;';
  body.textContent =
    'This Vibe Jam build is made for desktop browsers with WebGL, keyboard, and mouse controls. Please visit on a laptop or desktop computer to explore the valley.';
  notice.append(title, body);
  root.appendChild(notice);
}

export async function bootstrap(): Promise<void> {
  const root = document.querySelector<HTMLDivElement>('#app');

  if (!root) {
    throw new Error('Missing #app root');
  }

  if (isMobileDevice()) {
    renderMobileNotice(root);
    return;
  }

  window.addEventListener('error', (event) => {
    renderFatalError(event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    renderFatalError(event.reason);
  });

  try {
    const worldMode = resolveWorldMode();
    const { initializeVercelAnalytics } = await import('./core/Analytics');
    initializeVercelAnalytics();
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
