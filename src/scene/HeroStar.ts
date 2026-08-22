import * as THREE from 'three';
import { easeInOutCubic } from '../utils/easing';

interface Tween {
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromScale: number;
  toScale: number;
  start: number;
  duration: number;
  onComplete?: () => void;
}

function makeGlowTexture(): THREE.Texture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.7)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class HeroStar {
  readonly sprite: THREE.Sprite;
  private material: THREE.SpriteMaterial;
  private tween: Tween | null = null;

  constructor() {
    this.material = new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color(1, 1, 1),
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.visible = false;
    this.sprite.renderOrder = 100;
  }

  setColor(c: [number, number, number]): void {
    this.material.color.setRGB(c[0], c[1], c[2]);
  }

  fly(fromPos: THREE.Vector3, toPos: THREE.Vector3, fromScale: number, toScale: number, duration: number, onComplete?: () => void): void {
    this.sprite.position.copy(fromPos);
    this.sprite.scale.setScalar(fromScale);
    this.sprite.visible = true;
    this.tween = { fromPos: fromPos.clone(), toPos: toPos.clone(), fromScale, toScale, start: performance.now() / 1000, duration, onComplete };
  }

  update(): void {
    if (!this.tween) return;
    const f = this.tween;
    const t = f.duration <= 0 ? 1 : Math.min(1, (performance.now() / 1000 - f.start) / f.duration);
    const e = easeInOutCubic(t);
    this.sprite.position.lerpVectors(f.fromPos, f.toPos, e);
    this.sprite.scale.setScalar(f.fromScale + (f.toScale - f.fromScale) * e);
    if (t >= 1) {
      const cb = f.onComplete;
      this.tween = null;
      cb?.();
    }
  }

  hide(): void {
    this.sprite.visible = false;
    this.tween = null;
  }

  get isFlying(): boolean {
    return this.tween !== null;
  }

  dispose(): void {
    this.material.map?.dispose();
    this.material.dispose();
  }
}
