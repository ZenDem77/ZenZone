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

export const skyOf = (kind) => `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uSkyHigh, uSkyLow, uGlowColor, uHotColor, uDeepColor, uHazeColor, uTilt;
uniform vec2 uHeartSpot, uOpen;
uniform vec4 uBolt;
uniform float uHigh;
${CAMERA}${NOISE}${{ dawn: DAWN, war: WAR, astral: ASTRAL, storm: STORM }[kind]}
void main() {
  vec3 d = lookThrough(vSpot);
  float rise = max(d.y, .012), t = (uHigh - uEye.y) / rise;
  vec2 q = uEye.xz + d.xz * t - uHeartSpot;
  float far = length(q);
  vec3 c = heaven(d, q, far, atan(q.y, q.x));
  oColor = vec4(mix(uHazeColor, max(c, 0.), smoothstep(-.01, .22, d.y)), 1.);
}`;
