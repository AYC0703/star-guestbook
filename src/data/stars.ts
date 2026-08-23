import { CONFIG } from '../config';
import { mulberry32 } from '../utils/rng';
import type { Star } from '../types';

interface PaletteEntry { color: [number, number, number]; weight: number }

const PALETTE: PaletteEntry[] = [
  { color: [0.65, 0.75, 1.0], weight: 0.08 },
  { color: [0.85, 0.88, 1.0], weight: 0.18 },
  { color: [1.0, 0.95, 0.82], weight: 0.28 },
  { color: [1.0, 0.86, 0.66], weight: 0.24 },
  { color: [1.0, 0.7, 0.5], weight: 0.15 },
  { color: [1.0, 0.55, 0.42], weight: 0.07 },
];
const TOTAL_WEIGHT = PALETTE.reduce((s, p) => s + p.weight, 0);

function pickColor(r: number): [number, number, number] {
  let t = r * TOTAL_WEIGHT;
  for (const p of PALETTE) {
    if (t < p.weight) return p.color;
    t -= p.weight;
  }
  return PALETTE[2].color;
}

export function generateStars(): Star[] {
  const rng = mulberry32(CONFIG.seed);
  const stars: Star[] = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    const u = rng() * 2 - 1;
    const theta = rng() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const r = CONFIG.starFieldRadiusMin + (CONFIG.starFieldRadiusMax - CONFIG.starFieldRadiusMin) * Math.pow(rng(), 0.85);
    const bright = Math.pow(rng(), 2.2);
    stars.push({
      id: 'star-' + i,
      index: i,
      position: [s * Math.cos(theta) * r, u * r, s * Math.sin(theta) * r],
      magnitude: bright,
      color: pickColor(rng()),
      size: 1.2 + bright * 3.5 + rng() * 1.5,
      brightness: 0.35 + bright * 0.65,
      twinklePhase: rng() * Math.PI * 2,
      twinkleSpeed: 0.6 + rng() * 2.4,
      twinkleAmp: 0.15 + rng() * 0.5,
    });
  }
  return stars;
}
