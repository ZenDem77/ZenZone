import { HEAD, NOISE } from '../../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from '../light.js';
import { moonlit } from './sheet.js';

export const BODY_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
uniform mat4 uMatrix, uModel;
uniform float uDeep;
out vec3 vPoint, vNormal, vSpot;
void main() {
  vSpot = vec3(aPoint.xy, aPoint.z * uDeep);
  vNormal = mat3(uModel) * vec3(aNormal.xy * uDeep, aNormal.z);
  vPoint = (uModel * vec4(vSpot, 1.)).xyz;
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

const CELL = `
uniform sampler2D uPicture;
uniform vec4 uCell, uHalf;
uniform float uGone;
vec2 cellAt(vec2 spot) { return uCell.xy + (clamp(spot, -.99, .99) * vec2(.5, -.5) + .5) * uCell.zw; }
float crumble(vec3 spot) { return noise(spot * 4.5 + uHalf.w * 3. + 8.) * .62 + noise(spot * 13. + 25.) * .38; }
bool missing(vec3 spot) { return uHalf.w * dot(uHalf.xyz, spot) < 0. || (uGone > 0. && crumble(spot) < uGone * 1.15 - .08); }
`;

export const BODY_CAST = `${HEAD}
in vec3 vPoint, vNormal, vSpot;
${NOISE}${CELL}
void main() { if (missing(vSpot)) discard; }`;

export const BODY_FRAGMENT = moonlit(`${HEAD}
in vec3 vPoint, vNormal, vSpot;
out vec4 oColor;
uniform mat4 uModel;
uniform vec3 uEye, uOwnEye, uRimColor, uGlowColor, uHotColor, uDeepColor;
uniform float uFlash, uThin, uWarm, uThick, uDeep;
uniform vec2 uSeam;
${NOISE}${CELL}${FLAT_SHARE}${LIGHT}
vec3 lit(vec3 base, vec3 p, vec3 n, vec3 v, float turn, float wet) {
  float d = dot(n, uKey), sunny = keyShade(p, n, turn), edge = 1. - max(dot(n, v), 0.);
  vec3 c = base * (uKeyColor * (smoothstep(-.06, .14, d) * .72 + max(d, 0.) * .4) * sunny + mix(uBounce, uAmbient, n.y * .5 + .5) * 1.2 + rolled(lampLight(p, n, .15, false), 1.8));
  c += uRimColor * smoothstep(.42, .92, edge) * (.35 + .65 * smoothstep(-.5, .4, d)) * (.42 + base) * .8;
  return c + uKeyColor * sunny * pow(max(dot(n, normalize(uKey + v)), 0.), 70.) * wet;
}
void main() {
  if (missing(vSpot) || (uThin > 0. && speckle(gl_FragCoord.xy + 5.) < uThin)) discard;
  vec4 paint = texture(uPicture, cellAt(vSpot.xy)), blurred = textureLod(uPicture, cellAt(vSpot.xy * .8), 4.5);
  vec3 own = blurred.rgb / max(blurred.a, .02), base = mix(own, paint.rgb / max(paint.a, .02), smoothstep(.12, .4, paint.a));
  vec3 v = normalize(uEye - vPoint), c;
  float turn = speckle(gl_FragCoord.xy) * 6.2832, aside = uHalf.w == 0. ? dot(normalize(uHalf.xy), vSpot.xy) : dot(uHalf.xyz, vSpot);
  if (gl_FrontFacing || uHalf.w == 0.) {
    base = mix(own * .8, base, smoothstep(-.1, .1, vSpot.z));
    c = lit(base, vPoint, normalize(vNormal), v, turn, .35);
    float inside = texture(uPicture, cellAt(vSpot.xy + normalize(vSpot.xy + .001) * .085)).a;
    c += uRimColor * (1. - inside) * mix(.12, 1.15, smoothstep(.25, .8, abs(vSpot.z) / max(uThick * uDeep, .001)));
    c += uHotColor * uSeam.x * (exp(-abs(aside) * 70.) * 2.4 + exp(-abs(aside) * 16.) * .28);
    c = mix(c, uHotColor * 2.2, uFlash);
  } else {
    vec3 ray = vSpot - uOwnEye, q = uOwnEye - ray * dot(uHalf.xyz, uOwnEye) / (sign(dot(uHalf.xyz, ray)) * max(abs(dot(uHalf.xyz, ray)), 1e-4));
    vec3 face = normalize(mat3(uModel) * uHalf.xyz) * -uHalf.w, world = (uModel * vec4(q, 1.)).xyz;
    float cover = textureLod(uPicture, cellAt(q.xy), 3.6).a, brink = 1. - smoothstep(.55, .98, cover);
    float grain = layered(vec3(q.xy * 3.4, q.z * 7.) + 9., 4), rings = .5 + .5 * sin((cover * 9. + grain * 5.) * 3.);
    c = lit(own * (.10 + .5 * grain) + uDeepColor * .5, world, face, v, turn, .5);
    float heat = uWarm * (.32 + .5 * rings * grain + 1.7 * brink * brink);
    c += mix(uGlowColor, uHotColor, clamp(heat * .55, 0., 1.)) * heat * 1.25;
  }
  if (uGone > 0.) c += mix(uGlowColor, uHotColor, .6) * 4. * smoothstep(uGone * 1.15 + .12, uGone * 1.15 - .08, crumble(vSpot));
  oColor = vec4(mix(hazed(c, vPoint, uEye), base, uPlain), 0.);
}`);
