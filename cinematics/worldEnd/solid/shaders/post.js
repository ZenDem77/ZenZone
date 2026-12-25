import { DEPTH } from '../../../morning/solid/shaders/air.js';
import { SAFE_NOISE } from '../../../morning/solid/shaders/light.js';
import { HEAD } from './common.js';

export const RAYS = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec2 uSource;
uniform vec3 uRaySet;
uniform float uTime;
${SAFE_NOISE}
void main() {
  vec2 stride = (uSource - vSpot) * uRaySet.x / 12.;
  float grain = speckle(gl_FragCoord.xy), light = 1., total = 0.;
  vec3 sum = vec3(0);
  for (int i = 0; i < 12; i++) {
    vec2 at = vSpot + stride * (float(i) + grain), brink = abs(at - .5);
    vec3 c = min(textureLod(uTexture, clamp(at, .002, .998), 0.).rgb, vec3(9.));
    if (uRaySet.y > 0.) c *= smoothstep(uRaySet.y * .5, uRaySet.y * 2., max(c.r, max(c.g, c.b)));
    sum += c * light * smoothstep(.62, .46, max(brink.x, brink.y));
    total += light;
    light *= uRaySet.z;
  }
  oColor = vec4(sum / total, 1.);
}`;

export const STREAKED = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec2 uAlong;
uniform float uCut;
void main() {
  vec3 sum = vec3(0);
  float total = 0.;
  for (int i = -7; i <= 7; i++) {
    float weight = exp(-abs(float(i)) * .30);
    vec3 c = min(textureLod(uTexture, vSpot + uAlong * float(i), 0.).rgb, vec3(16.));
    if (uCut > 0.) c *= smoothstep(uCut * .7, uCut * 2.4, max(c.r, max(c.g, c.b)));
    sum += c * weight;
    total += weight;
  }
  oColor = vec4(sum / total, 1.);
}`;

export const MOTION = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec3 uEye, uRight, uUp, uForward, uHeldStep;
uniform vec2 uLens;
uniform vec4 uHeld;
uniform mat4 uBefore;
uniform float uTime, uMost;
${SAFE_NOISE}${DEPTH}
vec2 driftAt(vec2 spot) {
  vec2 s = (spot * 2. - 1.) * uLens;
  vec3 p = uEye + (uForward + uRight * s.x + uUp * s.y) * awayAt(spot);
  p -= uHeldStep * smoothstep(uHeld.w * 1.25, uHeld.w, length(p - uHeld.xyz));
  vec4 old = uBefore * vec4(p, 1.);
  vec2 drift = spot - (old.xy / max(old.w, .05) * .5 + .5), wide = drift * vec2(1.7778, 1.);
  return drift * min(1., uMost / max(length(wide), 1e-5));
}
void main() {
  vec2 drift = driftAt(vSpot);
  float grain = speckle(gl_FragCoord.xy), total = 0.;
  vec4 sum = vec4(0);
  for (int i = 0; i < 13; i++) {
    float share = (float(i) + grain) / 13. - .5;
    vec4 c = textureLod(uTexture, clamp(vSpot + drift * share, .0005, .9995), 0.);
    float weight = 1. / (1. + .12 * max(c.r, max(c.g, c.b)));
    sum += c * weight;
    total += weight;
  }
  oColor = sum / total;
}`;
