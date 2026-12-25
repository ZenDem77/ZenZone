import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { AGX, DEPTH } from '../../../morning/solid/shaders/air.js';
import { SAFE_NOISE } from '../../../morning/solid/shaders/light.js';

export const BLEND = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uAir;
${DEPTH}
void main() {
  vec2 size = vec2(textureSize(uAir, 0)), at = vSpot * size - .5, base = floor(at), f = at - base;
  float here = awayAt(vSpot), total = 0.;
  vec4 air = vec4(0);
  for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) {
    vec2 spot = (base + vec2(x, y) + .5) / size;
    float weight = (x == 0 ? 1. - f.x : f.x) * (y == 0 ? 1. - f.y : f.y) / (.02 + abs(awayAt(spot) - here) / here) + 1e-5;
    air += textureLod(uAir, spot, 0.) * weight;
    total += weight;
  }
  air /= total;
  oColor = vec4(textureLod(uTexture, vSpot, 0.).rgb * air.a + air.rgb, textureLod(uTexture, vSpot, 0.).a);
}`;

export const finishOf = ({ given = '', added = '' } = {}) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uGlow;
uniform float uTime, uExposure, uBloom, uEdge, uGrain, uSplit, uSharp, uPlain, uRush, uHush;
uniform vec2 uCenter;
uniform vec4 uRing, uTear;
uniform vec3 uTearColor, uHushTint;
uniform vec4 uSlits[3];
${given}${NOISE}${SAFE_NOISE}${AGX}
vec3 seen(vec2 spot) { return textureLod(uTexture, clamp(spot, .0005, .9995), 0.).rgb; }
vec3 parted(vec2 spot, vec2 shift) { return vec3(seen(spot + shift).r, seen(spot).g, seen(spot - shift).b); }
float seam(float x) {
  float jag = abs(fract(x * 5.3) - .5) * .075 + abs(fract(x * 12.7 + .3) - .5) * .034;
  return .74 - x * .48 + jag - .04;
}
void main() {
  vec2 spot = vSpot, away = spot - uCenter, wide = away * vec2(1.7778, 1.);
  float far = length(wide), gash = 0.;
  if (uTear.x > 0.) {
    float side = (1. - spot.y) - seam(spot.x);
    gash = smoothstep(uTear.x * .85, uTear.x * .35, abs(side));
    spot += (side > 0. ? 1. : -.35) * vec2(-uTear.x, uTear.x * .8);
  }
  for (int i = 0; i < 3; i++) if (abs(uSlits[i].w) > .0001) {
    float aside = dot(wide, uSlits[i].xy) - uSlits[i].z;
    spot += vec2(-uSlits[i].y, uSlits[i].x) * vec2(.5625, 1.) * uSlits[i].w * (aside > 0. ? 1. : -1.);
    gash = max(gash, smoothstep(abs(uSlits[i].w) * .10, abs(uSlits[i].w) * .03, abs(aside)));
  }
  if (uRing.w > 0.) spot += normalize(away + 1e-5) * exp(-pow((far - uRing.x) / uRing.y, 2.)) * uRing.z * uRing.w;
  vec2 middle = vSpot - .5, px = 1. / vec2(textureSize(uTexture, 0));
  float r2 = dot(middle, middle);
  vec2 shift = middle * r2 * uSplit;
  vec3 c;
  if (uRush > .0005) {
    float jitter = speckle(gl_FragCoord.xy);
    c = vec3(0);
    for (int i = 0; i < 14; i++) {
      float share = (float(i) + jitter) / 14.;
      c += parted(spot - away * share * uRush * smoothstep(.03, .6, far), shift * (1. + share));
    }
    c /= 14.;
  } else {
    c = parted(spot, shift);
    vec3 around = (seen(spot + vec2(px.x, 0.)) + seen(spot - vec2(px.x, 0.)) + seen(spot + vec2(0., px.y)) + seen(spot - vec2(0., px.y))) * .25;
    c = max(c + clamp((c - around) * uSharp, -c * .25, c * .25 + .02) * (1. - uPlain), 0.);
  }
  vec3 plain = mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += textureLod(uGlow, spot, 0.).rgb * uBloom * (1. + uHush * .5);
  ${added}float light = dot(c, vec3(.3, .55, .15));
  c = mix(light * uHushTint, c, 1. - uHush * .42 * (1. - smoothstep(.10, .7, light)));
  c = agx(c * uExposure * (1. - r2 * (uEdge + uHush * .9)));
  c = mix(c, uTearColor, gash);
  c += (mixed(vec3(gl_FragCoord.xy, floor(uTime * 24.))).x - .5) * uGrain;
  oColor = vec4(mix(c, clamp(plain, 0., 1.), uPlain), 1.);
}`;

export const FINISH = finishOf();
