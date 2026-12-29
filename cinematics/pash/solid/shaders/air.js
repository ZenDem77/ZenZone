import { airWith } from '../../../ultimates/solid/shaders/air.js';

export const BREATH_AIR = airWith(`
vec4 medium(vec3 p) {
  vec3 q = p - uHeart;
  float r = length(q.xz), h = abs(p.y), angle = atan(q.z, q.x);
  if (uShaft.w > 0.) {
    float wide = uShaft.z + h * .26, cone = smoothstep(wide * 1.15, wide * .35, r) * step(p.y, 0.);
    float ray = pow(noise(vec3(cos(angle) * 2.6, sin(angle) * 2.6, uTime * .22)), 2.) * 1.9 + .22;
    float murk = layered(p * .3 + vec3(0., uTime * .1, 0.), 3);
    return vec4((uGlowColor * .20 + uHotColor * .10) * cone * ray * uShaft.w * exp(-h * .13) + uDeepColor * murk * .035, .022 + murk * .02);
  }
  vec3 w = vec3(p.xz * .20 + vec2(uTime * .10, uTime * .06), h * .55 - uTime * .04);
  float cloud = layered(w + layered3(w * 1.3 + 4., 2) * .7, 4), low = exp(-h * 1.0);
  float bank = max(cloud * 1.7 - .56, 0.) * low * uShaft.x, open = uShaft.y;
  float swept = open > 0. ? smoothstep(open * .5, open * 1.02, r) : 1.;
  float front = open > 0. ? exp(-pow((r - open) / (.8 + open * .1), 2.)) * uBolt.z : 0.;
  float torn = pow(noise(vec3(cos(angle) * r * .6, sin(angle) * r * .6, h * .6 - uTime * 2.)), 2.) * 2.4 * front * exp(-h * .4);
  return vec4(uGlowColor * (bank * swept * .10 + torn * .34) + uHotColor * torn * torn * .2, bank * swept * .24 + torn * .3);
}
`);
