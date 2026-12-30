import { LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { HEAD, NOISE } from './common.js';
import { FLAME } from './flame.js';
import { EMBER } from './planet.js';

export const HERO_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
layout(location = 0) out vec4 oColor;
uniform vec3 uEye, uBase, uBaseB, uShine, uRimColor;
uniform float uSkin, uFlat, uSplitAt, uSoot, uStand;
uniform sampler2D uPaint;
${NOISE}${LIGHT}${FLAME}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  if (uFlame > .5) {
    vec3 fire = flameOf(n, v);
    oColor = vec4(mix(hazed(fire * uFlameLight, vPoint, uEye), fire, uFlat), 1.);
    return;
  }
  vec3 base = mix(uBase, uBaseB, smoothstep(uSplitAt - .01, uSplitAt + .01, vLocal.x) * step(-8., uSplitAt));
  if (uSkin > .5) base = mix(base, textureLod(uPaint, .5 + vLocal.xz * .262, .6).rgb, smoothstep(-.42, -.30, vLocal.y));
  float turn = speckle(gl_FragCoord.xy) * 6.2832, open = keyShade(vPoint, n, turn), d = dot(n, uKey);
  float cel = smoothstep(-.03, .10, d) * .70 + max(d, 0.) * .42;
  vec3 up = mix(uBounce, uAmbient, n.y * .5 + .5) * mix(.28, 1., smoothstep(-.1, 1.7, vPoint.y - uStand)), dirty = base * mix(1., .62 + .5 * layered(vLocal * 2.6, 3), uSoot);
  vec3 c = dirty * (uKeyColor * cel * open + up * 1.25 + rolled(lampLight(vPoint, n, .15, false), 1.6));
  float edge = 1. - max(dot(n, v), 0.), rim = smoothstep(.42, .88, edge), behind = smoothstep(-.35, .6, dot(n, uKey) + .25);
  c += uRimColor * rim * behind * (.35 + base) * mix(.45, 1., open);
  c += uKeyColor * open * pow(max(dot(n, normalize(uKey + v)), 0.), 54.) * .32 * (.2 + base) + uShine;
  oColor = vec4(mix(hazed(c, vPoint, uEye), base, uFlat), 1.);
}`;

export const STONE_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
layout(location = 0) out vec4 oColor;
uniform vec3 uEye, uBase, uBaseB, uRimColor;
uniform float uHeat, uTurf;
${NOISE}${LIGHT}${EMBER}
void main() {
  vec3 n = normalize(vNormal), view = normalize(uEye - vPoint), own = mixed(vec3(vId, 3., 9.));
  vec3 q = vLocal * 1.9 + vId * 1.37, rough = layered3(q, 4) - .46;
  float far = length(vPoint - uEye), near = smoothstep(120., 30., far);
  n = normalize(n + rough * .85);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, strata = layered(vec3(q.x * .4, q.y * 3.2 + rough.x * 2., q.z * .4), 3);
  vec4 seam = near > 0. ? cells(vLocal * 1.7 + vId * 1.7) : vec4(1., .5, .5, .5);
  float crack = mix(1., smoothstep(.0, .10, seam.x), near), worn = smoothstep(.62, 1.05, length(vLocal)) * .5;
  vec3 base = mix(uBase, uBaseB, clamp(strata * 1.6 - .25 + (own.y - .5) * .5, 0., 1.)) * (.55 + .6 * own.x + rough.x * 1.3 + worn) * mix(.35, 1., crack);
  base = mix(base, vec3(.055, .090, .030) * (.6 + rough.y * 2.), uTurf * smoothstep(.35, .75, n.y + rough.z * .8) * step(own.z, .6));
  float open = keyShade(vPoint, n, turn), d = dot(n, uKey);
  vec3 c = base * (uKeyColor * max(d, 0.) * open + mix(uBounce, uAmbient, n.y * .5 + .5) + rolled(lampLight(vPoint, n, .10, false), 3.));
  c += uRimColor * pow(1. - max(dot(n, view), 0.), 3.5) * max(dot(-view, uKey) * .7 + .3, 0.) * open * .35;
  float hot = uHeat * step(own.z, uHeat * 1.4) * (1. - far / 700.);
  if (hot > 0.) c += ember(clamp(hot * (smoothstep(.16, .0, seam.x) * 1.1 + smoothstep(.35, .75, layered(q * .9 + 7., 3)) * .55), 0., 1.2)) * 1.4;
  oColor = vec4(hazed(c, vPoint, uEye), 1.);
}`;
