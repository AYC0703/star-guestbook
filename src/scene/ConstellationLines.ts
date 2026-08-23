import * as THREE from 'three';
import { CONFIG } from '../config';
import { buildArcPositions } from './sphere';

export class ConstellationLines {
  readonly object: THREE.LineSegments;
  private geometry: THREE.BufferGeometry;
  private material: THREE.LineBasicMaterial;

  constructor(polylines: number[][][]) {
    const positions = buildArcPositions(polylines, CONFIG.catalogRadius, CONFIG.constellationArcSegments, false);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.material = new THREE.LineBasicMaterial({
      color: 0x6f92b8,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.object = new THREE.LineSegments(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = -5;
  }

  setEnabled(b: boolean): void {
    this.object.visible = b;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
