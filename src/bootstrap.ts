import { Game } from './core/Game';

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

export function bootstrap(): void {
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
    const game = new Game(root);
    game.start();
  } catch (error) {
    renderFatalError(error);
    throw error;
  }
}
