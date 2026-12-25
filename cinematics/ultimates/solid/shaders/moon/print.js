import { HEAD } from '../../../../worldEnd/solid/shaders/common.js';

const ENDS = [
  ['stone * mix(1., .72, vTop), uFlood.x)', 'stone * mix(1., .72, vTop), max(uFlood.x, .72))'],
  ['oColor = vec4(mix(hazed(hollow(vPoint, normalize(vPoint - uEye)), vPoint, uEye), mix(base, uSoil * .2, smoothstep(.0, .5, ruin.x) * .7), uPlain), 1.);', 'oColor = vec4(hazed(hollow(vPoint, normalize(vPoint - uEye)), vPoint, uEye), 1.);'],
  ['c = mix(hazed(c, vPoint, uEye), mix(base, uSoil * .7, burnt * .5), uPlain);\n  oColor = vec4(c, 1.);', 'c = mix(hazed(c, vPoint, uEye), base, uPlain * (1. - broken));\n  oColor = vec4(c, mix(1., broken, uPrint));'],
  ['oColor = vec4(mix(hazed(c, vPoint, uEye), mix(uSoil * .7, base, max(vTop, .3)), uPlain), 1.);', 'oColor = vec4(hazed(c, vPoint, uEye), 1.);'],
];

export const lasting = (source) => ENDS.reduce((text, [from, to]) => text.replace(from, () => to), source).replace('void main() {', () => 'uniform float uPrint;\nvoid main() {');

export const PRINTED = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
void main() {
  vec4 found = textureLod(uTexture, vSpot, 0.);
  vec3 c = clamp(found.rgb, 0., 1.);
  c = mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  oColor = vec4(c, 1.) * found.a;
}`;
