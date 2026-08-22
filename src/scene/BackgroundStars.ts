import * as THREE from 'three';
import { CONFIG } from '../config';
import { mulberry32 } from '../utils/rng';
import bgVertexShader from '../shaders/bg.vert.glsl?raw';
import bgFragmentShader from '../shaders/bg.frag.glsl?raw';

export class BackgroundStars {
  readonly points: THREE.Points;
  private geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;
  private currentCount = 0;

  constructor() {
    this.geometry = new THREE.BufferGeometry();
    this.material = new THREE.ShaderMaterial({
      vertexShader: bgVertexShader,
      fragmentShader: bgFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uFadeStart: { value: 5000 },
        uFadeEnd: { value: 7800 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.setCount(CONFIG.backgroundStarCount);
  }

  setCount(count: number): void {
    if (count === this.currentCount) return;
    this.currentCount = count;
    const rng = mulberry32(CONFIG.seed + 999);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = rng() * 2 - 1;
      const th = rng() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = CONFIG.backgroundRadiusMin + rng() * (CONFIG.backgroundRadiusMax - CONFIG.backgroundRadiusMin);
      positions[i * 3] = s * Math.cos(th) * r;
      positions[i * 3 + 1] = u * r;
      positions[i * 3 + 2] = s * Math.sin(th) * r;
      sizes[i] = 0.6 + rng() * 1.6;
      const warm = rng();
      colors[i * 3] = 0.75 + warm * 0.25;
      colors[i * 3 + 1] = 0.75 + warm * 0.15;
      colors[i * 3 + 2] = 0.85 + (1 - warm) * 0.15;
      phases[i] = rng() * Math.PI * 2;
      speeds[i] = 0.5 + rng() * 2;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  }

  setPixelRatio(pr: number): void {
    this.material.uniforms.uPixelRatio.value = pr;
  }

  update(elapsed: number): void {
    this.material.uniforms.uTime.value = elapsed;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
