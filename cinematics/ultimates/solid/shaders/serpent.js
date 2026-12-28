import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from './light.js';

export const SERPENT_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aSkin;
uniform mat4 uMatrix, uModel;
out vec3 vPoint, vNormal, vLocal, vSkin;
flat out float vKind;
void main() {
  vec4 world = uModel * vec4(aPoint, 1.);
  vPoint = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vLocal = aPoint;
  vSkin = aSkin;
  vKind = aSkin.z;
  gl_Position = uMatrix * world;
}`;

const SEEN = `
float seen(vec3 at) {
  if (uVeil.w <= 0.) return 1.;
  vec3 goal = uVeil.xyz - uEye, away = at - uEye;
  float share = dot(away, goal) / dot(goal, goal), wide = uVeil.w * clamp(share, 0., 1.);
  float aside = share > 0. && share < 1. ? smoothstep(wide * .75, wide + .01, length(away - goal * share)) : 1.;
  return aside * smoothstep(1.4, 3.4, length(away));
}
`;

const EYE = `
float lidded(vec2 a, vec2 b, vec2 c, float x) {
  float p = a.x - 2. * b.x + c.x, q = b.x - a.x, r = a.x - x, t = clamp((-q + sign(c.x - a.x) * sqrt(max(q * q - p * r, 0.))) / p, 0., 1.);
  return mix(mix(a.y, b.y, t), mix(b.y, c.y, t), t);
}
float eyeAt(vec2 p) {
  const vec2 front = vec2(.88, .29), back = vec2(.10, .67);
  p.y = abs(p.y);
  float inner = lidded(back, vec2(.42, .455), front, p.x), outer = lidded(front, vec2(.66, .70), back, p.x);
  float ends = max(back.x - p.x, p.x - front.x);
  return max(max(inner - p.y, p.y - outer), ends);
}
`;

export const SERPENT_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vLocal, vSkin;
flat in float vKind;
out vec4 oColor;
uniform sampler2D uSerpent;
uniform vec3 uEye, uRimColor, uGlowColor, uHotColor, uSkinLow, uSkinHigh, uBelly, uLine, uEmber, uCore, uSlit, uGum, uThroat, uFang, uFoam;
uniform vec4 uVeil, uCut;
uniform float uFlash, uSeam, uReach, uCarved, uEyes, uHead;
${NOISE}${FLAT_SHARE}${LIGHT}${SEEN}${EYE}
vec3 scaly(vec2 at, out float ring) {
  vec2 q = vec2(at.x + at.y, at.x - at.y), cell = fract(q) - .5;
  float edge = max(abs(cell.x), abs(cell.y));
  ring = smoothstep(.5, .36, edge);
  return vec3(cell, edge);
}
void main() {
  float grain = speckle(gl_FragCoord.xy + 5.), turn = speckle(gl_FragCoord.xy) * 6.2832;
  if (grain > mix(seen(vPoint), 1., uPlain)) discard;
  vec3 v = normalize(uEye - vPoint), n = normalize(vNormal);
  float hollow = smoothstep(0., -.12, dot(n, v));
  if (dot(n, v) < 0.) n = -n;
  vec3 base = uSkinLow, shine = vec3(0);
  float gloss = 1., eye = 1.;
  if (vKind > 2.5) {
    base = uFang * mix(.75, 1., vSkin.x);
    gloss = .6;
  } else if (vKind > 1.5) {
    base = mix(uGum, uThroat, smoothstep(.9, -.5, vSkin.x));
    gloss = .5;
  } else {
    bool head = uHead > .5;
    float around = vSkin.y > 1. ? vSkin.y - 2. : vSkin.y, ring, far = length(uEye - vPoint), fine = smoothstep(34., 14., far);
    vec2 at = head ? vec2(vLocal.x * 5., vSkin.y * 13.) : vec2(vSkin.x * 1.55, around * 9.);
    vec3 cell = scaly(at, ring);
    vec2 atX = dFdx(at), atY = dFdy(at);
    vec3 along = normalize((dFdx(vPoint) * atY.y - dFdy(vPoint) * atX.y) * sign(atX.x * atY.y - atY.x * atX.y) + 1e-6), side = cross(n, along);
    float belly = head ? 0. : smoothstep(.60, .68, abs(around));
    n = normalize(n + (along * cell.x + side * cell.y) * mix(.34, .2, uHead) * fine * (1. - belly));
    float tone = noise(vec3(floor(vec2(at.x + at.y, at.x - at.y)), 3.));
    base = mix(uSkinLow, uSkinHigh, tone * .34 + .10) * mix(1., mix(mix(.34, .62, uHead), 1.1, ring), fine);
    float plate = fract(vSkin.x * 1.9), lined = smoothstep(.0, .10, plate) * smoothstep(1., .82, plate);
    base = mix(base, uBelly * mix(.45, 1., lined) * (.8 + .3 * plate), belly);
    if (head) {
      vec4 paint = texture(uSerpent, vLocal.xz / (uReach * 2.) + .5);
      base = mix(base, paint.rgb / max(paint.a, .05), .62 * smoothstep(.06, .24, vLocal.y) * paint.a);
      eye = eyeAt(vLocal.xz);
      float blur = clamp(fwidth(eye), .004, .06);
      eye += step(vLocal.y, .08);
      float open = smoothstep(blur, -blur, eye) * uEyes;
      vec2 slit = vec2(vLocal.x - .50, abs(vLocal.z) - .515);
      slit = vec2(slit.x * .444 + slit.y * .896, slit.x * .896 - slit.y * .444);
      float pupil = smoothstep(1.12, .82, length(slit / vec2(.24, .036))), heart = exp(-dot(slit, slit) * 34.);
      base = mix(base, uLine, smoothstep(.10, .02, eye) * .92);
      base = mix(base, mix(uEmber, uCore, heart * .75), open);
      base = mix(base, uSlit, pupil * open);
      shine = mix(uEmber * 1.5, uCore * 1.25, heart * .8) * open * (1. - pupil) * 1.7 + uEmber * exp(-max(eye, 0.) * 15.) * .11 * uEyes * step(.02, vLocal.y);
    }
  }
  float edge = 1. - max(dot(n, v), 0.), rim = smoothstep(.52, .94, edge), aside = dot(vPoint, uCut.xyz) - uCut.w;
  float seam = uSeam * (exp(-abs(aside) * 30.) * 2.4 + exp(-abs(aside) * 5.) * .26);
  if (uCarved > 0.) { oColor = vec4(uHotColor * (rim * 1.4 + (1. - smoothstep(0., .05, eye)) * 3. + seam), 0.); return; }
  float d = dot(n, uKey), sunny = keyShade(vPoint, n, turn);
  vec3 c = base * (uKeyColor * (smoothstep(-.06, .14, d) * .72 + max(d, 0.) * .4) * sunny + mix(uBounce, uAmbient, n.y * .5 + .5) * 1.3 + rolled(lampLight(vPoint, n, .15, false), 1.8));
  c += uRimColor * rim * (.45 + .65 * smoothstep(-.5, .4, d)) * (.40 + base);
  c += uKeyColor * sunny * pow(max(dot(n, normalize(uKey + v)), 0.), 46.) * .42 * gloss;
  c += mix(uAmbient, uKeyColor, .25) * pow(edge, 3.) * .16 * gloss;
  float wash = vPoint.y - .10 - .22 * noise(vec3(vPoint.xz * 2.6, uTime * .8));
  c = mix(c, uFoam * (uAmbient * 1.6 + uKeyColor * .5), smoothstep(.16, -.02, wash) * .8 * (1. - uHead));
  c = mix(c, uHotColor * (.35 + rim * 2.4), uFlash * .8) + uHotColor * seam;
  if (vKind < 2.5) c = mix(c, base * uAmbient * .4, hollow);
  oColor = vec4(mix(hazed(c, vPoint, uEye), base, uPlain) + shine * mix(1., .4, uPlain), 0.);
}`;
