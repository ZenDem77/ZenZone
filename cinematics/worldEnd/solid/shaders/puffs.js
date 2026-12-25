import { DEPTH } from '../../../morning/solid/shaders/air.js';
import { HEAD, NOISE } from './common.js';
import { EMBER } from './planet.js';

export const PUFF_VERTEX = `${HEAD}
layout(location = 0) in vec2 aCorner;
layout(location = 2) in vec4 iPlace;
layout(location = 3) in vec4 iColor;
layout(location = 4) in vec4 iShape;
uniform mat4 uMatrix;
uniform vec3 uRight, uUp, uForward, uEye, uAmbient, uKey, uKeyColor;
uniform vec4 uLamp[3];
uniform vec3 uLampColor[3];
out vec2 vSpot, vToward;
out vec4 vColor;
out vec3 vLight, vShade;
out float vSeed, vDepth, vSize, vHeat;
void main() {
  float cos_ = cos(iShape.z), sin_ = sin(iShape.z);
  vec2 corner = vec2(aCorner.x * cos_ - aCorner.y * sin_, aCorner.x * sin_ + aCorner.y * cos_) * iPlace.w * vec2(iShape.y, 1.);
  vec3 p = iPlace.xyz + uRight * corner.x + uUp * corner.y, lamps = vec3(0), toward = uKey * dot(uKeyColor, vec3(.4));
  for (int i = 0; i < 3; i++) {
    if (uLamp[i].w <= 0.) continue;
    vec3 to = uLamp[i].xyz - iPlace.xyz;
    float d = dot(to, to), power = uLamp[i].w / (d + iPlace.w * iPlace.w * .5 + 4.);
    lamps += uLampColor[i] * power;
    toward += to / sqrt(d + .01) * dot(uLampColor[i], vec3(.4)) * power;
  }
  float through = pow(max(dot(normalize(p - uEye), uKey), 0.), 6.);
  vec2 side = vec2(dot(toward, uRight), dot(toward, uUp));
  side = vec2(side.x * cos_ + side.y * sin_, -side.x * sin_ + side.y * cos_);
  vToward = side / max(length(toward), .05);
  vLight = uKeyColor * (.75 + 1.6 * through) + lamps;
  vShade = uAmbient * 1.15 + lamps * .25;
  vColor = iColor;
  vSpot = aCorner;
  vSeed = iShape.x;
  vSize = iPlace.w;
  vHeat = iShape.w;
  vDepth = dot(p - uEye, uForward);
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const PUFF_FRAGMENT = `${HEAD}
in vec2 vSpot, vToward;
in vec4 vColor;
in vec3 vLight, vShade;
in float vSeed, vDepth, vSize, vHeat;
layout(location = 0) out vec4 oColor;
uniform float uTime;
${DEPTH}${NOISE}${EMBER}
void main() {
  float l = length(vSpot);
  if (l > 1.) discard;
  float wall = awayAt(gl_FragCoord.xy / vec2(textureSize(uDepth, 0)));
  float soft = clamp((wall - vDepth) / (vSize * .55), 0., 1.) * smoothstep(.2, 1.6, vDepth);
  if (soft <= 0.) discard;
  vec3 q = vec3(vSpot * 1.35 + vSeed * 7., vSeed * 3. + uTime * .30);
  q += (layered3(q * 1.1 + 5., 2) - .37) * .75;
  float cloud = layered(q, 5), ahead = layered(q + vec3(vToward * .24, .05), 4);
  float body = 1. - l + (cloud - .47) * 1.75, a = smoothstep(.06, .62, body) * smoothstep(1., .62, l) * soft * vColor.a;
  float bulge = dot(vSpot, vToward) * .5 + .5, lit = clamp(.42 + bulge * .45 + (cloud - ahead) * 3.4, 0., 1.5);
  vec3 c = vColor.rgb * (vShade + vLight * lit * mix(1., .72, smoothstep(.2, .9, body)));
  if (vHeat > 0.) {
    float core = clamp(vHeat * (.35 + body * .95 + (cloud - .47) * 1.8), 0., 1.25);
    c = mix(c, c * .25, min(vHeat, 1.) * .5) + ember(core * core * .95) * smoothstep(.05, .4, core) * 1.2;
  }
  oColor = vec4(c * a, a);
}`;
