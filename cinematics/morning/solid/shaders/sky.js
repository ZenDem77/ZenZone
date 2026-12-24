import { CAMERA, HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { SAFE_NOISE } from './light.js';

export const SKY = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
${CAMERA}${NOISE}${SAFE_NOISE}
uniform vec3 uSun, uHigh, uLow, uGlow, uCloudDark, uCloudLit;
uniform float uDay, uDisc, uAurora, uRisen;
vec3 starfield(vec3 rd) {
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) {
    float s = 95. + 85. * float(i);
    vec3 q = rd * s, id = floor(q), r = mixed(id + float(i) * 31.);
    float l = length(q - id - .2 - .6 * mixed(id + 7.)), bright = pow(r.y, 5.);
    float beat = .78 + .22 * sin(uTime * (1.4 + r.x * 3.) + r.z * 40.);
    float core = smoothstep(.15, .0, l), halo = exp(-l * 9.) * bright * .35;
    c += (core + halo) * step(.915, r.z) * mix(vec3(.62, .78, 1.), vec3(1., .84, .72), r.x) * (.16 + 2.7 * bright) * beat;
  }
  return c;
}
vec3 northern(vec3 rd) {
  vec3 sum = vec3(0);
  float jitter = speckle(gl_FragCoord.xy);
  for (int i = 0; i < 28; i++) {
    float step_ = (float(i) + jitter) / 28.;
    vec2 q = rd.xz * (.9 + step_ * .62) / (rd.y * 1.7 + .32);
    float bend = noise(vec3(q * .7, uTime * .035)) * 2.4;
    float fold = abs(noise(vec3(q.x * 1.25 + bend, q.y * .55 - uTime * .02, 3.)) - .5) * 2.;
    float ribbon = pow(max(1. - fold * 1.35, 0.), 9.) * (.35 + .9 * noise(vec3(q.x * 7. + bend * 3., q.y * 2., uTime * .16)));
    vec3 hue = mix(vec3(.10, .72, .55), vec3(.46, .16, 1.05), smoothstep(.05, .75, step_));
    sum += hue * ribbon * exp(-step_ * 2.5);
  }
  return sum / 28. * 9.;
}
float puffs(vec2 q, float wide) { return layered(vec3(q * vec2(.5, 1.25) * wide + vec2(uTime * .007, 0.), 2.), 5); }
void main() {
  vec3 rd = lookThrough(vSpot);
  float h = max(rd.y, 0.), s = max(dot(rd, uSun), 0.);
  vec3 c = vec3(0);
  if (uDay < 1.) {
    vec3 night = mix(vec3(.0045, .0065, .026), vec3(.024, .022, .082), exp(-h * 3.6));
    float veil = layered(vec3(rd.xz * 2.2 / (h + .35), uTime * .01), 4);
    float river = exp(-pow(dot(rd, normalize(vec3(.62, .46, -.32))) * 3.1, 2.));
    float dust = layered(rd * 7. + 4., 4);
    vec3 way = mix(vec3(.10, .09, .24), vec3(.22, .13, .30), dust) * river * pow(dust * 1.5, 2.6);
    night += starfield(rd) * smoothstep(.0, .16, rd.y) * (.8 + river * .9) * (1. - smoothstep(.5, .8, veil) * .6);
    night += way * smoothstep(.03, .3, rd.y) + vec3(.05, .03, .14) * pow(veil * 1.35, 4.) * smoothstep(.02, .3, rd.y);
    if (uAurora > 0. && rd.y > .02 && rd.z > -.55) night += northern(rd) * uAurora * smoothstep(.04, .3, rd.y) * smoothstep(-.55, .45, rd.z);
    c = night * (1. - uDay);
  }
  if (uDay > 0.) {
    float side = max(dot(normalize(rd.xz + 1e-5), normalize(uSun.xz)), 0.);
    vec3 day = mix(uLow * (.42 + .75 * side * side), uHigh, 1. - exp(-h * 3.3));
    day += vec3(.52, .22, .34) * exp(-pow((h - .15) * 7.5, 2.)) * (1. - side * .62) * .34;
    day += uGlow * (pow(s, 4.) * .42 * exp(-h * 3.2) + pow(s, 26.) * .5 + pow(s, 260.) * 1.5) * uRisen;
    vec2 q = rd.xz / (h + .13);
    float thin = layered(vec3(q * vec2(.22, 1.5) + vec2(uTime * .004, 4.), 6.), 4);
    day = mix(day, mix(uCloudDark, uCloudLit, .35 + .65 * pow(s, 2.)) * .85, smoothstep(.46, .78, thin) * smoothstep(.12, .42, rd.y) * .42);
    float n = puffs(q, 1.), toward = puffs(q + normalize(uSun.xz) * .3, 1.);
    float cover = smoothstep(.465, .60, n) * smoothstep(.012, .11, rd.y);
    float under = clamp(.36 + (n - toward) * 4.2, 0., 1.), brim = smoothstep(.62, .47, n);
    vec3 puff = mix(uCloudDark, uCloudLit * (.42 + .75 * s * s), clamp(under * .72 + brim * (.22 + .6 * pow(s, 5.)), 0., 1.));
    puff = mix(puff, uLow * .9, exp(-h * 7.) * .5);
    day = mix(day, puff, cover * .84);
    vec3 right = normalize(cross(uSun, vec3(0, 1, 0))), top = cross(right, uSun);
    float turn = atan(dot(rd, top), dot(rd, right));
    float rays = noise(vec3(cos(turn) * 5.5, sin(turn) * 5.5, uTime * .05)) * noise(vec3(cos(turn) * 13., sin(turn) * 13., 4. - uTime * .04));
    day += uGlow * rays * pow(s, 7.) * 1.15 * uRisen * (1. - cover * .5);
    day += vec3(1., .80, .50) * smoothstep(.99885, .99925, s) * uDisc * uRisen * (1. - cover * .75);
    c += day * uDay;
  }
  oColor = vec4(c, 1.);
}`;
