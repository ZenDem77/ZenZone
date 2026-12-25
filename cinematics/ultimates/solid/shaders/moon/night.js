import { STARS } from '../../../../worldEnd/solid/shaders/common.js';
import { MOON, skyWith } from '../sky.js';

export const NIGHT = skyWith(`
${STARS}${MOON}
uniform vec4 uRend;
uniform vec3 uRendWay;
vec3 dome(vec3 d, vec2 face, float near, vec4 look) {
  float l = length(face) + (1. - near) * 20., lit = pow(.5 + .5 * cos(look.x), 1.3) * look.z, out_ = max(l - 1., 0.);
  float disc = smoothstep(1.004, .988, l), edge = abs(l - 1.), turn = atan(face.y, face.x);
  vec3 w = vec3(face.x / uOpen.y * 2.3 + uTime * .05, d.y * 9., 3.);
  vec3 drift = layered3(w * .7, 3) - .45;
  float thick = layered(w + drift * 1.5, 5), high = layered(w + drift * 1.5 + vec3(0., .2, 0.), 4), veil = smoothstep(.46, .70, thick) * smoothstep(-.02, .10, d.y);
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(-.04, .5, d.y)) * look.w;
  float dust = layered(d * 3.4 + 5., 5), lane = exp(-pow(dot(d, normalize(vec3(.62, .55, -.4))) * 2.6, 2.));
  c += uDeepColor * pow(dust * 1.5, 4.) * lane * .30 * uOpen.x;
  float twinkle = .6 + .6 * sin(uTime * 4.5 + noise(d * 60.) * 44.);
  c += (stars(d) + stars(normalize(d.zxy + .21)) * (.45 + lane)) * twinkle * uOpen.x * 1.5 * (1. - disc) * (1. - veil * .7);
  c += uGlowColor * lit * (exp(-out_ * .85) * .15 + exp(-out_ * 3.6) * .30);
  if (disc > 0.) c = mix(c, moonFace(face, min(l, 1.), look.x), disc);
  vec3 cloud = mix(uSkyHigh * .8, uSkyLow * 1.1, clamp((thick - high) * 5. + .35, 0., 1.)) * look.w;
  cloud += mix(uGlowColor, uHotColor, .5) * lit * exp(-out_ * 1.5) * (.10 + 1.1 * clamp((thick - high) * 5. + .1, 0., 1.));
  c = mix(c, cloud, veil * mix(.82, .5, disc));
  float shine = .55 + .45 * noise(vec3(cos(turn) * 2.6, sin(turn) * 2.6, uTime * .5)), run = pow(max(cos(turn + uTime * 1.6), 0.), 60.);
  return c + mix(uGlowColor, uHotColor, .62) * look.y * near * (exp(-edge * 95.) * 2.5 * shine + exp(-edge * 16.) * .12 + exp(-edge * 40.) * run * 2.2);
}
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec3 moon = normalize(uTilt), side = normalize(cross(moon, vec3(0., 1., 0.))), top = cross(side, moon);
  vec2 face = vec2(dot(d, side), dot(d, top)) * uOpen.y;
  float near = step(0., dot(d, moon));
  if (uRend.w <= 0.) return dome(d, face, near, uBolt);
  vec2 along = uRendWay.xy, over = vec2(-along.y, along.x);
  float t = dot(face, along), s = dot(face, over), torn = min(1., uRend.x * 1.4);
  s += ((noise(vec3(t * .7, 1., 3.)) - .5) * .55 + (noise(vec3(t * 3.6, 2., 3.)) - .5) * .13) * torn;
  float way = s > 0. ? 1. : -1., edge = abs(s) - uRend.x;
  vec3 light = mix(uGlowColor, uHotColor, .55);
  if (edge < 0.) {
    vec3 c = dome(d, face, near, vec4(0., 0., uBolt.z, 1.));
    c += light * uRendWay.z * (exp(-max(d.y, 0.) * 5.) * .10 + exp(-max(length(face) - 1., 0.) * .55) * .16);
    return c + light * uRend.z * (exp(edge * 26.) * 2.2 + 2.4 * exp(-uRend.x * 5.));
  }
  vec2 moved = -way * (over * uRend.x + along * uRend.y);
  vec3 e = normalize(d + (side * moved.x + top * moved.y) / uOpen.y);
  vec3 c = dome(e, face + moved, near, uBolt);
  float chip = smoothstep(.07, .0, cells(vec3((face + moved) * 1.15, 2.5)).x) * exp(-edge * 1.5);
  return c + light * uRend.z * (exp(-edge * 30.) * 3.4 + exp(-edge * 3.2) * .16 + chip * .8);
}
`);
