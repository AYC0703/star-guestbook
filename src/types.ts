export interface Star {
  id: string;
  index: number;
  position: [number, number, number];
  magnitude: number;
  color: [number, number, number];
  size: number;
  brightness: number;
  twinklePhase: number;
  twinkleSpeed: number;
  twinkleAmp: number;
}

export interface Message {
  id: string;
  starId: string;
  author: string;
  content: string;
  isPublic?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type QualitySetting = 'auto' | 'low' | 'medium' | 'high';

export interface Settings {
  twinkleFreq: number;
  twinkleAmp: number;
  quality: QualitySetting;
  reducedMotion: boolean;
  sound: boolean;
  showHint: boolean;
  onboarded: boolean;
  constellationLines: boolean;
  constellationBounds: boolean;
}
