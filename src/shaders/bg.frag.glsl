precision mediump float;

varying vec3 vColor;
varying float vTwinkle;
varying float vDist;

uniform float uFadeStart;
uniform float uFadeEnd;

vec3 toSrgb(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float alpha = smoothstep(0.5, 0.0, d);
  float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, vDist);
  vec3 outColor = toSrgb(clamp(vColor, 0.0, 1.0));
  gl_FragColor = vec4(outColor, alpha * vTwinkle * fade);
}
