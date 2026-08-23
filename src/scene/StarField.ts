import * as THREE from 'three';
import type { Star } from '../types';
import { CONFIG } from '../config';
import starVertexShader from '../shaders/stars.vert.glsl?raw';
import starFragmentShader from '../shaders/stars.frag.glsl?raw';

export const STAR_STATE = { EMPTY: 0, MESSAGE: 1, HOVER: 2, HIDDEN: 3 } as const;

export class StarField {
  readonly stars: Star[];
  readonly points: THREE.Points;
  readonly geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private state: Float32Array;
  private messageSet = new Set<string>();

  constructor(stars: Star[]) {
    this.stars = stars;
    const n = this.stars.length;
    const positions = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    const colors = new Float32Array(n * 3);
    const phases = new Float32Array(n);
    const speeds = new Float32Array(n);
    const amps = new Float32Array(n);
    const brightness = new Float32Array(n);
    this.state = new Float32Array(n);

    this.stars.forEach((s, i) => {
      positions[i * 3] = s.position[0];
      positions[i * 3 + 1] = s.position[1];
      positions[i * 3 + 2] = s.position[2];
      sizes[i] = s.size;
      colors[i * 3] = s.color[0];
      colors[i * 3 + 1] = s.color[1];
      colors[i * 3 + 2] = s.color[2];
      phases[i] = s.twinklePhase;
      speeds[i] = s.twinkleSpeed;
      amps[i] = s.twinkleAmp;
      brightness[i] = s.brightness;
      this.state[i] = STAR_STATE.EMPTY;
    });

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    this.geometry.setAttribute('aAmp', new THREE.BufferAttribute(amps, 1));
    this.geometry.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));
    this.geometry.setAttribute('aState', new THREE.BufferAttribute(this.state, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uSizeScale: { value: 1 },
        uTwinkleFreq: { value: 1 },
        uTwinkleAmp: { value: 0.5 },
        uSizeAttenuation: { value: CONFIG.starSizeAttenuation },
        uFadeStart: { value: 8000 },
        uFadeEnd: { value: 9000 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  get count(): number {
    return this.stars.length;
  }

  getStar(index: number): Star {
    return this.stars[index];
  }

  indexOf(starId: string): number {
    const n = parseInt(starId.replace('star-', ''), 10);
    return Number.isNaN(n) || n < 0 || n >= this.stars.length ? -1 : n;
  }

  setMessageStars(starIds: Set<string>): void {
    this.messageSet = starIds;
    for (let i = 0; i < this.stars.length; i++) {
      if (this.state[i] === STAR_STATE.HOVER || this.state[i] === STAR_STATE.HIDDEN) continue;
      this.state[i] = starIds.has(this.stars[i].id) ? STAR_STATE.MESSAGE : STAR_STATE.EMPTY;
    }
    this.markStateDirty();
  }

  setHover(index: number | null): void {
    for (let i = 0; i < this.stars.length; i++) {
      if (i === index && this.state[i] !== STAR_STATE.HIDDEN) {
        this.state[i] = STAR_STATE.HOVER;
      } else if (this.state[i] === STAR_STATE.HOVER) {
        this.state[i] = this.messageSet.has(this.stars[i].id) ? STAR_STATE.MESSAGE : STAR_STATE.EMPTY;
      }
    }
    this.markStateDirty();
  }

  setHidden(index: number, hidden: boolean): void {
    if (index < 0 || index >= this.stars.length) return;
    if (hidden) {
      this.state[index] = STAR_STATE.HIDDEN;
    } else {
      this.state[index] = this.messageSet.has(this.stars[index].id) ? STAR_STATE.MESSAGE : STAR_STATE.EMPTY;
    }
    this.markStateDirty();
  }

  private markStateDirty(): void {
    const attr = this.geometry.getAttribute('aState') as THREE.BufferAttribute;
    attr.needsUpdate = true;
  }

  setPixelRatio(pr: number): void {
    this.material.uniforms.uPixelRatio.value = pr;
  }

  setSizeScale(s: number): void {
    this.material.uniforms.uSizeScale.value = s;
  }

  setTwinkle(freq: number, amp: number): void {
    this.material.uniforms.uTwinkleFreq.value = freq;
    this.material.uniforms.uTwinkleAmp.value = amp;
  }

  update(elapsed: number): void {
    this.material.uniforms.uTime.value = elapsed;
  }

  getWorldPosition(index: number, target: THREE.Vector3): THREE.Vector3 {
    const s = this.stars[index];
    target.set(s.position[0], s.position[1], s.position[2]);
    this.points.localToWorld(target);
    return target;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
