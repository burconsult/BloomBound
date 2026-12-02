import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const catalogPath = path.join(root, 'src/assets/ImportedAssetCatalog.ts');
const importedAssetUrlsPath = path.join(root, 'src/assets/ImportedAssetUrls.ts');
const liveValleyPath = path.join(root, 'src/render/regions/importedValley.ts');

const catalogSource = fs.readFileSync(catalogPath, 'utf8');
const liveValleySource = fs.readFileSync(liveValleyPath, 'utf8');

const catalogEntryPattern =
  /entry\(\s*'([^']+)'\s*,\s*'(review|approved|live|rejected|needs_edit)'.*?,\s*(true|false)\s*,\s*\{/gs;
const livePlacementPattern = /sourceId:\s*'([^']+)'/g;
const modelPathPattern = /['"]\/models\/[^'"]+['"]/g;

const catalogEntries = new Map();

for (const match of catalogSource.matchAll(catalogEntryPattern)) {
  catalogEntries.set(match[1], {
    status: match[2],
    liveAllowed: match[3] === 'true',
  });
}

if (catalogEntries.size === 0) {
  console.error('No catalog entries were parsed from ImportedAssetCatalog.ts');
  process.exit(1);
}

const livePlacementIds = Array.from(
  liveValleySource.matchAll(livePlacementPattern),
  (match) => match[1],
);

const livePlacementErrors = [];

for (const assetId of livePlacementIds) {
  const entry = catalogEntries.get(assetId);
  if (!entry) {
    livePlacementErrors.push(`Live valley references unknown asset id: ${assetId}`);
    continue;
  }
  if (!entry.liveAllowed || (entry.status !== 'approved' && entry.status !== 'live')) {
    livePlacementErrors.push(
      `Live valley references non-live asset ${assetId} (${entry.status}, liveAllowed=${entry.liveAllowed})`,
    );
  }
}

const rawModelPathErrors = [];

function scanForRawModelPaths(targetPath) {
  const stat = fs.statSync(targetPath);
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath)) {
      if (entry === 'dist' || entry === 'node_modules' || entry === '.git') {
        continue;
      }
      scanForRawModelPaths(path.join(targetPath, entry));
    }
    return;
  }

  if (!/\.(ts|tsx|md)$/.test(targetPath) && path.basename(targetPath) !== 'README.md') {
    return;
  }

  if (
    [catalogPath, importedAssetUrlsPath].some(
      (allowedPath) => path.resolve(targetPath) === path.resolve(allowedPath),
    )
  ) {
    return;
  }

  const source = fs.readFileSync(targetPath, 'utf8');
  if (modelPathPattern.test(source)) {
    rawModelPathErrors.push(path.relative(root, targetPath));
  }
}

scanForRawModelPaths(path.join(root, 'src'));
scanForRawModelPaths(path.join(root, 'docs'));
scanForRawModelPaths(path.join(root, 'README.md'));

if (livePlacementErrors.length > 0 || rawModelPathErrors.length > 0) {
  for (const error of livePlacementErrors) {
    console.error(error);
  }
  for (const file of rawModelPathErrors) {
    console.error(`Raw /models reference outside approved imported asset sources: ${file}`);
  }
  process.exit(1);
}

console.log(
  `Imported governance OK: ${livePlacementIds.length} catalogued placements in the legacy valley layout and ${catalogEntries.size} catalog entries checked.`,
);
