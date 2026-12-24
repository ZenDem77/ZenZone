import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { HAZE, LAMPS, SAFE_NOISE, SHADE } from './light.js';

export const CARD_VERTEX = `${HEAD}
layout(location = 0) in vec2 aCorner;
uniform mat4 uMatrix;
uniform vec3 uAt, uAcross, uTall;
out vec2 vSpot;
out vec3 vPoint;
void main() {
  vSpot = aCorner;
  vPoint = uAt + uAcross * aCorner.x + uTall * aCorner.y;
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const CARD_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec3 vPoint;
out vec4 oColor;
uniform sampler2D uPicture;
uniform vec4 uCell;
uniform vec3 uEye, uSunColor, uAmbient, uGround, uAcross, uTall;
uniform vec2 uRound;
uniform float uOwn, uSolid, uTime;
${NOISE}${SAFE_NOISE}${SHADE}${LAMPS}${HAZE}
void main() {
  vec4 paint = texture(uPicture, uCell.xy + (vSpot * vec2(.5, -.5) + .5) * uCell.zw);
  if (paint.a < .004) discard;
  vec2 q = (vSpot - vec2(0., uRound.y)) / uRound.x;
  float l = min(length(q), .985);
  vec3 out_ = normalize(uEye - vPoint), n = normalize(normalize(uAcross) * q.x + normalize(uTall) * q.y + out_ * sqrt(1. - l * l) * 1.15);
  vec3 to = normalize(vPoint - uEye);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, d = dot(n, uSun);
  float sunny = uSolid > 0. ? sunShade(vPoint + n * .5, n, turn) : 1.;
  vec3 light = uSunColor * (max(d, 0.) * .8 + max(d * .5 + .5, 0.) * .16) * sunny + mix(uGround * 1.2, uAmbient * 1.2, n.y * .5 + .5);
  if (uSolid > 0.) light += fireLight(vPoint, n) * .8 + vec3(.05);
  vec3 c = paint.rgb * (light * (1. - uOwn) + uOwn * vec3(.88, 1.02, 1.12));
  float rim = pow(l, 5.) * max(dot(to, uSun), 0.);
  c += paint.a * uSunColor * rim * (.10 + .3 * paint.rgb) * (n.y * .5 + .5) * .9;
  oColor = vec4(uSolid > 0. ? hazy(c / max(paint.a, .01), vPoint, uEye) * paint.a : c, paint.a);
}`;

export const FLAME_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec3 vPoint;
out vec4 oColor;
uniform float uTime, uSeed, uStrength;
${NOISE}
void main() {
  vec2 p = vec2(vSpot.x, vSpot.y * .5 + .5);
  float lick = noise(vec3(p.x * 2.1, p.y * 1.7 - uTime * 2.3, uSeed)) - .5, fine = noise(vec3(p.x * 5., p.y * 3.6 - uTime * 4.1, uSeed + 4.)) - .5;
  p.x += (lick * .85 + fine * .3) * p.y * 1.1;
  float wide = mix(.62, .02, pow(p.y, .72)) * smoothstep(-.02, .16, p.y);
  float body = smoothstep(wide, wide * .3, abs(p.x)) * smoothstep(1., .72, p.y + lick * .3);
  float tear = smoothstep(.18, .5, noise(vec3(p.x * 3.4, p.y * 2.4 - uTime * 3., uSeed + 9.)) + (1. - p.y) * .42);
  float hot = clamp(body * tear * (1.35 - p.y), 0., 1.);
  vec3 c = mix(vec3(.9, .10, .012), vec3(2.3, .72, .10), smoothstep(.1, .5, hot));
  c = mix(c, vec3(3.4, 2.2, .82), smoothstep(.5, .95, hot));
  c = mix(c, vec3(.35, .5, 1.6), smoothstep(.12, .0, p.y) * .35);
  float a = smoothstep(.02, .34, hot);
  oColor = vec4(c * a, a * .42) * uStrength;
}`;

export const GATE_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec3 vPoint;
out vec4 oColor;
uniform vec4 uGate;
uniform vec3 uEye;
uniform float uTime, uOpen;
${NOISE}
vec3 depths(vec2 q, float l, float a, float layer) {
  float twist = a + l * (3.2 + layer) - uTime * (.55 - layer * .12);
  float arms = layered(vec3(cos(twist) * l * (2.2 + layer), sin(twist) * l * (2.2 + layer), uTime * .2 + layer * 5.), 5);
  float thread = pow(max(1. - abs(arms - .48) * 7., 0.), 3.);
  return vec3(.46, .22, 1.5) * pow(arms * 1.5, 5.) * (.22 + l) + vec3(.65, .42, 1.7) * thread * l * .55;
}
void main() {
  vec2 away = vPoint.xy - uGate.xy, q = away / uGate.zw;
  vec3 view = normalize(vPoint - uEye);
  float a = atan(q.y, q.x), ripple = (noise(vec3(cos(a) * 2.6, sin(a) * 2.6, uTime * .8)) - .5) * .05 * uOpen;
  float l = length(q) + ripple;
  vec2 wide = away / vec2(max(uGate.z, .16), uGate.w);
  float beyond = max(length(wide) - 1., 0.) * uGate.w * smoothstep(0., .3, length(away));
  float inside = smoothstep(1.015, .985, l);
  vec2 lean = view.xy / max(abs(view.z), .2);
  vec2 q2 = (away + lean * 1.4) / uGate.zw, q3 = (away + lean * 3.2) / uGate.zw;
  vec3 deep = mix(vec3(.05, .02, .16), vec3(.008, .003, .036), smoothstep(1., .1, l));
  deep += depths(q, l, a, 0.) + depths(q2, length(q2), atan(q2.y, q2.x), 1.) * .6 + depths(q3, length(q3), atan(q3.y, q3.x), 2.) * .35;
  vec3 mote = vec3(q3 * 13., 0.), id = floor(mote);
  vec3 r = fract(sin(vec3(dot(id.xy, vec2(12.9, 78.2)), dot(id.xy, vec2(39.3, 11.1)), dot(id.xy, vec2(73.2, 52.2)))) * 43758.5);
  deep += vec3(.8, .7, 1.4) * step(.86, r.x) * smoothstep(.16, .0, length(fract(mote.xy) - .3 - .4 * r.yz)) * (.5 + .5 * sin(uTime * 2. + r.y * 30.));
  float crackle = noise(vec3(cos(a) * 7., sin(a) * 7., uTime * 2.1));
  float rim = exp(-abs(l - 1.) * mix(4., 34., uOpen)) * (1. + .9 * crackle) + exp(-abs(l - 1.) * mix(2., 9., uOpen)) * .28;
  float arcs = pow(max(1. - abs(layered(vec3(cos(a) * 3.4, sin(a) * 3.4, uTime * .9 + 8.), 3) - .43 - (l - 1.05) * .55) * 11., 0.), 4.) * exp(-abs(l - 1.08) * 9.);
  float wisps = pow(layered(vec3(a * 2.2, length(away) * .8 - uTime * .7, 5.), 3) * 1.5, 4.);
  float fade = smoothstep(1., .5, length(vSpot));
  vec3 halo = vec3(.42, .2, 1.3) * (exp(-beyond * 1.35) * .42 + exp(-beyond * .45) * wisps * .24) * (1. - inside) * fade;
  float slit = smoothstep(.35, .0, uOpen);
  vec3 c = mix(deep, vec3(1.5, 1.1, 2.8), slit) * inside + (vec3(1.3, .82, 2.9) * rim + vec3(1.1, .9, 2.6) * arcs * uOpen) * fade + halo;
  oColor = vec4(c, inside);
}`;

export const PUFF_VERTEX = `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iColor;
layout(location = 4) in vec4 iShape;
uniform mat4 uMatrix;
uniform vec3 uRight, uUp, uForward, uEye, uSunColor, uAmbient, uGround;
out vec2 vSpot;
out vec4 vColor;
out float vSeed, vDepth, vSize;
${LAMPS}${HAZE}
void main() {
  float cos_ = cos(iShape.z), sin_ = sin(iShape.z);
  vec2 corner = vec2(aCorner.x * cos_ - aCorner.y * sin_, aCorner.x * sin_ + aCorner.y * cos_) * iPlace.w * vec2(iShape.y, 1.);
  vec3 p = iPlace.xyz + uRight * corner.x + uUp * corner.y, to = iPlace.xyz - uEye;
  float far = length(to), s = max(dot(to / far, uSun), 0.);
  vec3 light = uAmbient * 1.3 + uGround * .5 + uSunColor * (.16 + .5 * pow(s, 4.) + .7 * pow(s, 24.)) + lamps(iPlace.xyz, normalize(uEye - iPlace.xyz) * .4, 1.) * .9;
  vColor = vec4(iColor.rgb * light, iColor.a);
  vColor.rgb = mix(vColor.rgb, airColor(to / far) * 1.05, clamp(1. - exp(-far * uHaze * 1.5), 0., 1.));
  vSpot = aCorner;
  vSeed = iShape.x;
  vSize = iPlace.w;
  vDepth = dot(p - uEye, uForward);
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const PUFF_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec4 vColor;
in float vSeed, vDepth, vSize;
out vec4 oColor;
uniform sampler2D uDepth;
uniform vec2 uClip;
uniform float uTime;
${NOISE}
void main() {
  float depth = texture(uDepth, gl_FragCoord.xy / vec2(textureSize(uDepth, 0))).r;
  float wall = 2. * uClip.x * uClip.y / (uClip.y + uClip.x - (depth * 2. - 1.) * (uClip.y - uClip.x));
  float soft = clamp((wall - vDepth) / (vSize * .55), 0., 1.) * smoothstep(.25, 1.2, vDepth);
  if (soft <= 0.) discard;
  float l = length(vSpot), cloud = layered(vec3(vSpot * 1.35 + vSeed * 7., vSeed + uTime * .09), 3);
  float a = smoothstep(1., .15, l + (.47 - cloud) * 1.3) * soft * vColor.a;
  oColor = vec4(vColor.rgb * (.82 + cloud * .42) * a, a);
}`;
