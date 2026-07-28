import { reportDiagnostic } from './Diagnostics';

const VIBE_WIDGET_URL = 'https://vibej.am/2026/widget.js';

export function loadOptionalIntegrations(): void {
  loadOptionalScript(VIBE_WIDGET_URL, 'vibe-jam-widget');
}

function loadOptionalScript(url: string, id: string): void {
  if (document.getElementById(id)) {
    return;
  }

  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = url;
  script.addEventListener('error', () => {
    reportDiagnostic({
      kind: 'optional_integration_error',
      message: `Optional integration failed to load: ${id}`,
      metadata: { integration: id },
    });
    script.remove();
  });
  document.body.appendChild(script);
}
