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

export const airOf = (kind) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uHeart, uGlowColor, uHotColor, uDeepColor, uAim, uKey;
uniform vec4 uShaft, uBolt;
uniform vec2 uBound;
${CAMERA}${NOISE}${SAFE_NOISE}${DEPTH}${{ dawn: DAWN, war: WAR, astral: ASTRAL, storm: STORM }[kind]}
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
