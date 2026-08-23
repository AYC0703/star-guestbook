import { CONFIG } from '../config';
import type { Star } from '../types';

export interface CatalogStar {
  ra: number;
  dec: number;
  mag: number;
  bv: number;
}

export interface CatalogData {
  stars: CatalogStar[];
  lines: number[][][];
  bounds: number[][][];
}

const BASE = 'catalog/';

async function fetchJSON(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  return res.json();
}

export async function loadCatalog(): Promise<CatalogData> {
  const [starsRaw, linesRaw, boundsRaw] = await Promise.all([
    fetchJSON(BASE + 'stars.json'),
    fetchJSON(BASE + 'lines.json'),
    fetchJSON(BASE + 'bounds.json'),
  ]);
  const stars = (starsRaw as number[][]).map((s) => ({ ra: s[0], dec: s[1], mag: s[2], bv: s[3] }));
  return {
    stars,
    lines: linesRaw as number[][][],
    bounds: boundsRaw as number[][][],
  };
}

// 赤道坐标（度） -> 单位方向向量（+Y = 北天极）
export function raDecToDir(raDeg: number, decDeg: number): [number, number, number] {
  const ra = (raDeg * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const cd = Math.cos(dec);
  return [cd * Math.cos(ra), Math.sin(dec), -cd * Math.sin(ra)];
}

// B-V 色指数 -> 近似 RGB（分段线性插值）
const BV_ANCHORS: [number, number, number, number][] = [
  [-0.4, 0.58, 0.68, 1.0],
  [-0.2, 0.72, 0.8, 1.0],
  [0.0, 0.9, 0.92, 1.0],
  [0.3, 1.0, 0.95, 0.82],
  [0.6, 1.0, 0.87, 0.67],
  [1.0, 1.0, 0.73, 0.48],
  [1.5, 1.0, 0.59, 0.38],
  [2.0, 1.0, 0.5, 0.34],
];

export function bvToRGB(bv: number): [number, number, number] {
  const c = Math.max(-0.4, Math.min(2.0, bv));
  for (let i = 0; i < BV_ANCHORS.length - 1; i++) {
    const a = BV_ANCHORS[i];
    const b = BV_ANCHORS[i + 1];
    if (c >= a[0] && c <= b[0]) {
      const t = (c - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
    }
  }
  return [1, 0.5, 0.34];
}

// 星等 -> 点大小（压缩动态范围，亮星更大）
export function magToSize(mag: number): number {
  return Math.min(9, Math.max(0.9, 2.6 * Math.pow(10, -0.13 * mag)));
}

// 星等 -> 发光强度系数（压缩动态范围，约 [0.3, 1]，星等越小越亮）
export function magToBrightness(mag: number): number {
  return Math.min(1, Math.max(0.3, Math.pow(10, -0.08 * mag)));
}

function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// 目录恒星 -> 应用内的 Star（按星等升序，index 即亮度排名）
export function catalogToStars(catalog: CatalogData): Star[] {
  const r = CONFIG.catalogRadius;
  return catalog.stars.map((s, i) => {
    const d = raDecToDir(s.ra, s.dec);
    return {
      id: 'star-' + i,
      index: i,
      position: [d[0] * r, d[1] * r, d[2] * r],
      magnitude: s.mag,
      color: bvToRGB(s.bv),
      size: magToSize(s.mag),
      brightness: magToBrightness(s.mag),
      twinklePhase: hash01(i * 3 + 0) * Math.PI * 2,
      twinkleSpeed: 0.5 + hash01(i * 3 + 1) * 1.5,
      twinkleAmp: 0.1 + hash01(i * 3 + 2) * 0.3,
    };
  });
}
