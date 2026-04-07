import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const catalogPath = path.join(root, 'src/assets/ImportedAssetCatalog.ts');
const modelDir = path.join(root, 'public/models');
const reportPath = path.join(root, 'docs/imported-asset-audit.md');
const metricsPath = path.join(root, 'src/assets/ImportedAssetMetrics.ts');

const catalogSource = fs.readFileSync(catalogPath, 'utf8');
const entryBlocks = extractEntryBlocks(catalogSource);
const entries = entryBlocks.map(parseCatalogEntry);
const inspectCache = new Map();

const assetMetrics = entries.map((entry) => {
  const relativeModelPath = path.join('public', entry.url.replace(/^\//, ''));
  const absoluteModelPath = path.join(root, relativeModelPath);
  const actualSizeKb = Number((fs.statSync(absoluteModelPath).size / 1024).toFixed(1));
  const inspect = inspectModel(absoluteModelPath);
  const metric = buildMetric(entry, relativeModelPath, actualSizeKb, inspect);
  inspectCache.set(relativeModelPath, inspect);
  return metric;
});

writeMetricsModule(assetMetrics);
writeMarkdownReport(assetMetrics);

console.log(
  `Imported asset audit written: ${assetMetrics.length} assets, ${inspectCache.size} unique model files.`,
);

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

function parseCatalogEntry(block) {
  const head =
    /^entry\(\s*'([^']+)'\s*,\s*'(review|approved|live|rejected|needs_edit)'\s*,\s*'(character|animal|rock|tree|structure|path|flora|landmark)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\d+(?:\.\d+)?)\s*,\s*'([^']+)'\s*,/s.exec(
      block,
    );
  if (!head) {
    throw new Error('Failed to parse catalog entry block.');
  }

  const kindMatches = Array.from(block.matchAll(/kind:\s*'([^']+)'/g), (match) => match[1]);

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
    url: /url:\s*'([^']+)'/.exec(block)?.[1] ?? '',
    stripTextures: /stripTextures:\s*(true|false)/.exec(block)?.[1] === 'true',
    allowGlow:
      /allowGlow:\s*(true|false)/.exec(block)?.[1] === undefined
        ? true
        : /allowGlow:\s*(true|false)/.exec(block)?.[1] === 'true',
    motionMode: /motionMode:\s*'([^']+)'/.exec(block)?.[1] ?? 'none',
    targetHeight: Number(/targetHeight:\s*(\d+(?:\.\d+)?)/.exec(block)?.[1] ?? 0),
  };
}

function inspectModel(absolutePath) {
  const relativeKey = path.relative(root, absolutePath);
  if (inspectCache.has(relativeKey)) {
    return inspectCache.get(relativeKey);
  }

  const npxCommand = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const output = execFileSync(
    npxCommand,
    ['-y', '@gltf-transform/cli', 'inspect', absolutePath, '--format', 'csv'],
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    },
  );

  const sections = splitInspectSections(output);
  const overview = parseCsvSection(sections.OVERVIEW);
  const meshes = parseCsvSection(sections.MESHES);
  const materials = parseCsvSection(sections.MATERIALS);
  const textures = parseCsvSection(sections.TEXTURES);
  const animations = parseCsvSection(sections.ANIMATIONS);

  const inspect = {
    generator: findOverviewValue(overview, 'generator') ?? 'unknown',
    materialCount: materials.rows.length,
    textureCount: textures.isEmpty ? 0 : textures.rows.length,
    animationCount: animations.isEmpty ? 0 : animations.rows.length,
    doubleSidedCount: materials.rows.filter((row) => truthyCsvValue(row.doubleSided)).length,
    meshGpuKb: Number(
      (
        meshes.rows.reduce((sum, row) => sum + Number(row.size ?? 0), 0) / 1024
      ).toFixed(1),
    ),
  };

  inspectCache.set(relativeKey, inspect);
  return inspect;
}

function splitInspectSections(output) {
  const sections = {
    OVERVIEW: [],
    SCENES: [],
    MESHES: [],
    MATERIALS: [],
    TEXTURES: [],
    ANIMATIONS: [],
  };
  const allowed = new Set(Object.keys(sections));
  let current = null;

  for (const rawLine of stripAnsi(output).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    if (allowed.has(line)) {
      current = line;
      continue;
    }
    if (!current || /^─+$/.test(line)) {
      continue;
    }
    sections[current].push(line);
  }

  return sections;
}

function parseCsvSection(lines) {
  if (lines.length === 0) {
    return { headers: [], rows: [], isEmpty: true };
  }
  if (lines[0].startsWith('No ')) {
    return { headers: [], rows: [], isEmpty: true };
  }

  const [headerLine, ...rowLines] = lines;
  const headers = splitCsvLine(headerLine);
  const rows = rowLines
    .filter((line) => /^\d+,/.test(line) || /^[A-Za-z]/.test(line))
    .map((line) => {
      const values = splitCsvLine(line);
      return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
    });

  return { headers, rows, isEmpty: false };
}

function splitCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  values.push(current);
  return values;
}

function findOverviewValue(section, key) {
  const row = section.rows.find((entry) => entry.key === key);
  return row?.value ?? null;
}

function truthyCsvValue(value) {
  return value !== undefined && value !== null && value !== '';
}

function stripAnsi(input) {
  return input.replace(/\u001b\[[0-9;]*m/g, '');
}

function buildMetric(entry, relativeModelPath, actualSizeKb, inspect) {
  const sizeClass = classifySize(actualSizeKb);
  const optimizationPriority = classifyPriority(entry, actualSizeKb, inspect);
  const colorReview = buildColorReview(entry, inspect);
  const shadowReview = buildShadowReview(entry);
  const runtimeReview = buildRuntimeReview(entry);
  const recommendation = buildRecommendation(
    entry,
    actualSizeKb,
    inspect,
    optimizationPriority,
  );

  return {
    id: entry.id,
    file: relativeModelPath,
    family: entry.family,
    source: entry.source,
    license: entry.license,
    status: entry.status,
    liveAllowed: entry.liveAllowed,
    declaredSizeKb: entry.declaredSizeKb,
    actualSizeKb,
    sizeClass,
    optimizationPriority,
    themeProfile: entry.themeProfile,
    colliderKind: entry.colliderKind,
    animationKind: entry.animationKind,
    stripTextures: entry.stripTextures,
    allowGlow: entry.allowGlow,
    motionMode: entry.motionMode,
    targetHeight: entry.targetHeight,
    generator: inspect.generator,
    materialCount: inspect.materialCount,
    textureCount: inspect.textureCount,
    animationCount: inspect.animationCount,
    doubleSidedCount: inspect.doubleSidedCount,
    meshGpuKb: inspect.meshGpuKb,
    colorReview,
    shadowReview,
    runtimeReview,
    recommendation,
  };
}

function classifySize(sizeKb) {
  if (sizeKb <= 32) {
    return 'tiny';
  }
  if (sizeKb <= 96) {
    return 'small';
  }
  if (sizeKb <= 256) {
    return 'medium';
  }
  if (sizeKb <= 512) {
    return 'large';
  }
  if (sizeKb <= 1024) {
    return 'heavy';
  }
  return 'very-heavy';
}

function classifyPriority(entry, actualSizeKb, inspect) {
  const repeatedFamily = ['path', 'flora', 'rock', 'tree'].includes(entry.family);
  if (
    actualSizeKb > 1536 ||
    (repeatedFamily && actualSizeKb > 384) ||
    (entry.liveAllowed && actualSizeKb > 1024) ||
    actualSizeKb > entry.declaredSizeKb * 3
  ) {
    return 'high';
  }
  if (
    actualSizeKb > 512 ||
    inspect.textureCount > 0 ||
    inspect.doubleSidedCount > 0 ||
    actualSizeKb > entry.declaredSizeKb * 1.5
  ) {
    return 'medium';
  }
  return 'low';
}

function buildColorReview(entry, inspect) {
  if (entry.stripTextures) {
    return 'Theme-bound solid palette with imported textures stripped for stable grading.';
  }
  if (inspect.textureCount > 0) {
    return 'Theme override sits on top of source textures; keep an eye on dim-light consistency.';
  }
  if (entry.themeProfile) {
    return 'Theme-bound material colors without texture baggage.';
  }
  return 'Source material colors retained; review manually before live promotion.';
}

function buildShadowReview(entry) {
  const highShadowFamily = ['character', 'animal', 'tree', 'structure', 'landmark'].includes(
    entry.family,
  );
  if (highShadowFamily) {
    return 'Casts ground shadows when large enough; self-shadow receiving stays disabled to avoid dim-light artifacts.';
  }
  return 'Minimal ground-shadow casting only; self-shadow receiving stays disabled.';
}

function buildRuntimeReview(entry) {
  const dynamic =
    entry.animationKind !== 'none' || entry.motionMode === 'hover' || entry.motionMode === 'glide';
  if (dynamic) {
    return 'Dynamic import: skinned or animated clone, culling disabled when motion needs it, per-frame updates kept on.';
  }
  return 'Static import: standard clone, frustum culling kept on, no default bob, and no per-frame motion updates.';
}

function buildRecommendation(entry, actualSizeKb, inspect, optimizationPriority) {
  const notes = [];
  if (actualSizeKb > entry.declaredSizeKb * 1.5) {
    notes.push('catalog payload target is lower than the shipped file size');
  }
  if (inspect.textureCount > 0 && !entry.stripTextures && entry.family !== 'character') {
    notes.push('consider stripping textures if lighting drift returns');
  }
  if (['path', 'flora', 'rock', 'tree'].includes(entry.family) && actualSizeKb > 384) {
    notes.push('too heavy for dense repetition');
  }
  if (inspect.doubleSidedCount > 0) {
    notes.push('keep face-culling restrictions tight in dim lighting');
  }

  if (notes.length === 0) {
    if (optimizationPriority === 'low') {
      return 'Keep current runtime treatment.';
    }
    return 'Monitor in review scenes, but no immediate change required.';
  }

  return notes.join('; ') + '.';
}

function writeMetricsModule(metrics) {
  const source = `export interface ImportedAssetMetric {
  id: string;
  file: string;
  family: string;
  source: string;
  license: string;
  status: string;
  liveAllowed: boolean;
  declaredSizeKb: number;
  actualSizeKb: number;
  sizeClass: 'tiny' | 'small' | 'medium' | 'large' | 'heavy' | 'very-heavy';
  optimizationPriority: 'low' | 'medium' | 'high';
  themeProfile: string;
  colliderKind: string;
  animationKind: string;
  stripTextures: boolean;
  allowGlow: boolean;
  motionMode: string;
  targetHeight: number;
  generator: string;
  materialCount: number;
  textureCount: number;
  animationCount: number;
  doubleSidedCount: number;
  meshGpuKb: number;
  colorReview: string;
  shadowReview: string;
  runtimeReview: string;
  recommendation: string;
}

export const IMPORTED_ASSET_METRICS: Record<string, ImportedAssetMetric> = ${JSON.stringify(
    Object.fromEntries(metrics.map((metric) => [metric.id, metric])),
    null,
    2,
  )} as const;

export function getImportedAssetMetric(id: string): ImportedAssetMetric | null {
  return IMPORTED_ASSET_METRICS[id] ?? null;
}
`;

  fs.writeFileSync(metricsPath, source);
}

function writeMarkdownReport(metrics) {
  const generatedOn = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const familyOrder = ['character', 'animal', 'structure', 'landmark', 'tree', 'flora', 'rock', 'path'];
  const summary = [
    `# Imported Asset Audit`,
    ``,
    `Generated on ${generatedOn} from \`src/assets/ImportedAssetCatalog.ts\` and the shipped \`public/models/*.glb\` files.`,
    ``,
    `## Summary`,
    ``,
    `- Catalog entries reviewed: ${metrics.length}`,
    `- Unique model files inspected: ${inspectCache.size}`,
    `- High-priority payloads: ${metrics.filter((metric) => metric.optimizationPriority === 'high').length}`,
    `- Medium-priority payloads: ${metrics.filter((metric) => metric.optimizationPriority === 'medium').length}`,
    `- Static runtime wins now applied: static imports keep frustum culling on, skip default bobbing, and skip per-frame transform work.`,
    `- Shared shadow policy: imported assets cast only ground shadows when large enough and do not receive self-shadows.`,
    ``,
    `## Largest shipped files`,
    ``,
    `| Asset | File | Family | Live | Shipped KB | Declared KB | Recommendation |`,
    `| --- | --- | --- | --- | ---: | ---: | --- |`,
    ...metrics
      .slice()
      .sort((left, right) => right.actualSizeKb - left.actualSizeKb)
      .slice(0, 12)
      .map(
        (metric) =>
          `| \`${metric.id}\` | \`${path.basename(metric.file)}\` | ${metric.family} | ${
            metric.liveAllowed ? 'yes' : 'no'
          } | ${metric.actualSizeKb.toFixed(1)} | ${metric.declaredSizeKb.toFixed(0)} | ${metric.recommendation} |`,
      ),
    ``,
  ];

  const familySections = familyOrder.flatMap((family) => {
    const familyMetrics = metrics
      .filter((metric) => metric.family === family)
      .sort((left, right) => left.id.localeCompare(right.id));
    if (familyMetrics.length === 0) {
      return [];
    }

    return [
      `## ${family[0].toUpperCase()}${family.slice(1)} Assets`,
      ``,
      `| Asset | File | Status | Live | Shipped KB | Declared KB | Materials | Textures | Anims | Theme | Colors | Shadows | Runtime | Priority |`,
      `| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | --- | --- |`,
      ...familyMetrics.map(
        (metric) =>
          `| \`${metric.id}\` | \`${path.basename(metric.file)}\` | ${metric.status} | ${
            metric.liveAllowed ? 'yes' : 'no'
          } | ${metric.actualSizeKb.toFixed(1)} | ${metric.declaredSizeKb.toFixed(0)} | ${
            metric.materialCount
          } | ${metric.textureCount} | ${metric.animationCount} | ${metric.themeProfile} | ${
            metric.colorReview
          } | ${metric.shadowReview} | ${metric.runtimeReview} | ${metric.optimizationPriority} |`,
      ),
      ``,
    ];
  });

  fs.writeFileSync(reportPath, [...summary, ...familySections].join('\n'));
}
