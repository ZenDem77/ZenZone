import { airWith } from '../../../ultimates/solid/shaders/air.js';

export const SAND_AIR = airWith(`
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float r = length(q.xz), h = max(p.y, 0.), spin = uShaft.y;
  float turn = atan(q.z, q.x) - uTime * spin * 3.4 / (.7 + r * .07) + h * .05;
  vec3 w = mix(vec3(p.xz * .15 - vec2(uTime * .5, uTime * .12), h * .5), vec3(cos(turn) * r * .15, sin(turn) * r * .15, h * .32 - uTime * .7), min(spin, 1.));
  float cloud = layered(w + layered3(w * 1.2 + 4., 2) * .6, 4), low = exp(-h * mix(1., .34, min(spin, 1.)));
  float strand = pow(noise(vec3(r * .9, h * 1.1, turn * 1.6)), 3.) * 2.2 * min(spin, 1.);
  float bank = max(cloud * 1.75 - .58, 0.) * low * uShaft.x * (1. + strand) * smoothstep(0., 2.5, r);
  float open = uShaft.z, front = open > 0. ? exp(-pow((r - open) / (1.1 + open * .09), 2.)) * uShaft.w * exp(-h * .3) * (.35 + cloud * 1.5) : 0.;
  vec3 star = uBolt.xyz - p;
  float glow = uBolt.w / (dot(star, star) + 30.);
  float thick = bank * .09 + front * .3;
  return vec4(uDeepColor * thick * .9 + uGlowColor * (glow * (.02 + thick * .7)) + uDeepColor * front * .3, thick);
}
`);
