import { HEAD, NOISE } from '../../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from '../light.js';
import { HOLLOW, PIT } from '../ruin.js';

export const ISLES = 6;

const ISLED = PIT.replace('vec2 pit(vec2 at) {', () => `uniform vec4 uIsles[${ISLES}];
uniform float uIsleCount;
vec2 pit(vec2 at) {`).replace('return vec2(deep, near);', () => `if (deep > 0.) {
    float ledge = deep * 1.7 + (noise(vec3(q * .7, 6.)) - .5) * .5 * min(deep, 1.);
    deep = mix(deep, max(0., (floor(ledge) + smoothstep(.25, .95, fract(ledge))) / 1.7), .7);
    for (int i = 0; i < ${ISLES}; i++) {
      if (float(i) >= uIsleCount) break;
      deep *= smoothstep(uIsles[i].z * .8, uIsles[i].z * 1.15, length(q - uIsles[i].xy));
    }
  }
  return vec2(deep, near);`);

export const CARVED = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
${NOISE}${ISLED}
void main() { oColor = vec4(pit(uRuin.xy + (vSpot * 2. - 1.) * uRuin.z), 0., 1.); }`;

const MAPPED = `
uniform sampler2D uPitMap;
uniform vec4 uRuin;
uniform float uDeepest;
vec2 pit(vec2 at) {
  vec2 off = (at - uRuin.xy) / max(uRuin.z, .001);
  if (uRuin.w <= 0. || dot(off, off) > 1.) return vec2(0);
  return textureLod(uPitMap, off * .5 + .5, 0.).xy;
}
`;

const SLATE = `
vec3 slate(vec3 p, float tone) {
  vec3 rough = layered3(p * vec3(1.3, 2.2, 1.3), 5) - .47;
  float strata = layered(vec3(p.x * .4, p.y * 4.6 + rough.x * 1.8, p.z * .4), 4), fleck = noise(p * 17.);
  vec3 stone = mix(vec3(.050, .047, .078), vec3(.215, .205, .275), clamp(strata * 1.7 - .30, 0., 1.));
  return stone * (.72 + .5 * tone + rough.y * 1.5 + (fleck - .5) * .35);
}
`;

const CANYON = `
uniform float uSteps;
vec3 hollow(vec3 top, vec3 dir) {
  float far = 0., last = 0., away = length(top - uEye), least = .07 + away * .010, fine = smoothstep(30., 9., away);
  for (int i = 0; i < 24; i++) {
    if (float(i) >= uSteps * 1.5) break;
    vec3 p = top + dir * far;
    float gap = p.y + pit(p.xz).x;
    if (gap < .02 && i > 0) break;
    last = far;
    far += clamp(gap * .5, least, 1.2);
  }
  for (int i = 0; i < 7; i++) {
    float middle = (last + far) * .5;
    vec3 p = top + dir * middle;
    if (-p.y >= pit(p.xz).x) far = middle; else last = middle;
  }
  vec3 p = top + dir * far;
  float deep = max(-p.y, 0.), here = pit(p.xz).x, share = clamp(deep / uDeepest, 0., 1.);
  float span = .12 + away * .012;
  vec2 slope = (vec2(pit(p.xz + vec2(span, 0.)).x, pit(p.xz + vec2(0., span)).x) - here) * .12 / span;
  float steep = smoothstep(.04, .20, length(slope));
  vec4 plates = cells(p * vec3(.9, 1.5, .9)), chips = fine > .01 ? cells(p * vec3(2.6, 3.8, 2.6) + 5.) : vec4(1., .5, .5, .5);
  vec3 rough = layered3(p * 3.1, 4) - .46;
  vec3 n = normalize(vec3(slope.x, .12, slope.y) + (plates.yzw - .5) * .11 + ((chips.yzw - .5) * .07 + rough * .09) * fine);
  float seam = smoothstep(.0, .11, plates.x) * mix(1. - .4 * fine, 1., smoothstep(.0, .09, chips.x));
  vec3 base = slate(p, plates.y) * mix(.25, 1., seam);
  vec3 c = base * (uKeyColor * max(dot(n, uKey), 0.) * exp(-deep * .55) * 1.5 + mix(uBounce, uAmbient, n.y * .5 + .5) * exp(-deep * .4) + rolled(lampLight(p, n, .35, false), 5.));
  c += uKeyColor * smoothstep(.22, .03, deep) * (.06 + .20 * chips.y);
  float low = smoothstep(.30, 1., share), flow = layered(vec3(p.xz * .9, uTime * .5) + rough * .6, 4), heat = low * low * smoothstep(.30, .72, flow) * 1.15;
  float vein = smoothstep(.10, .01, plates.x) * smoothstep(.08, .7, share) * .8 + smoothstep(.06, .0, chips.x) * low * .6 * fine;
  c += (mix(uGlowColor, uHotColor, .55 * smoothstep(.45, 1.3, heat + vein * .4)) * (heat * heat * .34 + vein * .30) + base * uGlowColor * (low * .8 + .15) * 1.3) * uMelt;
  c *= mix(1., .25 + .75 * seam, low * .8);
  if (steep > 0. && deep > .1) {
    float run = abs(slope.x) > abs(slope.y) ? p.z : p.x, sheet_ = smoothstep(.50, .66, noise(vec3(run * .75, p.y * .10, 3.)));
    float thread = mix(.35, 1., fine) * smoothstep(.45, .85, noise(vec3(run * 4.5, p.y * .6 + uTime * 3.4, 8.)) * .65 + mix(.5, noise(vec3(run * 11., p.y * 1.1 + uTime * 5.5, 2.)), fine) * .45);
    float water = sheet_ * steep * uFalls;
    c = mix(c, c * .55 + (uKeyColor * .10 + uGlowColor * uMelt * .10) * thread, water * .7);
    c += uKeyColor * water * thread * thread * .07;
  }
  c += mix(uGlowColor, uHotColor, .25) * share * share * .05 * uMelt;
  return c;
}
`;

const GIVEN = 'uniform float uFalls;';

export const riven = (source) => source.replace(PIT, () => MAPPED).replace(HOLLOW, () => `${GIVEN}${SLATE}${CANYON}`);

export const CRUST = `float crust = ruin.y > .13 ? smoothstep(.13, .80, ruin.y) : 0., broken = 0.;
  if (crust > 0.) {
    vec3 spot = vec3(vPoint.xz + broad.xy * .7 + grain.xy * .16, 1.7);
    vec4 plates = cells(spot * vec3(.95, .95, 1.)), chips = near > .02 ? cells(spot * vec3(3.1, 3.1, 1.) + 5.) : vec4(1., .5, .5, .5);
    float rim = crust + (plates.w - .5) * .55, gap = smoothstep(.13 * crust + .015, .01, plates.x), nick = smoothstep(.09, .005, chips.x) * smoothstep(.25, .8, rim) * near;
    broken = smoothstep(.12, .40, rim);
    vec3 nt = normalize(n + (vec3(plates.y, .5, plates.z) - .5) * 1.1 * crust + (vec3(chips.y, .5, chips.z) - .5) * .65 * crust * near);
    vec3 rock = mix(paint, slate(vec3(vPoint.x, plates.y * 3., vPoint.z), plates.y) * (.75 + .5 * chips.w), uFlood.x);
    vec3 lit = rock * (uKeyColor * max(dot(nt, uKey), 0.) * sunny * 1.35 + up * rest + rolled(lampLight(vPoint, nt, .12, true), 4.));
    lit += uKeyColor * sunny * pow(max(dot(nt, h), 0.), 60.) * .22 * (.4 + chips.y);
    lit += uKeyColor * sunny * smoothstep(.05, .0, abs(plates.x - .16 * crust - .02)) * .07 * crust;
    lit *= (1. - .92 * gap) * (1. - .75 * nick);
    float ember_ = exp(-plates.x * 13.) * crust * crust * .34 + gap * crust * crust * .95 + nick * pow(crust, 3.) * .5;
    lit += mix(uGlowColor, uHotColor, ember_ * .8) * ember_ * uMelt * .62;
    c = mix(mix(c, dot(c, vec3(.3, .55, .15)) * vec3(.62, .60, 1.), uFlood.x), lit, broken);
  }
  `;

export const RIVEN_SLAB = `${HEAD}
in vec3 vPoint, vNormal, vLocal;
in vec2 vHome;
flat in float vTop;
out vec4 oColor;
uniform vec3 uEye, uGlowColor, uHotColor, uSoil;
uniform float uMelt;
uniform sampler2D uGround;
uniform vec4 uPatch;
${NOISE}${FLAT_SHARE}${LIGHT}${SLATE}
void main() {
  vec3 n = normalize(vNormal), view = normalize(uEye - vPoint), base = texture(uGround, (vHome - uPatch.xy) / uPatch.zw).rgb;
  float deep = max(-vLocal.y, 0.), turn = speckle(gl_FragCoord.xy) * 6.2832, away = length(uEye - vPoint), near = smoothstep(34., 8., away);
  vec4 plates = cells(vLocal * vec3(1.6, 2.6, 1.6)), chips = near > 0. ? cells(vLocal * vec3(4.6, 6.4, 4.6) + 5.) : vec4(1., .5, .5, .5);
  vec3 rough = layered3(vLocal * 3.4, 4) - .46;
  float seam = smoothstep(.0, .09, plates.x), nick = mix(1., smoothstep(.0, .08, chips.x), near);
  vec3 stone = slate(vLocal, plates.y) * mix(.30, 1., seam) * mix(.6, 1., nick);
  vec3 paint = mix(mix(uSoil, base, max(vTop, .3)) * (.8 + rough.z * 1.2), stone * mix(1., .72, vTop), uFlood.x);
  vec3 bumped = normalize(n + rough * mix(.8, .45, vTop) + (plates.yzw - .5) * .35 + (chips.yzw - .5) * .3 * near);
  float open = keyShade(vPoint, n, turn);
  vec3 c = paint * (uKeyColor * max(dot(bumped, uKey), 0.) * open * 1.25 + mix(uBounce, uAmbient, bumped.y * .5 + .5) + rolled(lampLight(vPoint, bumped, .16, false), 5.));
  vec3 h = normalize(uKey + view);
  c += uKeyColor * open * pow(max(dot(bumped, h), 0.), mix(40., 110., vTop)) * mix(.12, .42, vTop) * uFlood.x;
  float lip = smoothstep(.10, .0, deep) * (1. - vTop), rim = pow(1. - max(dot(n, view), 0.), 3.) * max(dot(-view, uKey) * .7 + .4, 0.);
  c += uKeyColor * open * (lip * (.10 + .16 * chips.y) + rim * .10) * uFlood.x;
  float under = smoothstep(.45, -.7, n.y) * (1. - vTop), low = exp(-max(vPoint.y, 0.) * .7);
  c += mix(uGlowColor, uHotColor, .15) * under * low * uMelt * (.05 + paint * .9);
  c += mix(uGlowColor, uHotColor, .5) * (smoothstep(.07, .0, plates.x) + smoothstep(.05, .0, chips.x) * .4 * near) * (1. - vTop) * uMelt * .20 * low;
  oColor = vec4(mix(hazed(c, vPoint, uEye), mix(uSoil * .7, base, max(vTop, .3)), uPlain), 1.);
}`;
