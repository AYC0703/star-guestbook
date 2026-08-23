import * as THREE from 'three';
import { CONFIG } from '../config';
import { buildArcPositions } from './sphere';

export class ConstellationBounds {
  readonly object: THREE.LineSegments;
  private geometry: THREE.BufferGeometry;
  private material: THREE.LineBasicMaterial;

  constructor(rings: number[][][]) {
    const positions = buildArcPositions(rings, CONFIG.catalogRadius, CONFIG.constellationArcSegments, true);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.material = new THREE.LineBasicMaterial({
      color: 0x51647a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.object = new THREE.LineSegments(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = -6;
  }

  setEnabled(b: boolean): void {
    this.object.visible = b;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
