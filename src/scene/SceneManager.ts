import * as THREE from 'three';
import { CONFIG } from '../config';
import { StarField } from './StarField';
import { BackgroundStars } from './BackgroundStars';
import { Nebula } from './Nebula';
import { CameraController } from './CameraController';
import { HeroStar } from './HeroStar';
import { Interaction } from './Interaction';
import { PerformanceMonitor } from './PerformanceMonitor';
import { QualityManager, QualityParams, QualitySetting } from './QualityManager';
import { ConstellationLines } from './ConstellationLines';
import { ConstellationBounds } from './ConstellationBounds';
import { ConstellationNames } from './ConstellationNames';
import { generateStars } from '../data/stars';
import { catalogToStars } from '../data/catalog';
import type { CatalogData } from '../data/catalog';

export class SceneManager {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly starField: StarField;
  readonly backgroundStars: BackgroundStars;
  readonly nebula: Nebula;
  readonly controls: CameraController;
  readonly heroStar: HeroStar;
  readonly interaction: Interaction;
  readonly monitor = new PerformanceMonitor();
  readonly quality: QualityManager;
  readonly constellationLines: ConstellationLines;
  readonly constellationBounds: ConstellationBounds;
  readonly constellationNames: ConstellationNames;

  private starsGroup = new THREE.Group();
  private elapsed = 0;
  private running = false;
  private disposed = false;
  private driftEnabled = true;
  private reduceMotion = false;
  private clock = new THREE.Clock();
  private pendingReturn: { index: number; startWorld: THREE.Vector3 } | null = null;

  constructor(private canvas: HTMLCanvasElement, catalog: CatalogData | null = null) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x020308, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020308);

    this.camera = new THREE.PerspectiveCamera(CONFIG.cameraFov, 1, CONFIG.near, CONFIG.far);
    this.camera.position.set(0, 0, CONFIG.cameraStartDistance);
    this.camera.lookAt(0, 0, 0);

    this.starField = new StarField(catalog ? catalogToStars(catalog) : generateStars());
    this.backgroundStars = new BackgroundStars();
    this.nebula = new Nebula(CONFIG.nebulaRadius);
    this.camera.add(this.nebula.mesh);

    this.constellationLines = new ConstellationLines(catalog ? catalog.lines : []);
    this.constellationBounds = new ConstellationBounds(catalog ? catalog.bounds : []);
    this.constellationNames = new ConstellationNames(catalog ? catalog.names : []);

    this.starsGroup.add(
      this.constellationBounds.object,
      this.constellationLines.object,
      this.constellationNames.group,
      this.starField.points,
      this.backgroundStars.points,
    );
    this.scene.add(this.camera);
    this.scene.add(this.starsGroup);

    this.heroStar = new HeroStar();
    this.scene.add(this.heroStar.sprite);

    this.controls = new CameraController(this.camera, canvas);
    this.interaction = new Interaction(this.camera, canvas, this.starField, () => this.controls.controls.target);

    this.quality = new QualityManager(this.monitor, (p) => this.applyQuality(p));

    this.resize();
    window.addEventListener('resize', this.resize);
    this.quality.setSetting('auto');
  }

  private applyQuality(p: QualityParams): void {
    const capped = Math.min(p.pixelRatio, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(capped);
    this.backgroundStars.setCount(p.backgroundStars);
    this.nebula.setEnabled(p.nebula);
    this.starField.setPixelRatio(capped);
    this.backgroundStars.setPixelRatio(capped);
    this.starField.setSizeScale(p.sizeScale);
  }

  setQuality(s: QualitySetting): void {
    this.quality.setSetting(s);
  }

  setTwinkle(freq: number, amp: number): void {
    this.starField.setTwinkle(freq, amp);
  }

  setReduceMotion(b: boolean): void {
    this.reduceMotion = b;
  }

  setDrift(b: boolean): void {
    this.driftEnabled = b;
  }

  setConstellationLines(b: boolean): void {
    this.constellationLines.setEnabled(b);
  }

  setConstellationNames(b: boolean): void {
    this.constellationNames.setEnabled(b);
  }

  setConstellationBounds(b: boolean): void {
    this.constellationBounds.setEnabled(b);
  }

  lockControls(b: boolean): void {
    if (b) this.controls.lock();
    else this.controls.unlock();
  }

  setInteractionEnabled(b: boolean): void {
    this.interaction.setEnabled(b);
  }

  beginStarFlight(index: number, onArrive: () => void): void {
    const startWorld = new THREE.Vector3();
    this.starField.getWorldPosition(index, startWorld);
    this.pendingReturn = { index, startWorld };
    this.starField.setHidden(index, true);
    this.heroStar.setColor(this.starField.getStar(index).color);
    const dur = this.reduceMotion ? 0 : CONFIG.starFlightDuration;
    this.heroStar.fly(startWorld, this.heroTargetPosition(), 1, CONFIG.heroStarScale, dur, onArrive);
  }

  endStarFlight(onComplete?: () => void): void {
    const p = this.pendingReturn;
    if (!p) {
      this.heroStar.hide();
      onComplete?.();
      return;
    }
    this.pendingReturn = null;
    const dur = this.reduceMotion ? 0 : CONFIG.starFlightDuration;
    this.heroStar.fly(this.heroTargetPosition(), p.startWorld, CONFIG.heroStarScale, 1, dur, () => {
      this.heroStar.hide();
      this.starField.setHidden(p.index, false);
      onComplete?.();
    });
  }

  flyCameraToStar(index: number, onComplete?: () => void): void {
    const pos = new THREE.Vector3();
    this.starField.getWorldPosition(index, pos);
    this.controls.flyTo(pos, CONFIG.flyToDuration, onComplete);
  }

  private heroTargetPosition(): THREE.Vector3 {
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    const up = this.camera.up.clone();
    return this.camera.position.clone()
      .add(fwd.multiplyScalar(CONFIG.heroStarDistance))
      .add(up.multiplyScalar(CONFIG.heroStarDistance * 0.15));
  }

  private resize = (): void => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  start(): void {
    if (this.running) return;
    this.running = true;
    this.renderer.setAnimationLoop(this.tick);
  }

  private tick = (): void => {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    this.elapsed += dt;

    this.monitor.tick();
    this.quality.update();
    this.controls.update(dt);
    this.heroStar.update();

    this.starField.update(this.elapsed);
    this.backgroundStars.update(this.elapsed);
    this.nebula.update(this.elapsed);

    if (this.driftEnabled && !this.reduceMotion) {
      this.starsGroup.rotation.y += CONFIG.driftSpeed * dt;
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.resize);
    this.controls.dispose();
    this.interaction.dispose();
    this.starField.dispose();
    this.backgroundStars.dispose();
    this.nebula.dispose();
    this.constellationLines.dispose();
    this.constellationBounds.dispose();
    this.constellationNames.dispose();
    this.heroStar.dispose();
    this.renderer.dispose();
  }
}
