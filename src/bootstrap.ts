function resolveWorldMode(): 'valley' | 'review' {
  const mode = new URL(window.location.href).searchParams.get('world');
  return mode === 'review' ? 'review' : 'valley';
}

function showBootError(root: HTMLElement, error: Error): void {
  const panel = document.createElement('section');
  panel.className = 'boot-screen boot-error';
  panel.setAttribute('role', 'alert');
  const heading = document.createElement('h1');
  const detail = document.createElement('p');
  const graphicsUnavailable = /webgl|graphics context/i.test(error.message);
  heading.textContent = graphicsUnavailable ? 'The grove needs 3D graphics' : 'The grove could not open';
  detail.textContent = graphicsUnavailable
    ? 'Enable hardware acceleration or open Bloombound in a browser with WebGL 2, then try again.'
    : 'Reload to try opening the valley again.';
  const retry = document.createElement('button');
  retry.textContent = 'Try again';
  retry.addEventListener('click', () => window.location.reload());
  panel.append(heading, detail, retry);
  root.replaceChildren(panel);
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
    document.getElementById('game-boot')?.remove();
    loadOptionalIntegrations();
  } catch (error) {
    const bootError = describeError(error);
    reportDiagnostic({
      kind: 'boot_error',
      message: bootError.message,
      stack: bootError.stack,
    });
    showBootError(root, bootError);
  }
}
import {
  describeError,
  installRuntimeDiagnostics,
  reportDiagnostic,
} from './core/Diagnostics';
import { loadOptionalIntegrations } from './core/OptionalIntegrations';
