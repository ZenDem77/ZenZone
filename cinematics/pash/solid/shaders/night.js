import { CAMERA, HEAD, NOISE, STARS } from '../../../worldEnd/solid/shaders/common.js';

export const NIGHT_FRAGMENT = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uGlowColor, uHotColor, uDeepColor, uSkyLow, uSkyHigh, uMoonDir;
uniform vec4 uMoon, uPool, uBreak;
uniform float uUnder;
${CAMERA}${NOISE}${STARS}
vec3 cloudSea(vec3 dir, float near) {
  float t = (-30. - max(uEye.y, 0.)) / dir.y;
  vec2 at = dir.xz * t + uEye.xz;
  vec3 spot = vec3(at * .034, uTime * .03);
  spot.x += uTime * .02;
  float thick = layered(spot, 5), toward = layered(spot + vec3(uMoonDir.xz * .28, 0.), 4);
  float lit = clamp((thick - toward) * 3.2 + .42, 0., 1.), body = smoothstep(.30, .62, thick);
  vec3 c = mix(uDeepColor * .5, mix(uSkyLow * 1.1, uGlowColor * .42 + uSkyLow, lit * (.45 + .55 * near)), body);
  return mix(uSkyLow * 1.25 + uGlowColor * .06 * near, c, exp(-t * .0028));
}
void main() {
  vec3 dir = lookThrough(vSpot);
  if (uUnder > .5) {
    float up = dir.y * .5 + .5;
    float murk = layered(dir * 2.6 + vec3(0., -uTime * .05, 0.), 3);
    oColor = vec4(mix(uDeepColor * .05, uDeepColor * .85 + uGlowColor * .06, pow(up, 1.5)) * (.55 + murk), 1.);
    return;
  }
  float turned = max(dot(normalize(dir.xz), normalize(uMoonDir.xz)), 0.);
  vec2 hit = uEye.xz - dir.xz * uEye.y / min(dir.y, -.0001);
  if (dir.y < -.002 && !(uEye.y > 0. && length(hit - uPool.xy) < uPool.z)) { oColor = vec4(cloudSea(dir, turned), 1.); return; }
  if (dir.y < -.002) {
    float murk = layered(vec3(dir.xz * 3., uTime * .2), 3);
    oColor = vec4(uDeepColor * (.10 + murk * .3) + uGlowColor * .10 * pow(murk, 2.), 1.);
    return;
  }
  float high = max(dir.y, 0.), near = max(dot(dir, uMoonDir), 0.);
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(.0, .55, high));
  vec3 right = normalize(cross(vec3(0., 1., 0.), uMoonDir)), top = cross(uMoonDir, right);
  vec2 q = vec2(dot(dir, right), dot(dir, top)) / max(dot(dir, uMoonDir), .001) / uMoon.x;
  float l = length(q), disc = near > .2 ? smoothstep(1.012, .985, l) : 0.;
  c += stars(dir) * smoothstep(-.02, .2, dir.y) * (1. - disc) * smoothstep(1., 2.6, l) * .8;
  c += uGlowColor * (exp(-max(l - 1., 0.) * 2.4) * .30 + exp(-max(l - 1., 0.) * .6) * .06) * step(.2, near) * uMoon.y;
  if (disc > 0.) {
    float sea = layered(vec3(q * 1.7, 4.), 4), fine = layered(vec3(q * 6., 9.), 3), pits = 0.;
    vec4 bowl = cells(vec3(q * 2.3 + 11., .5));
    pits = smoothstep(.16, .05, bowl.x) * .3;
    float shade = .62 + .52 * smoothstep(.34, .58, sea) + (fine - .45) * .3 - pits * .16;
    c = mix(c, mix(uGlowColor, uHotColor, .72) * shade * (1.05 - l * l * .24) * uMoon.y * 1.7, disc);
  }
  float drift = layered(vec3(dir.xz / max(dir.y + .22, .1) * .9 + uTime * .012, 2.), 4);
  float veil = smoothstep(.42, .72, drift) * smoothstep(.02, .25, dir.y) * (1. - smoothstep(.45, .9, dir.y));
  c = mix(c, mix(uSkyLow * .7, uGlowColor * .5, pow(near, 7.)), veil * .34 * uMoon.z);
  vec2 round_ = normalize(dir.xz);
  float ridge = .035 + .15 * pow(noise(vec3(round_ * 3.1, 2.)), 2.2) + .022 * layered(vec3(round_ * 13., 6.), 3), peak = smoothstep(.004, -.004, dir.y - ridge);
  float snow = smoothstep(.55, .95, dir.y / ridge + (noise(vec3(round_ * 40., dir.y * 60.)) - .5) * .4);
  c = mix(c, mix(uSkyLow * .62, uSkyLow * 1.3 + uGlowColor * .16 * (.3 + turned), snow), peak * .85);
  float bank = .012 + .07 * layered(vec3(round_ * 5. + uTime * .006, 9.), 4);
  c = mix(c, uSkyLow * 1.35 + uGlowColor * .10 * (.4 + turned), smoothstep(.02, -.02, dir.y - bank) * .8);
  c = mix(c, uSkyLow * 1.2 + uGlowColor * .05, exp(-high * 16.) * .55);
  oColor = vec4(c, 1.);
}`;
