import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { easeInOutCubic } from '../utils/easing';
import { CONFIG } from '../config';

interface FlyState {
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  start: number;
  duration: number;
  onComplete?: () => void;
}

export class CameraController {
  readonly controls: OrbitControls;
  private camera: THREE.PerspectiveCamera;
  private keys = new Set<string>();
  private fly: FlyState | null = null;
  private locked = false;

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement) {
    this.camera = camera;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = 0.55;
    this.controls.zoomSpeed = 0.7;
    this.controls.panSpeed = 0.55;
    this.controls.minDistance = 30;
    this.controls.maxDistance = 4000;
    this.controls.maxPolarAngle = Math.PI * 0.96;
    this.controls.minPolarAngle = Math.PI * 0.04;
    this.controls.zoomToCursor = true;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.add('Shift');
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.keys.delete('Shift');
  };

  lock(): void {
    this.locked = true;
    this.controls.enabled = false;
  }

  unlock(): void {
    this.locked = false;
    this.controls.enabled = true;
  }

  isFlying(): boolean {
    return this.fly !== null;
  }

  update(dt: number): void {
    if (this.fly) {
      this.updateFly();
      return;
    }
    this.applyKeyboard(dt);
    this.controls.update();
  }

  private applyKeyboard(dt: number): void {
    if (this.keys.size === 0) return;
    const boost = this.keys.has('Shift') ? 3 : 1;
    const speed = CONFIG.moveSpeed * boost * dt;

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const right = new THREE.Vector3().crossVectors(forward, this.camera.up).normalize();
    const up = this.camera.up.clone();

    const move = new THREE.Vector3();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(forward);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(forward);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);
    if (this.keys.has('KeyQ')) move.add(up);
    if (this.keys.has('KeyE')) move.sub(up);

    if (move.lengthSq() === 0) return;
    move.normalize().multiplyScalar(speed);
    this.camera.position.add(move);
    this.controls.target.add(move);
  }

  flyTo(targetPos: THREE.Vector3, duration: number, onComplete?: () => void): void {
    const fromPos = this.camera.position.clone();
    const fromTarget = this.controls.target.clone();
    const toTarget = targetPos.clone();

    const dir = targetPos.clone().normalize();
    if (Math.abs(dir.y) > 0.8) {
      dir.x += 0.6;
      dir.z += 0.6;
      dir.normalize();
    }
    const dist = Math.min(900, Math.max(180, targetPos.length() * 0.45));
    const toPos = targetPos.clone().add(dir.multiplyScalar(-dist));

    this.fly = { fromPos, toPos, fromTarget, toTarget, start: performance.now() / 1000, duration, onComplete };
    this.controls.enabled = false;
  }

  private updateFly(): void {
    const f = this.fly!;
    let t = f.duration <= 0 ? 1 : (performance.now() / 1000 - f.start) / f.duration;
    if (t >= 1) t = 1;
    const e = easeInOutCubic(t);
    this.camera.position.lerpVectors(f.fromPos, f.toPos, e);
    this.controls.target.lerpVectors(f.fromTarget, f.toTarget, e);
    this.camera.lookAt(this.controls.target);
    if (t >= 1) {
      const cb = f.onComplete;
      this.fly = null;
      this.controls.enabled = !this.locked;
      this.controls.update();
      cb?.();
    }
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.controls.dispose();
  }
}
