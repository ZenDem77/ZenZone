import { FLAT_SHARE, LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { EVENING } from './evening.js';

export const STEEL_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aSpot;
uniform mat4 uMatrix, uModel;
uniform vec2 uShape;
uniform float uGrow;
out vec3 vNormal, vPoint, vLocal;
out vec2 vSpot;
void main() {
  vec3 p = aPoint + aNormal * uGrow;
  if (aSpot.y < 1.5) p.z = p.z * uShape.x + (1. - uShape.y) * .24 * p.x * p.x;
  vec4 world = uModel * vec4(p, 1.);
  vNormal = mat3(uModel) * aNormal;
  vPoint = world.xyz;
  vLocal = aPoint;
  vSpot = aSpot;
  gl_Position = uMatrix * world;
}`;

export const STEEL_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uEye, uRimColor, uGlowColor, uHotColor, uEdgeColor, uIron, uFacet, uRust, uFace, uFaceColor;
uniform vec4 uSteel;
uniform float uGrowth;
${NOISE}${FLAT_SHARE}${LIGHT}${EVENING}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  float hub = step(1.5, vSpot.y), t = vSpot.x, s = vSpot.y, old = uSteel.w, fine = clamp(uGrowth * .12, 1., 5.);
  float away = length(vPoint - uEye), near = smoothstep(110., 12., away);
  vec3 grain = vec3(vLocal.x * 7., vLocal.y * 4., vLocal.z * 46.) * fine;
  float brushed = noise(grain) * .6 + noise(grain * vec3(2.7, 1., 2.3)) * .4, hammered = layered(vLocal * 9. * fine, 3), worn = layered(vLocal * 4. + 3., 4);
  vec3 rough = noise3(vLocal * vec3(14., 6., 22.) * fine) - .5;
  n = normalize(n + rough * mix(.05, .20, old) * mix(.35, 1., near) + (brushed - .5) * .07 * near);
  float bevel = (1. - hub) * smoothstep(.72, .78, s), groove = (1. - hub) * smoothstep(.055, .035, abs(s - .5));
  vec3 base = mix(uIron, uFacet, clamp(bevel * .9 + (hammered - .4) * .9, 0., 1.)) * (.62 + .76 * brushed);
  base = mix(base, uRust * (.5 + worn), smoothstep(.42, .62, worn) * (.12 + .75 * old));
  base *= 1. - groove * .6;
  float panel = (1. - hub) * max(smoothstep(.012, .004, abs(fract(t * 6. + .2) - .5) / 6.) * step(s, .7), 0.);
  base *= 1. - panel * .6 * near;
  if (hub > .5) {
    float a = atan(vLocal.z, vLocal.x) / 6.28318, teeth = smoothstep(.16, .12, abs(fract(a * 16.) - .5)) * step(.5, t) * step(t, .72);
    base *= 1. - teeth * .7;
  }
  float turn = speckle(gl_FragCoord.xy) * 6.2832, open = keyShade(vPoint, n, turn), d = dot(n, uKey);
  vec3 r = reflect(-v, n), h = normalize(uKey + v);
  float edge = 1. - max(dot(n, v), 0.), fresnel = .12 + .26 * pow(edge, 4.), polish = mix(1., .3, old);
  vec3 c = base * (uKeyColor * (max(d, 0.) * .8 + smoothstep(-.1, .2, d) * .2) * open + mix(uBounce, uAmbient, n.y * .5 + .5) * 1.3 + uFaceColor * max(dot(n, uFace), 0.) * .5);
  c += evening(r) * fresnel * polish * (.25 + .6 * brushed * brushed);
  c += uKeyColor * open * pow(max(dot(n, h), 0.), 60.) * .22 * polish;
  c += base * rolled(lampLight(vPoint, n, .2, false), 1.1) * 1.9;
  c += uRimColor * pow(edge, 3.) * .28 * polish * smoothstep(-.6, .4, d);
  float heat = uSteel.x, run = noise(vec3(t * 9. - uTime * 7., s * 3., 1.)), flow = .55 + .9 * run * run;
  if (hub < .5) {
    float vein = exp(-pow((s - .5) * 24., 2.)), lit = smoothstep(heat * 1.12 + .001, heat * .9, t) * step(.001, heat);
    c += (uGlowColor * 2.6 * vein + uHotColor * pow(vein, 5.) * 1.5) * lit * flow * (1. - old) * uSteel.z;
    c += uGlowColor * exp(-t * 4.2) * heat * .5 * (1. - old) * (.3 + .7 * hammered) * uSteel.z;
    float rim = smoothstep(.925, .985, s), halo = smoothstep(.72, 1., s);
    c += uEdgeColor * (rim * (2.6 + 1.5 * run) + halo * halo * .22) * uSteel.y;
  } else {
    float core = smoothstep(.34, .22, t), ring = smoothstep(.07, .03, abs(t - .44));
    c += (uHotColor * core * 2.6 + uGlowColor * (core + ring * 2.4)) * heat * flow * uSteel.z;
    c += uEdgeColor * smoothstep(.05, .02, abs(t - .955)) * uSteel.y * 1.6;
  }
  oColor = vec4(mix(hazed(c, vPoint, uEye), base * 3., uPlain), 0.);
}`;

export const STEEL_EDGE = `${HEAD}
in vec3 vPoint;
out vec4 oColor;
uniform vec3 uEdgeColor;
void main() { oColor = vec4(uEdgeColor, 0.); }`;

export const TRAIL_VERTEX = `${HEAD}
layout(location = 0) in vec2 aSpot;
uniform mat4 uMatrix, uModel;
uniform vec4 uTrail;
out vec2 vSpot;
out vec3 vPoint;
out float vReach;
void main() {
  float angle = uTrail.x - uTrail.y * aSpot.x, far = mix(uTrail.z - uTrail.w * pow(1. - aSpot.x, 1.4), uTrail.z, aSpot.y);
  vec4 world = uModel * vec4(cos(angle) * far, 0., sin(angle) * far, 1.);
  vSpot = aSpot;
  vReach = far;
  vPoint = world.xyz;
  gl_Position = uMatrix * world;
}`;

export const TRAIL_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec3 vPoint;
in float vReach;
out vec4 oColor;
uniform vec3 uEdgeColor, uGlowColor, uHotColor, uEye;
uniform vec2 uTrailSet;
uniform float uTime;
${NOISE}
void main() {
  float a = vSpot.x, s = vSpot.y;
  float lines = noise(vec3(vReach * 70., a * 2.2 - uTime * 3., uTrailSet.y)) * .6 + noise(vec3(vReach * 190., a * 3.6, uTrailSet.y + 5.)) * .4;
  float body = pow(1. - a, 1.6) * smoothstep(0., .22, s) * smoothstep(.0, .03, a), rim = smoothstep(.72, .99, s);
  float wet = smoothstep(.34, .78, lines) * .85 + rim * 1.5;
  vec3 c = mix(uGlowColor * 1.1, uEdgeColor, clamp(rim + lines * .9 - a * .55, 0., 1.));
  oColor = vec4(c * body * wet * uTrailSet.x, 1.);
}`;
