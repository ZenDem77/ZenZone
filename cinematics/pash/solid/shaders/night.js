import { CAMERA, HEAD, NOISE, STARS } from '../../../worldEnd/solid/shaders/common.js';

export const NIGHT_FRAGMENT = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uGlowColor, uHotColor, uDeepColor, uSkyLow, uSkyHigh, uMoonDir;
uniform vec4 uMoon, uPool, uBreak;
uniform float uUnder;
${CAMERA}${NOISE}${STARS}
float giant(vec2 q, float phase, out float eyes) {
  float body = length((q - vec2(0., .30)) / vec2(.29 + .05 * smoothstep(.5, .0, q.y), .42)) - 1.;
  float head = (length(q - vec2(0., .83)) - .115) * 3.;
  eyes = smoothstep(.022, .008, length(vec2(abs(q.x) - .042, q.y - .84))) * (.5 + .4 * sin(uTime * .5 + phase));
  return min(body, head);
}
void main() {
  vec3 dir = lookThrough(vSpot);
  if (uUnder > .5) {
    float up = dir.y * .5 + .5;
    float murk = layered(dir * 2.6 + vec3(0., -uTime * .05, 0.), 3);
    oColor = vec4(mix(uDeepColor * .05, uDeepColor * .85 + uGlowColor * .06, pow(up, 1.5)) * (.55 + murk), 1.);
    return;
  }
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
  vec2 way = dir.xz, start = uEye.xz - uPool.xy;
  float a = dot(way, way) + 1e-6, b = dot(start, way), reach = uPool.z + 3.4, inside = b * b - a * (dot(start, start) - reach * reach);
  if (inside > 0. && uPool.w > 0.) {
    float t = (-b + sqrt(inside)) / a;
    vec3 p = uEye + dir * t;
    float angle = atan(p.z - uPool.y, p.x - uPool.x), part = angle / 6.28318 * 8. + .5, id = floor(part);
    float tall = 10.6 + 1.6 * sin(id * 2.3), eyes;
    float body = giant(vec2((fract(part) - .5) * 6.28318 / 8. * reach / tall, p.y / tall), id * 1.7, eyes);
    float shown = smoothstep(.03, -.03, body), rim = exp(-abs(body) * 16.) * step(body, .03);
    vec3 dark = uDeepColor * (.16 + .5 * exp(-p.y * .35)) + uGlowColor * rim * (.10 + .5 * pow(near, 3.));
    c = mix(c, dark, shown * uPool.w * .94) + uHotColor * eyes * 1.4 * uPool.w;
  }
  c = mix(c, uSkyLow * 1.2 + uGlowColor * .05, exp(-high * 16.) * .55);
  oColor = vec4(c, 1.);
}`;
