import { browserStorage } from './BrowserStorage';
import { inject, track } from '@vercel/analytics';
import type { PortalContext } from '../utils/url';

export interface PublicStats {
  available: boolean;
  totalVisitors?: number;
  totalVisits?: number;
  portalArrivals?: number;
  completions?: number;
  earlyExits?: number;
  exits?: number;
  returns?: number;
}

type StatsEvent =
  | 'visit'
  | 'portal_arrival'
  | 'game_complete'
  | 'portal_early_exit'
  | 'portal_exit'
  | 'return_portal';

const VISITOR_ID_KEY = 'bloombound-visitor-id';

export function initializeVercelAnalytics(): void {
  if (isLocalHost()) {
    return;
  }

  try {
    inject({
      mode: import.meta.env.DEV ? 'development' : 'production',
    });
  } catch (error) {
    console.warn('Vercel Web Analytics did not initialize.', error);
  }
}

export class GameAnalytics {
  private readonly visitorId = getOrCreateVisitorId();

  constructor(private readonly portal: PortalContext) {}

  async recordVisit(): Promise<PublicStats | null> {
    const stats = await this.record('visit', {
      fromPortal: this.portal.fromPortal,
    });
    if (this.portal.fromPortal) {
      this.track('portal_arrival', {
        source: this.portal.ref ? 'ref' : 'direct',
      });
    }
    return stats;
  }

  async recordGameComplete(): Promise<PublicStats | null> {
    return this.record('game_complete');
  }

  async recordPortalExit(early: boolean): Promise<PublicStats | null> {
    return this.record(early ? 'portal_early_exit' : 'portal_exit');
  }

  async recordReturnPortal(): Promise<PublicStats | null> {
    return this.record('return_portal');
  }

  async fetchPublicStats(): Promise<PublicStats | null> {
    if (!shouldUsePublicStatsApi()) {
      return null;
    }

    try {
      const response = await fetch('/api/stats', {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        return null;
      }
      return (await response.json()) as PublicStats;
    } catch {
      return null;
    }
  }

  private async record(
    event: StatsEvent,
    extra: Record<string, string | boolean | number> = {},
  ): Promise<PublicStats | null> {
    this.track(event, extra);
    if (!shouldUsePublicStatsApi()) {
      return null;
    }

    try {
      const response = await fetch('/api/stats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          event,
          visitorId: this.visitorId,
          ...extra,
        }),
        keepalive: true,
      });
      if (!response.ok) {
        return null;
      }
      return (await response.json()) as PublicStats;
    } catch {
      return null;
    }
  }

  private track(event: StatsEvent, extra: Record<string, string | boolean | number>): void {
    try {
      track(event, {
        ...extra,
        portal: this.portal.fromPortal ? 'true' : 'false',
      });
    } catch {
      // Web Analytics can be disabled or unavailable locally; gameplay should not care.
    }
  }
}

function shouldUsePublicStatsApi(): boolean {
  return !isLocalHost();
}

function isLocalHost(): boolean {
  return ['127.0.0.1', 'localhost', '::1'].includes(window.location.hostname);
}

function getOrCreateVisitorId(): string {
  const existing = browserStorage.getItem(VISITOR_ID_KEY);
  if (existing) {
    return existing;
  }

  const next =
    crypto.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  browserStorage.setItem(VISITOR_ID_KEY, next);
  return next;
}
