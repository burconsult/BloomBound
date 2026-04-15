import { Vector3 } from 'three';
import type { PlayerProfile } from '../core/ProfileStore';
import {
  buildPortalRedirect,
  parsePortalContext,
  withoutPortalParams,
} from '../utils/url';

const DEFAULT_PORTAL_URL = 'https://vibej.am/portal/2026';

export class PortalSystem {
  readonly context: ReturnType<typeof parsePortalContext>;
  readonly portalTarget =
    import.meta.env.VITE_JAM_PORTAL_URL ?? DEFAULT_PORTAL_URL;
  private profile: PlayerProfile;

  constructor(profile: PlayerProfile) {
    this.context = parsePortalContext(window.location.href, profile);
    this.profile = {
      username: this.context.username,
      color: this.context.color,
    };
  }

  getSpawnPoint(_defaultSpawn: Vector3, portalSpawn: Vector3): Vector3 {
    // Vibe Jam portal continuity works best when every session begins at a portal.
    return portalSpawn.clone();
  }

  hasReturnPortal(): boolean {
    return Boolean(this.context.ref);
  }

  getPlayerAccent(): string {
    return this.profile.color;
  }

  getPlayerName(): string {
    return this.profile.username;
  }

  getProfile(): PlayerProfile {
    return { ...this.profile };
  }

  setProfile(profile: PlayerProfile): void {
    this.profile = {
      username: profile.username.trim() || 'Gardener',
      color: profile.color,
    };
  }

  getGreeting(): string | null {
    if (!this.context.fromPortal) {
      return null;
    }

    let fromRef = '';
    if (this.context.ref) {
      try {
        fromRef = ` from ${new URL(this.context.ref).host}`;
      } catch { /* malformed ref — omit origin label */ }
    }
    return `${this.context.username} arrived through a bloom portal${fromRef}.`;
  }

  buildExitUrl(speed: number): string | null {
    return buildPortalRedirect(this.portalTarget, window.location.href, {
      username: this.profile.username,
      color: this.profile.color,
      ref: withoutPortalParams(window.location.href),
      speed: String(Math.max(1, Math.round(speed))),
    });
  }

  buildReturnUrl(speed: number): string | null {
    if (!this.context.ref) {
      return null;
    }

    return buildPortalRedirect(this.context.ref, window.location.href, {
      portal: 'true',
      username: this.profile.username,
      color: this.profile.color,
      ref: withoutPortalParams(window.location.href),
      speed: String(Math.max(1, Math.round(speed))),
    });
  }

  navigateToExit(speed: number): void {
    const target = this.buildExitUrl(speed);
    if (target) {
      window.location.href = target;
    }
  }

  navigateToReturn(speed: number): void {
    const target = this.buildReturnUrl(speed);
    if (target) {
      window.location.href = target;
    }
  }

  createPortalVector(position: [number, number, number]): Vector3 {
    return new Vector3().fromArray(position);
  }
}
