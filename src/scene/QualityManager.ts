export type QualityTier = 'low' | 'medium' | 'high';
export type QualitySetting = 'auto' | QualityTier;

export interface QualityParams {
  pixelRatio: number;
  backgroundStars: number;
  nebula: boolean;
  sizeScale: number;
}

const TIERS: Record<QualityTier, QualityParams> = {
  low: { pixelRatio: 0.9, backgroundStars: 1200, nebula: false, sizeScale: 0.7 },
  medium: { pixelRatio: 1.4, backgroundStars: 2200, nebula: true, sizeScale: 0.85 },
  high: { pixelRatio: 2, backgroundStars: 3000, nebula: true, sizeScale: 1.0 },
};

export class QualityManager {
  private setting: QualitySetting = 'auto';
  private tier: QualityTier = 'high';
  private lastChange = 0;

  constructor(
    private monitor: { isSustainedLow(): boolean; isHealthy(): boolean },
    private apply: (p: QualityParams) => void,
  ) {}

  setSetting(s: QualitySetting): void {
    this.setting = s;
    if (s !== 'auto') this.tier = s;
    this.applyCurrent();
  }

  private applyCurrent(): void {
    const p = TIERS[this.tier];
    this.apply({ ...p, pixelRatio: Math.min(p.pixelRatio, window.devicePixelRatio || 1) });
  }

  update(): void {
    if (this.setting !== 'auto') return;
    const now = performance.now();
    if (this.monitor.isSustainedLow() && now - this.lastChange > 3000) {
      this.lastChange = now;
      if (this.tier === 'high') this.tier = 'medium';
      else if (this.tier === 'medium') this.tier = 'low';
      this.applyCurrent();
    } else if (this.monitor.isHealthy() && now - this.lastChange > 8000) {
      this.lastChange = now;
      if (this.tier === 'low') this.tier = 'medium';
      else if (this.tier === 'medium') this.tier = 'high';
      this.applyCurrent();
    }
  }

  get currentTier(): QualityTier {
    return this.tier;
  }
}
