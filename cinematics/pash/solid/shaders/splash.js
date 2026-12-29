import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';

export const SPLASH_VERTEX = `${HEAD}
layout(location = 0) in vec2 aSpot;
uniform mat4 uMatrix;
uniform vec3 uHeart;
uniform vec4 uCrown;
out vec2 vSpot;
out vec3 vPoint;
${NOISE}
void main() {
  float angle = aSpot.x * 6.28318, v = aSpot.y, age = uCrown.z;
  vec2 round_ = vec2(cos(angle), sin(angle));
  float jag = noise(vec3(round_ * 3.4, uCrown.w)) * .75 + noise(vec3(round_ * 9., uCrown.w + 3.)) * .45;
  float reach = uCrown.x * (.32 + .68 * (1. - pow(1. - age, 3.))) * (1. + v * (.34 + .5 * age)), tall = uCrown.y * sin(3.14159 * pow(age, .62)) * (.35 + jag);
  vPoint = uHeart + vec3(round_.x * reach, tall * v * (1.4 - .4 * v), round_.y * reach);
  vSpot = aSpot;
  gl_Position = uMatrix * vec4(vPoint, 1.);
}`;

export const SPLASH_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec3 vPoint;
out vec4 oColor;
uniform vec3 uEye, uKey, uKeyColor, uGlowColor, uHotColor, uSkyHigh;
uniform vec4 uCrown;
${NOISE}
void main() {
  float angle = vSpot.x * 6.28318, age = uCrown.z;
  vec3 q = vec3(cos(angle) * 5., sin(angle) * 5., vSpot.y * 2.2 - age * 3. + uCrown.w);
  float film = noise(q) * .6 + noise(q * 2.7) * .4, hold = smoothstep(vSpot.y * .5 + age * .62 - .16, vSpot.y * .5 + age * .62 + .1, film);
  float a = hold * smoothstep(1., .72, age) * (.34 + .5 * vSpot.y);
  if (a < .01) discard;
  vec3 n = normalize(cross(dFdx(vPoint), dFdy(vPoint))), v = normalize(uEye - vPoint);
  float edge = 1. - abs(dot(n, v)), back = pow(max(dot(-v, uKey), 0.), 3.);
  float bead = smoothstep(.16, .0, abs(film - vSpot.y * .5 - age * .62));
  vec3 c = uSkyHigh * 1.4 + uGlowColor * (.16 + edge * .4) + uHotColor * (bead * 1.1 + back * .9 + pow(edge, 4.) * .6);
  oColor = vec4(c * a, a * .8);
}`;
