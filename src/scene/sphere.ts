import * as THREE from 'three';
import { raDecToDir } from '../data/catalog';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();

function slerpDir(a: THREE.Vector3, b: THREE.Vector3, t: number, radius: number, out: THREE.Vector3): void {
  const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1);
  const omega = Math.acos(dot);
  const so = Math.sin(omega);
  if (so < 1e-6) {
    out.copy(a).multiplyScalar(radius);
    return;
  }
  out.copy(a).multiplyScalar(Math.sin((1 - t) * omega) / so)
    .addScaledVector(b, Math.sin(t * omega) / so)
    .multiplyScalar(radius);
}

// 将折线/环（[ra,dec] 点序列）转成贴球面的大圆弧线段顶点数组
// closed=true 时首尾闭合（用于多边形边界）
export function buildArcPositions(paths: number[][][], radius: number, segs: number, closed: boolean): Float32Array {
  const positions: number[] = [];
  for (const path of paths) {
    const n = path.length;
    if (n < 2) continue;
    const steps = closed ? n : n - 1;
    for (let i = 0; i < steps; i++) {
      const p = path[i];
      const q = path[(i + 1) % n];
      const d0 = raDecToDir(p[0], p[1]);
      _a.set(d0[0], d0[1], d0[2]);
      const d1 = raDecToDir(q[0], q[1]);
      _b.set(d1[0], d1[1], d1[2]);
      for (let s = 0; s < segs; s++) {
        slerpDir(_a, _b, s / segs, radius, _p0);
        slerpDir(_a, _b, (s + 1) / segs, radius, _p1);
        positions.push(_p0.x, _p0.y, _p0.z, _p1.x, _p1.y, _p1.z);
      }
    }
  }
  return new Float32Array(positions);
}
