import type { Message } from '../types';
import { formatAbsolute } from '../utils/time';

const WIDTH = 1080;
const CONTENT_TOP = 660;
const LINE_H = 54;
const CONTENT_FONT = '400 36px "PingFang SC", "Microsoft YaHei", sans-serif';

export function exportMessageCard(message: Message, starColor: [number, number, number]): void {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.font = CONTENT_FONT;
  const lines = wrapText(ctx, message.content, 820);
  const height = Math.max(900, Math.min(3200, CONTENT_TOP + lines.length * LINE_H + 160));
  canvas.height = height;

  draw(canvas, ctx, message, starColor, lines, height);
}

function draw(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  message: Message,
  starColor: [number, number, number],
  lines: string[],
  height: number,
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#060913');
  bg.addColorStop(0.5, '#0a0f22');
  bg.addColorStop(1, '#070a15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, height);

  drawBackgroundStars(ctx, height);

  const cx = WIDTH / 2;
  const cy = 300;

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 280);
  glow.addColorStop(0, rgba(starColor, 0.5));
  glow.addColorStop(0.4, rgba(starColor, 0.16));
  glow.addColorStop(1, rgba(starColor, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 280, cy - 280, 560, 560);

  drawStar(ctx, cx, cy, starColor);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f0c878';
  ctx.font = '600 46px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(message.author || '匿名', cx, cy + 160);

  ctx.fillStyle = '#8a97ab';
  ctx.font = '400 27px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(formatAbsolute(message.createdAt), cx, cy + 210);

  ctx.strokeStyle = 'rgba(240, 200, 120, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 70, cy + 250);
  ctx.lineTo(cx + 70, cy + 250);
  ctx.stroke();

  ctx.fillStyle = '#e6ecf5';
  ctx.font = CONTENT_FONT;
  let y = CONTENT_TOP;
  for (const line of lines) {
    ctx.fillText(line, cx, y);
    y += LINE_H;
  }

  ctx.fillStyle = '#4a5870';
  ctx.font = '400 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('星语留言 · STAR GUESTBOOK', cx, height - 70);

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

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: [number, number, number]): void {
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.25, rgba(color, 0.9));
  halo.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 90, cy - 90, 180, 180);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = rgba(color, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 130, cy);
  ctx.lineTo(cx + 130, cy);
  ctx.moveTo(cx, cy - 130);
  ctx.lineTo(cx, cy + 130);
  ctx.stroke();
}

function drawBackgroundStars(ctx: CanvasRenderingContext2D, height: number): void {
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * WIDTH;
    const y = Math.random() * height;
    const r = Math.random() * 1.6 + 0.3;
    const a = Math.random() * 0.55 + 0.08;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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

function rgba(c: [number, number, number], a: number): string {
  return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + a + ')';
}
