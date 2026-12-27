import { AGX } from '../../morning/solid/shaders/air.js';
import { HEAD } from '../../worldEnd/solid/shaders/common.js';

export const SHRINK = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uCut;
void main() {
  vec3 sum = vec3(0);
  for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) {
    vec3 c = min(textureLod(uTexture, vSpot + (vec2(x, y) - 1.5) * uStep, 0.).rgb, vec3(24.));
    if (uCut > 0.) c *= smoothstep(uCut * .5, uCut * 2., max(c.r, max(c.g, c.b)));
    sum += c;
  }
  oColor = vec4(sum / 16., 1.);
}`;

export const GROW = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uGain;
void main() {
  vec3 sum = vec3(0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) sum += textureLod(uTexture, vSpot + vec2(x, y) * uStep, 0.).rgb * float((2 - abs(x)) * (2 - abs(y)));
  oColor = vec4(sum / 16. * uGain, 1.);
}`;

export const FINISH = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uGlow;
uniform float uExposure, uBloom, uEdge, uGrain, uSplit, uRush, uInk, uInkSeed, uFade;
uniform vec2 uFocus;
uniform vec3 uPaper, uLine, uHalf;
${AGX}
vec3 seen(vec2 spot) { return textureLod(uTexture, clamp(spot, .0005, .9995), 0.).rgb; }
vec3 rushed(vec2 spot) {
  if (uRush <= .001) return seen(spot);
  vec3 sum = vec3(0);
  float start = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  for (int i = 0; i < 10; i++) sum += seen(mix(spot, vec2(.5), uRush * (float(i) + start) / 10.));
  return sum / 10.;
}
float bit(float n) { return fract(sin(n * 91.7) * 43758.5); }
vec3 inked(vec2 spot) {
  vec3 c = seen(spot);
  float man = 1. - textureLod(uTexture, spot, 0.).a, rim = smoothstep(.10, .30, max(c.r, c.b)) * man;
  vec2 p = (spot - uFocus) * vec2(1.78, 1.);
  float turn = atan(p.y, p.x) / 6.2832 + .5, far = length(p), rays = 0.;
  for (int i = 0; i < 2; i++) {
    float many = i == 0 ? 64. : 150., cell = floor(turn * many), side = abs(fract(turn * many) - .5) * 2., pick = bit(cell + uInkSeed * 13. + float(i) * 77.);
    rays = max(rays, step(.45, pick) * smoothstep(.02, -.02, side - (far - .26 - .42 * bit(cell + 5. + uInkSeed)) * (1.1 + pick)));
  }
  vec3 page = mix(uPaper, uLine, rays);
  page = mix(page, uHalf, smoothstep(.42, .0, far) * step(.5, fract((gl_FragCoord.x + gl_FragCoord.y) * .125)) * .35 * (1. - rays));
  page = mix(page, mix(uLine, uHalf, rim), man);
  return page;
}
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  if (uInk > .5) { oColor = vec4(inked(vSpot), 1.); return; }
  vec2 middle = vSpot - .5;
  float r2 = dot(middle, middle);
  vec2 shift = middle * r2 * uSplit;
  vec3 c = uRush > .001 ? rushed(vSpot) : vec3(seen(vSpot + shift).r, seen(vSpot).g, seen(vSpot - shift).b);
  c += textureLod(uGlow, vSpot, 0.).rgb * uBloom;
  c *= uExposure * mix(1., smoothstep(.62, .12, length(middle * vec2(1., .86))), uEdge);
  c = agx(c);
  c += (grain(gl_FragCoord.xy) + grain(gl_FragCoord.yx + 31.7) - 1.) * uGrain;
  oColor = vec4(c * uFade, 1.);
}`;
