import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAME } from '../../../worldEnd/solid/shaders/flame.js';
import { DEPTH } from '../../../morning/solid/shaders/air.js';
import { FLAT_SHARE, LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { BLOCK_FRAGMENT, GRASS_VERTEX, groundOf } from '../../../ultimates/solid/shaders/field.js';
import { finishOf } from '../../../ultimates/solid/shaders/finish.js';
import { skyWith } from '../../../ultimates/solid/shaders/sky.js';

const LOOKUP = 'vec3 base = texture(uGround, patchSpot(vPoint.xz)).rgb;';
const TOP = 'vec3 top = texture(uGround, patchSpot(vPoint.xz)).rgb';
const START = 'void main() {';

const SHADOWED = `
uniform sampler2D uDomain;
uniform vec4 uDark;
uniform float uBurn;
float rimAt(vec2 at) {
  if (uDark.z <= .02) return 1e3;
  vec2 to = at - uDark.xy;
  float rough = (noise(vec3(at * .8, 3.)) - .5) * 1.5 + (noise(vec3(at * 2.7, uTime * 1.5)) - .5) * .5;
  return length(to) - uDark.z - rough * min(1., uDark.z * .16);
}
float shadowAt(float rim) { return smoothstep(.06, -.14, rim); }
vec3 domainAt(vec2 at) { return textureLod(uDomain, .5 + (at - uDark.xy) / (uDark.w * 2.2), 0.).rgb; }
vec3 footing(vec2 at) { return mix(texture(uGround, patchSpot(at)).rgb, domainAt(at), shadowAt(rimAt(at)) * .94); }
`;

const withShadow = (source) => source.replace(START, () => `${SHADOWED}${START}`);

export const UMBRA_SKY = skyWith(`
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec3 day = mix(uHazeColor * 1.1, uHazeColor * .62, smoothstep(0., .8, d.y));
  float swirl = angle + 2.4 * exp(-far * .012) + uTime * .06;
  vec2 w = vec2(cos(swirl), sin(swirl)) * far * .034;
  vec3 drift = layered3(vec3(w * .6, uTime * .05), 3) - .45;
  float thick = layered(vec3(w + drift.xy * 1.9, uTime * .07), 5), lit = layered(vec3(w * .95 + drift.xy * 1.9, uTime * .07), 4);
  float fold = clamp((thick - lit) * 5. + .34, 0., 1.), tongues = pow(noise(vec3(cos(angle) * 5., sin(angle) * 5., d.y * 3. - uTime * .7)), 2.2);
  vec3 night = mix(uSkyHigh, uSkyLow * 1.5, fold) * smoothstep(.2, .6, thick) + uSkyHigh;
  night += uGlowColor * (.026 + .16 * tongues) * smoothstep(.42, .02, d.y);
  night += mix(uGlowColor, uHotColor, .5) * uOpen.y * exp(-far / 26.) * (.4 + fold);
  return mix(day, night, uOpen.x);
}
`);

export const UMBRA_GROUND = groundOf({
  given: `
${SHADOWED}
uniform sampler2D uMirror;
uniform vec4 uMirrorSet;
uniform vec3 uRight, uForward, uSkyLow, uDeepTint;
vec3 mirrored(vec2 spot, float rough, float turn) {
  vec3 sum = vec3(0);
  for (int i = 0; i < 4; i++) sum += min(textureLod(uMirror, clamp(spot + vec2(sin(turn + float(i) * 2.4) * .2, (float(i) + fract(turn * .159)) / 4. - .5) * rough, .002, .998), 0.).rgb, vec3(10.));
  return sum * .25;
}
`,
  added: `float rim = rimAt(vPoint.xz), dusk = shadowAt(rim) * (1. - split.x);
  if (dusk > .003) {
    float calm = 1. / (1. + far * .07);
    vec2 tilt = (noise3(vec3(vPoint.xz * vec2(.9, 1.5), uTime * .5)).xy - .5) * .075 + (n.xz - vec2(slope.x, slope.y)) * .10;
    vec3 water = normalize(vec3(-tilt.x, 1., -tilt.y)), ahead = normalize(vec3(uForward.x, 0., uForward.z) + 1e-5);
    float grazing = 1. - clamp(dot(view, water), 0., 1.), strength = min(1., mix(.06, .92, pow(grazing, 3.))) * uMirrorSet.w;
    vec3 seen = uMirrorSet.z > 0. ? mirrored(gl_FragCoord.xy * uMirrorSet.xy + vec2(dot(water, uRight), dot(water, ahead)) * vec2(.34, .6) * calm, .03, turn) : uSkyLow * 1.6;
    vec3 glow_ = uKeyColor * sunny * .6 + up * rest * 1.6, spill = lamps * 1.5;
    vec3 bottom = domainAt(vPoint.xz) * (1.1 + 1.2 * mix(glow_, vec3(dot(glow_, vec3(.3, .5, .2))), .7) + mix(spill, vec3(dot(spill, vec3(.3, .5, .2))), .6)) * (.82 + .5 * broad.z) * uDeepTint;
    vec3 wet = bottom * (1. - strength * .8) + seen * strength + uKeyColor * sunny * pow(max(dot(water, h), 0.), 180.) * .5;
    c = mix(c, wet, dusk) + uGlowColor * split.y * split.y * glow * .5 * dusk;
  }
  if (uBurn > 0. && uDark.z > .02) {
    float lick = .55 + .9 * noise(vec3(vPoint.xz * 2.1, uTime * 3.4));
    c += (mix(uGlowColor, uHotColor, .55) * exp(-abs(rim) * 9.) * 2.2 + uGlowColor * exp(-max(rim, -rim * 1.7) * 1.5) * .7) * lick * uBurn;
  }
  `,
}).replace(LOOKUP, () => 'vec3 base = footing(vPoint.xz);');

export const UMBRA_GRASS = withShadow(GRASS_VERTEX)
  .replace('uniform float uTime, uTall;', () => 'uniform float uTime, uTall;\nuniform vec3 uGlowColor;')
  .replace('float tall = iPlace.w * uTall * green,', () => 'float rim = rimAt(root), tall = iPlace.w * uTall * green * smoothstep(-.05, .5, rim),')
  .replace('vPaint = paint * (.8 + .5 * iShape.w);', () => 'vPaint = paint * (.8 + .5 * iShape.w) + uGlowColor * uBurn * exp(-abs(rim) * 1.4) * t;');

export const UMBRA_BLOCK = withShadow(BLOCK_FRAGMENT)
  .replace(TOP, () => 'vec3 top = footing(vPoint.xz)')
  .replace('vec3 base = mix(top, stone, side);', () => 'vec3 base = mix(mix(top, stone, side), domainAt(vPoint.xz) * 1.4, shadowAt(rimAt(vPoint.xz)) * side);');

export const UMBRA_GRADE = finishOf({
  given: `
${DEPTH}
uniform vec3 uEye, uRight, uUp, uForward, uDrainTint, uDrainShade;
uniform vec2 uLens;
uniform vec4 uDrain, uDark;
`,
  added: `if (uDrain.x > 0.) {
    float away_ = awayAt(spot);
    vec2 s = (spot * 2. - 1.) * uLens;
    vec3 at = uEye + (uForward + uRight * s.x + uUp * s.y) * min(away_, 300.);
    float rim = max(uDrain.y, uDark.z + mix(.55, .1, uPlain)), gone = smoothstep(rim, rim + uDrain.z, length(at.xz - uDark.xy)) * uDrain.x * step(away_, 900.);
    float gray = dot(c, vec3(.3, .55, .15)), flat_ = dot(plain, vec3(.3, .59, .11));
    c = mix(c, gray * uDrainTint * (1. - uDrain.w), gone);
    plain = mix(plain, mix(vec3(flat_), uDrainShade, uDrain.w), gone);
  }
  `,
});

export const SHADE_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uShine, uInk, uEdge;
uniform float uGone, uThin, uSteelLit;
${NOISE}${FLAT_SHARE}${LIGHT}${FLAME}
void main() {
  if (speckle(gl_FragCoord.xy + 5.) < uThin) discard;
  float torn = noise(vPoint * 3.1) * .7 + noise(vPoint * 9.) * .3;
  if (uGone > 0. && torn < uGone * 1.15 - .08) discard;
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  vec3 c = uInk;
  if (uFlame > .5) c += uEdge * .42 * (1. - smoothstep(.02, .30, dot(flameOf(n, v), vec3(.25, .5, .25))));
  else {
    float edge = 1. - max(dot(n, v), 0.);
    c += uEdge * (pow(edge, 2.6) * (.45 + .55 * smoothstep(-.3, .8, n.y)) + .035) + uShine * uSteelLit;
    c += rolled(lampLight(vPoint, n, .1, false), 1.2) * (.012 + .22 * pow(edge, 3.));
  }
  c += uEdge * 5. * step(.001, uGone) * smoothstep(uGone * 1.15 + .1, uGone * 1.15 - .08, torn);
  oColor = vec4(hazed(c, vPoint, uEye), 0.);
}`;

export const BOLT_VERTEX = `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 2) in vec4 iFrom;
layout(location = 3) in vec4 iTo;
layout(location = 4) in vec4 iLook;
uniform mat4 uMatrix;
uniform vec3 uEye;
uniform float uPixel, uPass;
out vec2 vCorner;
out vec2 vLook;
out float vRound;
void main() {
  vec3 along = iTo.xyz - iFrom.xyz;
  float long_ = length(along);
  vec3 dir = long_ > 1e-4 ? along / long_ : vec3(0, 1, 0), p = mix(iFrom.xyz, iTo.xyz, aCorner.x);
  float width = max(mix(iFrom.w, iTo.w, aCorner.x), length(uEye - p) * uPixel * .9) * (uPass < .5 ? 5.5 : 1.);
  p += dir * (aCorner.x * 2. - 1.) * width + normalize(cross(dir, uEye - p) + 1e-6) * aCorner.y * width;
  vCorner = aCorner;
  vRound = width / (long_ + 2. * width);
  vLook = iLook.xy;
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const BOLT_FRAGMENT = `${HEAD}
in vec2 vCorner;
in vec2 vLook;
in float vRound;
out vec4 oColor;
uniform float uPass, uCore;
uniform vec3 uWhite, uIce;
void main() {
  float cap = max(vRound - min(vCorner.x, 1. - vCorner.x), 0.) / max(vRound, 1e-4), d = length(vec2(cap, vCorner.y)), power = vLook.x;
  if (d > 1. || (uPass > 1.5 && vLook.y <= 0.)) discard;
  if (uPass < .5) { oColor = vec4(uIce * pow(1. - d, 2.6) * power * .5, 0.); return; }
  if (uPass < 1.5) { oColor = vec4(mix(uWhite, uIce * 1.6, smoothstep(.55, .95, d)) * smoothstep(1., .82, d) * min(power, 1.4), 0.); return; }
  float body = smoothstep(uCore + .1, uCore - .04, d) * min(vLook.y, 1.);
  oColor = vec4(vec3(.002, .003, .010) * body, body);
}`;
