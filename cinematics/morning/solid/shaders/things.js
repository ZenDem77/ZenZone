import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAME } from '../../../worldEnd/solid/shaders/flame.js';
import { TURN } from '../../../worldEnd/solid/shaders/solids.js';
import { HAZE, LAMPS, SAFE_NOISE, SHADE } from './light.js';

export const THING_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aPaint;
layout(location = 3) in vec4 iPlace;
layout(location = 4) in vec4 iTurn;
uniform mat4 uMatrix, uModel;
uniform float uTime;
out vec3 vPoint, vNormal, vLocal;
out vec4 vPaint;
flat out float vId;
${TURN}
void main() {
  mat3 turn = turnBy(iTurn.xyz, iTurn.w);
  vec3 local = turn * aPoint;
  if (aPaint.a > .5 && aPaint.a < 1.5) {
    float gust = sin(uTime * 1.1 + iPlace.x * .11 + iPlace.z * .07) + .5 * sin(uTime * 2.7 + iPlace.x * .31);
    local.xz += vec2(.017, .006) * gust * aPoint.y * aPoint.y;
    local += turn * aNormal * sin(uTime * 3.1 + aPoint.x * 17. + iPlace.x) * .0035;
  }
  vec4 world = uModel * vec4(local * iPlace.w + iPlace.xyz, 1.);
  vPoint = world.xyz;
  vNormal = mat3(uModel) * (turn * aNormal);
  vLocal = aPoint;
  vPaint = aPaint;
  vId = float(gl_InstanceID);
  gl_Position = uMatrix * world;
}`;

export const THING_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal, vLocal;
in vec4 vPaint;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uSunColor, uAmbient, uGround, uSnow;
uniform float uDay, uTime, uRunes, uLitWindows, uSandside;
uniform vec4 uRegions;
${NOISE}${SAFE_NOISE}${SHADE}${LAMPS}${HAZE}
void main() {
  vec3 n = normalize(vNormal), to = vPoint - uEye;
  float far = length(to), turn = speckle(gl_FragCoord.xy) * 6.2832, own = mixed(vec3(vId, 3., 9.)).x;
  vec3 view = to / far;
  bool leaf = vPaint.a > .5 && vPaint.a < 1.5, light = vPaint.a > 1.5 && vPaint.a < 2.5, stone = vPaint.a > 2.5 && vPaint.a < 3.5, wood = vPaint.a > 3.5;
  if (dot(n, view) > 0. && !leaf) n = -n;
  float grain = layered(vPoint * (stone ? 2.6 : 5.), 3) - .43;
  vec3 base = vPaint.rgb * (.8 + .4 * own);
  if (stone) {
    n = normalize(n + (layered3(vPoint * 3.4, 4) - .47) * .75 * smoothstep(70., 20., far));
    base *= .82 + grain * 1.5;
  }
  if (wood) base *= .8 + .55 * noise(vPoint * vec3(3., 14., 3.));
  if (leaf) base *= .82 + grain * .9;
  if (light) {
    float power = far < 24. && abs(vPoint.z) < 3. ? uRunes * (.75 + .25 * sin(uTime * 1.7 + vPoint.x * 2. + vPoint.y)) : uLitWindows * (.55 + .8 * own);
    oColor = vec4(hazy(vPaint.rgb * power + .01 * uAmbient, vPoint, uEye), 1.);
    return;
  }
  float cold = 1. - smoothstep(uRegions.z * .6, uRegions.w * .8, -vPoint.x / max(length(vPoint.xz), 1.)) * step(120., length(vPoint.xz));
  float cap = smoothstep(leaf ? .42 : .36, leaf ? .86 : .66, normalize(vNormal).y * (dot(normalize(vNormal), view) > 0. && !leaf ? -1. : 1.) + (noise(vPoint * 1.9 + own * 9.) - .5) * .85) * cold;
  if (leaf) cap *= smoothstep(.10, .24, length(vLocal.xz) + .06 + own * .04) * (.55 + .45 * own);
  base = mix(base, uSnow * .96, cap);
  float sunny = sunShade(vPoint, n, turn), lamp = far < 60. ? lampShade(vPoint, n, turn) : 1.;
  float d = dot(n, uSun), a = leaf ? max(d * .7 + .3, 0.) * .8 : max(d, 0.);
  float through = leaf ? pow(max(dot(view, uSun), 0.), 5.) * (1. - cap * .6) * 1.1 : 0.;
  vec3 up = mix(uGround, uAmbient, n.y * .5 + .5);
  vec3 c = base * (uSunColor * (a + through) * sunny + up + lamps(vPoint, n, lamp));
  float rim = pow(1. - abs(dot(n, view)), 3.) * smoothstep(-.1, .7, dot(view, uSun));
  c += uSunColor * rim * sunny * (cap * .35 + (leaf ? .10 : .16));
  if (cap > .3 && far < 40.) {
    vec3 r = mixed(floor(vPoint * 40.));
    c += uSunColor * sunny * step(.965, r.x) * pow(max(dot(normalize(r * 2. - 1.), normalize(uSun - view)), 0.), 14.) * 3.;
  }
  oColor = vec4(hazy(c, vPoint, uEye), 1.);
}`;

export const HERO_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uSunColor, uAmbient, uGround, uBase, uBaseB, uShine, uKeyColor;
uniform float uTime;
uniform float uSkin, uFlat, uSplitAt, uFloor, uLift;
uniform sampler2D uPaint;
${NOISE}${SAFE_NOISE}${SHADE}${LAMPS}${HAZE}${FLAME}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  if (uFlame > .5) {
    oColor = vec4(hazy(flameOf(n, v) * mix(uFlameLight, .5, uFlat), vPoint, uEye), 1.);
    return;
  }
  float turn = speckle(gl_FragCoord.xy) * 6.2832;
  vec3 base = mix(uBase, uBaseB, smoothstep(uSplitAt - .01, uSplitAt + .01, vLocal.x) * step(-8., uSplitAt));
  if (uSkin > .5) base = mix(base, textureLod(uPaint, .5 + vLocal.xz * .262, .5).rgb, smoothstep(-.42, -.30, vLocal.y));
  if (uFlat > .5) { oColor = vec4(hazy(base * (.5 + 2.2 * uAmbient) + lamps(vPoint, n, 1.) * .012, vPoint, uEye), 1.); return; }
  float sunny = sunShade(vPoint, n, turn) * (.4 + .6 * uKeyColor.r), lamp = lampShade(vPoint, n, turn);
  float d = dot(n, uSun), cel = smoothstep(-.02, .10, d) * .72 + max(d, 0.) * .4;
  float low = smoothstep(uFloor - .05, uFloor + 1.15, vPoint.y), rest = .5 + .5 * low;
  vec3 up = mix(uGround * 1.25, uAmbient * 1.15, n.y * .5 + .5) * rest;
  vec3 glow = lamps(vPoint, n, mix(1., lamp, .85));
  float level = max(glow.r, max(glow.g, glow.b));
  glow *= level > 1. ? (1. + log(level)) / level : 1.;
  vec3 c = base * (uSunColor * cel * sunny + up + glow);
  float edge = 1. - max(dot(n, v), 0.), rim = pow(edge, 2.6);
  c += uSunColor * rim * smoothstep(-.5, .6, dot(-v, uSun)) * mix(.35, 1., sunny) * .62 * (.25 + base);
  c += (uAmbient * .9 + uAmbient.zzz * .06) * rim * (n.y * .4 + .6) * uLift;
  vec3 h = normalize(uSun + v);
  c += uSunColor * sunny * pow(max(dot(n, h), 0.), 48.) * .22 * (.2 + base) + uShine;
  vec3 lampTo = normalize(uWisp.xyz - vPoint), doorTo = normalize(vec3(uDoor.xy, -.3) - vPoint);
  c += uWispLight * uWisp.w * pow(max(dot(n, normalize(lampTo + v)), 0.), 40.) * .10 / (1. + dot(uWisp.xyz - vPoint, uWisp.xyz - vPoint));
  c += uDoorLight * uDoor.w * (pow(max(dot(n, normalize(doorTo + v)), 0.), 30.) * .3 + rim * max(dot(-v, doorTo), 0.) * .8) / (6. + dot(uDoor.xyz - vPoint, uDoor.xyz - vPoint));
  oColor = vec4(hazy(c, vPoint, uEye), 1.);
}`;

export const ZEN_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uAmbient;
uniform vec4 uGate;
uniform float uTime;
uniform sampler2D uPicture;
${NOISE}
void main() {
  if (length((vPoint.xy - uGate.xy) / uGate.zw) > 1.) discard;
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  float front = smoothstep(.72, .97, -n.z), edge = pow(1. - abs(dot(n, v)), 2.2);
  vec2 spot = vec2(.5 - vLocal.x * .36, .5 - vLocal.y * .36);
  vec4 face = texture(uPicture, spot);
  vec3 side = vec3(.055, .034, .17) + vec3(.42, .22, 1.35) * edge * 1.5;
  float swirl = layered(vec3(vLocal.xy * 1.5, uTime * .15), 3);
  vec3 c = mix(side, face.rgb * (1.2 + .25 * swirl), face.a * front);
  c += vec3(.36, .18, 1.1) * pow(max(1. - abs(length(vLocal.xy) - .95) * 5., 0.), 2.) * .35;
  oColor = vec4(c, 1.);
}`;
