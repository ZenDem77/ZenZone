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

export const skyOf = (kind) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uSkyHigh, uSkyLow, uGlowColor, uHotColor, uDeepColor, uHazeColor, uTilt;
uniform vec2 uHeartSpot, uOpen;
uniform vec4 uBolt;
uniform float uHigh;
${CAMERA}${NOISE}${{ dawn: DAWN, war: WAR, astral: ASTRAL, storm: STORM, hunt: HUNT, mountain: MOUNTAIN, heart: HEART }[kind]}
void main() {
  vec3 d = lookThrough(vSpot);
  float rise = max(d.y, .012), t = (uHigh - uEye.y) / rise;
  vec2 q = uEye.xz + d.xz * t - uHeartSpot;
  float far = length(q);
  vec3 c = heaven(d, q, far, atan(q.y, q.x));
  oColor = vec4(mix(uHazeColor, max(c, 0.), smoothstep(-.01, .22, d.y)), 1.);
}`;
