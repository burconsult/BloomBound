import {
  normalizePlayerColor,
  normalizePlayerName,
  type PlayerProfile,
} from '../core/ProfileStore';

export interface PortalContext {
  fromPortal: boolean;
  ref: string | null;
  username: string;
  color: string;
  speed: number;
  forwardedParams: Record<string, string>;
}

const DEFAULT_PORTAL_SPEED = 6;
const MIN_PORTAL_SPEED = 1;
const MAX_PORTAL_SPEED = 40;

export function tryParseWebUrl(raw: string | null | undefined): URL | null {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return null;
  }

  const candidates = /^[a-z][a-z\d+.-]*:/i.test(trimmed)
    ? [trimmed]
    : [`https://${trimmed}`];

  for (const candidate of candidates) {
    try {
      const url = new URL(candidate);
      if ((url.protocol === 'https:' || url.protocol === 'http:') && hasUsableWebHost(url)) {
        return url;
      }
    } catch {
      // Try the next candidate.
    }
  }

  return null;
}

function hasUsableWebHost(url: URL): boolean {
  const hostname = url.hostname.toLowerCase();
  return (
    hostname === 'localhost' ||
    hostname.includes('.') ||
    hostname.includes(':') ||
    /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)
  );
}

function normalizePortalSpeed(raw: string | null): number {
  const value = Number(raw ?? DEFAULT_PORTAL_SPEED);
  if (!Number.isFinite(value)) {
    return DEFAULT_PORTAL_SPEED;
  }
  return Math.max(MIN_PORTAL_SPEED, Math.min(MAX_PORTAL_SPEED, value));
}

function tryParseUrl(raw: string): URL | null {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

export function parsePortalContext(
  currentHref: string,
  fallbackProfile: PlayerProfile,
): PortalContext {
  const url = new URL(currentHref);
  const forwardedParams: Record<string, string> = {};

  url.searchParams.forEach((value, key) => {
    if (key !== 'portal') {
      forwardedParams[key] = value;
    }
  });

  return {
    fromPortal: url.searchParams.get('portal') === 'true',
    ref: url.searchParams.get('ref'),
    username: normalizePlayerName(url.searchParams.get('username') ?? fallbackProfile.username),
    color: normalizePlayerColor(url.searchParams.get('color') ?? fallbackProfile.color),
    speed: normalizePortalSpeed(url.searchParams.get('speed')),
    forwardedParams,
  };
}

export function withoutPortalParams(currentHref: string): string {
  const url = new URL(currentHref);
  url.searchParams.delete('portal');
  return url.toString();
}

export function buildPortalRedirect(
  target: string,
  currentHref: string,
  overrides: Record<string, string>,
): string | null {
  const url = tryParseWebUrl(target);
  const current = tryParseUrl(currentHref);
  if (!url) return null;
  if (!current) return url.toString();

  current.searchParams.forEach((value, key) => {
    if (key !== 'portal' && key !== 'ref') {
      url.searchParams.set(key, value);
    }
  });

  for (const [key, value] of Object.entries(overrides)) {
    url.searchParams.set(key, value);
  }

  return url.toString();
}
