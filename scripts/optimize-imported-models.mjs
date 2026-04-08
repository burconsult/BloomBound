import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readImportedAssetCatalog } from './lib/imported-asset-catalog.mjs';

const root = process.cwd();
const entries = readImportedAssetCatalog(root);
const profilesByUrl = buildProfiles(entries);
const targets = resolveTargets(process.argv.slice(2), profilesByUrl, entries);

await MeshoptEncoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

const results = [];
for (const profile of targets) {
  const absolutePath = path.join(root, 'public', profile.url.replace(/^\//, ''));
  const beforeSizeKb = sizeKb(absolutePath);
  const document = await io.read(absolutePath);
  const beforeAnimations = document.getRoot().listAnimations().length;
  const beforeTextures = document.getRoot().listTextures().length;

  if (profile.stripTextures) {
    stripMaterialTextures(document);
  }

  const keptClipNames = pruneAnimations(document, profile.animationMatchers);

  await document.transform(
    resample(),
    dedup(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    prune(),
  );

  await io.write(absolutePath, document);

  const afterSizeKb = sizeKb(absolutePath);
  const afterAnimations = document.getRoot().listAnimations().length;
  const afterTextures = document.getRoot().listTextures().length;

  results.push({
    url: profile.url,
    filesizeDeltaKb: Number((beforeSizeKb - afterSizeKb).toFixed(1)),
    beforeSizeKb,
    afterSizeKb,
    beforeAnimations,
    afterAnimations,
    beforeTextures,
    afterTextures,
    keptClipNames,
    stripTextures: profile.stripTextures,
    entryIds: profile.entryIds,
  });
}

results.sort((left, right) => right.filesizeDeltaKb - left.filesizeDeltaKb);

for (const result of results) {
  console.log(
    [
      `${result.url}`,
      `  entries: ${result.entryIds.join(', ')}`,
      `  size: ${result.beforeSizeKb.toFixed(1)} KB -> ${result.afterSizeKb.toFixed(1)} KB`,
      `  animations: ${result.beforeAnimations} -> ${result.afterAnimations}`,
      `  textures: ${result.beforeTextures} -> ${result.afterTextures}${result.stripTextures ? ' (stripped)' : ''}`,
      result.keptClipNames.length > 0
        ? `  kept clips: ${result.keptClipNames.join(', ')}`
        : '  kept clips: none',
    ].join('\n'),
  );
}

function buildProfiles(catalogEntries) {
  const profiles = new Map();

  for (const entry of catalogEntries) {
    if (!entry.url) {
      continue;
    }

    if (!profiles.has(entry.url)) {
      profiles.set(entry.url, {
        url: entry.url,
        entryIds: [],
        statuses: new Set(),
        liveAllowed: false,
        stripTextures: false,
        animationMatchers: new Set(),
      });
    }

    const profile = profiles.get(entry.url);
    profile.entryIds.push(entry.id);
    profile.statuses.add(entry.status);
    profile.liveAllowed ||= entry.liveAllowed;
    profile.stripTextures ||= entry.stripTextures;
    for (const matcher of entry.animationMatchers) {
      profile.animationMatchers.add(matcher);
    }
  }

  return new Map(
    Array.from(profiles.entries(), ([url, profile]) => [
      url,
      {
        ...profile,
        animationMatchers: Array.from(profile.animationMatchers),
        statuses: Array.from(profile.statuses),
      },
    ]),
  );
}

function resolveTargets(requestedTokens, profilesByUrl, catalogEntries) {
  if (requestedTokens.length === 0) {
    return Array.from(profilesByUrl.values()).filter(
      (profile) =>
        profile.liveAllowed ||
        profile.statuses.includes('approved') ||
        profile.statuses.includes('live'),
    );
  }

  const selectedUrls = new Set();

  for (const token of requestedTokens) {
    if (profilesByUrl.has(token)) {
      selectedUrls.add(token);
      continue;
    }

    const asUrl = token.startsWith('/models/') ? token : `/models/${token}`;
    if (profilesByUrl.has(asUrl)) {
      selectedUrls.add(asUrl);
      continue;
    }

    const entry = catalogEntries.find((candidate) => candidate.id === token);
    if (entry?.url && profilesByUrl.has(entry.url)) {
      selectedUrls.add(entry.url);
      continue;
    }

    throw new Error(`Unknown optimization target: ${token}`);
  }

  return Array.from(selectedUrls, (url) => profilesByUrl.get(url));
}

function stripMaterialTextures(document) {
  for (const material of document.getRoot().listMaterials()) {
    material.setBaseColorTexture(null);
    material.setNormalTexture(null);
    material.setEmissiveTexture(null);
    material.setMetallicRoughnessTexture(null);
    material.setOcclusionTexture(null);
  }
}

function pruneAnimations(document, matchers) {
  const animations = document.getRoot().listAnimations();
  if (animations.length === 0 || matchers.length === 0) {
    return [];
  }

  const keep = new Set();
  for (const matcher of matchers) {
    const clip = findPreferredAnimation(animations, matcher);
    if (clip) {
      keep.add(clip.getName());
    }
  }

  for (const animation of animations) {
    if (!keep.has(animation.getName())) {
      animation.dispose();
    }
  }

  return Array.from(keep);
}

function findPreferredAnimation(animations, matcher) {
  const lowered = matcher.toLowerCase();
  return (
    animations.find((animation) => animation.getName().toLowerCase() === lowered) ??
    animations.find((animation) => animation.getName().toLowerCase().endsWith(lowered)) ??
    animations.find((animation) =>
      animation.getName().toLowerCase().includes(`|${lowered}`),
    ) ??
    animations.find((animation) =>
      animation.getName().toLowerCase().includes(lowered),
    ) ??
    null
  );
}

function sizeKb(absolutePath) {
  return fs.statSync(absolutePath).size / 1024;
}
