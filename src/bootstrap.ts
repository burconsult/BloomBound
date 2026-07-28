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

export async function bootstrap(): Promise<void> {
  const root = document.querySelector<HTMLDivElement>('#app');

  if (!root) {
    throw new Error('Missing #app root');
  }

  installRuntimeDiagnostics();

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
    loadOptionalIntegrations();
  } catch (error) {
    const bootError = describeError(error);
    reportDiagnostic({
      kind: 'boot_error',
      message: bootError.message,
      stack: bootError.stack,
    });
    renderFatalError(error);
  }
}
import {
  describeError,
  installRuntimeDiagnostics,
  reportDiagnostic,
} from './core/Diagnostics';
import { loadOptionalIntegrations } from './core/OptionalIntegrations';
