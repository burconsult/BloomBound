import { AnimationClip } from 'three';
import type { AnimationAction, KeyframeTrack } from 'three';

export function findImportedClip(
  clips: AnimationClip[],
  matchers: string[],
): AnimationClip | null {
  const loweredMatchers = matchers.map((matcher) => matcher.toLowerCase());

  for (const matcher of loweredMatchers) {
    const exact = clips.find((clip) => clip.name.toLowerCase() === matcher);
    if (exact) {
      return exact;
    }
  }

  for (const matcher of loweredMatchers) {
    const suffix = clips.find((clip) =>
      clip.name.toLowerCase().endsWith(matcher),
    );
    if (suffix) {
      return suffix;
    }
  }

  for (const matcher of loweredMatchers) {
    const namespaced = clips.find((clip) =>
      clip.name.toLowerCase().includes(`|${matcher}`),
    );
    if (namespaced) {
      return namespaced;
    }
  }

  for (const matcher of loweredMatchers) {
    const partial = clips.find((clip) => clip.name.toLowerCase().includes(matcher));
    if (partial) {
      return partial;
    }
  }

  return null;
}

export function findImportedAction(
  actions: Map<string, AnimationAction>,
  clips: AnimationClip[],
  matchers: string[],
): AnimationAction | null {
  const clip = findImportedClip(clips, matchers);
  if (!clip) {
    return null;
  }

  return actions.get(clip.name.toLowerCase()) ?? null;
}

export function sanitizeImportedClips(
  clips: AnimationClip[],
  blockedTrackMatchers: Array<string | RegExp>,
): AnimationClip[] {
  if (blockedTrackMatchers.length === 0) {
    return clips;
  }

  return clips.map((clip) => {
    const nextTracks = clip.tracks
      .filter((track) => !matchesBlockedTrack(track, blockedTrackMatchers))
      .map((track) => track.clone());

    return new AnimationClip(clip.name, clip.duration, nextTracks);
  });
}

function matchesBlockedTrack(
  track: KeyframeTrack,
  matchers: Array<string | RegExp>,
): boolean {
  return matchers.some((matcher) => {
    if (typeof matcher === 'string') {
      return track.name === matcher;
    }
    return matcher.test(track.name);
  });
}
