import { LIGHT } from '../../../ultimates/solid/shaders/light.js';
import { HEAD, NOISE } from './common.js';
import { EMBER } from './planet.js';
import { TURN } from './solids.js';

export const SLAB_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPiece;
uniform mat4 uMatrix;
uniform vec4 uHeave;
uniform float uAge, uForce, uPit;
out vec3 vPoint, vNormal, vHome;
flat out vec4 vPiece;
${TURN}
vec2 hop(float t, float v) {
  float air = 2. * v / uHeave.z;
  if (t < air) return vec2(v * t - .5 * uHeave.z * t * t, sin(t / air * 3.14159));
  t -= air;
  v *= .3;
  air *= .3;
  return t < air ? vec2(v * t - .5 * uHeave.z * t * t, .16 * sin(t / air * 3.14159)) : vec2(0.);
}
void main() {
  float d = aPiece.z, own = fract(aPiece.w * 13.7), t = max(uAge - d / uHeave.x - own * .025, 0.);
  vec2 lift = hop(t, uHeave.y * uForce * exp(-d * .15) * (.6 + .8 * own)) * (1. - uPit);
  vec2 way = aPiece.xy / max(d, .05);
  vec3 axis = vec3(way.y, 0., -way.x) + (vec3(fract(aPiece.w * 7.1), 0., fract(aPiece.w * 3.3)) - vec3(.5, 0., .5)) * .9;
  mat3 turn = turnBy(axis, lift.y * uHeave.w * uForce * exp(-d * .07) * (.45 + .9 * fract(aPiece.w * 5.9)));
  vec3 pivot = vec3(aPiece.x, -.4, aPiece.y), p = aPoint;
  if (uPit > .5) p.y = min(p.y, 0.) * .2 - .04;
  p = turn * (p - pivot) + pivot + vec3(way.x, 0., way.y) * lift.y * 1.1 * uForce * exp(-d * .1) + vec3(0., lift.x, 0.);
  vPoint = p;
  vNormal = turn * aNormal;
  vHome = aPoint;
  vPiece = aPiece;
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const SLAB_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vHome;
flat in vec4 vPiece;
layout(location = 0) out vec4 oColor;
uniform sampler2D uFloor;
uniform vec3 uEye, uGlowColor;
uniform float uPit, uFade, uHeat, uPaper;
${NOISE}${LIGHT}${EMBER}
vec3 molten(vec3 p, float heat) {
  vec3 q = vec3(p.xz * .55, uTime * .35);
  float flow = layered(q + (layered3(q * 1.3, 2) - .37) * 1.2, 4), near = exp(-length(p.xz) * .20), power = clamp(heat * (.30 + near * 1.1) + (flow - .47) * 1.4, 0., 1.3);
  return mix(ember(power), uGlowColor * power * power * 2.6, .45);
}
void main() {
  if (uPit > .5) {
    vec3 rough = layered3(vec3(vPoint.xz * .9, 2.), 4) - .46;
    vec3 c = vec3(.030, .020, .032) * (.7 + rough.x * 2.) + molten(vPoint, uHeat) * uHeat;
    oColor = vec4(c * uFade, uFade);
    return;
  }
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint), c;
  if (!gl_FrontFacing && dot(n, v) < 0.) n = -n;
  float turn = speckle(gl_FragCoord.xy) * 6.2832, open = keyShade(vPoint, n, turn), deep = -vHome.y, from = max(vPoint.y, 0.);
  if (deep < .004) {
    vec3 paint = texture(uFloor, vHome.xz / uPaper + .5).rgb, bump = layered3(vec3(vHome.xz * 2.1, 3.), 3) - .43, nb = normalize(n + bump * .35);
    c = paint * (uKeyColor * max(dot(nb, uKey), 0.) * 1.15 * open + uAmbient * (.75 + .25 * nb.y) + rolled(lampLight(vPoint, nb, .12, false), 4.));
  } else {
    vec3 q = vHome + vPiece.w * 9., rough = layered3(q * vec3(1.6, 2.8, 1.6), 4) - .46;
    float strata = layered(vec3(q.x * .5, q.y * 5. + rough.x * 1.6, q.z * .5), 3), soil = smoothstep(.34, .22, deep + rough.y * .3);
    vec4 seam = cells(q * vec3(1.5, 2.6, 1.5) + rough * .5);
    vec3 base = mix(mix(vec3(.075, .056, .066), vec3(.285, .215, .195), strata * 1.5 - .1) * (.6 + .7 * seam.y) * mix(.4, 1., smoothstep(.0, .1, seam.x)), vec3(.125, .080, .052) * (.8 + rough.z), soil);
    vec3 nb = normalize(n + rough * 1.1);
    c = base * (uKeyColor * max(dot(nb, uKey), 0.) * open + mix(uBounce, uAmbient, nb.y * .5 + .5) + rolled(lampLight(vPoint, nb, .15, false), 5.));
    c += base * uGlowColor * uHeat * max(-nb.y * .7 + .5, 0.) * 5. * exp(-from * .35);
    c += ember(clamp(uHeat * smoothstep(.10, .0, seam.x) * .8, 0., 1.)) * uHeat * .5;
  }
  oColor = vec4(c * uFade, uFade);
}`;

export const GROUND_VERTEX = `${HEAD}
uniform mat4 uMatrix;
out vec3 vPoint;
void main() {
  vPoint = vec3(gl_VertexID & 1, 0., gl_VertexID >> 1) * vec3(68., 0., 46.) - vec3(34., 0., 30.);
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const GROUND = `${HEAD}
in vec3 vPoint;
layout(location = 0) out vec4 oColor;
uniform vec4 uRing;
uniform vec3 uRingColor;
uniform float uShadow;
${NOISE}${LIGHT}
void main() {
  float turn = speckle(gl_FragCoord.xy) * 6.2832, far = length(vPoint.xz), dark = (1. - keyShade(vPoint, vec3(0., 1., 0.), turn)) * uShadow;
  vec3 bump = layered3(vec3(vPoint.xz * 1.3, 4.), 3) - .43, light = rolled(lampLight(vPoint, normalize(vec3(0., 1., 0.) + bump * .9), .05, false), 2.4) * vec3(.13, .15, .12);
  vec2 way = vPoint.xz / max(far, .01);
  float ragged = (noise(vec3(way * 7., 2.)) - .5) * 1.4, ring = exp(-pow((far - uRing.x + ragged) / uRing.y, 2.) * (far > uRing.x - ragged ? 3. : .35)) * uRing.z;
  oColor = vec4(light + uRingColor * ring * (.4 + noise(vec3(way * 21., far * .4))), dark);
}`;
