import type { AnimationAction, AnimationClip } from 'three';

export function findImportedClip(
  clips: AnimationClip[],
  matchers: string[],
): AnimationClip | null {
  const loweredMatchers = matchers.map((matcher) => matcher.toLowerCase());

  for (const clip of clips) {
    const name = clip.name.toLowerCase();
    if (loweredMatchers.some((matcher) => name.includes(matcher))) {
      return clip;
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
