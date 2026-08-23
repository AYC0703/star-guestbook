attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;
attribute float aSpeed;
attribute float aAmp;
attribute float aBrightness;
attribute float aState;

uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeScale;
uniform float uTwinkleFreq;
uniform float uTwinkleAmp;
uniform float uSizeAttenuation;

varying vec3 vColor;
varying float vState;
varying float vTwinkle;
varying float vBrightness;
varying float vDist;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDist = length(mv.xyz);

  float t = uTime * aSpeed * uTwinkleFreq + aPhase;
  float twinkle = 1.0 + aAmp * uTwinkleAmp * sin(t);

  // state 1 = has message: warmer, stronger pulse
  if (aState > 0.5 && aState < 1.5) {
    twinkle = 1.0 + 0.45 * sin(uTime * 1.6 + aPhase);
  }

  vTwinkle = twinkle;
  vColor = aColor;
  vState = aState;
  vBrightness = aBrightness;

  float size = aSize * uPixelRatio * uSizeScale;
  float atten = uSizeAttenuation / vDist;
  gl_PointSize = clamp(size * atten * twinkle, 1.0, 80.0);

  gl_Position = projectionMatrix * mv;
}
