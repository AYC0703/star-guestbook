import { CONFIG } from '../config';
import type { Settings } from '../types';

const KEY = 'star-guestbook:settings';

export function prefersReducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function defaultSettings(): Settings {
  return {
    twinkleFreq: CONFIG.defaultTwinkleFreq,
    twinkleAmp: CONFIG.defaultTwinkleAmp,
    quality: 'auto',
    reducedMotion: prefersReducedMotion(),
    sound: false,
    showHint: true,
    onboarded: false,
    constellationLines: true,
    constellationNames: true,
    constellationBounds: true,
  };
}

export function loadSettings(): Settings {
  const def = defaultSettings();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...def, ...parsed };
  } catch {
    return def;
  }
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
