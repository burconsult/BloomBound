import fs from 'node:fs';
import path from 'node:path';
import { readImportedAssetCatalog } from './lib/imported-asset-catalog.mjs';

const root = process.cwd();
const catalogPath = path.join(root, 'src/assets/ImportedAssetCatalog.ts');
const entries = readImportedAssetCatalog(root);
let source = fs.readFileSync(catalogPath, 'utf8');

for (const entry of entries) {
  const absolutePath = path.join(root, 'public', entry.url.replace(/^\//, ''));
  const nextSize = Math.max(1, Math.round(fs.statSync(absolutePath).size / 1024));
  const escapedId = entry.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(entry\\(\\s*'${escapedId}'\\s*,\\s*'(?:review|approved|live|rejected|needs_edit)'\\s*,\\s*'(?:character|animal|rock|tree|structure|path|flora|landmark)'\\s*,\\s*'[^']+'\\s*,\\s*'[^']+'\\s*,\\s*)(\\d+(?:\\.\\d+)?)(\\s*,\\s*'[^']+'\\s*,)`,
    's',
  );
  source = source.replace(pattern, `$1${nextSize}$3`);
}

fs.writeFileSync(catalogPath, source);
console.log(`Synchronized imported catalog size targets for ${entries.length} entries.`);
