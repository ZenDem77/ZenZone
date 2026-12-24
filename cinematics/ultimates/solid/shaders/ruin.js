import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from './light.js';

const { most, taper, steps } = SOLID_ULTIMATE.ruin;
const number = (value) => value.toFixed(3);

export const PIT = `
uniform vec4 uRuin, uBowls[${most.bowls}], uCuts[${most.cuts}], uCutShapes[${most.cuts}];
uniform float uBowlCount, uCutCount, uDeepest;
vec2 pit(vec2 at) {
  vec2 off = at - uRuin.xy;
  if (uRuin.w <= 0. || dot(off, off) > uRuin.z * uRuin.z) return vec2(0);
  vec2 q = at + (noise3(vec3(at * .85, 3.)).xy - .5) * .8 + (noise3(vec3(at * 3.3, 9.)).xy - .5) * .34;
  float deep = 0., near = 0.;
  for (int i = 0; i < ${most.bowls}; i++) {
    if (float(i) >= uBowlCount) break;
    vec4 bowl = uBowls[i];
    float far = length(q - bowl.xy), s = far / max(bowl.z, .001);
    deep = max(deep, bowl.w * pow(max(1. - s * s, 0.), .55));
    near = max(near, exp(-max(far - bowl.z, 0.) * 1.5 / (.4 + bowl.z * .25)) * smoothstep(0., .4, bowl.z));
  }
  for (int i = 0; i < ${most.cuts}; i++) {
    if (float(i) >= uCutCount) break;
    vec2 a = uCuts[i].xy, d = uCuts[i].zw - a;
    float t = clamp(dot(q - a, d) / max(dot(d, d), .001), 0., 1.), side = length(q - a - d * t);
    float wide = uCutShapes[i].x * pow(min(1., (1. - t) / ${number(taper[1])}), .7) * mix(pow(min(1., t / ${number(taper[0])}), .7), 1., uCutShapes[i].z);
    deep = max(deep, uCutShapes[i].y * smoothstep(1., .35, side / max(wide, .001)));
    near = max(near, exp(-max(side - wide, 0.) * 1.5) * smoothstep(0., .25, wide));
  }
  return vec2(deep, near);
}
`;

export const SOIL = `
uniform vec3 uSoil;
uniform float uMelt;
vec3 soilAt(vec3 p, float deep) {
  vec3 rough = layered3(p * vec3(1.6, 2.6, 1.6), 4) - .47;
  float band = .5 + .5 * sin(deep * 7. + rough.x * 9.);
  vec3 stone = mix(uSoil * vec3(.62, .5, .42), uSoil, smoothstep(.15, 1.3, deep + rough.y));
  return stone * (.62 + .5 * band + rough.z * 1.3);
}
`;

export const HOLLOW = `
uniform float uSteps;
vec3 hollow(vec3 top, vec3 dir) {
  float size = uDeepest / max(-dir.y, .10) / uSteps, far = 0., last = 0.;
  size = min(size, 1.6);
  for (int i = 0; i < ${steps.rich}; i++) {
    if (float(i) >= uSteps) break;
    far += size;
    vec3 p = top + dir * far;
    if (-p.y >= pit(p.xz).x) break;
    last = far;
  }
  for (int i = 0; i < 4; i++) {
    float middle = (last + far) * .5;
    vec3 p = top + dir * middle;
    if (-p.y >= pit(p.xz).x) far = middle; else last = middle;
  }
  vec3 p = top + dir * far;
  float deep = max(-p.y, 0.), here = pit(p.xz).x;
  vec3 rough = layered3(p * 2.3, 3) - .45;
  vec2 slope = vec2(pit(p.xz + vec2(.14, 0.)).x, pit(p.xz + vec2(0., .14)).x) - here;
  vec3 n = normalize(vec3(slope.x, .14, slope.y) + rough * .22), light = uKeyColor * max(dot(n, uKey), 0.) * exp(-deep * 1.1) * .8;
  light += mix(uBounce, uAmbient, n.y * .5 + .5) * exp(-deep * .55) + lampLight(p, n, .25, false) * .7;
  vec3 c = soilAt(p, deep) * light;
  float floor_ = smoothstep(.45, .98, deep / uDeepest), boil = noise(vec3(p.xz * 1.1, uTime * 2.6 + deep)), vein = cells(vec3(p.xz * .55, deep * .5) + rough * 1.6).x + noise(p * 1.4) * .10;
  float heat = floor_ * (.35 + boil) + smoothstep(.12, .02, vein) * smoothstep(.2, .8, deep / uDeepest) * .75;
  c += (mix(uGlowColor, uHotColor, smoothstep(.55, 1.3, heat)) * heat * heat + uGlowColor * exp(-(uDeepest - deep) * .9) * .14) * uMelt;
  return c;
}
`;

const SLAB = `
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aHome;
layout(location = 3) in vec4 aMove;
layout(location = 4) in vec4 aTurn;
uniform mat4 uMatrix;
uniform vec4 uStand, uFling, uVeil;
uniform vec3 uEye;
uniform float uTime;
vec2 stood(vec2 q) { return uStand.xy + vec2(q.x * uStand.z + q.y * uStand.w, q.y * uStand.z - q.x * uStand.w); }
vec3 spun(vec3 v, vec3 axis, float angle) { return v * cos(angle) + cross(axis, v) * sin(angle) + axis * dot(axis, v) * (1. - cos(angle)); }
float unveiled(vec3 at) {
  if (uVeil.w <= 0.) return 1.;
  vec3 goal = uVeil.xyz - uEye, away = at - uEye;
  float share = dot(away, goal) / dot(goal, goal), wide = uVeil.w * clamp(share, 0., 1.);
  float aside = share > 0. && share < 1. ? smoothstep(wide * .75, wide + .01, length(away - goal * share)) : 1.;
  return aside * smoothstep(1.4, 3.4, length(away));
}
vec3 flung(out vec3 normal) {
  float age = uTime - aHome.z, share = 1. - exp(-age * 17.) * cos(age * 19.), far = (1. - exp(-uFling.x * age)) / uFling.x;
  vec3 axis = normalize(aTurn.xyz + 1e-4), shift = vec3(aMove.x, aMove.z, aMove.y) * mix(far, share, aHome.w);
  shift.y -= (1. - aHome.w) * uFling.y * .5 * age * age;
  float angle = aTurn.w * mix((1. - exp(-uFling.z * age)) / uFling.z, share, aHome.w);
  vec3 middle = vec3(aHome.x, 0., aHome.y) + shift, p = spun(aPoint + vec3(0., .2, 0.), axis, angle) - vec3(0., .2, 0.);
  normal = spun(aNormal, axis, angle);
  float swirl = uFling.w * age * (1. - aHome.w) / (.6 + length(middle.xz + p.xz) * .12);
  mat2 round_ = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl));
  p = middle + p * mix(unveiled(vec3(stood(round_ * middle.xz), middle.y).xzy), 1., aHome.w);
  p.xz = round_ * p.xz;
  normal.xz = round_ * normal.xz;
  p.xz = stood(p.xz);
  normal.xz = stood(normal.xz) - uStand.xy;
  return p;
}
bool resting() { return uTime <= aHome.z || uTime > aMove.w; }
`;

export const SLAB_VERTEX = `${HEAD}${SLAB}
out vec3 vPoint, vNormal, vLocal;
out vec2 vHome;
flat out float vTop;
void main() {
  if (resting()) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vPoint = flung(vNormal);
  vLocal = aPoint + vec3(aHome.x, 0., aHome.y);
  vHome = stood(aHome.xy + aPoint.xz);
  vTop = step(.9, aNormal.y);
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const SLAB_CAST_VERTEX = `${HEAD}${SLAB}
void main() {
  vec3 normal;
  gl_Position = resting() ? vec4(2., 2., 2., 1.) : uMatrix * vec4(flung(normal), 1.);
}`;

export const SLAB_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vLocal;
in vec2 vHome;
flat in float vTop;
out vec4 oColor;
uniform vec3 uEye, uGlowColor, uHotColor;
uniform sampler2D uGround;
uniform vec4 uPatch;
${NOISE}${FLAT_SHARE}${LIGHT}${SOIL}
void main() {
  vec3 n = normalize(vNormal), rough = layered3(vLocal * 2.7, 3) - .45, base = texture(uGround, (vHome - uPatch.xy) / uPatch.zw).rgb;
  float deep = max(-vLocal.y, 0.), turn = speckle(gl_FragCoord.xy) * 6.2832;
  vec3 paint = mix(soilAt(vLocal, deep * 1.6), base * (.8 + rough.z * 1.2), max(vTop, smoothstep(.16, .05, deep + rough.x * .16)));
  vec3 bumped = normalize(n + rough * mix(.75, .4, vTop));
  vec3 c = paint * (uKeyColor * max(dot(bumped, uKey), 0.) * keyShade(vPoint, n, turn) + mix(uBounce, uAmbient, bumped.y * .5 + .5) + lampLight(vPoint, bumped, .14, false));
  float under = smoothstep(.35, -.8, n.y) * (1. - vTop), low = exp(-max(vPoint.y, 0.) * .55);
  c += uGlowColor * under * low * uMelt * .16 * (.4 + rough.y + .5);
  c += mix(uGlowColor, uHotColor, .3) * smoothstep(.09, .0, cells(vLocal * 1.5).x) * (1. - vTop) * uMelt * .22 * low;
  oColor = vec4(mix(hazed(c, vPoint, uEye), mix(uSoil * .7, base, max(vTop, .3)), uPlain), 1.);
}`;
