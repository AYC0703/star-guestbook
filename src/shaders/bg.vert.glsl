attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;
attribute float aSpeed;

uniform float uTime;
uniform float uPixelRatio;

varying vec3 vColor;
varying float vTwinkle;
varying float vDist;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDist = length(mv.xyz);
  vColor = aColor;
  vTwinkle = 0.6 + 0.4 * sin(uTime * aSpeed + aPhase);
  gl_PointSize = clamp(aSize * uPixelRatio * (1200.0 / vDist), 0.5, 10.0);
  gl_Position = projectionMatrix * mv;
}
