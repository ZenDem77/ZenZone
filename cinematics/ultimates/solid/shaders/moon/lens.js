import { HEAD } from '../../../../worldEnd/solid/shaders/common.js';
import { DEPTH } from '../../../../morning/solid/shaders/air.js';
import { SAFE_NOISE } from '../../../../morning/solid/shaders/light.js';
import { finishOf } from '../finish.js';

export const MOTION = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec3 uEye, uRight, uUp, uForward;
uniform vec2 uLens;
uniform mat4 uBefore;
uniform float uTime, uMost;
${SAFE_NOISE}${DEPTH}
vec2 driftAt(vec2 spot) {
  vec2 s = (spot * 2. - 1.) * uLens;
  vec4 old = uBefore * vec4(uEye + (uForward + uRight * s.x + uUp * s.y) * awayAt(spot), 1.);
  vec2 drift = spot - (old.xy / max(old.w, .05) * .5 + .5);
  return drift * min(1., uMost / max(length(drift * vec2(1.7778, 1.)), 1e-5));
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

export const MOON_FINISH = finishOf({
  given: `
uniform sampler2D uRays, uStreak;
uniform vec3 uShine, uShineTint;
`,
  added: `c += (textureLod(uRays, spot, 0.).rgb * uShine.x + textureLod(uStreak, spot, 0.).rgb * uShine.y) * uShineTint;
  `,
});
