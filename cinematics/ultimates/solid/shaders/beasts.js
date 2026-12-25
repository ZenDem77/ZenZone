import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from './light.js';

export const BEAST_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uBase, uShine, uRimColor, uGlowColor, uHotColor, uFace, uFaceColor;
uniform float uFade, uEdge, uLight;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  float grain = noise(vLocal * 4.6 + vec3(0., uTime * .9, 0.)) * .7 + noise(vLocal * 13.) * .3;
  if (uFade < 1. && grain > uFade * 1.15) discard;
  float ember = uFade < 1. ? smoothstep(uFade * 1.15 - .16, uFade * 1.15, grain) : 0.;
  if (uEdge > .5) { oColor = vec4(mix(hazed(uBase * (.16 + uAmbient * .5) + uGlowColor * (.10 + uLight), vPoint, uEye), uBase, uPlain), 0.); return; }
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  float fur = noise(vec3(vLocal.xy * 9., vLocal.z * 2.4)) * .6 + noise(vec3(vLocal.xy * 21., vLocal.z * 5.)) * .4;
  vec3 base = uBase * (.72 + .56 * fur);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, sunny = keyShade(vPoint, n, turn), d = dot(n, uKey);
  float cel = smoothstep(-.02, .09, d + (fur - .5) * .16) * .74 + max(d, 0.) * .4;
  vec3 c = base * (uKeyColor * cel * sunny + mix(uBounce * 1.2, uAmbient * 1.2, n.y * .5 + .5) + rolled(lampLight(vPoint, n, .15, false), 1.8));
  float f = dot(n, uFace);
  c += base * uFaceColor * (smoothstep(.05, .16, f) * .5 + max(f, 0.) * .3);
  float rim = smoothstep(.5, .95, 1. - max(dot(n, v), 0.));
  c += uRimColor * rim * (.3 + .7 * smoothstep(-.4, .5, d)) * (.3 + base) + uGlowColor * rim * (.10 + uLight * 1.4);
  c = mix(c, uGlowColor * (.8 + fur) + uHotColor * (.5 + rim * 2.), uLight * .85) + uShine;
  c += mix(uGlowColor, uHotColor, ember) * ember * 2.6;
  oColor = vec4(mix(hazed(c, vPoint, uEye), base + uShine, uPlain), 0.);
}`;
