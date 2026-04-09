import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const creditsPath = path.join(root, 'docs/credits.md');
const outputPath = path.join(root, 'public/asset-catalogue.html');
const cachePath = path.join(root, 'docs/.asset-catalogue-cache.json');

const creditEntries = parseCredits(fs.readFileSync(creditsPath, 'utf8'));
const uniqueAssets = dedupeAssets(creditEntries);
const cache = readCache(cachePath);
const hydratedAssets = await hydrateAssets(uniqueAssets, cache);

fs.writeFileSync(cachePath, JSON.stringify(Object.fromEntries(cache), null, 2));
fs.writeFileSync(outputPath, renderHtml(hydratedAssets));

console.log(
  `Imported asset catalogue written: ${hydratedAssets.length} unique source assets -> ${path.relative(root, outputPath)}`,
);

function parseCredits(markdown) {
  const lines = markdown.split(/\r?\n/);
  const entries = [];
  let pending = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      pending = parseCreditLine(trimmed);
      continue;
    }
    if (pending && trimmed.startsWith('Source: ')) {
      pending.sourceUrl = trimmed.replace(/^Source:\s+/, '');
      entries.push(pending);
      pending = null;
    }
  }

  return entries.filter((entry) => entry.sourceUrl);
}

function parseCreditLine(line) {
  const match =
    /^-\s+(.*?):\s+`([^`]+)`\s+by\s+(.*?)\s+via Poly Pizza,\s+(.+?)\s*$/.exec(line);
  if (match) {
    return {
      usageLabel: match[1],
      title: match[2],
      author: match[3],
      license: match[4],
      sourceUrl: '',
    };
  }

  return {
    usageLabel: line.replace(/^- /, ''),
    title: 'Unknown',
    author: 'Unknown',
    license: 'Unknown',
    sourceUrl: '',
  };
}

function dedupeAssets(entries) {
  const deduped = new Map();

  for (const entry of entries) {
    if (!deduped.has(entry.sourceUrl)) {
      deduped.set(entry.sourceUrl, {
        ...entry,
        projectUsages: [entry.usageLabel],
      });
      continue;
    }
    const current = deduped.get(entry.sourceUrl);
    if (!current.projectUsages.includes(entry.usageLabel)) {
      current.projectUsages.push(entry.usageLabel);
    }
  }

  return Array.from(deduped.values());
}

function readCache(cacheFile) {
  if (!fs.existsSync(cacheFile)) {
    return new Map();
  }

  const raw = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  return new Map(Object.entries(raw));
}

async function hydrateAssets(assets, cache) {
  const results = [];
  for (const asset of assets) {
    if (cache.has(asset.sourceUrl)) {
      results.push({
        ...asset,
        ...cache.get(asset.sourceUrl),
      });
      continue;
    }

    try {
      const response = await fetch(asset.sourceUrl, {
        headers: {
          'user-agent': 'Mozilla/5.0 (Codex asset catalogue generator)',
        },
      });
      const html = await response.text();
      const metadata = parsePolyPizzaPage(html, asset);
      cache.set(asset.sourceUrl, metadata);
      results.push({ ...asset, ...metadata });
    } catch (error) {
      const metadata = {
        imageUrl: '',
        category: '',
        animated: false,
        triangles: '',
        glbUrl: '',
      };
      cache.set(asset.sourceUrl, metadata);
      results.push({ ...asset, ...metadata, fetchError: String(error) });
    }
  }

  return results.sort((left, right) => {
    const categoryCompare = (left.category ?? '').localeCompare(right.category ?? '');
    if (categoryCompare !== 0) {
      return categoryCompare;
    }
    return left.title.localeCompare(right.title);
  });
}

function parsePolyPizzaPage(html, asset) {
  const stateChunk =
    html.match(/window\.__SERVER_APP_STATE__ =\s+(\{.*?\})<\/script>/s)?.[1] ?? '{}';
  const state = JSON.parse(stateChunk);
  const model = state.initialData?.model ?? {};
  const imageUrl =
    html.match(/property="og:image" content="([^"]+)"/i)?.[1] ?? '';
  const playerUrl =
    html.match(/twitter:player" content="([^"]+)"/i)?.[1] ?? '';
  const glbUrl =
    playerUrl.match(/src=([^&]+\.glb)/)?.[1]?.replace(/&amp;/g, '&') ?? '';

  return {
    title: model.Title || asset.title,
    author: model.Creator?.Username || asset.author,
    license: normalizeLicense(model.Licence || asset.license),
    category: model.Category || '',
    animated: Boolean(model.Animated),
    triangles: model.Tris || '',
    imageUrl,
    glbUrl,
  };
}

function normalizeLicense(value) {
  if (value === 'CC0 1.0') {
    return 'Public Domain / CC0';
  }
  if (value === 'CC-BY 3.0') {
    return 'Creative Commons Attribution';
  }
  return value;
}

function renderHtml(assets) {
  const generatedAt = new Date().toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const summary = {
    total: assets.length,
    animated: assets.filter((asset) => asset.animated).length,
    creators: new Set(assets.map((asset) => asset.author)).size,
    categories: new Set(assets.map((asset) => asset.category).filter(Boolean)).size,
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bloombound Imported Asset Catalogue</title>
  <style>
    :root {
      color-scheme: light;
      --paper: #f8f3ea;
      --ink: #2e302c;
      --muted: #6a6f67;
      --card: #fffdfa;
      --line: #d9d0c3;
      --accent: #7aa16a;
      --accent-2: #d6a45f;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Inter", "Segoe UI", sans-serif;
      color: var(--ink);
      background: linear-gradient(180deg, #f7f0e4 0%, #eef5e6 100%);
    }
    .page {
      max-width: 1280px;
      margin: 0 auto;
      padding: 32px;
    }
    .toolbar {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      align-items: end;
      margin-bottom: 28px;
    }
    .title h1 {
      margin: 0 0 8px;
      font-size: 2.4rem;
      line-height: 1.04;
    }
    .title p {
      margin: 0;
      color: var(--muted);
      max-width: 64ch;
      line-height: 1.5;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 16px;
    }
    .pill {
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.78);
      border-radius: 999px;
      padding: 8px 12px;
      font-size: 0.92rem;
    }
    .print-button {
      border: 0;
      border-radius: 999px;
      padding: 12px 18px;
      background: linear-gradient(135deg, var(--accent), #94b982);
      color: white;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(65, 97, 52, 0.18);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 22px;
      overflow: hidden;
      box-shadow: 0 18px 40px rgba(65, 55, 39, 0.08);
      break-inside: avoid;
    }
    .preview {
      aspect-ratio: 4 / 3;
      background: linear-gradient(135deg, #dfe8ef, #eff5ee);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .preview img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .preview-fallback {
      padding: 16px;
      text-align: center;
      color: var(--muted);
      font-size: 0.95rem;
    }
    .content {
      padding: 18px;
    }
    .content h2 {
      margin: 0;
      font-size: 1.25rem;
      line-height: 1.15;
    }
    .subtitle {
      margin: 6px 0 14px;
      color: var(--muted);
      font-size: 0.95rem;
    }
    dl {
      display: grid;
      grid-template-columns: 90px 1fr;
      gap: 6px 10px;
      margin: 0;
      font-size: 0.94rem;
    }
    dt {
      color: var(--muted);
      font-weight: 600;
    }
    dd {
      margin: 0;
    }
    .usage-list {
      margin: 0;
      padding-left: 18px;
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 14px;
    }
    .links a {
      color: var(--accent-2);
      text-decoration: none;
      font-weight: 700;
    }
    .links a:hover {
      text-decoration: underline;
    }
    .error {
      margin-top: 12px;
      color: #8a3c3c;
      font-size: 0.86rem;
    }
    @media print {
      body {
        background: white;
      }
      .page {
        max-width: none;
        padding: 8mm;
      }
      .print-button {
        display: none;
      }
      .card {
        box-shadow: none;
      }
      a {
        color: inherit;
        text-decoration: none;
      }
    }
  </style>
</head>
<body>
  <main class="page">
    <section class="toolbar">
      <div class="title">
        <h1>Bloombound Imported Asset Catalogue</h1>
        <p>Printable reference of the current third-party asset set in the repo. Built from <code>docs/credits.md</code> and enriched from the live Poly Pizza source pages so each card has the website preview, source link, and key metadata.</p>
        <div class="meta">
          <span class="pill">${summary.total} unique source assets</span>
          <span class="pill">${summary.creators} creators</span>
          <span class="pill">${summary.categories} categories</span>
          <span class="pill">${summary.animated} animated assets</span>
          <span class="pill">Generated ${generatedAt}</span>
        </div>
      </div>
      <button class="print-button" onclick="window.print()">Print Catalogue</button>
    </section>
    <section class="grid">
      ${assets.map(renderCard).join('\n')}
    </section>
  </main>
</body>
</html>`;
}

function renderCard(asset) {
  const preview = asset.imageUrl
    ? `<img src="${escapeHtml(asset.imageUrl)}" alt="${escapeHtml(asset.title)} preview" loading="lazy" />`
    : `<div class="preview-fallback">No website preview available.</div>`;

  return `<article class="card">
    <div class="preview">${preview}</div>
    <div class="content">
      <h2>${escapeHtml(asset.title)}</h2>
      <p class="subtitle">${escapeHtml(asset.author)}${asset.category ? ` · ${escapeHtml(asset.category)}` : ''}</p>
      <dl>
        <dt>License</dt><dd>${escapeHtml(asset.license)}</dd>
        <dt>Animated</dt><dd>${asset.animated ? 'Yes' : 'No'}</dd>
        <dt>Triangles</dt><dd>${asset.triangles || 'Unknown'}</dd>
        <dt>Usages</dt>
        <dd>
          <ul class="usage-list">
            ${asset.projectUsages.map((usage) => `<li>${escapeHtml(usage)}</li>`).join('')}
          </ul>
        </dd>
      </dl>
      <div class="links">
        <a href="${escapeHtml(asset.sourceUrl)}" target="_blank" rel="noreferrer">Source page</a>
        ${asset.glbUrl ? `<a href="${escapeHtml(asset.glbUrl)}" target="_blank" rel="noreferrer">Direct GLB</a>` : ''}
      </div>
      ${asset.fetchError ? `<p class="error">Metadata fetch failed: ${escapeHtml(asset.fetchError)}</p>` : ''}
    </div>
  </article>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
