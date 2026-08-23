precision mediump float;

varying vec3 vColor;
varying float vState;
varying float vTwinkle;
varying float vBrightness;
varying float vDist;

uniform float uFadeStart;
uniform float uFadeEnd;

vec3 toSrgb(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  if (vState > 2.5) {
    discard;
  }

  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float alpha = smoothstep(0.5, 0.0, d);
  alpha = pow(alpha, 1.6);

  vec3 col = vColor;

  if (vState > 1.5) {
    // hovered
    col = min(col * 1.7 + vec3(0.15), vec3(1.25));
  } else if (vState > 0.5) {
    // has message: warm gold tint
    col = mix(col, vec3(1.0, 0.72, 0.34), 0.65);
  }

  float core = smoothstep(0.16, 0.0, d);
  col += vColor * core * 1.2;

  float tw = clamp(vTwinkle, 0.25, 1.8);
  float a = alpha * tw;

  float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, vDist);
  a *= (0.35 + 0.65 * fade);
  a *= vBrightness;

  vec3 outColor = toSrgb(clamp(col, 0.0, 1.0));
  gl_FragColor = vec4(outColor, a);
}
