import { HEAD, NOISE } from './common.js';

export const TURN = `
mat3 turnBy(vec3 axis, float angle) {
  vec3 k = normalize(axis + vec3(0., 1e-5, 0.));
  float s = sin(angle), c = cos(angle), o = 1. - c;
  return mat3(c + k.x * k.x * o, k.x * k.y * o + k.z * s, k.x * k.z * o - k.y * s, k.x * k.y * o - k.z * s, c + k.y * k.y * o, k.y * k.z * o + k.x * s, k.x * k.z * o + k.y * s, k.y * k.z * o - k.x * s, c + k.z * k.z * o);
}
`;

export const SOLID_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iTurn;
uniform mat4 uMatrix, uModel;
uniform float uGrow;
out vec3 vNormal, vPoint, vLocal;
flat out float vId;
${TURN}
void main() {
  mat3 turn = turnBy(iTurn.xyz, iTurn.w);
  vec3 p = turn * aPoint * iPlace.w + turn * aNormal * uGrow + iPlace.xyz, n = turn * aNormal;
  vec4 world = uModel * vec4(p, 1.);
  vNormal = mat3(uModel) * n;
  vPoint = world.xyz;
  vLocal = aPoint;
  vId = float(gl_InstanceID);
  gl_Position = uMatrix * world;
}`;

export const SOLID_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
layout(location = 0) out vec4 oColor;
uniform vec3 uEye, uKey, uKeyColor, uBack, uBackColor, uFill, uBase, uBaseB, uShine;
uniform float uCel, uPoint, uRim, uSkin, uFlat, uSplitAt, uHaze;
uniform vec4 uHazeColor;
uniform sampler2D uPaint;
${NOISE}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing && uCel > .5) n = -n;
  vec3 base = mix(uBase, uBaseB, smoothstep(uSplitAt - .01, uSplitAt + .01, vLocal.x) * step(-8., uSplitAt));
  if (uCel < .5) base *= .6 + .8 * hash3(vec3(vId, 1., 2.)).x;
  if (uSkin > .5) base = mix(base, textureLod(uPaint, .5 + vLocal.xz * .262, 1.).rgb, smoothstep(-.42, -.30, vLocal.y));
  vec3 key = uKey, light = uKeyColor;
  if (uPoint > 0.) {
    vec3 to = -vPoint;
    float d = dot(to, to);
    key = to / sqrt(d);
    light = uKeyColor * uPoint / (uPoint * .35 + d);
  }
  float a = dot(n, key), b = max(dot(n, uBack), 0.);
  if (uCel > .5) { a = smoothstep(.0, .06, a); b = smoothstep(.08, .16, b) * .8 + b * .2; } else a = max(a, 0.);
  float rim = pow(1. - max(dot(n, v), 0.), 2.6) * smoothstep(-.25, .5, dot(-v, key) + .25 + a);
  vec3 c = base * (light * a + uBackColor * b + uFill) + light * rim * uRim + uShine;
  c = mix(c, base, uFlat);
  if (uHaze > 0.) c = mix(c, uHazeColor.rgb, (1. - exp(-length(vPoint - uEye) * uHaze)) * uHazeColor.a);
  oColor = vec4(c, 1.);
}`;

export const STREAK_VERTEX = `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 2) in vec4 iFrom;
layout(location = 3) in vec4 iTo;
layout(location = 4) in vec4 iColor;
uniform mat4 uMatrix;
uniform vec3 uEye;
uniform float uPixel;
out vec2 vCorner;
out vec4 vColor;
out float vRound;
void main() {
  vec3 along = iTo.xyz - iFrom.xyz;
  float long_ = length(along);
  vec3 dir = long_ > 1e-4 ? along / long_ : vec3(0, 1, 0), p = mix(iFrom.xyz, iTo.xyz, aCorner.x);
  float least = length(uEye - p) * uPixel * .7, width = mix(iFrom.w, iTo.w, aCorner.x), fat = max(width, least);
  vec3 side = normalize(cross(dir, uEye - p) + 1e-6);
  p += dir * (aCorner.x * 2. - 1.) * fat + side * aCorner.y * fat;
  vCorner = vec2(aCorner.x, aCorner.y);
  vRound = fat / (long_ + 2. * fat);
  vColor = vec4(iColor.rgb * (width / fat), iColor.a);
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const STREAK_FRAGMENT = `${HEAD}
in vec2 vCorner;
in vec4 vColor;
in float vRound;
layout(location = 0) out vec4 oColor;
void main() {
  float cap = max(vRound - min(vCorner.x, 1. - vCorner.x), 0.) / max(vRound, 1e-4);
  float d = length(vec2(cap, vCorner.y));
  float soft = pow(max(1. - d, 0.), mix(.5, 2.4, vColor.a));
  oColor = vec4(vColor.rgb * soft, 1.);
}`;

export const WAKE_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
uniform mat4 uMatrix;
uniform vec3 uHead, uAlong;
uniform vec4 uSize;
out vec3 vPoint, vNormal;
out vec2 vPlace;
void main() {
  vec3 dir = normalize(uAlong), side = normalize(cross(dir, abs(dir.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), top = cross(side, dir);
  float t = aPoint.y, angle = atan(aPoint.z, aPoint.x);
  float reach = uSize.x * (t < 0. ? sqrt(max(1. - t * t, 0.)) : 1. + (uSize.y - 1.) * pow(t, .62));
  vec3 out_ = side * cos(angle) + top * sin(angle);
  vec3 p = uHead + dir * (t < 0. ? t * uSize.x : t * uSize.z) + out_ * reach * step(1e-4, length(aPoint.xz));
  vPoint = p;
  vNormal = normalize(out_ * (t < 0. ? max(1. + t, .05) : 1.) + dir * (t < 0. ? t : -.05));
  vPlace = vec2(angle, t);
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const WAKE_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal;
in vec2 vPlace;
layout(location = 0) out vec4 oColor;
uniform vec3 uEye, uHotColor, uColdColor;
uniform float uTime, uPower, uSeed, uBow;
${NOISE}
void main() {
  vec3 v = normalize(uEye - vPoint);
  float t = vPlace.y, face = abs(dot(normalize(vNormal), v));
  vec2 round_ = vec2(cos(vPlace.x), sin(vPlace.x));
  vec3 q = vec3(round_ * 2.1, max(t, 0.) * 1.5 - uTime * 2.6) + uSeed;
  float strands = layered(q * vec3(2., 2., .55), 4), fine = layered(q * vec3(6., 6., .8) + 9., 3);
  float flame = pow(max(strands * 1.62, 0.), 5.) + pow(max(fine * 1.5, 0.), 7.) * .9;
  float shell = smoothstep(.08, .75, 1. - face) * .62 + .02, brink = smoothstep(.0, .34, face);
  float front = t < 0. ? 1. : exp(-t * 3.4), fade = smoothstep(1., .35, t) * smoothstep(-1.02, -.7, t);
  float bow = uBow * (t < 0. ? 1. : exp(-t * 26.)) * pow(1. - face, 3.) * (.25 + 1.5 * strands);
  vec3 c = mix(uColdColor, uHotColor, clamp(front * .9 + flame * .10, 0., 1.)) * (flame * (.55 + .8 * front) * shell * brink + bow * brink) * fade;
  oColor = vec4(c * uPower, 1.);
}`;
