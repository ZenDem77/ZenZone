import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { HAZE, LAMPS, SAFE_NOISE, SHADE } from './light.js';

export const LAND_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aKind;
uniform mat4 uMatrix;
out vec3 vPoint, vNormal, vKind;
void main() {
  vPoint = aPoint;
  vNormal = aNormal;
  vKind = aKind;
  gl_Position = uMatrix * vec4(aPoint, 1.);
}`;

export const LAND_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vKind;
out vec4 oColor;
uniform vec3 uEye, uSunColor, uAmbient, uGround, uSnow, uGrass, uRock, uSand, uWater, uShine;
uniform vec3 uPath;
uniform vec4 uFeet, uPrint, uRegions, uWalk;
uniform vec2 uNear;
uniform float uDay, uTime, uSunTan;
${NOISE}${SAFE_NOISE}${SHADE}${LAMPS}${HAZE}
float bend(float d) { float t = clamp((d - uPath.x) / uPath.y, 0., 1.); return uPath.z * t * t * (3. - 2. * t); }
vec2 sole(vec2 p, float aside, float pace, float until) {
  float d = -p.y, i = floor((d - uPrint.x) / pace), end = uPrint.x + (i + 1.) * pace;
  if (i < 0. || end > until) return vec2(0);
  float side = mod(i, 2.) * 2. - 1., wobble = fract(i * .618) - .5;
  vec2 q = vec2(p.x - bend(d) - aside - side * uPrint.y - wobble * .05, d - end + pace * .5);
  q.x += q.y * side * .12;
  float front = length((q - vec2(0., .1)) / (uPrint.zw * vec2(.95, .72))), heel = length((q + vec2(0., .2)) / (uPrint.zw * vec2(.74, .42)));
  float l = min(front, heel), ragged = (noise(vec3(p * 9., i)) - .5) * .22;
  return vec2(smoothstep(1.12, .62, l + ragged), smoothstep(1.0, 1.2, l + ragged) * smoothstep(1.95, 1.2, l + ragged));
}
vec2 tracks(vec2 p) { return max(sole(p, 0., uWalk.x, uWalk.y), sole(p, 1.75, uWalk.z, uWalk.w)); }
float relief(vec2 p, float close) {
  float drift = noise(vec3(p * mat2(.86, .5, -.5, .86) * vec2(.36, .8), 1.)) * .16 + noise(vec3(p * mat2(.9, -.44, .44, .9) * vec2(1.1, 2.7), 4.)) * .03;
  float grain = (noise(vec3(p * 9., 2.)) * .010 + noise(vec3(p * 23., 6.)) * .0045) * close;
  if (close < .12) return drift + grain;
  vec2 step_ = tracks(p);
  return drift * (1. - step_.x * .6) + grain * (1. + step_.y * 3.) - step_.x * .15 + step_.y * .022;
}
float woods(vec2 p, out float tone) {
  vec2 i = floor(p), f = p - i;
  float near = 9.;
  tone = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 g = vec2(x, y);
    vec3 r = mixed(vec3(i + g, 5.));
    float l = length(g + r.xy - f) / (.55 + r.z * .5);
    if (l < near) { near = l; tone = r.z; }
  }
  return near;
}
void main() {
  vec3 to = vPoint - uEye;
  float far = length(to), close = exp(-far * .045), turn = speckle(gl_FragCoord.xy) * 6.2832;
  vec3 view = to / far, n = normalize(vNormal);
  float grain = layered(vPoint * vec3(.09, .2, .09), 4) - .45, broad = layered(vec3(vPoint.xz * .017, 8.), 3) - .43;
  float steep = smoothstep(.88, .68, n.y + grain * .25);
  float reach = length(vPoint.xz), side = vPoint.x / max(reach, 1.) + grain * .16 + broad * .34;
  float home = 1. - smoothstep(uNear.x, uNear.y, reach + grain * 40.);
  float snow = max(max(home, smoothstep(uRegions.x, uRegions.y, side)), smoothstep(.2, .8, vKind.x + grain * .5));
  float sand = smoothstep(uRegions.z, uRegions.w, -side) * (1. - home) * (1. - snow), wet = smoothstep(.45, .62, vKind.z + grain * .1);
  vec3 wide = (layered3(vPoint * vec3(.22, .3, .22), 5) - .47) * mix(.62, .3, snow) * (1. - close * .7);
  float gap = max(.018, far * .0022);
  float dent = 0., brim = 0.;
  if (far < 75.) {
    float here = relief(vPoint.xz, close);
    vec2 slope = vec2(relief(vPoint.xz + vec2(gap, 0.), close), relief(vPoint.xz + vec2(0., gap), close)) - here;
    n = normalize(n - vec3(slope.x, 0., slope.y) / gap * mix(.3, 1., close) * smoothstep(75., 40., far));
    vec2 step_ = tracks(vPoint.xz) * smoothstep(60., 40., far);
    dent = step_.x;
    brim = step_.y;
  }
  float dunes = 0.;
  if (sand > 0.) dunes = sin(dot(vPoint.xz, vec2(.10, .27)) + broad * 16. + grain * 3.);
  wide += vec3(.35, 0., .94) * cos(dot(vPoint.xz, vec2(.10, .27)) + broad * 16. + grain * 3.) * .17 * sand;
  n = normalize(n + wide * (1. - wet));
  float tone = 0., trees = 2., copse = 0.;
  if (far > 55.) {
    copse = smoothstep(.40, .56, layered(vec3(vPoint.xz * .012, 5.), 3) + grain * .2);
    if (copse > 0.) trees = woods(vPoint.xz * .13, tone);
  }
  vec3 base = mix(uGrass * (.72 + grain * 1.3 + broad * .6), uSand * (.92 + grain * .35 + dunes * .05), sand);
  base = mix(base, uSnow * (.97 + grain * .06), snow);
  float leafy = copse * (1. - sand) * smoothstep(55., 150., far) * (1. - steep) * (1. - wet) * smoothstep(1.02, .7, trees);
  vec3 crown = mix(vec3(.030, .085, .060), vec3(.055, .115, .065), tone) * (1.25 - trees * .8);
  base = mix(base, mix(crown, uSnow * .62, snow * smoothstep(.75, .1, trees) * .55), leafy * .88);
  base = mix(base, uRock * (.62 + grain * 1.3), steep * (1. - sand * .55) * smoothstep(60., 200., far) * (1. - leafy));
  float open = smoothstep(-.045, .02, uSunTan - vKind.y);
  float clouds = 1.;
  if (far > 40.) clouds = mix(1., .58 + .42 * smoothstep(.56, .38, layered(vec3(vPoint.xz * .0085 + uTime * vec2(.011, .004), 3.), 3)), smoothstep(40., 160., far));
  float sunny = open * clouds * (max(uSunColor.r, uSunColor.b) > .001 ? sunShade(vPoint, vec3(0., 1., 0.), turn) : 1.);
  float lamp = far < 90. ? lampShade(vPoint, vec3(0., 1., 0.), turn) : 1.;
  float a = max(dot(n, uSun), 0.), wrap = max(dot(n, uSun) * .55 + .45, 0.);
  float soft = mix(a, a * .72 + wrap * wrap * .34, snow);
  vec3 deep = mix(vec3(1.), vec3(.86, .93, 1.24), snow);
  vec2 away = vPoint.xz - uFeet.xy;
  float rest = 1. - .62 * uFeet.w * exp(-dot(away, away) / (uFeet.z * uFeet.z * .55));
  if (uFolkCount > 0. && far > 8.) rest *= folkRest(vPoint, vec3(0., 1., 0.));
  float cave = 1. - dent * .5;
  vec3 up = mix(uGround, uAmbient, n.y * .5 + .5);
  vec3 c = base * (uSunColor * soft * sunny * (1. - dent * .45) + up * deep * rest * cave + lamps(vPoint, n, lamp) * rest * (1. - dent * .3));
  c += base * snow * uSunColor * sunny * pow(max(dot(view, uSun), 0.), 6.) * (.05 + brim * .1);
  vec3 h = normalize(uSun - view);
  float sheen = pow(max(dot(normalize(n + (layered3(vPoint * 3.1, 2) - .37) * .25), h), 0.), 38.);
  c += uSunColor * sunny * sheen * mix(.03, .22, snow) * (1. - wet);
  if (far < 48.) {
    float fleck = 0.;
    for (int i = 0; i < 2; i++) {
      float scale = i == 0 ? 46. : 21.;
      vec3 id = floor(vPoint * scale), r = mixed(id);
      vec3 facet = normalize(r * 2. - 1. + vec3(0., .5, 0.));
      vec3 off = fract(vPoint * scale) - .5;
      fleck += step(.935, r.x) * smoothstep(.5, .1, length(off)) * pow(max(dot(facet, h), 0.), 17.) * (i == 0 ? 1. : 1.5);
    }
    vec3 shine = uSunColor * sunny * 3.4 + lamps(vPoint, vec3(0., 1., 0.), lamp) * 4.;
    c += snow * shine * fleck * smoothstep(48., 14., far) * (1. - dent);
  }
  if (vKind.z > 0.) {
  vec3 bounce = reflect(view, normalize(vec3((noise(vec3(vPoint.xz * vec2(.9, .35), uTime * .25)) - .5) * .11, 1., (noise(vec3(vPoint.xz * vec2(.35, .9), 7. + uTime * .2)) - .5) * .11)));
  float skim = pow(1. - max(bounce.y, 0.), 4.), glitter = pow(max(dot(bounce, uSun), 0.), 90.);
  vec3 river = mix(uWater * up * 1.2, mix(uShine, airColor(bounce), .5) * .8, .25 + .7 * skim) + uSunColor * sunny * glitter * 2.1;
  c = mix(c, river, wet);
  c = mix(c, c * .62, smoothstep(.22, .45, vKind.z + grain * .1) * (1. - wet));
  }
  oColor = vec4(hazy(c, vPoint, uEye), 1.);
}`;
