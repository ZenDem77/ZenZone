import { CAMERA, HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { DEPTH } from '../../../morning/solid/shaders/air.js';
import { SAFE_NOISE } from '../../../morning/solid/shaders/light.js';

const DAWN = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float r = length(q.xz), angle = atan(q.z, q.x), wide = uShaft.x;
  float strand = noise(vec3(cos(angle) * r * 1.1, sin(angle) * r * 1.1, uTime * .8)) * .65 + noise(vec3(q.xz * 2.6, uTime * 1.4 - p.y * .12)) * .35;
  float body = exp(-r * r / (wide * wide)), core = exp(-r * r / (wide * wide * .11));
  float curtain = exp(-r * r / 190.) * pow(noise(vec3(cos(angle) * 3.2, sin(angle) * 3.2, uTime * .3 + 4.)), 3.) * smoothstep(0., 16., p.y);
  float mist = exp(-max(p.y, 0.) * .9) * layered(vec3(p.xz * .22, uTime * .3), 3);
  vec3 light = uGlowColor * (body * pow(strand * 1.5, 2.) * 1.5 + curtain * .7 * uShaft.z) + uHotColor * core * 2.6;
  vec3 wall = vec3(0);
  if (uShaft.w > 0.) {
    vec2 arm = abs(vec2(dot(q.xz, uAim.xz), dot(q.xz, vec2(-uAim.z, uAim.x))));
    float side = min(arm.x, arm.y), along = max(arm.x, arm.y), far = arm.x > arm.y ? uAim.y : uAim.y * .73;
    float high = (3.4 + 5. * pow(noise(vec3(q.xz * .55, uTime * 3.)), 2.)) * smoothstep(far, far * .35, along);
    float tongues = noise(vec3(q.xz * 1.3, p.y * .4 - uTime * 7.));
    float sheet = smoothstep(high, 0., p.y) * (.25 + 1.5 * tongues * tongues);
    wall = (uGlowColor * exp(-side * side * 1.1) * 1.6 + uHotColor * exp(-side * side * 9.) * 3.) * sheet * uShaft.w;
  }
  return vec4(light * uShaft.y + wall + uGlowColor * mist * .05 * uShaft.z, .012 + mist * .03);
}
`;

const WAR = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float r = length(q.xz), reach = uShaft.x, high = uShaft.z;
  vec3 w = vec3(q.xz * .42, p.y * .5 - uTime * 1.5);
  float cloud = layered(w + layered3(w * .8 + 4., 2) * .9, 4);
  float ring = exp(-pow((r - reach) / (1.2 + reach * .24), 2.)) * smoothstep(high * (.6 + cloud), 0., p.y);
  float plume = exp(-r * r / (5. + p.y * 1.3)) * smoothstep(high * 2.8, high * .4, p.y) * uShaft.w;
  float thick = max(cloud * 1.65 - .52, 0.) * (ring + plume) * uShaft.y;
  float low = exp(-max(p.y, 0.) * .7) * exp(-r * r / 160.);
  float heat = exp(-p.y * .42) * exp(-r / (3.5 + reach * .5));
  return vec4(uGlowColor * (heat * 3.4 + .05) * thick + uGlowColor * low * uShaft.w * .10 + uDeepColor * thick * .16, thick * 1.5);
}
`;

const ASTRAL = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float along = dot(q, uAim), side = length(q - uAim * along), wide = uShaft.x;
  vec3 up = vec3(0, 1, 0), right = normalize(cross(uAim, up));
  float angle = atan(q.y, dot(q, right)), twist = angle * 2. + along * .9 - uTime * 16.;
  float ahead = smoothstep(-.6, .6, along) * smoothstep(uShaft.z, uShaft.z - 3., along);
  float dust = layered(vec3(side * 1.5 + cos(twist) * .8, sin(twist) * .8, along * .35 - uTime * 7.), 3);
  float beam = exp(-side * side / (wide * wide)) * 5. + exp(-side * side / (wide * wide * 9.)) * pow(dust * 1.6, 3.) * 1.4;
  float d2 = dot(q, q), swirl = pow(noise(vec3(normalize(q) * 3.2 + d2 * .02 + uTime * 2.2)), 3.) * 3.;
  vec3 light = mix(uGlowColor, uHotColor, exp(-side * side / (wide * wide * .5))) * beam * ahead * uShaft.y;
  return vec4(light + uGlowColor * uShaft.w * (.35 / (.12 + d2) + swirl * exp(-d2 * .22) * .3), .006);
}
`;

const STORM = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float h = max(p.y, 0.);
  q.xz += vec2(sin(h * .28 + uTime * 2.6), cos(h * .23 + uTime * 2.1)) * h * .06;
  float r = length(q.xz), wide = uShaft.x * (.42 + h * .055 + h * h * .0028), angle = atan(q.z, q.x);
  float turn = angle + uTime * 5.2 / (.5 + wide * .13) + h * .34;
  vec3 w = vec3(cos(turn) * 1.7, sin(turn) * 1.7, h * .34 - uTime * 1.3 + r * .3);
  float cloud = layered(w, 4), fine = noise(vec3(cos(turn) * 5., sin(turn) * 5., h * 1.7 - uTime * 3.));
  float bands = pow(.5 + .5 * sin(turn * 3. + h * .9 + cloud * 3.), 3.);
  float shell = exp(-pow((r - wide) / (.55 + wide * .20), 2.)), skirt = exp(-h * 1.1) * exp(-pow((r - wide * 1.6) / (wide * .7), 2.)) * .8;
  float thick = max(cloud * 1.9 + fine * .4 + bands * .3 - .92, 0.) * (shell + skirt) * 1.5 * uShaft.y;
  float lines = pow(max(1. - abs(fract(turn * .955 + h * .10) - .5) * 5., 0.), 2.) * shell * fine;
  float core = exp(-r * r / (wide * wide * .2 + .2)), flash = uBolt.z * exp(-dot(p.xz - uBolt.xy, p.xz - uBolt.xy) / 60.);
  float face = .5 + .5 * dot(q.xz / max(r, .01), normalize(uKey.xz + .001));
  vec3 light = uGlowColor * (thick * (.05 + .30 * face * (.4 + bands) + flash * 1.6) + lines * .5 * uShaft.y) + uDeepColor * thick * .22;
  light += mix(uGlowColor, uHotColor, .5) * core * uShaft.w * (.18 + .6 * pow(fine, 3.));
  return vec4(light, thick * .85);
}
`;

const HUNT = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float along = dot(q.xz, uAim.xz), side = dot(q.xz, vec2(-uAim.z, uAim.x)), h = max(p.y, 0.), wide = uShaft.x;
  float ahead = smoothstep(uShaft.z, uShaft.z - 5., along) * smoothstep(-uShaft.w - 4., -uShaft.w + 6., along);
  vec3 w = vec3(along * .32 - uTime * 3.4, h * .7 - uTime * .4, side * .42);
  float cloud = layered(w + layered3(w * .7 + 3., 2) * .8, 4), low = exp(-h * .62);
  float lane = exp(-pow(abs(side) / wide, 3.)), crest = exp(-pow((along - uShaft.z + 3.) / 3.4, 2.));
  float thick = max(cloud * 1.8 - .56, 0.) * lane * ahead * (low + crest * exp(-h * .24) * .6) * uShaft.y;
  float mist = exp(-h * 1.1) * layered(vec3(p.xz * .2 + uTime * .2, uTime * .2), 3) * .05;
  float strand = pow(noise(vec3(along * .16 - uTime * 6., h * 2.6, side * 2.6)), 6.) * lane * ahead * exp(-h * .5);
  return vec4(uGlowColor * (thick * .30 + mist * .35) + uDeepColor * thick * .5 + uHotColor * strand * .7 * uShaft.y, thick * 1.05 + mist * .5);
}
`;

const MOUNTAIN = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float r = length(q.xz), h = max(p.y, 0.), reach = uShaft.x, high = uShaft.z, angle = atan(q.z, q.x);
  vec3 w = vec3(q.xz * .34, h * .42 - uTime * 1.2);
  float cloud = layered(w + layered3(w * .8 + 4., 2) * .9, 4);
  float ring = exp(-pow((r - reach) / (1.6 + reach * .22), 2.)) * smoothstep(high * (.6 + cloud), 0., h);
  float thick = max(cloud * 1.75 - .52, 0.) * ring * uShaft.y;
  float shaft = exp(-r * r / 110.) * pow(noise(vec3(cos(angle) * 3., sin(angle) * 3., uTime * .25)), 2.4) * smoothstep(0., 10., h) * uShaft.w;
  float low = exp(-h * .8) * layered(vec3(p.xz * .2, uTime * .3), 3) * .05;
  return vec4(uGlowColor * (thick * (.24 + 1.4 * exp(-h * .5) * exp(-r / 9.)) + shaft * .16 + low * .5) + uDeepColor * thick * .4, thick * 1.35 + low);
}
`;

const HEART = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart - vec3(0., uAim.y, 0.);
  float d2 = dot(q, q), r = sqrt(d2), h = max(p.y, 0.), flat_ = length(q.xz), angle = atan(q.z, q.x), wide = uShaft.x;
  float swirl = pow(noise(vec3(q / max(r, .1) * 3.4 + r * .3 - uTime * 1.6)), 3.) * 3.;
  float shell = exp(-pow((r - wide) / (.5 + wide * .12), 2.)) * (.4 + swirl);
  float core = .30 / (.10 + d2) + exp(-d2 * .5) * swirl * .4;
  float petals = pow(max(sin(angle * 2.5 + flat_ * .22 - uTime * 1.4), 0.), 6.) * exp(-pow((flat_ - uShaft.z) / (1. + uShaft.z * .3), 2.)) * exp(-h * .7);
  float mist = exp(-h * .9) * layered(vec3(p.xz * .24, uTime * .3), 3) * .05;
  vec3 light = mix(uGlowColor, uHotColor, .4) * core * uShaft.y + uGlowColor * (shell * .45 * uShaft.w + petals * 1.1 * uShaft.w + mist * .5);
  return vec4(light, .008 + mist * .4);
}
`;

const CINDER = `
vec4 medium(vec3 p) {
  vec3 q = p - uHeart, t = p - uBolt.xyz;
  float r = length(q.xz), h = max(p.y, 0.), reach = uShaft.x, high = uShaft.z;
  vec3 w = vec3(q.xz * .36, h * .44 - uTime * 1.4);
  float cloud = layered(w + layered3(w * .8 + 4., 2) * .9, 4);
  float ring = exp(-pow((r - reach) / (1.5 + reach * .22), 2.)) * smoothstep(high * (.6 + cloud), 0., h), thick = max(cloud * 1.75 - .52, 0.) * ring * uShaft.y;
  float along = dot(t, uAim), wide = uBolt.w * (1.05 + max(along, 0.) * .035), side = length(t - uAim * along);
  vec3 f = vec3(side * .5, 0., 0.) + p * .32 - uAim * uTime * 9.;
  float lick = layered(f + layered3(f * .7, 2) * .8, 4), body = exp(-pow(side / wide, 4.)) * smoothstep(-uBolt.w * .9, uBolt.w * .6, along) * exp(-max(along, 0.) / (uBolt.w * 4.5));
  float fire = max(lick * 2.1 - .62 - side / wide * .35, 0.) * body * uShaft.w;
  float low = exp(-h * .8) * layered(vec3(p.xz * .2, uTime * .3), 3) * .05;
  vec3 light = mix(uGlowColor, uHotColor, clamp(fire * 1.1 - .15, 0., 1.)) * fire * 1.9 + uGlowColor * (thick * (.3 + 2.4 * exp(-h * .5) * exp(-r / 9.)) + low * .7) + uDeepColor * thick * .4;
  return vec4(light, thick * 1.35 + fire * .8 + low);
}
`;

const STILLWATER = `
vec4 medium(vec3 p) {
  vec3 q = p - uBolt.xyz;
  float along = dot(q.xz, uAim.xz), side = dot(q.xz, vec2(-uAim.z, uAim.x)), h = max(p.y, 0.), wide = uShaft.x;
  vec3 w = vec3(along * .30 - uTime * .9, h * .55 - uTime * .25, side * .34);
  float cloud = layered(w + layered3(w * .8 + 3., 2) * .8, 4), lane = exp(-pow(abs(side) / wide, 4.));
  float spray = max(cloud * 1.9 - .60, 0.) * lane * exp(-pow(along / (3. + uShaft.z), 2.)) * exp(-h * .22) * uShaft.y;
  float cold = max(cloud * 1.8 - .5, 0.) * exp(-h * 1.05) * exp(-dot(q.xz, q.xz) / 420.) * uShaft.w;
  return vec4((uGlowColor * .30 + uHotColor * .16) * spray + uGlowColor * cold * .20, spray * .75 + cold * .42);
}
`;

export const MIST = `
vec4 mist(vec3 p) {
  vec3 q = p - uHeart;
  float r = length(q.xz), h = max(p.y, 0.), angle = atan(q.z, q.x);
  vec3 w = vec3(p.xz * .19 + vec2(uTime * .12, uTime * .05), h * .5 + uTime * .06);
  float cloud = layered(w + layered3(w * 1.3 + 4., 2) * .7, 4), low = exp(-h * 1.15);
  float bank = max(cloud * 1.7 - .52, 0.) * low * uShaft.x, open = uShaft.y;
  float swept = uShaft.z > 0. ? smoothstep(open * .55, open * 1.02, r) : 1.;
  float front = exp(-pow((r - open) / (.7 + open * .10), 2.)) * uShaft.z, torn = pow(noise(vec3(cos(angle) * r * .7, sin(angle) * r * .7, h * .6 - uTime * 2.)), 2.) * 2.4;
  float wall = front * torn * exp(-h * .42);
  return vec4(uGlowColor * (bank * swept * .075 + wall * .34) + uHotColor * wall * wall * .22, bank * swept * .30 + wall * .3);
}
`;

const MOONLESS = `${MIST}vec4 medium(vec3 p) { return mist(p); }
`;

export const airWith = (medium) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uHeart, uGlowColor, uHotColor, uDeepColor, uAim, uKey;
uniform vec4 uShaft, uBolt;
uniform vec2 uBound;
${CAMERA}${NOISE}${SAFE_NOISE}${DEPTH}${medium}
void main() {
  vec3 dir = lookThrough(vSpot);
  float wall = awayAt(vSpot) / max(dot(dir, uForward), .05), from = 0., to = min(wall, 130.);
  vec2 way = dir.xz, start = uEye.xz - uHeart.xz;
  float a = dot(way, way) + 1e-6, b = dot(start, way), c = dot(start, start) - uBound.x * uBound.x, inside = b * b - a * c;
  if (inside <= 0.) { oColor = vec4(0., 0., 0., 1.); return; }
  inside = sqrt(inside);
  from = max(from, (-b - inside) / a);
  to = min(to, (-b + inside) / a);
  if (dir.y > .001) to = min(to, (uBound.y - uEye.y) / dir.y);
  if (to <= from) { oColor = vec4(0., 0., 0., 1.); return; }
  float grain = speckle(gl_FragCoord.xy), size = (to - from) / float(STEPS), open = 1.;
  vec3 sum = vec3(0);
  for (int i = 0; i < STEPS; i++) {
    vec4 found = medium(uEye + dir * (from + (float(i) + grain) * size));
    float hold = exp(-found.a * size);
    sum += found.rgb * open * size * .5 * (1. + hold);
    open *= hold;
    if (open < .02) break;
  }
  oColor = vec4(min(sum, vec3(24.)), open);
}`.replaceAll('STEPS', '34');

export const airOf = (kind) => airWith({ dawn: DAWN, war: WAR, astral: ASTRAL, storm: STORM, hunt: HUNT, mountain: MOUNTAIN, heart: HEART, moonless: MOONLESS, cinder: CINDER, stillwater: STILLWATER }[kind]);
