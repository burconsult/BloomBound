import fs from 'node:fs';
import path from 'node:path';

/** A source may have several roles in the gardens, but receives one model entry. */
export function readModelCredits(root) {
  const markdown = fs.readFileSync(path.join(root, 'docs/credits.md'), 'utf8');
  const entries = new Map();
  const pattern = /^- (.+?): `([^`]+)` by (.+?) via Poly Pizza, ([^\r\n]+)\r?\n\s*Source: (https:\/\/poly\.pizza\/m\/[\w-]+)\s*$/gm;
  for (const [, usage, title, author, license, sourceUrl] of markdown.matchAll(pattern)) {
    const record = entries.get(sourceUrl) ?? { title, author, license: license.trim(), sourceUrl, projectUsages: [] };
    if (!record.projectUsages.includes(usage)) record.projectUsages.push(usage);
    entries.set(sourceUrl, record);
  }
  const sources = markdown.match(/^\s*Source: https:\/\/poly\.pizza\/m\/\S+/gm) ?? [];
  if (new Set(sources.map(source => source.trim().slice('Source: '.length))).size !== entries.size || !entries.size) {
    throw new Error('An entry in docs/credits.md is missing its model attribution.');
  }
  return [...entries.values()];
}
