import { HEAD } from './common.js';
import { FLOW } from './flame.js';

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
out vec3 vNormal, vPoint, vLocal, vWay;
flat out float vId;
${TURN}${FLOW}
void main() {
  mat3 turn = turnBy(iTurn.xyz, iTurn.w);
  float share = clamp(aPoint.y, 0., 1.);
  vec3 p = turn * flowing(aPoint, float(gl_InstanceID)) * iPlace.w + turn * aNormal * uGrow + iPlace.xyz + vec3(0., uFlow.zw) * share * share * iPlace.w, n = turn * aNormal;
  vec4 world = uModel * vec4(p, 1.);
  vNormal = mat3(uModel) * n;
  vWay = mat3(uModel) * (turn * vec3(0., 1., 0.));
  vPoint = world.xyz;
  vLocal = aPoint;
  vId = float(gl_InstanceID);
  gl_Position = uMatrix * world;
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
