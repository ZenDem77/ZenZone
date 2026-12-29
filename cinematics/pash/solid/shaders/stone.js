import { FLAT_SHARE, LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';

export const STONE_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
out vec4 oColor;
uniform vec3 uEye, uRimColor, uFace, uFaceColor, uStone, uStoneDark, uMoss;
uniform float uCreased;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  float rough = layered(vPoint * .55, 4), grain = noise(vPoint * 5.);
  vec4 split = cells(vPoint * .26 + (noise3(vPoint * .8) - .5) * .7);
  float crack = smoothstep(.035, .0, split.x) * step(.62, split.y);
  float fold = uCreased * max(smoothstep(.10, .02, abs(vLocal.y - .16)), smoothstep(.08, .02, abs(vLocal.y - .42)) * .7);
  n = normalize(n + (noise3(vPoint * 1.3) - .5) * .26 + (noise3(vPoint * 4.) - .5) * .14);
  vec3 base = mix(uStoneDark, uStone, smoothstep(.15, .85, rough) * .55 + .2 + grain * .22);
  float green = smoothstep(.2, .75, n.y) * smoothstep(.45, .7, noise(vPoint * .7 + 5.));
  base = mix(base, uMoss, green * .6);
  base *= (1. - crack * .72) * (1. - fold * .62);
  float d = dot(n, uKey), edge = 1. - max(dot(n, v), 0.);
  float lit = smoothstep(-.25, .6, d) * .62 + max(d, 0.) * .3;
  vec3 up = mix(uBounce, uAmbient * 1.35, n.y * .5 + .5);
  float deep = mix(.42, 1., smoothstep(-1.5, 4., vPoint.y));
  vec3 c = base * (uKeyColor * lit + up + uFaceColor * max(dot(n, uFace), 0.) * .5 + rolled(lampLight(vPoint, n, .2, false), 1.4)) * deep;
  c += uRimColor * smoothstep(.62, .96, edge) * (.25 + .75 * smoothstep(-.3, .5, d)) * .55;
  oColor = vec4(hazed(c, vPoint, uEye), 0.);
}`;
