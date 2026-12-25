import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { TURN } from '../../../worldEnd/solid/shaders/solids.js';
import { FLAT_SHARE, LIGHT } from './light.js';

export const METEOR_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uGlowColor, uHotColor, uDeepColor, uRimColor, uWay;
uniform float uLit, uBurn, uFade;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  float worn = noise(vLocal * 3.4) * .7 + noise(vLocal * 11.) * .3;
  if (uFade < 1. && worn > uFade * 1.2) discard;
  vec3 warp = vLocal + (layered3(vLocal * 2.4, 3) - .45) * .5;
  vec4 big = cells(warp * 1.7 + 3.), small = cells(warp * 4.6 + 9.);
  vec3 rough = layered3(vLocal * 5.5, 4) - .47, n = normalize(normalize(vNormal) + rough * 1.1), v = normalize(uEye - vPoint);
  float order = (vNormal.y * .5 + .5) * .62 + big.y * .38, on = smoothstep(order - .02, order + .10, uLit);
  float fresh = on * exp(-max(uLit - order, 0.) * 9.);
  float gap = smoothstep(.085, .02, big.x), vein = smoothstep(.05, .0, small.x) * smoothstep(.5, .05, big.x);
  float seep = exp(-big.x * 7.) * on;
  vec3 stone = mix(vec3(.050, .040, .040), vec3(.17, .125, .105), clamp(rough.x * 1.6 + .5, 0., 1.)) * (.7 + .6 * small.y);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, sunny = keyShade(vPoint, n, turn), d = dot(n, uKey);
  vec3 c = stone * (uKeyColor * (smoothstep(-.05, .15, d) * .7 + max(d, 0.) * .4) * sunny + mix(uBounce * 1.4, uAmbient * 1.2, n.y * .5 + .5) + rolled(lampLight(vPoint, n, .2, false), 1.) * mix(vec3(1.), uGlowColor, .45));
  float rim = pow(1. - max(dot(n, v), 0.), 3.);
  c += uRimColor * rim * (.12 + stone);
  float beat = .8 + .35 * noise(vec3(vLocal * 2. + uTime * .8));
  c = mix(c, stone * .3, gap * (1. - on));
  c += mix(uGlowColor, uHotColor, clamp(smoothstep(.034, .008, big.x) * .5 + fresh * .7, 0., 1.)) * (gap * 1.35 + vein * .42) * on * beat * (1. + fresh * 2.);
  c += uGlowColor * seep * .2 * beat * (.4 + stone * 3.);
  float front = pow(max(dot(normalize(vNormal), uWay), 0.), 1.8), flame = noise(vLocal * 6. + uWay * uTime * 5.);
  c += mix(uGlowColor, uHotColor, front * flame * .3) * front * (.2 + 1.1 * flame * flame) * uBurn;
  if (uFade < 1.) c += uGlowColor * smoothstep(uFade * 1.2 - .14, uFade * 1.2, worn) * 2.4;
  oColor = vec4(mix(hazed(c, vPoint, uEye), stone, uPlain), 0.);
}`;

const SURFACE = `
uniform vec3 uWaveAt, uAim;
uniform vec4 uWaveSize;
uniform vec4 uWaveLip;
uniform vec2 uProfile[14];
vec2 profile(float v) {
  float t = clamp(v, 0., 1.) * 13., i = min(floor(t), 12.), f = t - i;
  int k = int(i);
  vec2 a = uProfile[max(k - 1, 0)], b = uProfile[k], c = uProfile[k + 1], d = uProfile[min(k + 2, 13)];
  return .5 * (2. * b + (c - a) * f + (2. * a - 5. * b + 4. * c - d) * f * f + (3. * b - a - 3. * c + d) * f * f * f);
}
vec3 surface(vec2 uv) {
  float s = uv.x, v = uv.y, taper = pow(max(1. - pow(abs(s), 3.2), 0.), .62), flow = uWaveLip.w;
  vec2 p = profile(v);
  float lip = exp(-pow((v - .5) / .055, 2.)), wall = smoothstep(.02, .2, v) * smoothstep(.98, .8, v);
  float swell = 1. + (noise(vec3(s * 2.1 + 3., 1.5, flow * .12)) - .5) * .42;
  float claw = pow(noise(vec3(s * 8.5 + 9., 4.5, flow * .1)), 2.) * lip * uWaveLip.y;
  float rough = (layered(vec3(s * 5.5, v * 11. - flow * 1.3, 2.), 3) - .45) * wall * uWaveLip.z;
  float high = p.y * uWaveSize.y * (.12 + .88 * taper) * swell - claw * .45 + rough * .4;
  float ahead = p.x * uWaveSize.x * (.45 + .55 * taper) + claw + rough + (taper - 1.) * uWaveLip.x;
  vec3 right = vec3(-uAim.z, 0., uAim.x);
  return uWaveAt + uAim * ahead + right * s * uWaveSize.z + vec3(0., max(high, -.4), 0.);
}
`;

export const WAVE_VERTEX = `${HEAD}
layout(location = 0) in vec2 aPoint;
layout(location = 1) in vec2 aHeart;
uniform mat4 uMatrix;
uniform vec2 uBreak;
out vec3 vPoint, vNormal;
out vec2 vSpot;
flat out vec3 vShard;
${NOISE}${TURN}${SURFACE}
void main() {
  vec3 p = surface(aPoint), e = surface(aPoint + vec2(.012, 0.)), f = surface(aPoint + vec2(0., .008));
  vec3 n = normalize(cross(e - p, f - p) + 1e-5), r = hash3(floor(vec3(aHeart * vec2(311., 677.), 5.) * 1.7));
  float age = uBreak.x;
  if (age > 0.) {
    vec3 heart = surface(aHeart), right = vec3(-uAim.z, 0., uAim.x);
    float eased = (1. - exp(-5. * age)) / 5.;
    mat3 turn = turnBy(r.zxy - .5, (r.x - .5) * 34. * (1. - exp(-3. * age)) / 3.);
    vec3 away = uAim * (r.x * 46. - 8.) + right * (aHeart.x * 30. + (r.y - .5) * 26.) + vec3(0., 6. + r.z * r.z * 52., 0.);
    vec3 moved = heart + away * eased - vec3(0., 24. * age * age, 0.);
    p = moved + turn * (p - heart) * (.55 + .35 * r.y) * smoothstep(uBreak.y, uBreak.y * .55, age);
    n = turn * n;
  }
  vPoint = p;
  vNormal = n;
  vSpot = aPoint;
  vShard = r;
  gl_Position = uMatrix * vec4(p, 1.);
}`;

export const WAVE_FRAGMENT = `${HEAD}
in vec3 vPoint, vNormal;
in vec2 vSpot;
flat in vec3 vShard;
out vec4 oColor;
uniform vec3 uEye, uGlowColor, uHotColor, uDeepColor, uRimColor, uWaveAt;
uniform vec4 uWaveSize, uWaveLip;
uniform vec2 uBreak;
uniform float uIce, uSplitLine;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  vec3 v = normalize(uEye - vPoint), n = normalize(vNormal);
  if (dot(n, v) < 0.) n = -n;
  float high = clamp(vPoint.y / (5.4 * uWaveSize.y), 0., 1.1), flow = uWaveLip.w, s = vSpot.x, t = vSpot.y;
  float front = high + (noise(vec3(s * 7., high * 5., 3.)) - .5) * .34 + (noise(vec3(s * 24., high * 18., 8.)) - .5) * .10;
  float ice = uBreak.x > 0. ? 1. : smoothstep(uIce * 1.5 - .02, uIce * 1.5 - .06, front), seam = exp(-abs(front - uIce * 1.5 + .03) * 26.) * step(.002, uIce) * step(uIce, .985);
  float inner = smoothstep(.46, .54, t), lip = exp(-pow((t - .5) / .05, 2.));
  float streak = noise(vec3(s * 26., t * 3. - flow * 1.1, 1.)) * .6 + noise(vec3(s * 61., t * 6. - flow * 1.6, 4.)) * .4;
  float foam = smoothstep(.62, .74, streak) * (.35 + .65 * inner) + lip * smoothstep(.25, .55, streak + .2) + smoothstep(.93, 1., t) + smoothstep(.07, .0, t);
  float lace = smoothstep(.10, .02, cells(vec3(s * 9., t * 13. - flow * .8, 2.)).x) * (1. - inner) * .7;
  float ripple = noise(vec3(s * 34., t * 15. - flow * 1.4, 7.)) - .5, chop = noise(vec3(s * 13., t * 34. - flow * 2.2, 11.)) - .5;
  n = normalize(n + (vec3(ripple, chop * .7, -ripple) * .9 + vec3(chop, 0., chop) * .5) * (1. - ice));
  vec3 deep = uDeepColor * vec3(.25, .62, .8), water = mix(deep, uGlowColor * vec3(.16, .52, .62), clamp(pow(high, 2.2) * .7 + lip * .3 + max(ripple, 0.) * .35, 0., 1.));
  water = mix(water, vec3(.86, .95, 1.), clamp(foam + lace, 0., 1.) * .88);
  vec3 facet = normalize(cross(dFdx(vPoint), dFdy(vPoint)));
  if (dot(facet, v) < 0.) facet = -facet;
  vec4 crystal = cells(vec3(s * 8., t * 10., 5.));
  vec3 chip = normalize(facet + (crystal.yzw - .5) * 1.1), m = normalize(mix(n, chip, ice));
  float frost = layered(vec3(s * 18., t * 22., 6.), 4), edge = smoothstep(.08, .0, crystal.x);
  vec3 frozen = mix(uGlowColor * .55, vec3(.80, .93, 1.), clamp(frost * 1.3 - .15 + crystal.y * .35, 0., 1.)) * (.75 + .4 * vShard.x * step(.0001, uBreak.x));
  frozen = mix(frozen, vec3(.95, 1., 1.), edge * .7);
  vec3 base = mix(water, frozen, ice);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, sunny = keyShade(vPoint, m, turn), d = dot(m, uKey), fresnel = pow(1. - max(dot(m, v), 0.), 4.);
  vec3 c = base * (uKeyColor * (smoothstep(-.1, .2, d) * .6 + max(d, 0.) * .45) * sunny + mix(uBounce, uAmbient * 1.4, m.y * .5 + .5) + rolled(lampLight(vPoint, m, .35, false), 2.2));
  float through = pow(max(dot(-v, uKey), 0.), 2.) * (.3 + .7 * high) + pow(high, 2.5) * .22 + lip * .15;
  c += uGlowColor * through * (.26 + .79 * ice);
  vec3 h = normalize(uKey + v);
  c += uKeyColor * sunny * pow(max(dot(m, h), 0.), mix(70., 160., ice)) * mix(.7, 2.2, ice);
  c += (uRimColor * .5 + uGlowColor * .3) * fresnel * (.5 + .5 * m.y) * mix(.22, 1., ice);
  c += uHotColor * pow(max(crystal.z - .82, 0.) * 5., 2.) * ice * pow(.5 + .5 * sin(uTime * 3. + crystal.w * 40. + dot(v, vec3(9., 7., 5.)) * 4.), 6.) * 1.6;
  c += mix(uGlowColor, uHotColor, .75) * seam * 3.2;
  float zig = s - (noise(vec3(t * 9., 2.5, 7.)) - .5) * .42 - (noise(vec3(t * 34., 3.5, 1.)) - .5) * .10, open = step(abs(t - .5), uSplitLine * .5);
  float line = (exp(-abs(zig) * 130.) + exp(-abs(zig) * 16.) * .16) * open;
  c += uHotColor * line * 5.;
  oColor = vec4(mix(hazed(c, vPoint, uEye), base, uPlain), 0.);
}`;
