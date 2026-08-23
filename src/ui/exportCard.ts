import type { Message } from '../types';
import { formatAbsolute } from '../utils/time';

export type AspectRatio = '1:1' | '4:3' | '2:3' | '9:16' | '3:4' | '3:2' | '16:9';

export const ASPECT_RATIOS: AspectRatio[] = ['1:1', '4:3', '2:3', '9:16', '3:4', '3:2', '16:9'];

export interface ExportOptions {
  ratio: AspectRatio;
  truncate: boolean;
}

const FONT_FAMILY = '"PingFang SC", "Microsoft YaHei", sans-serif';

function ratioToDimensions(ratio: AspectRatio): [number, number] {
  const parts = ratio.split(':').map(Number);
  const w = parts[0];
  const h = parts[1];
  const LONG = 1600;
  if (w >= h) return [LONG, Math.round((LONG * h) / w)];
  return [Math.round((LONG * w) / h), LONG];
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function renderMessageCard(message: Message, starColor: [number, number, number], options: ExportOptions): HTMLCanvasElement {
  const dims = ratioToDimensions(options.ratio);
  const width = dims[0];
  const height = dims[1];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(canvas, ctx, message, starColor, width, height, options.truncate);
  return canvas;
}

export function exportMessageCard(message: Message, starColor: [number, number, number], options: ExportOptions): void {
  const canvas = renderMessageCard(message, starColor, options);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'star-message-' + Date.now() + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}

function draw(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  message: Message,
  starColor: [number, number, number],
  width: number,
  height: number,
  truncate: boolean,
): void {
  const u = width / 1080;
  const cx = width / 2;

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#060913');
  bg.addColorStop(0.5, '#0a0f22');
  bg.addColorStop(1, '#070a15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  drawBackgroundStars(ctx, width, height, hashString(message.id));

  const cy = height * 0.2;

  const glowR = 280 * u;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
  glow.addColorStop(0, rgba(starColor, 0.5));
  glow.addColorStop(0.4, rgba(starColor, 0.16));
  glow.addColorStop(1, rgba(starColor, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);

  drawStar(ctx, cx, cy, starColor, u);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f0c878';
  ctx.font = '600 ' + Math.round(46 * u) + 'px ' + FONT_FAMILY;
  ctx.fillText(message.author || '匿名', cx, height * 0.32);

  ctx.fillStyle = '#8a97ab';
  ctx.font = '400 ' + Math.round(27 * u) + 'px ' + FONT_FAMILY;
  ctx.fillText(formatAbsolute(message.createdAt), cx, height * 0.37);

  ctx.strokeStyle = 'rgba(240, 200, 120, 0.25)';
  ctx.lineWidth = Math.max(1, 2 * u);
  ctx.beginPath();
  ctx.moveTo(cx - 70 * u, height * 0.41);
  ctx.lineTo(cx + 70 * u, height * 0.41);
  ctx.stroke();

  const contentTop = height * 0.46;
  const contentBottom = height - 80 * u;
  const availableH = contentBottom - contentTop;
  const maxWidth = width * 0.78;
  const baseFont = 36 * u;
  const layout = layoutContent(ctx, message.content, maxWidth, baseFont, availableH, truncate);

  ctx.fillStyle = '#e6ecf5';
  ctx.font = '400 ' + Math.round(layout.fontPx) + 'px ' + FONT_FAMILY;
  let y = contentTop;
  for (const line of layout.lines) {
    ctx.fillText(line, cx, y);
    y += layout.fontPx * 1.5;
  }

  ctx.fillStyle = '#4a5870';
  ctx.font = '400 ' + Math.round(24 * u) + 'px ' + FONT_FAMILY;
  ctx.fillText('星语留言 · STAR GUESTBOOK', cx, height - 55 * u);
}

function layoutContent(
  ctx: CanvasRenderingContext2D,
  content: string,
  maxWidth: number,
  baseFont: number,
  availableH: number,
  truncate: boolean,
): { lines: string[]; fontPx: number } {
  if (truncate) {
    const lineH = baseFont * 1.5;
    const maxLines = Math.max(1, Math.floor(availableH / lineH));
    let lines = wrapText(ctx, content, maxWidth, baseFont);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = truncateWithEllipsis(ctx, lines[maxLines - 1], maxWidth, baseFont);
    }
    return { lines, fontPx: baseFont };
  }

  let fontPx = baseFont;
  let lines = wrapText(ctx, content, maxWidth, fontPx);
  const minFont = baseFont * 0.5;
  while (fontPx > minFont && lines.length * fontPx * 1.5 > availableH) {
    fontPx -= 2;
    lines = wrapText(ctx, content, maxWidth, fontPx);
  }
  return { lines, fontPx };
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: [number, number, number], u: number): void {
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90 * u);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.25, rgba(color, 0.9));
  halo.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 90 * u, cy - 90 * u, 180 * u, 180 * u);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 13 * u, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = rgba(color, 0.5);
  ctx.lineWidth = Math.max(1, 3 * u);
  ctx.beginPath();
  ctx.moveTo(cx - 130 * u, cy);
  ctx.lineTo(cx + 130 * u, cy);
  ctx.moveTo(cx, cy - 130 * u);
  ctx.lineTo(cx, cy + 130 * u);
  ctx.stroke();
}

function drawBackgroundStars(ctx: CanvasRenderingContext2D, width: number, height: number, seed: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < 150; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const r = rng() * 1.6 + 0.3;
    const a = rng() * 0.55 + 0.08;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, fontPx: number): string[] {
  ctx.font = '400 ' + Math.round(fontPx) + 'px ' + FONT_FAMILY;
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    if (para === '') { lines.push(''); continue; }
    let line = '';
    for (const ch of Array.from(para)) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line !== '') {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line !== '') lines.push(line);
  }
  return lines;
}

function truncateWithEllipsis(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, fontPx: number): string {
  ctx.font = '400 ' + Math.round(fontPx) + 'px ' + FONT_FAMILY;
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  for (let i = chars.length - 1; i >= 0; i--) {
    const s = chars.slice(0, i).join('');
    if (ctx.measureText(s + '…').width <= maxWidth) return s + '…';
  }
  return '…';
}

function rgba(c: [number, number, number], a: number): string {
  return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + a + ')';
}
