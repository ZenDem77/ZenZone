import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { DEPTH } from '../../../morning/solid/shaders/air.js';

export const RELIC_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uHotColor, uGlowColor, uDeepColor;
uniform float uPower, uTime, uFade;
${NOISE}
void main() {
  if (uFade < 1. && noise(vPoint * 2.6) * .8 + noise(vPoint * 9.) * .2 > uFade) discard;
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint), r = reflect(-v, n);
  float edge = pow(1. - abs(dot(n, v)), 2.2), run = noise(vec3(vLocal.x * 6., vLocal.y * 9. + uTime * 5., vId));
  float sky = smoothstep(-.2, .9, r.y), band = smoothstep(.05, .0, abs(r.y - .22)) + smoothstep(.03, .0, abs(r.y + .28)) * .5;
  float middle = exp(-abs(vLocal.x) * 90.) * smoothstep(.02, .2, vLocal.y) * smoothstep(.72, .6, vLocal.y);
  vec3 c = mix(uDeepColor * .30, uGlowColor * .55, sky) + uHotColor * band * .7;
  c += uHotColor * edge * 1.5 + uGlowColor * pow(run * 1.35, 4.) * .9 + uHotColor * middle * 2.4;
  oColor = vec4(c * uPower, 0.);
}`;

export const SLASH_VERTEX = `${HEAD}
layout(location = 0) in vec2 aSpot;
uniform mat4 uMatrix;
uniform vec3 uHeart, uAcross, uAlong;
uniform vec4 uArc;
out vec2 vSpot;
void main() {
  float t = aSpot.x, angle = mix(uArc.x, uArc.y, t);
  vec3 out_ = uAcross * cos(angle) + uAlong * sin(angle);
  float taper = pow(max(sin(3.14159 * pow(t, uArc.w)), 0.), .8);
  vSpot = aSpot;
  gl_Position = uMatrix * vec4(uHeart + out_ + normalize(out_) * aSpot.y * uArc.z * taper, 1.);
}`;

export const SLASH_FRAGMENT = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uHotColor, uGlowColor, uDeepColor;
uniform vec4 uCut;
${NOISE}
void main() {
  float t = vSpot.x, s = vSpot.y, age = uCut.x;
  vec3 q = vec3(t * 9. - age * 2.2, s * 1.3, uCut.y);
  float strands = noise(q * vec3(1., 2.6, 1.)) * .6 + noise(q * vec3(3.4, 6.5, 1.)) * .4;
  float body = smoothstep(1., .62, abs(s)), blade = exp(-pow((s - .30) * 3.4, 2.));
  float worn = smoothstep(age * 1.25 - .28, age * 1.25 + .06, strands + (s - .1) * .22 + t * .16);
  float a = body * worn;
  if (a < .004) discard;
  vec3 c = mix(uDeepColor * .75, uGlowColor * 1.15, smoothstep(.15, .62, strands * .7 + blade * .6));
  c = mix(c, uHotColor * 3.1, smoothstep(.45, .95, blade * (.62 + strands * .75)));
  c += uGlowColor * smoothstep(.22, .0, abs(strands + (s - .1) * .22 + t * .16 - age * 1.25)) * step(.05, age) * 1.1;
  oColor = vec4(c * a * uCut.z, a * uCut.w);
}`;

export const DUST_VERTEX = `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iColor;
layout(location = 4) in vec4 iShape;
uniform mat4 uMatrix;
uniform vec3 uRight, uUp, uForward, uEye, uAmbient, uKey, uKeyColor;
uniform vec4 uLamp[3];
uniform vec3 uLampColor[3];
out vec2 vSpot;
out vec4 vColor;
out float vSeed, vDepth, vSize, vHeat;
void main() {
  float cos_ = cos(iShape.z), sin_ = sin(iShape.z);
  vec2 corner = vec2(aCorner.x * cos_ - aCorner.y * sin_, aCorner.x * sin_ + aCorner.y * cos_) * iPlace.w * vec2(iShape.y, 1.);
  vec3 p = iPlace.xyz + uRight * corner.x + uUp * corner.y, light = uAmbient * 1.5 + uKeyColor * (.22 + .5 * pow(max(dot(normalize(p - uEye), uKey), 0.), 4.));
  for (int i = 0; i < 3; i++) {
    vec3 to = uLamp[i].xyz - p;
    float d = dot(to, to);
    light += uLampColor[i] * uLamp[i].w * .42 / (d + 6.);
  }
  vColor = vec4(iColor.rgb * light, iColor.a);
  vSpot = aCorner;
  vSeed = iShape.x;
  vSize = iPlace.w;
  vHeat = iShape.w;
  vDepth = dot(p - uEye, uForward);
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const DUST_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec4 vColor;
in float vSeed, vDepth, vSize, vHeat;
out vec4 oColor;
uniform float uTime;
uniform vec3 uGlowColor, uHotColor;
${DEPTH}${NOISE}
void main() {
  float wall = awayAt(gl_FragCoord.xy / vec2(textureSize(uDepth, 0)));
  float soft = clamp((wall - vDepth) / (vSize * .5), 0., 1.) * smoothstep(.3, 1.8, vDepth);
  if (soft <= 0.) discard;
  float l = length(vSpot);
  vec3 q = vec3(vSpot * 1.5 + vSeed * 7., vSeed + uTime * .35);
  float cloud = layered(q, 4), lump = layered(q + vec3(.12, .22, 0.), 4);
  float a = smoothstep(.95, .28, l + (.47 - cloud) * 1.7) * soft * vColor.a;
  vec3 c = vColor.rgb * (.62 + cloud * .5 + clamp((cloud - lump) * 4.5, -.3, .6));
  if (vHeat > 0.) {
    a = smoothstep(.0, .22, .78 - l - (.5 - cloud) * 1.9 - (1. - vColor.a) * .85) * soft * min(vColor.a * 2.2, 1.);
    c *= .55 + .75 * smoothstep(-.9, .8, vSpot.y + (cloud - .47) * 2.);
    float fire = smoothstep(.2, .75, cloud + vHeat * .22 - l * .4);
    c = mix(c, c * .35, min(vHeat, 1.) * .6) + mix(uGlowColor, uHotColor, smoothstep(.45, 1., fire)) * fire * fire * vHeat * 2.4;
  }
  oColor = vec4(c * a, a);
}`;
