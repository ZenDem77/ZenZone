import { CAMERA, HEAD, NOISE, STARS } from '../../../worldEnd/solid/shaders/common.js';
import { EVENING } from './evening.js';

export const SKY_FRAGMENT = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uHazeColor;
uniform float uDark;
${CAMERA}${NOISE}${STARS}${EVENING}
void main() {
  vec3 dir = lookThrough(vSpot), round_ = normalize(vec3(dir.x, 0., dir.z));
  vec3 c = evening(vec3(dir.x, max(dir.y, 0.), dir.z));
  float h = max(dir.y, 0.), toward = max(dot(round_, normalize(vec3(uMoonDir.x, 0., uMoonDir.z))), 0.);
  vec3 right = normalize(cross(vec3(0., 1., 0.), uMoonDir)), top = cross(uMoonDir, right);
  float near = dot(dir, uMoonDir);
  vec2 q = vec2(dot(dir, right), dot(dir, top)) / max(near, .001) / uMoon.x;
  float l = length(q), disc = near > .2 ? smoothstep(1.01, .985, l) : 0.;
  c += stars(dir) * smoothstep(.12, .45, dir.y) * (1. - disc) * .5;
  c += (uSkyLow * .5 + uMoonColor * .12) * (exp(-max(l - 1., 0.) * 2.6) * .55 + exp(-max(l - 1., 0.) * .7) * .16) * step(.2, near) * uMoon.y;
  if (disc > 0.) {
    float sea = layered(vec3(q * 1.5, 4.), 4), fine = layered(vec3(q * 6., 9.), 3);
    vec4 bowl = cells(vec3(q * 2.1 + 7., .5));
    float shade = .66 + .46 * smoothstep(.34, .6, sea) + (fine - .45) * .26 - smoothstep(.16, .05, bowl.x) * .05;
    c = mix(c, mix(uMoonColor, uSkyLow * 1.5, .22 * smoothstep(.1, -1., q.y)) * shade * (1.5 - l * l * .3) * uMoon.y, disc * .96);
  }
  vec2 sheet = dir.xz / max(dir.y + .07, .05);
  float band = layered(vec3(sheet.x * .22 + uTime * .006, sheet.y * .85, 2.), 5), wisps = layered(vec3(sheet.x * .7 + uTime * .01, sheet.y * 2.6, 6.), 4);
  float veil = smoothstep(.45, .68, band * .78 + wisps * .24) * smoothstep(.015, .10, dir.y) * (1. - smoothstep(.42, .85, dir.y));
  vec3 lit = mix(uSkyMid * .55, uSkyLow * 1.25, smoothstep(.42, .7, wisps) * (.35 + .65 * toward));
  c = mix(c, lit, veil * .62 * (1. - disc * .6));
  float ridge = .006 + .034 * pow(noise(vec3(round_.xz * 3.4, 2.)), 1.6) + .008 * noise(vec3(round_.xz * 15., 5.));
  c = mix(c, mix(uSandColor * .8, uHazeColor * 1.5, .6), smoothstep(.003, -.003, dir.y - ridge) * .85);
  c = mix(c, uHazeColor * (1.1 + toward * 1.5), exp(-h * 13.) * .6);
  oColor = vec4(c * uDark, 1.);
}`;
