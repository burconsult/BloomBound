import { Vector3 } from 'three';
import {
  buildPortalRedirect,
  parsePortalContext,
  withoutPortalParams,
} from '../utils/url';

const DEFAULT_PORTAL_URL = 'https://jam.pieter.com/portal/2026';

export class PortalSystem {
  readonly context = parsePortalContext(window.location.href);
  readonly portalTarget =
    import.meta.env.VITE_JAM_PORTAL_URL ?? DEFAULT_PORTAL_URL;

  getSpawnPoint(defaultSpawn: Vector3, portalSpawn: Vector3): Vector3 {
    return this.context.fromPortal ? portalSpawn.clone() : defaultSpawn.clone();
  }

  hasReturnPortal(): boolean {
    return Boolean(this.context.ref);
  }

  getPlayerAccent(): string {
    return this.context.color;
  }

  getGreeting(): string | null {
    if (!this.context.fromPortal) {
      return null;
    }

    const fromRef = this.context.ref ? ` from ${new URL(this.context.ref).host}` : '';
    return `${this.context.username} arrived through a bloom portal${fromRef}.`;
  }

  buildExitUrl(speed: number): string {
    return buildPortalRedirect(this.portalTarget, window.location.href, {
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
      ref: withoutPortalParams(window.location.href),
      speed: String(Math.max(1, Math.round(speed))),
    });
  }

  navigateToExit(speed: number): void {
    window.location.href = this.buildExitUrl(speed);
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
