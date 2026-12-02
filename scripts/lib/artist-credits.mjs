import { readModelCredits } from './model-credits.mjs';

const licenseDeeds = new Map([
  ['Public Domain / CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  ['Creative Commons Attribution 3.0', 'https://creativecommons.org/licenses/by/3.0/'],
]);

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function artistId(name) {
  return 'artist-' + name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-');
}

function groupByField(records, field) {
  const groups = new Map();
  for (const record of records) {
    if (!groups.has(record[field])) groups.set(record[field], []);
    groups.get(record[field]).push(record);
  }
  return groups;
}

function renderWorks(author, models) {
  const byLicense = groupByField(models, 'license');
  const groups = Array.from(byLicense, ([license, works]) => {
    const links = works.map(model =>
      `<li><a href="${escapeHtml(model.sourceUrl)}">${escapeHtml(model.title)}</a></li>`).join('\n');
    const url = licenseDeeds.get(license);
    const notice = url ? `<a href="${url}">${escapeHtml(license)}</a>` : escapeHtml(license);
    return `<p class="license">${notice}</p><ul class="work-list">${links}</ul>`;
  });
  const id = artistId(author);
  return `<section class="work-group" aria-labelledby="${id}"><h3 id="${id}">${escapeHtml(author)}</h3>${groups.join('\n')}</section>`;
}

export function artistCreditsPage() {
  let root;
  return {
    name: 'bloombound-artist-credits',
    configResolved(config) {
      root = config.root;
    },
    transformIndexHtml(html) {
      if (!html.includes('<!-- artist-index -->')) return html;
      const models = readModelCredits(root)
        .sort((a, b) => a.author.localeCompare(b.author, 'en') || a.title.localeCompare(b.title, 'en'));
      const artists = groupByField(models, 'author');
      const index = Array.from(artists.keys(), author =>
        `<li><a href="#${artistId(author)}">${escapeHtml(author)}</a></li>`).join('\n');
      const works = Array.from(artists, ([author, list]) => renderWorks(author, list)).join('\n');
      return html
        .replace('<!-- artist-index -->', `<p>${artists.size} artists · ${models.length} models</p><ul>${index}</ul>`)
        .replace('<!-- artist-works -->', works);
    },
  };
}
