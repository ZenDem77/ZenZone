import { heroOf } from '../actors.js';
import { moonlit } from './sheet.js';

export const STEEL_HERO = moonlit(heroOf({
  given: `
uniform mat4 uModel;
uniform float uSteel;
uniform vec4 uBlade, uGlint;
uniform vec3 uGlowColor, uHotColor, uDeepColor;
vec3 steel(vec3 n, vec3 v, float sunny) {
  float share = vLocal.y / uBlade.x, across = (vLocal.x + uBlade.y * share * share) / uBlade.z;
  vec3 along = normalize(mat3(uModel) * vec3(0., 1., 0.)), side = normalize(mat3(uModel) * vec3(1., 0., 0.));
  float polish = layered(vec3(vLocal.x * 60., vLocal.y * 1.4, 2.), 2) - .37;
  vec3 m = normalize(n + side * polish * .18), r = reflect(-v, m);
  float ridge = smoothstep(.02, .07, across), band = exp(-pow((dot(r, along) * 1.5 + r.y * .8 - .25) * 1.9, 2.));
  vec3 c = mix(uDeepColor * .16, mix(uDeepColor, uGlowColor, .42) * .62, band) * mix(.42, 1., ridge);
  float up = dot(normalize(uKey + v), along), line = pow(max(1. - up * up, 0.), 90.) * smoothstep(.2, .9, dot(m, normalize(uKey + v)));
  c += uKeyColor * sunny * line * .8;
  for (int i = 0; i < 2; i++) if (uLamp[i].w > 0.) {
    vec3 to = uLamp[i].xyz - vPoint, h = normalize(normalize(to) + v);
    float gap = dot(h, along);
    c += uLampColor[i] * uLamp[i].w * pow(max(1. - gap * gap, 0.), 60.) * max(dot(m, h), 0.) * .30 / (dot(to, to) + 1.5);
  }
  float wave = .23 + .055 * sin(vLocal.y * 13.) + .030 * sin(vLocal.y * 29. + 1.3) + .010 * sin(vLocal.y * 71.);
  float milk = smoothstep(wave - .03, wave + .20, across), crest = exp(-pow((across - wave) * 15., 2.));
  c = c * mix(1., 1.35, milk) + mix(uGlowColor, uHotColor, .72) * (ridge * max(polish, 0.) * .10 + milk * .11 + crest * .17);
  if (uGlint.w > 0.) {
    vec2 at = vec2(vLocal.x + uBlade.y * share * share, vLocal.y - uGlint.x) / uGlint.y;
    float l = length(at), day = smoothstep(-.12, .12, at.y * sin(uGlint.z) + sqrt(max(1. - min(l * l, 1.), 0.)) * cos(uGlint.z));
    c += mix(uGlowColor, uHotColor, .85) * uGlint.w * (smoothstep(1.02, .94, l) * day * 2.6 + exp(-abs(l - 1.) * 14.) * .22);
  }
  return c + uHotColor * smoothstep(.49, .575, across) * .7;
}
`,
  added: `if (uSteel > .5) c = steel(n, v, sunny) + uShine * uCharge;
  `,
}));
