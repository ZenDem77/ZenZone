import { LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { HEAD, NOISE } from './common.js';
import { NEAR_SHADE, NIGHT_LIGHT } from './night.js';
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
precision highp sampler2DArrayShadow;
layout(location = 0) in vec2 aBlade;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iTurn;
layout(location = 4) in vec4 iPlate;
uniform mat4 uMatrix, uShadeNear;
uniform float uTime, uTall, uWind, uWindAt, uLit;
uniform vec3 uEye;
uniform vec4 uShift;
uniform sampler2D uRoom;
uniform sampler2DArrayShadow uShade;
out float iHeight, iTone, iGust, iOpen;
out vec3 vPoint, vColor;
${NOISE}${TURN}${LIFT}
float openAt(vec3 p) {
  vec3 at = (uShadeNear * vec4(p, 1.)).xyz * .5 + .5;
  if (max(abs(at.x - .5), abs(at.y - .5)) > .485) return 1.;
  float sum = 0., wide = 1.1 / float(textureSize(uShade, 0).x);
  for (int i = 0; i < 4; i++) sum += texture(uShade, vec4(at.xy + (vec2(i & 1, i >> 1) * 2. - 1.) * wide, 0., at.z - .0012));
  return sum * .25;
}
void main() {
  float h = aBlade.y, size = iPlace.w * uTall * (1. - smoothstep(.5, 1.7, uPull) * step(iPlate.w, .001)), near = length(iPlace.xyz * uShift.w + uShift.xyz - uEye);
  float clear = mix(1., smoothstep(1.2, 3., near), step(.01, uPull)), width = .030 * (1. + near * .045) * smoothstep(0., .3, uTall) * clear;
  size *= clear;
  float wave = noise(vec3(iPlace.x * .085 - uWindAt * .34, iPlace.z * .060 + uWindAt * .75, 2.)), flutter = sin(uTime * (5. + iTurn.w * 4.) + iTurn.x) * .05;
  float gust = smoothstep(.36, .70, wave) * uWind;
  vec3 side = vec3(cos(iTurn.x), 0., sin(iTurn.x)), lean = vec3(sin(iTurn.y), 0., cos(iTurn.y) * .6 + .35) * iTurn.z;
  vec3 bend = (lean + vec3(-.25, 0., .85) * (gust * .95 + flutter * uWind)) * (1. - smoothstep(0., .5, uPull) * .8);
  float along = h * size, drop = dot(bend, bend) * h * h * size * .22;
  vec3 p = iPlace.xyz + side * aBlade.x * width * (1. - h * h * .92) + vec3(0, 1, 0) * (along - drop) + bend * h * h * size;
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
  p = p * uShift.w + uShift.xyz;
  iHeight = h;
  vPoint = p;
  iTone = iTurn.w;
  iGust = gust;
  iOpen = mix(1., openAt(p), uLit);
  vColor = paint * mix(.72, 1.28, noise(vec3(iPlace.xz * .55, 6.)));
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const GRASS_FRAGMENT = `${HEAD}
in float iHeight, iTone, iGust, iOpen;
in vec3 vPoint, vColor;
layout(location = 0) out vec4 oColor;
uniform vec3 uEye, uKeyColor, uBladeLight;
uniform float uSpace;
${NIGHT_LIGHT}
void main() {
  float h = clamp(iHeight, .001, 1.), tone = clamp(iTone, .001, 1.);
  vec3 v = normalize(vPoint - uEye), toZen = normalize(uZen.xyz - uEye), n = normalize(vec3(0., 1., 0.) + (tone - .5) * .6);
  float through = max(dot(v, toZen), 1e-4), to = pow(through, 6.), far = length(vPoint - uEye);
  vec3 light = mix(nightLight(vPoint, n, iOpen), uBladeLight, uSpace);
  float dark = mix(.10, .85, smoothstep(.0, .85, h)), lift = mix(.65, 1.25, tone) * (1. + iGust * .45 * h);
  vec3 c = vColor * light * mix(1., dark * lift, uLit);
  vec3 beam = mix(vec3(.62, .38, 1.50), vec3(1.55, .42, .52), uRed) * uZenGlow * iOpen;
  vec3 shine = (vColor * vec3(1.1, 2.2, 1.2) + .004) * beam * pow(h, 1.8) * (.18 + 2.6 * to) * (1. - uSpace);
  shine += beam * pow(h, 6.) * (.004 + .20 * to + iGust * .055) * mix(.4, 1.5, tone) * (1. - uSpace);
  shine += (vec3(.03, .12, .11) + vec3(.13, .06, .05)) * pow(h, 3.) * uDawn * .22;
  c += shine * uLit;
  vec4 mist = mistAt(uEye, v, far);
  oColor = vec4(omened(mix(c, mist.rgb, mist.a * (1. - uSpace)), vPoint), 1.);
}`;

export const PLATE_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPlate;
uniform mat4 uMatrix;
uniform vec4 uShift;
out vec3 vPoint, vNormal, vHome;
flat out float vSeed;
${TURN}${LIFT}
void main() {
  mat3 turn;
  vec3 p = liftOff(aPoint, aPlate, turn) * uShift.w + uShift.xyz;
  vPoint = p;
  vNormal = turn * aNormal;
  vHome = aPoint;
  vSeed = aPlate.w;
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const PLATE_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vHome;
flat in float vSeed;
layout(location = 0) out vec4 oColor;
uniform sampler2D uRoom;
uniform vec3 uEye, uUnder;
uniform float uSpace, uPull;
${NOISE}${LIGHT}${NIGHT_LIGHT}${NEAR_SHADE}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint), q = vHome + vSeed * 3.1, c;
  float turn = speckle(gl_FragCoord.xy) * 6.2832, depth_ = -vHome.y;
  if (depth_ < .01) {
    vec2 room = (vHome.xz * 26.6667 + vec2(640., 540.)) / vec2(1280., 720.);
    vec3 bump = layered3(vec3(vHome.xz * 1.7, 3.), 4) - .46, nb = normalize(n + bump * .8 * uLit), paint = textureLod(uRoom, continued(room), 1.).rgb;
    float open = shadeAt(vPoint, n, turn);
    vec3 night = nightLight(vPoint, nb, open), space = uKeyColor * max(dot(nb, uKey), 0.) * open + mix(uBounce, uAmbient, nb.y * .5 + .5) + lampLight(vPoint, nb, .1, false);
    c = paint * mix(night, space, uSpace) * mix(1., mix(.55, 1.45, layered(vec3(vHome.xz * 1.1, 2.), 3)), max(uLit, uSpace));
  } else {
    float turf = depth_ - .16 - (noise(vec3(vHome.xz * 5.5, 1.)) - .5) * .30, soil = depth_ - .85 - (layered(vec3(vHome.xz * .9, 7.), 3) - .44) * 1.3;
    vec3 rough = layered3(q * vec3(1.5, 2.3, 1.5), 5) - .47, fine = layered3(q * 9., 2) - .37;
    vec4 seam = cells(q * vec3(.95, 1.9, .95) + rough * .6), stones = cells(q * 3.2 + rough * .4);
    float strata = layered(vec3(vHome.x * .30, vHome.y * 3.1 + rough.x * 1.6, vHome.z * .30), 4), inSoil = smoothstep(.10, -.10, soil), inTurf = smoothstep(.06, -.06, turf);
    vec3 rock = mix(vec3(.070, .052, .066), vec3(.255, .185, .180), smoothstep(.22, .66, strata)) * (.72 + .55 * seam.y) * mix(.30, 1., smoothstep(.0, .09, seam.x));
    float pebble = smoothstep(.02, .20, stones.x) * step(.62, stones.y);
    vec3 dirt = mix(vec3(.078, .046, .030), vec3(.155, .098, .062), rough.y + .5) * (1. + pebble * 1.1);
    float root = smoothstep(.06, .0, abs(noise(vec3(vHome.x * 4.2 + rough.x * 3., vHome.y * .9, vHome.z * 4.2)) - .5)) * inSoil;
    dirt = mix(dirt, vec3(.24, .17, .11), root * .7);
    vec3 base = mix(mix(rock, dirt, inSoil), vec3(.050, .082, .030) * (.6 + rough.z * 1.6 + .5), inTurf);
    vec3 nb = normalize(n + rough * mix(1.5, 1.0, inSoil) + fine * .5 + (seam.yzw - .5) * .7 * (1. - inSoil));
    float open = shadeAt(vPoint, n, turn), rest = smoothstep(-.9, .5, nb.y + rough.y) * .5 + .5;
    vec3 night = nightLight(vPoint, nb, open), space = uKeyColor * max(dot(nb, uKey), 0.) * open + mix(uBounce, uAmbient, nb.y * .5 + .5) + lampLight(vPoint, nb, .1, false);
    c = base * mix(night, space, uSpace) * rest * 1.35;
    c += base * uUnder * max(-nb.y * .75 + .30, 0.) * (exp(-max(vPoint.y + 4., 0.) * .075) * (1. - uSpace) + uSpace) * 2.6;
    float edge = pow(1. - max(dot(n, v), 0.), 3.) * max(dot(-v, normalize(uZen.xyz - vPoint)), 0.);
    c += vec3(.52, .32, 1.2) * edge * open * uZenGlow * uLit * .28;
  }
  float far = length(vPoint - uEye);
  vec4 mist = mistAt(uEye, -v, far);
  oColor = vec4(mix(c, mist.rgb, mist.a * (1. - uSpace)), 1.);
}`;
