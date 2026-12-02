import fs from 'node:fs';
import path from 'node:path';
import { readModelCredits } from './lib/model-credits.mjs';

const root = process.cwd();
const outputPath = path.join(root, 'asset-catalogue.html');
const cache = JSON.parse(fs.readFileSync(path.join(root, 'docs/.asset-catalogue-cache.json'), 'utf8'));
const assets = readModelCredits(root).map(credit => {
  const metadata = cache[credit.sourceUrl] ?? {};
  if (metadata.localFile && !fs.existsSync(path.join(root, 'public/models', metadata.localFile))) {
    throw new Error(`Missing local model for ${credit.title}: ${metadata.localFile}`);
  }
  return {
    ...credit,
    id: credit.sourceUrl.split('/').at(-1),
    localFile: metadata.localFile,
    category: metadata.category === 'Buildings (Architecture)' ? 'Buildings' : metadata.category || 'Unclassified',
    animated: metadata.animated,
    triangles: metadata.triangles,
  };
});

if (process.argv.includes('--render-previews')) {
  const { renderModelPreviews } = await import('./lib/render-model-previews.mjs');
  await renderModelPreviews(root, assets.filter(asset => asset.localFile));
}
const layout = JSON.parse(fs.readFileSync(path.join(root, 'scripts/lib/model-preview-layout.json'), 'utf8'));
const categories = [...new Set(assets.map(model => model.category))].sort();
const artistCount = new Set(assets.map(model => model.author)).size;
const animatedCount = assets.filter(model => model.animated).length;
const number = new Intl.NumberFormat('en');

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function renderCard(model) {
  const index = layout.models.indexOf(model.id);
  let plate = '';
  if (index >= 0) {
    const x = index % layout.columns * 100 / Math.max(layout.columns - 1, 1);
    const y = Math.floor(index / layout.columns) * 100 / Math.max(layout.rows - 1, 1);
    plate = `<div class="plate"><span style="background-position: ${x}% ${y}%"></span></div>`;
  }
  const technical = [];
  if (model.triangles) technical.push(`${number.format(model.triangles)} source triangles`);
  if (model.animated !== undefined) technical.push(model.animated ? 'Animated' : 'Static');
  const usage = model.projectUsages.map(role => escapeHtml(role.replace(/^Review Garden/, 'Reference Garden'))).join(' · ');
  return `        <article class="model-card" id="model-${model.id}" data-category="${escapeHtml(model.category)}">
          ${plate}
          <div class="model-details">
            <p class="model-category">${escapeHtml(model.category)}</p>
            <h3>${escapeHtml(model.title)}</h3>
            <p class="model-author">by ${escapeHtml(model.author)}</p>
            <p class="model-license">${escapeHtml(model.license)}</p>
            <p class="model-spec">${technical.join(' · ')}</p>
            <p class="model-usage">${usage}</p>
            <div class="model-links"><a href="${escapeHtml(model.sourceUrl)}">Source on Poly Pizza</a>${model.localFile ? `<a href="/models/${encodeURIComponent(model.localFile)}" download>Save GLB</a>` : ''}</div>
          </div>
        </article>`;
}

// Open with a specimen from each part of the garden before the rest of the archive.
const opening = ['5EGWBMpuXq', '2lRubrT6Na', 'Bc97C66HKi', 'WUbU1Nct2W'];
const displayOrder = [...opening.map(id => assets.find(model => model.id === id)).filter(Boolean),
  ...assets.filter(model => !opening.includes(model.id))];

const content = `
      <div class="collection-tools" data-filter-tools hidden>
        <div><label for="model-search">Find a model or artist</label><input type="search" id="model-search" autocomplete="off" /></div>
        <div><label for="model-category">Category</label><select id="model-category"><option value="">All categories</option>${categories.map(name => `<option>${escapeHtml(name)}</option>`).join('')}</select></div>
      </div>
      <p class="model-count" role="status"><span id="match-count">${assets.length} models</span> <span class="collection-summary">· ${artistCount} artists · ${categories.length} categories · ${animatedCount} animated models</span></p>
      <div class="model-grid" style="--plate-columns: ${layout.columns}; --plate-rows: ${layout.rows}">
${displayOrder.map(renderCard).join('\n')}
      </div>
      <div class="empty-collection" hidden>
        <p>No models match your search.</p>
        <button type="button" data-clear>Show all models</button>
      </div>
      `;
const original = fs.readFileSync(outputPath, 'utf8');
const markers = /(<!-- model-collection:start -->)[\s\S]*?(<!-- model-collection:end -->)/;
if (!markers.test(original)) throw new Error(`Missing model collection markers in ${outputPath}`);
fs.writeFileSync(outputPath, original.replace(markers, (_whole, start, end) => start + content + end));
console.log(`Model catalogue generated for ${assets.length} models by ${artistCount} artists.`);
