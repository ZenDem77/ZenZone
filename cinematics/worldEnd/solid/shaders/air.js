import { DEPTH } from '../../../morning/solid/shaders/air.js';
import { SAFE_NOISE } from '../../../morning/solid/shaders/light.js';
import { CAMERA, HEAD, NOISE } from './common.js';
import { EMBER } from './planet.js';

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
  vec4 c = textureLod(uTexture, vSpot, 0.);
  oColor = vec4(c.rgb * air.a + air.rgb, 1. - (1. - c.a) * air.a);
}`;

const KEYED = `
precision highp sampler2DArrayShadow;
uniform sampler2DArrayShadow uShade;
uniform mat4 uShadeNear;
uniform vec3 uKey, uKeyColor, uAmbient;
float openTo(vec3 p) {
  vec3 at = (uShadeNear * vec4(p, 1.)).xyz * .5 + .5;
  return max(abs(at.x - .5), abs(at.y - .5)) < .49 && at.z < 1. ? texture(uShade, vec4(at.xy, 0., at.z)) : 1.;
}
`;

const MISTY = `${KEYED}
uniform vec4 uMist;
uniform float uRed, uWindAt;
vec2 mistySpan(vec3 ro, vec3 dir, float reach) { return vec2(0., min(reach, 95.)); }
vec4 mistyAt(vec3 p, vec3 dir) {
  float y = p.y + dot(p.xz, p.xz) / 1800., away = length(p.xz - vec2(0., -6.75));
  vec3 q = vec3(p.x * .16 - uWindAt * .10, y * .42, p.z * .16 + uWindAt * .30);
  float wisp = layered(q + (noise3(q * .7) - .5) * 1.2, 3);
  float past = smoothstep(4., 14., length(p - uEye));
  float low = exp(-max(y, 0.) * uMist.y) * uMist.x * (.08 + 4.2 * max(wisp - .33, 0.)) * past;
  float plume = uMist.w * smoothstep(26., 12., away) * exp(-abs(y + 1.) * .24) * max(wisp - .42, 0.) * .22 * past;
  float toward = max(dot(dir, uKey), 0.), phase = .05 + 1.1 * pow(toward, 12.) + .16 * toward * toward;
  vec3 light = uKeyColor * phase * openTo(p) + uAmbient * .30;
  vec3 below = mix(vec3(.62, .16, 1.15), vec3(1.5, .30, .12), uRed) * uMist.z * smoothstep(26., 13., away) * exp(-max(y + 3., 0.) * .34) * .9;
  return vec4(light + below, low + plume);
}
`;

const BETWEEN = `${KEYED}
uniform vec4 uWorldA, uWorldB, uFlash;
uniform vec3 uFlashColor, uMistColor;
uniform float uMist, uHeld;
vec2 betweenSpan(vec3 ro, vec3 dir, float reach) { return vec2(1.5, min(reach, 270.)); }
vec4 betweenAt(vec3 p, vec3 dir) {
  float r = uWorldA.w, wall = -uWorldA.x - sqrt(max(r * r - p.y * p.y, 0.));
  float edge = .5 + abs(p.z - 40.) * .012, open = smoothstep(wall + edge, wall - edge, abs(p.x));
  vec3 q = vec3(p.xy * .085, p.z * .035 - uTime * .55);
  float dust = layered(q + (noise3(q * .8 + 3.) - .5) * 1.4, 4), body = max(dust - .30, 0.) * 3.4;
  float toward = max(dot(dir, uKey), 0.), phase = .06 + .75 * pow(toward, 26.) + .20 * toward * toward;
  vec3 to = vec3(uFlash.x, uFlash.y, uFlash.z) - p;
  vec3 light = uKeyColor * phase * open * openTo(p) * smoothstep(-60., 70., p.z) + uFlashColor * uFlash.w / (dot(to, to) + 30.) + uAmbient * .4;
  return vec4(light * uMistColor, uMist * (.10 + body) * (.35 + .65 * open));
}
`;

const CURTAIN = `
uniform vec4 uSheet;
uniform float uSheetAge;
const float FLARE = .115;
float sheetWide(float reach) { return 1.4 + max(reach - uSheet.x, 0.) * FLARE; }
vec2 curtainSpan(vec3 ro, vec3 dir, float reach) {
  if (uSheet.z <= 0.) return vec2(1., 0.);
  float wide = sheetWide(uSheet.y) * 1.25, a = (-wide - ro.x) / dir.x, b = (wide - ro.x) / dir.x, from = max(min(a, b), 0.), to = min(max(a, b), reach);
  float along = -dot(ro, dir), miss = dot(ro, ro) - along * along, most = uSheet.y * uSheet.y * 1.25, h = most - miss;
  if (h <= 0.) return vec2(1., 0.);
  return vec2(max(from, along - sqrt(h)), min(to, along + sqrt(h)));
}
vec4 curtainAt(vec3 p, vec3 dir) {
  float reach = length(p.yz);
  if (reach < uSheet.x * .55) return vec4(0);
  vec2 k = p.yz / reach;
  float past = reach - uSheet.x, share = past / (uSheet.y - uSheet.x), wide = sheetWide(reach), flow = uSheetAge * 1.35 - log(max(past, 0.) + 14.) * 2.1;
  float jag = noise(vec3(k * 3.1, 4.)) * .45 + noise(vec3(k * 11., 7.)) * .35 + noise(vec3(k * 34., 1.)) * .20;
  float front = smoothstep(.72 + jag * .7, .42 + jag * .62, share);
  if (front <= 0.) return vec4(0);
  vec3 q = vec3(k * 9., flow) + (layered3(vec3(k * 5., flow * .7 + p.x / wide * .3), 2) - .37) * .9;
  float strand = layered(q, 3), thread = noise(vec3(k * 47., flow * 1.7 + p.x / wide * .4)), lump = layered(vec3(p.x * .10, p.yz * .085 - k * uSheetAge * 2.6), 4);
  float side = abs(p.x) / wide, rib = pow(max(strand * 1.55, 0.), 3.) * .8 + pow(thread, 5.) * 1.6, wall = exp(-pow((side - .55 * smoothstep(0., .5, share)) * 1.9, 2.));
  float thick = wall * front * (rib * .8 + max(lump - .36, 0.) * 2.4) * smoothstep(uSheet.x * .55, uSheet.x * 1.05, reach);
  float heat = clamp(1.12 - share * 1.35 + (rib - .5) * .30, 0., 1.25);
  vec3 light = ember(heat) * (.35 + rib * 1.5) * uSheet.w + mix(vec3(1.3, .55, .30), vec3(.75, .45, 1.10), share) * .42 / (1. + share * 2.6);
  return vec4(light, thick * uSheet.z * .16);
}
`;

const PLASMA = `
uniform vec4 uCore, uTrail;
uniform vec3 uFallWay, uHotColor, uColdColor, uSkyLight;
uniform float uFury;
vec2 plasmaSpan(vec3 ro, vec3 dir, float reach) {
  vec3 oc = ro - uCore.xyz, w = uFallWay;
  float dw = dot(dir, w), ow = dot(oc, w), wide = uTrail.x * 1.02, a = 1. - dw * dw, b = dot(oc, dir) - ow * dw, c = dot(oc, oc) - ow * ow - wide * wide, h = b * b - a * c;
  if (h <= 0. || uFury <= 0.) return vec2(1., 0.);
  float s = sqrt(h), n = (-b - s) / max(a, 1e-4), f = (-b + s) / max(a, 1e-4), low = (-uTrail.y - ow) / dw, high = (uCore.w * 2.6 - ow) / dw;
  return vec2(max(max(n, min(low, high)), 0.), min(min(f, max(low, high)), reach));
}
vec4 plasmaAt(vec3 p, vec3 dir) {
  vec3 q = p - uCore.xyz;
  float s = dot(q, uFallWay), r = uCore.w, side = length(q - uFallWay * s), back = max(-s, 0.);
  if (side > uTrail.x || back > uTrail.y) return vec4(0);
  vec3 a = normalize(abs(uFallWay.y) > .9 ? vec3(1., 0., 0.) : cross(uFallWay, vec3(0., 1., 0.))), b = cross(uFallWay, a);
  float spread = r * (1. + back / r * .085), age = back / uTrail.y;
  vec2 k = vec2(dot(q, a), dot(q, b)) / spread;
  vec3 w = vec3(k, s / r * .20 + uTime * uTrail.z * .62);
  vec3 bend = layered3(w * vec3(.8, .8, 1.) + 2., 2) - .37;
  vec2 ring = k / max(length(k), .05);
  float thread = noise(vec3(ring * 5.5 + bend.xy * 2.6, w.z * .9)) * .52 + noise(vec3(ring * 17. + bend.yx * 3., w.z * 1.7 + 4.)) * .48;
  float lick = layered(w * vec3(1.3, 1.3, 1.) + bend * 2., 3), across = length(k);
  float shell = 1.13 + .20 * smoothstep(1.1, -.6, s / r) + (lick - .44) * (.35 + age * 1.6);
  float skin = exp(-pow((across - shell) / (.09 + age * .30), 2.)), wake = exp(-across * across * (2.4 - age * 1.6)) * smoothstep(r * .9, r * 3.4, back);
  vec3 out_ = q - uFallWay * r * .12;
  float graze = 1. - abs(dot(dir, normalize(out_))), bow = exp(-pow((length(out_) - r * 1.36) / (r * .07), 2.)) * smoothstep(.0, 1., s / r) * graze * graze * 1.8;
  float tongue = smoothstep(.43, .74, thread) * smoothstep(.30, .62, lick + .10 - age * .16);
  float heat = clamp((skin * (.22 + tongue * 1.15) + wake * tongue * .95) * exp(-age * 2.2) * smoothstep(1.4, -.4, s / r) + bow * (.26 + thread * .30), 0., 1.2);
  float edge = smoothstep(uTrail.x, uTrail.x * .7, side) * smoothstep(1., .60, age) * smoothstep(1.6, 8.5, length(p - uEye));
  vec3 light = (mix(uColdColor, uHotColor, smoothstep(.05, .42, heat)) * pow(heat, 1.5) * 2.4 + (uHotColor + vec3(.7, .7, .7)) * pow(heat, 4.) * 2.6) * edge * uFury / r;
  float smoke = max(lick * 1.9 - .68, 0.) * smoothstep(.04, .30, age) * smoothstep(1., .5, age) * smoothstep(2.4, .8, across) * edge * uTrail.w / r;
  light += (uSkyLight * .5 + uHotColor * exp(-age * 5.) * .35) * smoke;
  float thick = smoke + heat * edge * .02 / r;
  return vec4(light / max(thick, 1e-4), thick);
}
`;

const DECK = `
uniform vec4 uDeck;
uniform vec3 uDeckLight, uDeckShade;
float billow(vec3 p, int octaves) {
  float sum = 0., share = .56;
  for (int i = 0; i < octaves; i++) {
    float n = noise(p) * 2. - 1.;
    sum += sqrt(n * n + .006) * share;
    p = TURN * p * 2.13 + 5.1;
    share *= .46;
  }
  return sum;
}
vec2 deckSpan(vec3 ro, vec3 dir, float reach) {
  if (uDeck.z <= 0.) return vec2(1., 0.);
  float n = (uDeck.x - ro.y) / dir.y, f = (uDeck.y - ro.y) / dir.y;
  return vec2(max(min(n, f), 0.), min(max(n, f), min(reach, 900.)));
}
vec4 deckAt(vec3 p, vec3 dir) {
  float share = (p.y - uDeck.x) / (uDeck.y - uDeck.x);
  if (share <= 0. || share >= 1.) return vec4(0);
  vec3 w = vec3(p.xz * .0125, p.y * .017) + vec3(0., uTime * .03, 0.);
  w += (layered3(w * 1.1, 2) - .37) * 1.1;
  float heap = billow(w * 1.25, 3), toward = billow(w * 1.25 + vec3(.07, .05, .12), 2), top = .22 + heap * 1.7;
  float d = smoothstep(.0, .22, top - share) * smoothstep(.0, .18, share + .08);
  if (d <= 0.) return vec4(0);
  float around = length(p.xz - uCore.xz), tear = heap * 14., hole = mix(1., smoothstep(6., 20., around + tear - 7.), smoothstep(40., 0., uCore.y - uDeck.y));
  vec3 to = uCore.xyz - p;
  float lit = clamp(.34 + (heap - toward) * 2.6 + heap * .75, 0., 1.3) * smoothstep(-.15, .9, share / top);
  vec3 light = mix(uDeckShade, uDeckLight, lit) + uHotColor * uFury * 90. / (dot(to, to) + 140.);
  return vec4(light, d * hole * uDeck.z);
}
`;

const BLAST = `
uniform vec4 uBlast;
uniform vec3 uBlastShade, uBlastLight, uBlastGlow, uKey;
uniform float uBlastAge;
uniform vec3 uParted;
vec2 blastSpan(vec3 ro, vec3 dir, float reach) {
  if (uBlast.w <= 0. || dir.y > -.01) return vec2(1., 0.);
  return vec2(max((uBlast.z * 1.7 - ro.y) / dir.y, 0.), min(-ro.y / dir.y, reach));
}
float blastDust(vec3 p, int octaves) {
  float r = length(p.xz), h = p.y / uBlast.z;
  vec2 k = p.xz / max(r, .01);
  float jag = (noise(vec3(k * 2.6, 1.)) - .5) * .42 + (noise(vec3(k * 8., 4.)) - .5) * .26, ring = (r - uBlast.x * (1. + jag)) / uBlast.y;
  if (ring > 1.2) return 0.;
  float reach = length(uParted.xy), along = dot(p.xz, uParted.xy / reach) - reach, across = length(p.xz - uParted.xy / reach * (along + reach));
  float open = 1. - .96 * exp(-pow(across / (uParted.z * (1. + max(along, 0.) * .05)), 4.)) * smoothstep(-uParted.z * 1.5, -uParted.z * .7, along);
  vec3 q = vec3(k * (2.4 + r * .10), (r - uBlast.x) * .30 + p.y * .28) + vec3(p.xz * .16, -uBlastAge * .7);
  float cloud = layered(q + (layered3(q * 1.2 + 3., 2) - .37) * .9, octaves), body = exp(-ring * ring * (ring > 0. ? 7. : .8));
  return open * body * smoothstep(1.35, .1, h + (.47 - cloud) * 2.6) * max(cloud - .36, 0.) * 5.8;
}
vec4 blastAt(vec3 p, vec3 dir) {
  float d = blastDust(p, 4);
  if (d <= 0.) return vec4(0);
  float ahead = blastDust(p + uKey * uBlast.z * .24, 3), lit = clamp(.86 - ahead * 1.05 + p.y / uBlast.z * .34, 0., 1.2);
  vec3 light = mix(uBlastShade, uBlastLight, lit) + uBlastGlow / (dot(p, p) * .45 + 12.);
  return vec4(light, d * uBlast.w);
}
`;

const MEDIA = { blast: [BLAST, 30], misty: [MISTY, 30], between: [BETWEEN, 40], curtain: [CURTAIN, 40], plasma: [PLASMA, 44], deck: [DECK, 30] };

export const airOf = (...kinds) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
${CAMERA}${NOISE}${SAFE_NOISE}${DEPTH}${EMBER}${kinds.map((kind) => MEDIA[kind][0]).join('')}
vec3 gathered;
float clearing;
void main() {
  vec2 s = (vSpot * 2. - 1.) * uLens;
  vec3 ray = uForward + uRight * s.x + uUp * s.y, dir = normalize(ray);
  float reach = awayAt(vSpot) * length(ray), grain = speckle(gl_FragCoord.xy);
  gathered = vec3(0);
  clearing = 1.;
${kinds.map((kind) => `  {
    vec2 way = ${kind}Span(uEye, dir, reach);
    float long_ = way.y - way.x;
    if (long_ > 0. && clearing > .01) for (float i = 0.; i < ${MEDIA[kind][1]}.; i++) {
      float from = i / ${MEDIA[kind][1]}., to = (i + 1.) / ${MEDIA[kind][1]}.;
      from *= mix(from, 1., .4); to *= mix(to, 1., .4);
      vec4 found = ${kind}At(uEye + dir * (way.x + mix(from, to, grain) * long_), dir);
      if (found.a <= 0.) continue;
      float held = exp(-found.a * (to - from) * long_);
      gathered += clearing * found.rgb * (1. - held);
      clearing *= held;
      if (clearing < .01) break;
    }
  }`).join('\n')}
  oColor = vec4(min(gathered, vec3(24.)), clearing);
}`;
