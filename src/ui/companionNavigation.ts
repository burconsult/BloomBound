// The game opens its credits in a separate tab and keeps the current garden running.
if (new URLSearchParams(location.search).get('from') === 'game') {
  const companionPages = ['/credits.html', '/asset-catalogue.html', '/artist-credits.html'];
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    const destination = new URL(link.href);
    if (destination.origin === location.origin && destination.pathname !== location.pathname && companionPages.includes(destination.pathname)) {
      destination.searchParams.set('from', 'game');
      link.href = destination.href;
    }
  }

  for (const label of document.querySelectorAll('[data-game-label]')) {
    label.textContent = 'Return to game';
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-game-link]')) {
    link.addEventListener('click', event => {
      if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        window.close();
      }
    });
  }
}
