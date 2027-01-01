import { FLAT_SHARE, LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { COVER, EVENING } from './evening.js';

const PATCH = `
uniform sampler2D uGround, uIronPaint, uMirror;
uniform vec4 uPatch, uIronPatch, uMirrorSet, uPool;
uniform vec3 uEye, uRight, uForward, uGlowColor, uHotColor, uRimColor, uSandDark, uSandLight, uEdgeColor;
`;

export const FLOOR_FRAGMENT = `${HEAD}
in vec3 vPoint;
out vec4 oColor;
${PATCH}${NOISE}${FLAT_SHARE}${LIGHT}${EVENING}${COVER}
uniform vec4 uSlit;
uniform vec3 uSlitWay;
vec3 mirrored(vec2 at, float rough, float turn) {
  vec3 sum = vec3(0);
  float total = 0.;
  for (int i = 0; i < 7; i++) {
    float step_ = (float(i) + fract(turn * .159)) / 7. - .5, weight = 1. - abs(step_) * 1.4;
    sum += min(textureLod(uMirror, clamp(at + vec2(sin(turn + float(i) * 2.4) * .22, step_) * rough, .002, .998), 0.).rgb, vec3(7.)) * weight;
    total += weight;
  }
  return sum / total;
}
void main() {
  vec2 out_ = vPoint.xz - uPool.xy;
  float reach = length(out_);
  vec3 flat_ = texture(uGround, (vPoint.xz - uPatch.xy) / uPatch.zw).rgb;
  if (reach > uPool.z) {
    if (uPlain < .5) discard;
    oColor = vec4(flat_, 1.);
    return;
  }
  if (uPlain > .999) { oColor = vec4(flat_, 1.); return; }
  vec2 at = (vPoint.xz - uIronPatch.xy) / uIronPatch.zw;
  vec3 paint = texture(uIronPaint, at).rgb;
  float far = length(vPoint - uEye), near = smoothstep(60., 5., far), turn = speckle(gl_FragCoord.xy) * 6.2832;
  float tone = dot(paint, vec3(.33)), px = 1.6 / 2048.;
  vec2 slope = vec2(dot(textureLod(uIronPaint, at + vec2(px, 0.), 1.).rgb, vec3(.33)) - tone, dot(textureLod(uIronPaint, at + vec2(0., px), 1.).rgb, vec3(.33)) - tone);
  vec3 rough = layered3(vec3(vPoint.xz * 1.7, 2.), 4) - .46, fine = noise3(vec3(vPoint.xz * 11., 4.)) - .5;
  vec3 n = normalize(vec3(rough.x * .16 - slope.x * 7. * near + fine.x * .08 * near, 1., rough.y * .16 - slope.y * 7. * near + fine.y * .08 * near));
  float sandy = smoothstep(.50, .66, layered(vec3(vPoint.xz * .24, 8.), 4) + .16 * smoothstep(uPool.z * .55, uPool.z, reach) + fine.z * .06);
  vec3 iron = paint * (.75 + .8 * (rough.z + .4)) * 1.15, base = mix(iron, mix(uSandDark, uSandLight, .35 + rough.z) * (.9 + fine.x * .4), sandy * .72);
  vec3 view = normalize(uEye - vPoint), r = reflect(-view, n);
  float d = max(dot(n, uKey), 0.), open = keyShade(vPoint, vec3(0., 1., 0.), turn), rest = restShade(vPoint), cover = coverOf(vPoint);
  float grazing = pow(1. - clamp(dot(view, n), 0., 1.), 3.), shine = (.10 + .62 * grazing) * (1. - sandy * .85) * (.55 + .9 * noise(vec3(vPoint.xz * .8, 6.)));
  vec3 c = base * (uKeyColor * d * open * cover + uAmbient * 1.5 * rest * mix(.3, 1., cover) + rolled(lampLight(vPoint, n, .25, true), 3.) * 1.6);
  vec2 bend = vec2(dot(n, uRight), dot(n, normalize(vec3(uForward.x, 0., uForward.z) + 1e-5))) * vec2(.16, .3);
  vec3 seen = uMirrorSet.z > 0. ? mirrored(gl_FragCoord.xy * uMirrorSet.xy + bend, .05, turn) : evening(r) * mix(.4, 1., cover);
  c += seen * shine * uMirrorSet.w * mix(.6, 1., rest);
  c += uKeyColor * open * cover * pow(max(dot(n, normalize(uKey + view)), 0.), 70.) * .7 * (1. - sandy);
  vec3 moon = normalize(uMoonDir + view);
  c += uMoonColor * cover * pow(max(dot(n, moon), 0.), 120.) * .5 * (1. - sandy * .8);
  for (int i = 0; i < 2; i++) if (uLamp[i].w > 0.) {
    vec3 to = uLamp[i].xyz - vPoint;
    c += uLampColor[i] * uLamp[i].w * pow(max(dot(n, normalize(normalize(to) + view)), 0.), 34.) * .2 * (1. - sandy * .7) / (dot(to, to) + 8.);
  }
  if (uSlit.w > 0.) {
    vec2 from = vPoint.xz - uSlit.xy;
    float aside = abs(dot(from, vec2(-uSlitWay.z, uSlitWay.x))) + (noise(vec3(vPoint.xz * 1.3, 3.)) - .5) * .25, lane = smoothstep(uSlit.z + .12, uSlit.z - .05, aside);
    c = mix(c, uHotColor * .25 * uSlit.w, lane * .9);
    c += (uHotColor * exp(-aside * aside * 26.) * 4. + uGlowColor * exp(-aside * 1.3) * .9) * uSlit.w;
  }
  c += uRimColor * smoothstep(uPool.z - .4, uPool.z - .05, reach) * .10 * cover;
  oColor = vec4(mix(hazed(c, vPoint, uEye), flat_, uPlain), 1.);
}`;

export const SAND_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
uniform mat4 uMatrix;
uniform vec4 uPool;
uniform float uTall;
out vec3 vPoint, vNormal;
void main() {
  vPoint = vec3(aPoint.x + uPool.x, aPoint.y * uTall - .02, aPoint.z + uPool.y);
  vNormal = aNormal;
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const SAND_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal;
out vec4 oColor;
${PATCH}${NOISE}${FLAT_SHARE}${LIGHT}${EVENING}${COVER}
void main() {
  vec3 flat_ = texture(uGround, (vPoint.xz - uPatch.xy) / uPatch.zw).rgb;
  if (uPlain > .999) { oColor = vec4(flat_, 1.); return; }
  float far = length(vPoint - uEye), near = smoothstep(70., 6., far), reach = length(vPoint.xz - uPool.xy);
  vec2 q = vPoint.xz + (noise3(vec3(vPoint.xz * .12, 2.)).xy - .5) * 7.;
  float wave = sin(q.x * .9 + q.y * 2.3 + 2.4 * noise(vec3(q * .3, 5.))), fine = noise(vec3(vPoint.xz * 9., 1.));
  vec3 rough = layered3(vec3(vPoint.xz * .5, 3.), 4) - .46;
  vec3 n = normalize(vNormal + vec3(.22 * cos(q.x * .9 + q.y * 2.3) * near + rough.x * .5, 0., .5 * cos(q.x * .9 + q.y * 2.3) * near * .5 + rough.y * .5));
  vec3 base = mix(uSandDark, uSandLight, clamp(.42 + rough.z * 1.3 + wave * .14 * near + (fine - .5) * .3 * near, 0., 1.));
  float d = dot(n, uKey), cover = coverOf(vPoint), under = mix(.45, 1., smoothstep(uPool.z, uPool.z + 5., reach));
  vec3 view = normalize(uEye - vPoint);
  vec3 c = base * (uKeyColor * max(d, 0.) * cover * 1.25 + uAmbient * 1.5 * under * mix(.3, 1., cover) + uRimColor * .3 * pow(1. - max(dot(n, view), 0.), 3.) * cover + rolled(lampLight(vPoint, n, .3, false), 2.) * 1.4);
  c += uMoonColor * step(.985, hash3(floor(vPoint * 14.)).x) * near * .18 * cover;
  c += uSkyLow * smoothstep(90., 420., far) * .25;
  oColor = vec4(mix(hazed(c, vPoint, uEye), flat_, uPlain), 1.);
}`;

export const WALL_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
uniform mat4 uMatrix;
uniform vec4 uPool;
uniform float uTall;
out vec3 vPoint, vNormal;
void main() {
  vPoint = vec3(aPoint.x * uPool.z + uPool.x, -aPoint.y * 3.6 * uTall, aPoint.z * uPool.z + uPool.y);
  vNormal = vec3(aPoint.x, 0., aPoint.z);
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const WALL_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal;
out vec4 oColor;
uniform vec3 uIron, uRust;
${PATCH}${NOISE}${FLAT_SHARE}${LIGHT}${EVENING}${COVER}
void main() {
  vec3 rough = layered3(vPoint * 1.3, 4) - .46, n = normalize(vNormal + rough * .5), view = normalize(uEye - vPoint);
  vec3 base = mix(uIron * 1.3, uRust, smoothstep(-.02, .16, rough.z)) * (.8 + rough.x);
  base *= 1. - smoothstep(.06, .02, abs(vPoint.y + .5)) * .7;
  float cover = coverOf(vPoint);
  vec3 c = base * (uKeyColor * max(dot(n, uKey), 0.) * cover + mix(uBounce, uAmbient, .5) * 1.6 + rolled(lampLight(vPoint, n, .2, false), 2.));
  c += uRimColor * smoothstep(-.16, .0, vPoint.y) * .22 * cover;
  oColor = vec4(hazed(c, vPoint, uEye), 1.);
}`;
