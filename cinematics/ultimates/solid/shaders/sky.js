import { CAMERA, HEAD, NOISE, STARS } from '../../../worldEnd/solid/shaders/common.js';

const DAWN = `
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec2 w = q * .034 + (layered3(vec3(q * .018, uTime * .05), 3).xy - .45) * 1.7;
  float thick = layered(vec3(w, uTime * .06), 5), lit = layered(vec3(w * .96 - normalize(q + .01) * .11, uTime * .06), 4);
  float gap = uOpen.x * (1. + (thick - .45) * 1.5), hole = smoothstep(gap * 1.15, gap * .55, far);
  float cover = smoothstep(.30, .58, thick) * (1. - hole), brink = exp(-abs(far - gap) / (3. + gap * .34));
  vec3 clear = mix(uSkyLow, uSkyHigh, smoothstep(0., .8, d.y));
  vec3 cloud = mix(uSkyHigh * .55, uSkyLow * 1.05, clamp((thick - lit) * 5. + .38, 0., 1.));
  cloud += uHotColor * uOpen.y * brink * (.25 + 2.6 * clamp((thick - lit) * 4. + .25, 0., 1.));
  vec3 c = mix(clear, cloud, cover * .96);
  float rays = pow(noise(vec3(cos(angle) * 4.5, sin(angle) * 4.5, uTime * .5)), 2.2);
  c += uGlowColor * uOpen.y * exp(-far / (gap * 1.6 + 2.)) * (.35 + 2.4 * rays);
  return c + mix(uGlowColor, uHotColor, .6) * hole * uOpen.y * 2.6;
}
`;

const WAR = `
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec2 w = q * .026 + (layered3(vec3(q * .02, uTime * .1), 3).xy - .45) * 2.2;
  float thick = layered(vec3(w, uTime * .12), 6), lit = layered(vec3(w * .95 - normalize(q + .01) * .10, uTime * .12), 4);
  float belly = clamp((lit - thick) * 5. + .3, 0., 1.), gap = smoothstep(.52, .36, thick);
  vec3 c = mix(uSkyHigh, uSkyLow * .55, belly);
  c += uGlowColor * uOpen.y * exp(-far / 34.) * (belly * 1.4 + gap * 1.8);
  c = mix(c, uGlowColor * (.35 + uOpen.y * .8), gap * gap * .55);
  float ash = smoothstep(.62, .9, layered(vec3(d.x * 6. - uTime * .3, d.y * 9., 3.), 4));
  return c * (1. - ash * .5);
}
`;

const ASTRAL = `
${STARS}
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec3 side = normalize(uTilt), low = normalize(cross(side, vec3(.2, 1., .1)));
  float across = dot(d, side), along = atan(dot(d, low), dot(d, cross(side, low)));
  vec3 w = d * 3.1 + (layered3(d * 2.3 + 3., 4) - .45) * 1.5;
  float dust = layered(w * 1.4 + 9., 5), gas = layered(w * vec3(.9, .9, .9) + 2., 5);
  float band = exp(-across * across * 7.) * (.55 + .8 * gas);
  vec3 c = mix(uSkyLow * .7, uSkyHigh, smoothstep(-.05, .6, d.y));
  c += (uGlowColor * .85 * pow(gas * 1.6, 4.) + uDeepColor * .8) * band * uOpen.y;
  c += vec3(.95, .55, 1.15) * pow(max(gas * 1.35 - dust * .3, 0.), 6.) * band * .55 * uOpen.y;
  c *= 1. - smoothstep(.45, .68, dust) * band * .85;
  vec3 s = stars(d) + stars(normalize(d + .13 * side) * 1.7) * .6;
  float twinkle = .65 + .55 * sin(uTime * 5. + noise(d * 60.) * 40.);
  return c + s * twinkle * uOpen.x * (1. + band * 1.4) * 1.6 + uHotColor * pow(max(1. - abs(along) * .5, 0.), 12.) * band * .15;
}
`;

const STORM = `
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  float twist = angle + 9. / (1. + far * .09) - uTime * (.9 + 7. / (4. + far));
  vec2 turned = vec2(cos(twist), sin(twist));
  vec3 w = vec3(turned * (2.4 + far * .035), log(1. + far) * 2.7 + uTime * .35);
  float thick = layered(w, 6), lit = layered(w + vec3(turned.yx * .16, .10), 4), arms = .5 + .5 * sin(twist * 3. + log(1. + far) * 5.);
  float gap = uOpen.x * (1. + (thick - .45) * .7), hole = smoothstep(gap * 1.12, gap * .8, far), wall = exp(-abs(far - gap) / (2.5 + gap * .3));
  float relief = clamp((thick - lit) * 5. + .42, 0., 1.);
  vec3 c = mix(uSkyHigh * .5, uSkyLow * 1.1, relief * (.45 + .55 * arms) * smoothstep(.2, .6, thick + .1));
  c += uGlowColor * uOpen.y * wall * (.2 + 1.7 * relief);
  c += mix(uGlowColor, uHotColor, .5) * hole * uOpen.y * 2.2;
  float bolt = pow(max(1. - abs(layered(vec3(q * .06, floor(uBolt.w * 3.)), 5) - .47) * 26., 0.), 3.) * exp(-length(q - uBolt.xy) / 26.);
  c += (uHotColor * bolt * 4. + uGlowColor * (.25 + relief) * exp(-length(q - uBolt.xy) / 22.)) * uBolt.z;
  return c;
}
`;

const HUNT = `
${STARS}
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec3 moon = normalize(uTilt), side = normalize(cross(moon, vec3(0., 1., 0.))), top = cross(side, moon);
  vec2 face = vec2(dot(d, side), dot(d, top)) * 9.;
  float near = dot(d, moon), l = length(face), disc = smoothstep(1.02, .97, l) * step(0., near), seas = layered(vec3(face * 1.3, 4.), 4);
  vec2 w = q * .017 + (layered3(vec3(q * .012, uTime * .06), 3).xy - .45) * 1.9;
  float thick = layered(vec3(w * vec2(1., 1.7), uTime * .07), 5), lit = layered(vec3(w * vec2(1., 1.7) - moon.xz * .16, uTime * .07), 4);
  float cover = smoothstep(.42, .66, thick);
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(0., .6, d.y)) + stars(d) * (1. - cover) * uOpen.x;
  c += uGlowColor * (exp(-max(l - 1., 0.) * .55) * .85 + exp(-max(l - 1., 0.) * 3.) * .8) * step(0., near) * uOpen.y;
  c = mix(c, mix(uSkyHigh * .5, uSkyLow * 1.5, clamp((thick - lit) * 5. + .3, 0., 1.)) + uGlowColor * uOpen.y * exp(-l * .4) * step(0., near) * (.25 + 1.6 * clamp((thick - lit) * 5., 0., 1.)), cover * .85);
  return mix(c, uHotColor * (.62 + .75 * smoothstep(.62, .3, seas)) * (1.05 - .25 * l) * uOpen.y * 1.5, disc * (1. - cover * .55));
}
`;

const MOUNTAIN = `
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec2 w = q * .021 + (layered3(vec3(q * .016, uTime * .09), 3).xy - .45) * 2.4;
  float thick = layered(vec3(w, uTime * .1), 6), lit = layered(vec3(w * .95 - normalize(q + .01) * .12, uTime * .1), 4);
  float gap = uOpen.x * (1. + (thick - .45) * 1.2), hole = smoothstep(gap * 1.2, gap * .4, far), brink = exp(-abs(far - gap) / (3. + gap * .4));
  float belly = clamp((lit - thick) * 5. + .35, 0., 1.);
  vec3 c = mix(uSkyHigh, uSkyLow, belly * smoothstep(.2, .6, thick + .1));
  c += uGlowColor * uOpen.y * (brink * (.3 + 2.2 * belly) + exp(-far / 46.) * belly * .5);
  c = mix(c, uGlowColor * .55 + uHotColor * uOpen.y * .3, hole * .75);
  float ray = pow(noise(vec3(cos(angle) * 5., sin(angle) * 5., uTime * .4)), 2.4);
  return c + uGlowColor * uOpen.y * ray * exp(-far / (gap * 1.8 + 3.)) * 1.3;
}
`;

const HEART = `
${STARS}
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  float beat = pow(.5 + .5 * sin(uTime * 7.6), 4.);
  vec3 w = d * 2.6 + (layered3(d * 1.9 + uTime * .06, 4) - .45) * 1.6;
  float veil = layered(w * vec3(1., 2.2, 1.), 5), fold = layered(w * vec3(1.2, 2.6, 1.2) + vec3(0., .12, 0.), 4);
  float silk = smoothstep(.34, .72, veil), edge = clamp((veil - fold) * 6. + .4, 0., 1.);
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(-.02, .7, d.y)) + stars(d) * uOpen.x * (1. - silk * .7);
  c += (uGlowColor * edge * .75 + uDeepColor * .5) * silk * uOpen.y * (.7 + .5 * beat);
  float rays = pow(noise(vec3(cos(angle) * 4., sin(angle) * 4., uTime * .5)), 2.);
  c += mix(uGlowColor, uHotColor, .35) * exp(-far / (16. + 22. * uOpen.y)) * (.2 + 1.1 * rays) * uOpen.y;
  float petal = smoothstep(.70, .78, noise(vec3(d.xz / max(d.y, .08) * 9. + uTime * vec2(.5, .3), 2.)));
  return c + uHotColor * petal * .10 * uOpen.y;
}
`;

const CINDER = `
${STARS}
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec2 w = q * .024 + (layered3(vec3(q * .017, uTime * .08), 3).xy - .45) * 2.2;
  float thick = layered(vec3(w, uTime * .1), 6), lit = layered(vec3(w * .95 - normalize(q + .01) * .11, uTime * .1), 4);
  float gap = uOpen.x * (1. + (thick - .45) * 1.6), hole = smoothstep(gap * 1.15, gap * .45, far), brink = exp(-abs(far - gap) / (2.5 + gap * .35));
  float belly = clamp((lit - thick) * 5. + .32, 0., 1.), cover = smoothstep(.26, .54, thick) * (1. - hole);
  vec3 clear = mix(uSkyLow * .55, uSkyHigh, smoothstep(0., .6, d.y)) + stars(d) * .8;
  vec3 cloud = mix(uSkyHigh * .7, uSkyLow, belly) + uGlowColor * uOpen.y * (brink * (.25 + 2.4 * belly) + exp(-far / 40.) * belly * .6);
  vec3 c = mix(clear, cloud, cover);
  float veins = pow(max(1. - abs(layered(vec3(w * 2.2, uTime * .2), 4) - .46) * 15., 0.), 3.);
  c += mix(uGlowColor, uHotColor, .3) * veins * cover * exp(-far / 60.) * uOpen.y * .8;
  c += mix(uGlowColor, uHotColor, .6) * hole * uOpen.y * (.5 + .7 * noise(vec3(q * .16, uTime * 1.6)));
  return c + (uHotColor * .9 + uGlowColor * belly) * exp(-length(q - uBolt.xy) / 20.) * uBolt.z;
}
`;

const STILLWATER = `
${STARS}
vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  float round_ = atan(d.z, d.x), rise = max(d.y, 0.);
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(0., .55, d.y));
  float twinkle = .65 + .5 * sin(uTime * 4. + noise(d * 60.) * 40.);
  c += (stars(d) + stars(normalize(d.zxy + .2)) * .5) * twinkle * uOpen.x * 1.5;
  for (int i = 0; i < 3; i++) {
    float k = float(i), sway = (noise(vec3(cos(round_) * 1.8 + k * 3., sin(round_) * 1.8, uTime * .10 + k * 5.)) - .5) * .42;
    float foot = .16 + k * .11 + sway, up = (rise - foot) / (.26 + k * .07);
    float fold = noise(vec3(cos(round_) * 11. + sway * 14., sin(round_) * 11., k * 7. + uTime * .25)), fine = noise(vec3(cos(round_) * 44. + sway * 30., sin(round_) * 44., uTime * .4 + k));
    float curtain = smoothstep(.0, .05, up) * exp(-max(up, 0.) * 2.6) * (.25 + 1.2 * fold * fold) * (.6 + .6 * fine);
    c += mix(uGlowColor, uHotColor, exp(-max(up, 0.) * 9.) * .7) * curtain * uOpen.y * (.9 - k * .2);
  }
  float bank = smoothstep(.40, .62, layered(vec3(cos(round_) * 3.2, d.y * 7., sin(round_) * 3.2 + uTime * .04), 5)) * smoothstep(.30, .02, d.y);
  return mix(c, uSkyLow * 1.5 + uGlowColor * .10 * uOpen.y, bank * .75);
}
`;

export const MOON = `
vec3 pits(vec3 p, float amount) {
  vec3 i = floor(p), f = p - i, slope = vec3(0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z), r = hash3(i + g);
    if (r.z > amount) continue;
    vec3 way = f - g - .25 - .5 * r.yzx;
    float size = .14 + .5 * r.x * r.x, l = length(way) / size;
    if (l < 1.8) slope += way / max(l * size, .001) * (l < 1. ? l * l * l * 1.5 : -1.3 * exp(-(l - 1.) * 5.5));
  }
  return slope;
}
vec3 moonFace(vec2 face, float l, float phase) {
  vec3 n = vec3(face, sqrt(max(1. - l * l, 0.))), sun = normalize(vec3(-sin(phase), sin(phase) * .28, cos(phase)));
  float seas = smoothstep(.40, .56, layered(n * 1.45 + vec3(8.3, 2.1, 5.7), 4)), rough = layered(n * 9. + 1.2, 4);
  vec3 slope = pits(n * 3.3 + 7., .42) + pits(n * 7.7 + 3., .6) * .8 + (layered3(n * 12., 3) - .45) * .9;
  vec3 worn = normalize(n + (slope - n * dot(slope, n)) * -.34);
  vec2 from = face - vec2(-.24, -.52);
  float spread = length(from), turn = atan(from.y, from.x), rays = smoothstep(.50, .74, noise(vec3(cos(turn) * 5.5, sin(turn) * 5.5, 2.5))) * exp(-spread * 1.5) + exp(-spread * 26.);
  float tone = mix(.93, .44, seas) * (.72 + rough * .62) + rays * .34;
  float day = smoothstep(-.05, .30, dot(worn, sun)) * smoothstep(-.06, .10, dot(n, sun));
  return mix(uGlowColor, uHotColor, .86) * tone * day * uBolt.z * 1.75 + uDeepColor * tone * .028 * (1. - day);
}
`;

const MOONLESS = `
${STARS}${MOON}vec3 heaven(vec3 d, vec2 q, float far, float angle) {
  vec3 moon = normalize(uTilt), side = normalize(cross(moon, vec3(0., 1., 0.))), top = cross(side, moon);
  vec2 face = vec2(dot(d, side), dot(d, top)) * uOpen.y;
  float near = step(0., dot(d, moon)), l = length(face) + (1. - near) * 20., lit = pow(.5 + .5 * cos(uBolt.x), 1.3) * uBolt.z, out_ = max(l - 1., 0.);
  float disc = smoothstep(1.004, .988, l), edge = abs(l - 1.), turn = atan(face.y, face.x);
  vec3 w = vec3(dot(d, side) * 2.3 + uTime * .05, d.y * 9., 3.);
  vec3 drift = layered3(w * .7, 3) - .45;
  float thick = layered(w + drift * 1.5, 5), high = layered(w + drift * 1.5 + vec3(0., .2, 0.), 4), veil = smoothstep(.46, .70, thick) * smoothstep(-.02, .10, d.y);
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(-.04, .5, d.y)) * uBolt.w;
  float dust = layered(d * 3.4 + 5., 5), lane = exp(-pow(dot(d, normalize(vec3(.62, .55, -.4))) * 2.6, 2.));
  c += uDeepColor * pow(dust * 1.5, 4.) * lane * .30 * uOpen.x;
  float twinkle = .6 + .6 * sin(uTime * 4.5 + noise(d * 60.) * 44.);
  c += (stars(d) + stars(normalize(d.zxy + .21)) * (.45 + lane)) * twinkle * uOpen.x * 1.5 * (1. - disc) * (1. - veil * .7);
  c += uGlowColor * lit * (exp(-out_ * .85) * .15 + exp(-out_ * 3.6) * .30);
  if (disc > 0.) c = mix(c, moonFace(face, min(l, 1.), uBolt.x), disc);
  vec3 cloud = mix(uSkyHigh * .8, uSkyLow * 1.1, clamp((thick - high) * 5. + .35, 0., 1.)) * uBolt.w;
  cloud += mix(uGlowColor, uHotColor, .5) * lit * exp(-out_ * 1.5) * (.10 + 1.1 * clamp((thick - high) * 5. + .1, 0., 1.));
  c = mix(c, cloud, veil * .82);
  float shine = .55 + .45 * noise(vec3(cos(turn) * 2.6, sin(turn) * 2.6, uTime * .5)), run = pow(max(cos(turn + uTime * 1.6), 0.), 60.);
  c += mix(uGlowColor, uHotColor, .62) * uBolt.y * near * (exp(-edge * 95.) * 2.5 * shine + exp(-edge * 16.) * .12 + exp(-edge * 40.) * run * 2.2);
  return c;
}
`;

export const skyWith = (heaven) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uSkyHigh, uSkyLow, uGlowColor, uHotColor, uDeepColor, uHazeColor, uTilt;
uniform vec2 uHeartSpot, uOpen;
uniform vec4 uBolt;
uniform float uHigh;
${CAMERA}${NOISE}${heaven}
void main() {
  vec3 d = lookThrough(vSpot);
  float rise = max(d.y, .012), t = (uHigh - uEye.y) / rise;
  vec2 q = uEye.xz + d.xz * t - uHeartSpot;
  float far = length(q);
  vec3 c = heaven(d, q, far, atan(q.y, q.x));
  oColor = vec4(mix(uHazeColor, max(c, 0.), smoothstep(-.01, .22, d.y)), 1.);
}`;

export const skyOf = (kind) => skyWith({ dawn: DAWN, war: WAR, astral: ASTRAL, storm: STORM, hunt: HUNT, mountain: MOUNTAIN, heart: HEART, moonless: MOONLESS, cinder: CINDER, stillwater: STILLWATER }[kind]);
