import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const templates = [
  {
    name: 'moonlit-grove',
    background: ['#071520', '#143a36', '#f2c46d'],
    accent: '#8de3d0',
    seal: '#fff1bf',
  },
  {
    name: 'festival-dawn',
    background: ['#17101c', '#4f6f63', '#ffd98e'],
    accent: '#ffb8c8',
    seal: '#c7ffe5',
  },
  {
    name: 'cloudmill-aurora',
    background: ['#091326', '#315f78', '#d8ecff'],
    accent: '#b0d6ff',
    seal: '#fff4d6',
  },
];

const args = parseArgs(process.argv.slice(2));
const playerName = args.name ?? 'Gardener';
const achievement = args.achievement ?? 'Valley Restorer';
const phrase =
  args.phrase ?? 'You carried kindness through every portal and left the grove in bloom.';
const outputDir = args.outDir ?? 'public/souvenirs/generated';
const template = templates[hashString(`${playerName}:${achievement}`) % templates.length];
const filename =
  args.out ?? `bloombound-${slugify(playerName)}-${template.name}.svg`;

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, filename), renderSvg({
  playerName,
  achievement,
  phrase,
  template,
}));

console.log(`Souvenir card written to ${path.join(outputDir, filename)}`);

function renderSvg({ playerName, achievement, phrase, template }) {
  const [top, mid, bottom] = template.background;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${top}"/>
      <stop offset=".58" stop-color="${mid}"/>
      <stop offset="1" stop-color="${bottom}"/>
    </linearGradient>
    <radialGradient id="seal" cx=".35" cy=".28">
      <stop offset="0" stop-color="#fff8e7"/>
      <stop offset=".54" stop-color="${template.accent}"/>
      <stop offset="1" stop-color="${template.seal}"/>
    </radialGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="14" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="1400" height="900" rx="54" fill="url(#bg)"/>
  <rect x="42" y="42" width="1316" height="816" rx="46" fill="none" stroke="#fff4d8" stroke-opacity=".42" stroke-width="5"/>
  <rect x="68" y="68" width="1264" height="764" rx="34" fill="none" stroke="${template.accent}" stroke-opacity=".34" stroke-width="2"/>
  ${Array.from({ length: 26 }, (_, index) => {
    const x = 90 + (hashNumber(index, 17) % 1220);
    const y = 100 + (hashNumber(index, 31) % 700);
    const r = 18 + (hashNumber(index, 47) % 54);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${index % 3 === 0 ? template.accent : template.seal}" opacity=".11"/>`;
  }).join('\n  ')}
  <path d="M440 546 C440 230 548 148 700 148 C852 148 960 230 960 546" fill="none" stroke="${template.seal}" stroke-width="24" stroke-linecap="round" filter="url(#glow)"/>
  <path d="M440 546 C440 230 548 148 700 148 C852 148 960 230 960 546" fill="none" stroke="${template.accent}" stroke-width="10" stroke-linecap="round"/>
  <text x="700" y="126" text-anchor="middle" fill="#ffe8ad" font-family="Nunito Sans, sans-serif" font-size="28" font-weight="800" letter-spacing="4">BLOOMBOUND SOUVENIR</text>
  <text x="700" y="198" text-anchor="middle" fill="#fff8e6" font-family="Cormorant Garamond, serif" font-size="76" font-weight="800">${escapeXml(achievement)}</text>
  <text x="700" y="272" text-anchor="middle" fill="#dff8ef" font-family="Nunito Sans, sans-serif" font-size="42" font-weight="800">Awarded to ${escapeXml(playerName)}</text>
  <rect x="284" y="318" width="832" height="114" rx="28" fill="#071520" opacity=".44"/>
  <text x="700" y="376" text-anchor="middle" fill="#fff2cf" font-family="Nunito Sans, sans-serif" font-size="28" font-weight="700">${escapeXml(phrase)}</text>
  ${['Worlds 4/4', 'Actions 12/12', 'Charms 13/13', 'Guides 8/8', 'Creatures 4/4'].map((label, index) => {
    const x = 210 + index * 245;
    const [title, value] = label.split(' ');
    return `<g>
    <circle cx="${x}" cy="638" r="66" fill="url(#seal)" filter="url(#glow)"/>
    <text x="${x}" y="632" text-anchor="middle" fill="#06131a" font-family="Nunito Sans, sans-serif" font-size="34" font-weight="900">${value}</text>
    <text x="${x}" y="674" text-anchor="middle" fill="#102a2d" font-family="Nunito Sans, sans-serif" font-size="15" font-weight="900" letter-spacing="2">${title.toUpperCase()}</text>
  </g>`;
  }).join('\n  ')}
  <text x="700" y="804" text-anchor="middle" fill="#f7e3b0" font-family="Nunito Sans, sans-serif" font-size="28" font-weight="700">${template.name} • Generated ${new Date().toLocaleDateString()}</text>
</svg>
`;
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    parsed[key] = argv[index + 1] && !argv[index + 1].startsWith('--')
      ? argv[(index += 1)]
      : 'true';
  }
  return parsed;
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'gardener';
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function hashNumber(value, salt) {
  return Math.abs(Math.imul(value + 31, 2654435761) ^ Math.imul(salt + 17, 1597334677));
}
