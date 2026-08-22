precision mediump float;

varying vec3 vDir;
uniform float uTime;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec3(13.7, 5.1, 7.3);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize(vDir);
  float n1 = fbm(dir * 2.2 + vec3(uTime * 0.012));
  float n2 = fbm(dir * 5.0 - vec3(uTime * 0.008));
  float n3 = fbm(dir * 9.0 + vec3(uTime * 0.005));

  vec3 col = mix(vec3(0.02, 0.03, 0.07), vec3(0.12, 0.10, 0.30), smoothstep(0.45, 0.85, n1));
  col += vec3(0.10, 0.22, 0.38) * smoothstep(0.5, 0.9, n2) * 0.55;
  col += vec3(0.20, 0.10, 0.30) * smoothstep(0.55, 0.95, n3) * 0.25;

  float a = smoothstep(0.52, 0.9, n1) * 0.45;
  a = clamp(a, 0.0, 0.45);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), a);
}
