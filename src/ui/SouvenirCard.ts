export interface SouvenirCardData {
  playerName: string;
  accentColor: string;
  achievement: string;
  phrase: string;
  worldsRestored: number;
  totalWorlds: number;
  actionsCompleted: number;
  totalActions: number;
  charmsCollected: number;
  totalCharms: number;
  guidesHeard: number;
  totalGuides: number;
  creatureCare: number;
  totalCreatureCare: number;
  completedAt: Date;
}

interface CardTemplate {
  name: string;
  background: [string, string, string];
  glow: string;
  seal: string;
  phrase: string;
}

const CARD_WIDTH = 1400;
const CARD_HEIGHT = 900;
const templates: CardTemplate[] = [
  {
    name: 'Moonlit Grove',
    background: ['#071520', '#143a36', '#f2c46d'],
    glow: '#8de3d0',
    seal: '#fff1bf',
    phrase: 'The grove remembers every careful step.',
  },
  {
    name: 'Festival Dawn',
    background: ['#17101c', '#4f6f63', '#ffd98e'],
    glow: '#ffb8c8',
    seal: '#c7ffe5',
    phrase: 'A small kindness became a valley-wide bloom.',
  },
  {
    name: 'Cloudmill Aurora',
    background: ['#091326', '#315f78', '#d8ecff'],
    glow: '#b0d6ff',
    seal: '#fff4d6',
    phrase: 'The sky routes are singing again.',
  },
  {
    name: 'Mosslight Lantern',
    background: ['#061713', '#246a4f', '#8ff0b2'],
    glow: '#8ff0b2',
    seal: '#f8df9b',
    phrase: 'Light returned where roots were listening.',
  },
];

export function downloadSouvenirCard(data: SouvenirCardData): boolean {
  const canvas = createSouvenirCard(data);
  const filename = `bloombound-${slugify(data.playerName)}-souvenir.png`;

  try {
    // Keep export synchronous with the user's click while avoiding large
    // data-URL downloads, which are unreliable in some browsers.
    const blob = dataUrlToBlob(canvas.toDataURL('image/png'));
    const url = URL.createObjectURL(blob);
    downloadUrl(url, filename);
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return true;
  } catch (error) {
    console.warn('Souvenir export failed.', error);
    return false;
  }
}

export function createSouvenirCard(data: SouvenirCardData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return canvas;
  }

  const template = templates[hashString(data.playerName + data.completedAt.toDateString()) % templates.length];
  const accent = normalizeCanvasColor(data.accentColor, template.glow);
  drawBackground(ctx, template, accent);
  drawPortalFrame(ctx, template, accent);
  drawTitleBlock(ctx, data, template);
  drawProgressSeals(ctx, data, accent);
  drawFooter(ctx, data, template);

  return canvas;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  template: CardTemplate,
  accent: string,
): void {
  const gradient = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  gradient.addColorStop(0, template.background[0]);
  gradient.addColorStop(0.58, template.background[1]);
  gradient.addColorStop(1, template.background[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  for (let index = 0; index < 36; index += 1) {
    const x = (hashNumber(index, 17) % CARD_WIDTH) + Math.sin(index) * 24;
    const y = (hashNumber(index, 31) % CARD_HEIGHT) + Math.cos(index * 1.7) * 24;
    const radius = 24 + (hashNumber(index, 47) % 72);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, withAlpha(index % 3 === 0 ? accent : template.seal, 0.22));
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = withAlpha('#fff4d8', 0.42);
  ctx.lineWidth = 5;
  roundRect(ctx, 42, 42, CARD_WIDTH - 84, CARD_HEIGHT - 84, 46);
  ctx.stroke();

  ctx.strokeStyle = withAlpha(accent, 0.34);
  ctx.lineWidth = 2;
  roundRect(ctx, 68, 68, CARD_WIDTH - 136, CARD_HEIGHT - 136, 34);
  ctx.stroke();
}

function drawPortalFrame(
  ctx: CanvasRenderingContext2D,
  template: CardTemplate,
  accent: string,
): void {
  const centerX = CARD_WIDTH * 0.5;
  const centerY = 408;
  const archWidth = 520;
  const archHeight = 520;

  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 46;
  ctx.lineWidth = 24;
  ctx.strokeStyle = withAlpha(template.seal, 0.88);
  ctx.beginPath();
  ctx.moveTo(centerX - archWidth * 0.5, centerY + archHeight * 0.34);
  ctx.bezierCurveTo(
    centerX - archWidth * 0.5,
    centerY - archHeight * 0.34,
    centerX - archWidth * 0.24,
    centerY - archHeight * 0.5,
    centerX,
    centerY - archHeight * 0.5,
  );
  ctx.bezierCurveTo(
    centerX + archWidth * 0.24,
    centerY - archHeight * 0.5,
    centerX + archWidth * 0.5,
    centerY - archHeight * 0.34,
    centerX + archWidth * 0.5,
    centerY + archHeight * 0.34,
  );
  ctx.stroke();

  ctx.lineWidth = 10;
  ctx.strokeStyle = withAlpha(accent, 0.82);
  ctx.stroke();
  ctx.restore();

  for (let index = 0; index < 14; index += 1) {
    const angle = -Math.PI * 0.98 + (index / 13) * Math.PI * 1.96;
    const x = centerX + Math.cos(angle) * 286;
    const y = centerY + Math.sin(angle) * 238 + 96;
    ctx.fillStyle = index % 2 === 0 ? accent : template.seal;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(x, y, 9 + (index % 3) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTitleBlock(
  ctx: CanvasRenderingContext2D,
  data: SouvenirCardData,
  template: CardTemplate,
): void {
  drawCenteredText(ctx, 'BLOOMBOUND SOUVENIR', 126, 28, '#ffe8ad', '700', 'Nunito Sans');
  drawCenteredText(ctx, data.achievement, 196, 76, '#fff8e6', '800', 'Cormorant Garamond');
  drawCenteredText(ctx, `Awarded to ${data.playerName}`, 272, 42, '#dff8ef', '800', 'Nunito Sans');

  ctx.fillStyle = withAlpha('#071520', 0.44);
  roundRect(ctx, 284, 318, CARD_WIDTH - 568, 114, 28);
  ctx.fill();
  drawWrappedCenteredText(ctx, data.phrase || template.phrase, 336, 372, CARD_WIDTH - 640, 30, '#fff2cf');
}

function drawProgressSeals(
  ctx: CanvasRenderingContext2D,
  data: SouvenirCardData,
  accent: string,
): void {
  const stats = [
    ['Worlds', `${data.worldsRestored}/${data.totalWorlds}`],
    ['Actions', `${data.actionsCompleted}/${data.totalActions}`],
    ['Charms', `${data.charmsCollected}/${data.totalCharms}`],
    ['Guides', `${data.guidesHeard}/${data.totalGuides}`],
    ['Creatures', `${data.creatureCare}/${data.totalCreatureCare}`],
  ];
  const startX = 210;
  const gap = 245;
  const y = 638;

  stats.forEach(([label, value], index) => {
    const x = startX + index * gap;
    const radius = 66;
    const sealGradient = ctx.createRadialGradient(x - 18, y - 20, 10, x, y, radius);
    sealGradient.addColorStop(0, '#fff8e7');
    sealGradient.addColorStop(0.48, index % 2 === 0 ? accent : '#f6c56d');
    sealGradient.addColorStop(1, withAlpha('#071520', 0.1));

    ctx.fillStyle = sealGradient;
    ctx.shadowColor = index % 2 === 0 ? accent : '#f6c56d';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    drawCenteredText(ctx, value, y - 6, 34, '#06131a', '900', 'Nunito Sans', x);
    drawCenteredText(ctx, label.toUpperCase(), y + 34, 15, '#102a2d', '900', 'Nunito Sans', x, 0.12);
  });
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  data: SouvenirCardData,
  template: CardTemplate,
): void {
  const date = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(data.completedAt);
  drawCenteredText(ctx, `${template.name} • Completed ${date}`, 802, 28, '#f7e3b0', '700', 'Nunito Sans');
}

function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  size: number,
  color: string,
  weight: string,
  family: string,
  x = CARD_WIDTH / 2,
  letterSpacing = 0,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "${family}", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (letterSpacing > 0) {
    drawLetterSpacedText(ctx, text, x, y, letterSpacing * size);
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

function drawWrappedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  color: string,
): void {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  ctx.font = '700 26px "Nunito Sans", sans-serif';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => {
    ctx.fillText(line, x + maxWidth / 2, y + (index - (lines.length - 1) / 2) * lineHeight);
  });
}

function drawLetterSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
): void {
  const chars = [...text];
  const totalWidth =
    chars.reduce((sum, char) => sum + ctx.measureText(char).width, 0) +
    spacing * Math.max(chars.length - 1, 0);
  let cursor = x - totalWidth / 2;
  for (const char of chars) {
    const width = ctx.measureText(char).width;
    ctx.fillText(char, cursor + width / 2, y);
    cursor += width + spacing;
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function withAlpha(color: string, alpha: number): string {
  const normalized = normalizeCanvasColor(color, '#ffffff').slice(1);
  const value = Number.parseInt(normalized, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function normalizeCanvasColor(value: string, fallback: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function downloadUrl(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, payload] = dataUrl.split(',');
  if (!header || !payload) {
    throw new Error('Invalid souvenir data URL');
  }

  const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
  if (!mimeMatch) {
    throw new Error('Unsupported souvenir data URL format');
  }

  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mimeMatch[1] });
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'gardener';
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function hashNumber(value: number, salt: number): number {
  return (
    Math.imul(value + 31, 2654435761) ^
    Math.imul(salt + 17, 1597334677)
  ) >>> 0;
}
