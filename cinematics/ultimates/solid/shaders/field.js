import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from './light.js';
import { HOLLOW, PIT, SOIL } from './ruin.js';

const PATCH = `
uniform sampler2D uGround;
uniform vec4 uPatch;
vec2 patchSpot(vec2 at) { return (at - uPatch.xy) / uPatch.zw; }
`;

const FISSURE = `
uniform vec4 uCrack;
uniform vec4 uRift;
vec2 fissure(vec2 at) {
  if (uCrack.z <= .01) return vec2(0);
  vec2 q = at - uCrack.xy;
  float r = length(q), rough = noise(vec3(q * .55, 2.)) - .5, reach = uCrack.z * (1. + rough * .5);
  if (r > reach * 1.05) return vec2(0);
  float share = r / reach, fade = smoothstep(1., .55, share), angle = atan(q.y, q.x) / 6.28318;
  vec2 warp = q + (noise3(vec3(q * .8, 5.)).xy - .5) * 1.5;
  float web = cells(vec3(warp * .36, 1.5)).x, small = cells(vec3(warp * .95, 4.5)).x;
  float arm = angle * 9. + (noise(vec3(q * .5, 8.)) - .5) * .9 + (noise(vec3(q * 2.2, 3.)) - .5) * .16;
  float ray = abs(fract(arm) - .5) * r * .698;
  float wide = uRift.x * fade;
  float open = max(smoothstep(wide * 1.25, wide * .5, ray) * step(.6, r), max(smoothstep(wide * .34, wide * .12, web) * smoothstep(.9, .2, share), smoothstep(wide * .13, .0, small) * smoothstep(.72, .1, share)));
  float heat = max(exp(-ray * 2.6), exp(-web * 5.) * .7) * fade;
  return vec2(open, heat);
}
`;

export const GROUND_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
uniform mat4 uMatrix;
uniform vec3 uSpread;
out vec3 vPoint;
void main() {
  vPoint = vec3(aPoint.x * uSpread.z + uSpread.x, 0., aPoint.z * uSpread.z + uSpread.y);
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const groundOf = ({ given = '', added = '' } = {}) => `${HEAD}
in vec3 vPoint;
out vec4 oColor;
uniform vec3 uEye, uGlowColor, uHotColor, uDeepColor;
uniform float uWet;
uniform vec4 uWave;
${NOISE}${FLAT_SHARE}${LIGHT}${PATCH}${FISSURE}${PIT}${SOIL}${HOLLOW}${given}
void main() {
  vec3 base = texture(uGround, patchSpot(vPoint.xz)).rgb;
  if (uPlain > .999 && uRuin.w <= 0.) { oColor = vec4(base, 1.); return; }
  float far = length(vPoint - uEye), turn = speckle(gl_FragCoord.xy) * 6.2832, near = smoothstep(46., 8., far);
  vec2 ruin = pit(vPoint.xz);
  if (ruin.x > .03) { oColor = vec4(mix(hazed(hollow(vPoint, normalize(vPoint - uEye)), vPoint, uEye), mix(base, uSoil * .2, smoothstep(.0, .5, ruin.x) * .7), uPlain), 1.); return; }
  vec3 grain = layered3(vec3(vPoint.xz * 3.1, 1.), 4) - .47, broad = layered3(vec3(vPoint.xz * .42, 7.), 3) - .45;
  vec3 n = normalize(vec3((grain.x * .75 + broad.x * .5) * near, 1., (grain.y * .75 + broad.y * .5) * near));
  vec3 paint = base * (.72 + .75 * (grain.z + .42) * mix(.5, 1., near)) * (.85 + broad.z * .7);
  float burnt = smoothstep(.25, .8, ruin.y + broad.x * .7 + grain.x * .3);
  paint = mix(paint, soilAt(vPoint, .3) * (.8 + grain.y), burnt);
  if (uWave.w > 0.) {
    vec2 out_ = vPoint.xz - uWave.xy;
    float d = length(out_) - uWave.z;
    n = normalize(n - vec3(out_.x, 0., out_.y) / max(length(out_), .1) * d * exp(-d * d * .5) * uWave.w * .9);
    paint *= 1. - .45 * exp(-(d - 1.1) * (d - 1.1) * 1.3) * min(uWave.w, 1.);
  }
  vec2 split = fissure(vPoint.xz), slope = vec2(fissure(vPoint.xz + vec2(.09, 0.)).x, fissure(vPoint.xz + vec2(0., .09)).x) - split.x;
  n = normalize(n + vec3(slope.x, 0., slope.y) * 1.1);
  vec3 view = normalize(uEye - vPoint), up = mix(uBounce, uAmbient, .8);
  float sunny = keyShade(vPoint, vec3(0, 1, 0), turn), rest = restShade(vPoint);
  vec3 lamps = lampLight(vPoint, n, .12, true);
  vec3 c = paint * (uKeyColor * max(dot(n, uKey), 0.) * sunny + up * rest + lamps);
  vec3 h = normalize(uKey + view);
  c += uKeyColor * sunny * pow(max(dot(n, h), 0.), mix(22., 90., uWet)) * mix(.03, .5, uWet);
  for (int i = 0; i < 2; i++) if (uLamp[i].w > 0.) {
    vec3 to = uLamp[i].xyz - vPoint;
    c += uLampColor[i] * uLamp[i].w * pow(max(dot(n, normalize(normalize(to) + view)), 0.), 40.) * mix(.03, .3, uWet) / (dot(to, to) + 6.);
  }
  float glow = uCrack.w * (.72 + .5 * noise(vec3(vPoint.xz * .9, uTime * 1.7)));
  c = mix(c, uDeepColor * .05 + mix(uGlowColor, uHotColor, split.y * split.y) * glow * (.35 + 2.4 * split.y), split.x);
  c += uGlowColor * split.y * split.y * glow * .5 * (.3 + paint);
  c += (uGlowColor * pow(ruin.y, 4.) * .10 + mix(uGlowColor, uHotColor, .4) * smoothstep(.07, .0, cells(vec3(vPoint.xz * 1.7, 6.)).x) * pow(ruin.y, 3.) * .7) * uMelt;
  if (uWave.w > 0.) {
    float d = length(vPoint.xz - uWave.xy) - uWave.z, ruffle = noise(vec3(vPoint.xz * 1.3, uTime * 2.)) - .5;
    d += ruffle * 1.1;
    c += uHotColor * exp(-d * d * (d > 0. ? 5. : .55)) * uWave.w * (.25 + paint * 1.6);
  }
  ${added}c = mix(hazed(c, vPoint, uEye), mix(base, uSoil * .7, burnt * .5), uPlain);
  oColor = vec4(c, 1.);
}`;

export const GROUND_FRAGMENT = groundOf();

export const GRASS_VERTEX = `${HEAD}
layout(location = 0) in vec2 aBlade;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iShape;
uniform mat4 uMatrix;
uniform vec3 uEye;
uniform float uTime, uTall;
uniform vec4 uGust, uWave;
uniform vec3 uSpread;
out vec3 vPoint, vNormal, vPaint;
out float vTall;
${NOISE}${PATCH}${FISSURE}${PIT}
void main() {
  vec2 root = iPlace.xz + uSpread.xy;
  vec3 paint = textureLod(uGround, patchSpot(root), 1.5).rgb;
  float green = smoothstep(1.04, 1.16, paint.g / max(paint.r, .002)) * smoothstep(.72, .86, paint.g / max(paint.b, .002)) * (1. - fissure(root).y) * smoothstep(.62, .28, pit(root).y);
  float tall = iPlace.w * uTall * green, t = aBlade.y;
  vec2 away = root - uGust.xy;
  float far = length(away), blow = uGust.z / (1. + far * .09), swirl = uGust.w;
  vec2 dir = away / max(far, .2), wind = mix(dir, vec2(-dir.y, dir.x) - dir * .35, swirl) * blow;
  float front = uWave.w > 0. ? exp(-pow((length(root - uWave.xy) - uWave.z) * .5, 2.)) * min(uWave.w, 1.6) : 0.;
  wind += normalize(root - uWave.xy + .001) * front * 1.5;
  wind += vec2(.22, .08) * sin(uTime * 2.3 + root.x * .5 + root.y * .3) + .16 * sin(uTime * 7. + iShape.y * 6.) * min(blow, 1.);
  float lean = min(length(wind) + iShape.z, 1.5);
  vec2 along = wind + vec2(cos(iShape.x), sin(iShape.x)) * iShape.z;
  vec2 bend = normalize(along + .0001) * sin(lean * t) * tall;
  vec3 to = uEye - vec3(root.x, 0., root.y), side = normalize(vec3(cos(iShape.x), 0., sin(iShape.x)) * .55 + normalize(cross(vec3(0, 1, 0), to)));
  float least = length(to) * .0011;
  vPoint = vec3(root.x + bend.x * t, cos(lean * t) * t * tall, root.y + bend.y * t) + side * aBlade.x * max(.030 * (1. - t * .7), least) * step(.02, tall);
  vNormal = normalize(vec3(-bend.x * .5, 1., -bend.y * .5) + side * aBlade.x * .5);
  vPaint = paint * (.8 + .5 * iShape.w);
  vTall = t;
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const GRASS_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vPaint;
in float vTall;
out vec4 oColor;
uniform vec3 uEye;
${NOISE}${LIGHT}
void main() {
  vec3 n = normalize(vNormal), view = normalize(uEye - vPoint);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, sunny = keyShade(vPoint, vec3(0, 1, 0), turn);
  float through = pow(max(dot(-view, uKey), 0.), 3.) * .8;
  vec3 light = uKeyColor * (max(dot(n, uKey), 0.) * .85 + through) * sunny + mix(uBounce, uAmbient, .8) * mix(.4, 1., vTall) * restShade(vPoint);
  light += lampLight(vPoint, n, .4, true);
  vec3 c = vPaint * mix(.42, 1.45, vTall) * light;
  oColor = vec4(hazed(c, vPoint, uEye), 1.);
}`;

export const BLOCK_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
uniform mat4 uMatrix;
uniform float uTall;
out vec3 vPoint, vNormal;
void main() {
  vPoint = vec3(aPoint.x, aPoint.y * uTall, aPoint.z);
  vNormal = aNormal;
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const BLOCK_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal;
out vec4 oColor;
uniform vec3 uEye;
${NOISE}${FLAT_SHARE}${LIGHT}${PATCH}
void main() {
  vec3 top = texture(uGround, patchSpot(vPoint.xz)).rgb, n = normalize(vNormal);
  float side = 1. - step(.5, n.y), turn = speckle(gl_FragCoord.xy) * 6.2832;
  vec3 rough = layered3(vPoint * 1.7, 4) - .47, stone = textureLod(uGround, patchSpot(vPoint.xz - n.xz * .7), 4.).rgb * (.8 + rough.x * 1.6);
  vec3 base = mix(top, stone, side);
  n = normalize(n + rough * .7);
  vec3 c = base * (uKeyColor * max(dot(n, uKey), 0.) * keyShade(vPoint, normalize(vNormal), turn) + mix(uBounce, uAmbient, n.y * .5 + .5) + lampLight(vPoint, n, .1, true));
  oColor = vec4(mix(hazed(c, vPoint, uEye), top, uPlain), 1.);
}`;

export const STONE_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uGlowColor, uBase;
uniform float uHeat;
${NOISE}${LIGHT}
void main() {
  vec3 n = normalize(vNormal), rough = layered3(vLocal * 2.4 + vId, 3) - .45, view = normalize(uEye - vPoint);
  n = normalize(n + rough * .55);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, own = mixed(vec3(vId, 3., 9.)).x;
  float seam = cells(vLocal * 1.5 + vId * 1.7).x, worn = smoothstep(.55, .95, length(vLocal)) * .55;
  vec3 base = uBase * (.6 + .7 * own + rough.x * 1.5 + worn) * mix(.45, 1., smoothstep(.0, .09, seam));
  vec3 c = base * (uKeyColor * max(dot(n, uKey), 0.) * keyShade(vPoint, n, turn) + mix(uBounce, uAmbient, n.y * .5 + .5) + lampLight(vPoint, n, .12, false));
  c += uKeyColor * pow(1. - max(dot(n, view), 0.), 3.) * max(dot(-view, uKey), 0.) * .25;
  float vein = cells(vLocal * 1.9 + vId).x;
  c += uGlowColor * smoothstep(.10, .0, vein) * uHeat * smoothstep(.6, -.7, n.y) * 2.;
  oColor = vec4(hazed(c, vPoint, uEye), 0.);
}`;
