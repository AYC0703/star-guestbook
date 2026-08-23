import * as THREE from 'three';
import { CONFIG } from '../config';
import { raDecToDir } from '../data/catalog';

export class ConstellationNames {
  readonly group: THREE.Group;
  private materials: THREE.SpriteMaterial[] = [];

  constructor(names: [number, number, string][]) {
    this.group = new THREE.Group();
    const r = CONFIG.constellationLabelRadius;
    const scale = CONFIG.constellationLabelScale;
    for (const [ra, dec, label] of names) {
      const d = raDecToDir(ra, dec);
      const { sprite, w, h } = makeLabelSprite(label);
      sprite.position.set(d[0] * r, d[1] * r, d[2] * r);
      sprite.scale.set(w * scale, h * scale, 1);
      sprite.renderOrder = 10;
      this.group.add(sprite);
      this.materials.push(sprite.material);
    }
  }

  setEnabled(b: boolean): void {
    this.group.visible = b;
  }

  dispose(): void {
    for (const m of this.materials) {
      m.map?.dispose();
      m.dispose();
    }
  }
}

function makeLabelSprite(text: string): { sprite: THREE.Sprite; w: number; h: number } {
  const fontSize = 72;
  const font = '600 ' + fontSize + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
  const canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d')!;
  ctx.font = font;
  const textWidth = ctx.measureText(text).width;
  const w = Math.ceil(textWidth) + 48;
  const h = fontSize + 36;
  canvas.width = w;
  canvas.height = h;
  ctx = canvas.getContext('2d')!;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(150, 180, 215, 0.9)';
  ctx.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.8 });
  const sprite = new THREE.Sprite(mat);
  return { sprite, w, h };
}
