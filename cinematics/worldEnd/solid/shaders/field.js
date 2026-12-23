import { HEAD, NOISE } from './common.js';
import { NIGHT_LIGHT } from './night.js';
import { TURN } from './solids.js';

export const LIFT = `
uniform float uPull;
float riseFor(float delay) { float s = max(uPull - delay, 0.); return s * s * 1.05 + s * .25 * smoothstep(0., .5, s) + s * s * s * 1.15; }
vec3 liftOff(vec3 p, vec4 plate, out mat3 turn) {
  float s = max(uPull - plate.z, 0.);
  vec3 axis = vec3(fract(plate.w * 7.13) - .5, (fract(plate.w * 3.7) - .5) * .7, fract(plate.w * 11.9) - .5);
  turn = turnBy(axis, .20 * s * s * smoothstep(0., .02, plate.z) * (.35 + fract(plate.w * 5.3)));
  vec3 pivot = vec3(plate.x, -1., plate.y), spread = vec3(plate.x, 0., plate.y) * .045 * s * s;
  return turn * (p - pivot) + pivot + spread + vec3(0., riseFor(plate.z), 0.);
}
`;

export const GRASS_VERTEX = `${HEAD}
layout(location = 0) in vec2 aBlade;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iTurn;
layout(location = 4) in vec4 iPlate;
uniform mat4 uMatrix;
uniform float uTime, uTall, uWind;
uniform vec3 uEye;
uniform sampler2D uRoom;
out float iHeight, iTone;
out vec3 vPoint, vColor;
${TURN}${LIFT}
void main() {
  float h = aBlade.y, size = iPlace.w * uTall * (1. - smoothstep(.5, 1.7, uPull) * step(iPlate.w, .001)), near = length(iPlace.xyz - uEye);
  float clear = mix(1., smoothstep(1.2, 3., near), step(.01, uPull)), width = .032 * (1. + near * .05) * smoothstep(0., .3, uTall) * clear;
  size *= clear;
  vec3 side = vec3(cos(iTurn.x), 0., sin(iTurn.x)), lean = vec3(sin(iTurn.y), 0., cos(iTurn.y) * .6 + .35) * iTurn.z;
  float gust = sin(iPlace.x * .55 + iPlace.z * .4 - uTime * 2.2) * .12 + sin(iPlace.x * .21 - iPlace.z * .33 + uTime * 3.4) * .07 * uWind;
  vec3 bend = (lean + vec3(gust, 0., gust * .4 + uWind * .32)) * (1. - smoothstep(0., .5, uPull) * .8);
  vec3 p = iPlace.xyz + side * aBlade.x * width * (1. - h * .92) + vec3(0, 1, 0) * h * size + bend * h * h * size;
  vec2 room = (iPlace.xz * 26.6667 + vec2(640., 540.)) / vec2(1280., 720.);
  vec3 paint = textureLod(uRoom, 1. - abs(fract(room * .5) * 2. - 1.), 5.).rgb;
  if (uPull > 0.) {
    if (iPlate.w > 0.) {
      mat3 turn;
      p = liftOff(p, iPlate, turn);
    }
    float loose = max(uPull - .25 - iTurn.w * 2.4, 0.) * step(.35, fract(iTurn.w * 37.));
    p = mix(p, iPlace.xyz + turnBy(vec3(iTurn.xy - 3., 1.), loose * (2. + iTurn.w * 3.)) * (p - iPlace.xyz), step(1e-4, loose));
    p = mix(p, iPlace.xyz, smoothstep(0., 1.4, loose) * .72 + .28 * step(.3, loose) * step(length(iPlace.xyz + vec3(0., loose * loose * (1.4 + iTurn.w), 0.) - uEye), 5.));
    p += vec3(sin(iTurn.x * 3.) * loose * .7, loose * loose * (1.4 + iTurn.w) + loose * .5, cos(iTurn.y * 5.) * loose * .7);
  }
  iHeight = h;
  vPoint = p;
  iTone = iTurn.w;
  vColor = paint;
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const GRASS_FRAGMENT = `${HEAD}
in float iHeight, iTone;
in vec3 vPoint, vColor;
layout(location = 0) out vec4 oColor;
uniform vec3 uEye;
${NIGHT_LIGHT}
void main() {
  float vHeight = clamp(iHeight, .001, 1.), vTone = clamp(iTone, .001, 1.);
  vec3 v = normalize(vPoint - uEye), toZen = normalize(uZen.xyz - uEye);
  float to = pow(max(dot(v, toZen), 1e-4), 5.), far = length(vPoint - uEye);
  vec3 light = nightLight(vPoint, normalize(vec3(0., 1., 0.) + (vTone - .5) * .5));
  vec3 c = vColor * light * mix(1., mix(.30, 1.65, vHeight * vHeight) * (.75 + .5 * vTone), uLit);
  vec3 shine = mix(vec3(.30, .14, .80), vec3(.62, .42, 1.25), vTone) * pow(vHeight, 3.6) * (.012 + .42 * to) * uZenGlow;
  shine += vec3(.55, .10, .08) * pow(vHeight, 3.) * uRed * .16 + (vec3(.03, .12, .11) + vec3(.13, .06, .05)) * pow(vHeight, 3.) * uDawn * .22;
  c += shine * uLit;
  vec4 mist = mistAt(uEye, v, far);
  oColor = vec4(omened(mix(c, mist.rgb, mist.a), vPoint), 1.);
}`;

export const PLATE_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPlate;
uniform mat4 uMatrix;
uniform vec4 uShift;
out vec3 vPoint, vNormal, vHome;
${TURN}${LIFT}
void main() {
  mat3 turn;
  vec3 p = liftOff(aPoint, aPlate, turn) * uShift.w + uShift.xyz;
  vPoint = p;
  vNormal = turn * aNormal;
  vHome = aPoint;
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const PLATE_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vHome;
layout(location = 0) out vec4 oColor;
uniform sampler2D uRoom;
uniform vec3 uEye, uKey, uKeyColor, uFill;
uniform float uSpace, uPull;
${NOISE}${NIGHT_LIGHT}
void main() {
  vec3 n = normalize(vNormal), light = nightLight(vPoint, n), v = normalize(uEye - vPoint), c;
  light = mix(light, uKeyColor * max(dot(n, uKey), 0.) + uFill, uSpace);
  float top = smoothstep(.75, .9, n.y);
  if (vHome.y > -.01) {
    vec2 room = (vHome.xz * 26.6667 + vec2(640., 540.)) / vec2(1280., 720.);
    c = textureLod(uRoom, continued(room), 1.).rgb * light * mix(.55, 1.5, layered(vec3(vHome.xz * 1.1, 2.), 3));
  } else {
    vec4 split = cells(vHome * vec3(.9, 1.5, .9));
    float strata = layered(vec3(vHome.x * .3, vHome.y * 2.6, vHome.z * .3), 4);
    vec3 rock = mix(vec3(.060, .040, .078), vec3(.21, .15, .19), strata) * (.6 + .7 * split.y);
    vec3 bump = layered3(vHome * 2.4, 3) - .45;
    vec3 nb = normalize(n + bump * 1.1 + (split.yzw - .5) * .5);
    vec3 lit = mix(nightLight(vPoint, nb), uKeyColor * max(dot(nb, uKey), 0.) + uFill, uSpace);
    c = rock * lit * 1.5;
    c += mix(vec3(.55, .16, 1.5), vec3(1.6, .42, .10), layered(vHome * .5, 2)) * smoothstep(.10, .0, split.x) * exp(vHome.y * .8) * 1.3 * smoothstep(.0, .6, uPull);
    c += vec3(.42, .24, 1.1) * pow(1. - max(dot(n, v), 0.), 3.) * .18;
  }
  float far = length(vPoint - uEye);
  vec4 mist = mistAt(uEye, -v, far);
  c = mix(c, mist.rgb, mist.a * (1. - uSpace));
  oColor = vec4(c, 1.);
}`;
