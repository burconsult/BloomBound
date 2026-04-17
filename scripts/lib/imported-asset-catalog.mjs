import fs from 'node:fs';
import path from 'node:path';

export function readImportedAssetCatalog(root) {
  const catalogPath = path.join(root, 'src/assets/ImportedAssetCatalog.ts');
  const catalogSource = fs.readFileSync(catalogPath, 'utf8');
  const urlConstants = readUrlConstants(root);
  const entryBlocks = extractEntryBlocks(catalogSource);
  return entryBlocks.map((block) => parseCatalogEntry(block, urlConstants));
}

function readUrlConstants(root) {
  const constantsPath = path.join(root, 'src/assets/ImportedAssetUrls.ts');
  if (!fs.existsSync(constantsPath)) {
    return new Map();
  }

  const source = fs.readFileSync(constantsPath, 'utf8');
  return new Map(
    Array.from(
      source.matchAll(/export\s+const\s+([A-Z0-9_]+)\s*=\s*'([^']+)'/g),
      (match) => [match[1], match[2]],
    ),
  );
}

function extractEntryBlocks(source) {
  const exportIndex = source.indexOf('export const IMPORTED_ASSET_ENTRIES');
  const assignmentIndex = source.indexOf('=', exportIndex);
  const arrayStart = source.indexOf('[', assignmentIndex);
  const blocks = [];
  let current = '';
  let depth = 0;
  let inString = false;
  let stringChar = '';
  let escaping = false;

  for (let i = arrayStart + 1; i < source.length; i += 1) {
    const char = source[i];
    if (!current && /[\s,]/.test(char)) {
      continue;
    }

    current += char;

    if (inString) {
      if (escaping) {
        escaping = false;
      } else if (char === '\\') {
        escaping = true;
      } else if (char === stringChar) {
        inString = false;
      }
      continue;
    }

    if (char === '"' || char === '\'' || char === '`') {
      inString = true;
      stringChar = char;
      continue;
    }

    if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
      if (depth === 0 && current.startsWith('entry(')) {
        blocks.push(current.trim());
        current = '';
      }
    }

    if (char === ']' && depth <= 0) {
      break;
    }
  }

  return blocks;
}

function parseCatalogEntry(block, urlConstants) {
  const head =
    /^entry\(\s*'([^']+)'\s*,\s*'(review|approved|live|rejected|needs_edit)'\s*,\s*'(character|animal|rock|tree|structure|path|flora|landmark)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\d+(?:\.\d+)?)\s*,\s*'([^']+)'\s*,/s.exec(
      block,
    );
  if (!head) {
    throw new Error('Failed to parse catalog entry block.');
  }

  const kindMatches = Array.from(block.matchAll(/kind:\s*'([^']+)'/g), (match) => match[1]);
  const animationMatchers = [
    ...parseStringArray(block, 'idle'),
    ...parseStringArray(block, 'ambient'),
    ...parseStringArray(block, 'interact'),
    ...parseStringArray(block, 'walk'),
    ...parseStringArray(block, 'run'),
    ...parseStringArray(block, 'idleClipMatchers'),
    ...parseStringArray(block, 'ambientClipMatchers'),
    ...parseStringArray(block, 'interactionClipMatchers'),
  ];

  const inlineUrl = /url:\s*'([^']+)'/.exec(block)?.[1];
  const urlConstantName = /url:\s*([A-Z0-9_]+)/.exec(block)?.[1];

  return {
    id: head[1],
    status: head[2],
    family: head[3],
    source: head[4],
    license: head[5],
    declaredSizeKb: Number(head[6]),
    themeProfile: head[7],
    colliderKind: kindMatches[0] ?? 'none',
    animationKind: kindMatches[1] ?? 'none',
    liveAllowed: /,\s*(true|false)\s*,\s*\{/.exec(block)?.[1] === 'true',
    url: inlineUrl ?? urlConstants.get(urlConstantName) ?? '',
    stripTextures: /stripTextures:\s*(true|false)/.exec(block)?.[1] === 'true',
    allowGlow:
      /allowGlow:\s*(true|false)/.exec(block)?.[1] === undefined
        ? true
        : /allowGlow:\s*(true|false)/.exec(block)?.[1] === 'true',
    motionMode: /motionMode:\s*'([^']+)'/.exec(block)?.[1] ?? 'none',
    targetHeight: Number(/targetHeight:\s*(\d+(?:\.\d+)?)/.exec(block)?.[1] ?? 0),
    animationMatchers: [...new Set(animationMatchers)],
  };
}

function parseStringArray(block, key) {
  const match = new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`, 's').exec(block);
  if (!match) {
    return [];
  }

  return Array.from(match[1].matchAll(/'([^']+)'/g), (entry) => entry[1]);
}
