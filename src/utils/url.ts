import type { PlayerProfile } from '../core/ProfileStore';

export interface PortalContext {
  fromPortal: boolean;
  ref: string | null;
  username: string;
  color: string;
  speed: number;
  forwardedParams: Record<string, string>;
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
    username: url.searchParams.get('username') ?? fallbackProfile.username,
    color: url.searchParams.get('color') ?? fallbackProfile.color,
    speed: Number(url.searchParams.get('speed') ?? '6') || 6,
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
  const url = tryParseUrl(target);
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
