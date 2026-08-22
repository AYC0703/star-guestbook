import * as THREE from 'three';
import nebulaVertexShader from '../shaders/nebula.vert.glsl?raw';
import nebulaFragmentShader from '../shaders/nebula.frag.glsl?raw';

export class Nebula {
  readonly mesh: THREE.Mesh;
  private geometry: THREE.SphereGeometry;
  private material: THREE.ShaderMaterial;

  constructor(radius: number) {
    this.geometry = new THREE.SphereGeometry(radius, 48, 24);
    this.material = new THREE.ShaderMaterial({
      vertexShader: nebulaVertexShader,
      fragmentShader: nebulaFragmentShader,
      uniforms: { uTime: { value: 0 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }

  setEnabled(b: boolean): void {
    this.mesh.visible = b;
  }

  update(elapsed: number): void {
    this.material.uniforms.uTime.value = elapsed;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
