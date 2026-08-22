import * as THREE from 'three';
import { StarField } from './StarField';

export class Interaction {
  onHover: ((index: number | null) => void) | null = null;
  onSelect: ((index: number) => void) | null = null;
  onBackgroundClick: (() => void) | null = null;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private hovered: number | null = null;
  private pointerDown: { x: number; y: number; t: number } | null = null;
  private enabled = true;

  constructor(
    private camera: THREE.PerspectiveCamera,
    private domElement: HTMLElement,
    private starField: StarField,
    private getTarget: () => THREE.Vector3,
  ) {
    this.raycaster.params.Points = { threshold: 1 };
    domElement.addEventListener('pointermove', this.onMove);
    domElement.addEventListener('pointerdown', this.onDown);
    domElement.addEventListener('pointerup', this.onUp);
    domElement.addEventListener('pointerleave', () => this.setHover(null));
  }

  setEnabled(b: boolean): void {
    this.enabled = b;
    if (!b) this.setHover(null);
  }

  private updateThreshold(): void {
    const dist = this.camera.position.distanceTo(this.getTarget());
    const threshold = THREE.MathUtils.clamp(dist * 0.015, 1.5, 30);
    this.raycaster.params.Points = { threshold };
  }

  private pick(clientX: number, clientY: number): number | null {
    const rect = this.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.updateThreshold();
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.starField.points, false);
    if (hits.length > 0 && typeof hits[0].index === 'number') return hits[0].index;
    return null;
  }

  private onMove = (e: PointerEvent): void => {
    if (!this.enabled) return;
    const idx = this.pick(e.clientX, e.clientY);
    this.setHover(idx);
  };

  private onDown = (e: PointerEvent): void => {
    this.pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() };
  };

  private onUp = (e: PointerEvent): void => {
    if (!this.enabled) return;
    const pd = this.pointerDown;
    this.pointerDown = null;
    if (!pd) return;
    const moved = Math.hypot(e.clientX - pd.x, e.clientY - pd.y);
    const dt = performance.now() - pd.t;
    if (moved > 6 || dt > 600) return;
    const idx = this.pick(e.clientX, e.clientY);
    if (idx !== null) this.onSelect?.(idx);
    else this.onBackgroundClick?.();
  };

  private setHover(idx: number | null): void {
    if (idx === this.hovered) return;
    this.hovered = idx;
    this.starField.setHover(idx);
    this.domElement.style.cursor = idx !== null ? 'pointer' : 'default';
    this.onHover?.(idx);
  }

  dispose(): void {
    this.domElement.removeEventListener('pointermove', this.onMove);
    this.domElement.removeEventListener('pointerdown', this.onDown);
    this.domElement.removeEventListener('pointerup', this.onUp);
  }
}
