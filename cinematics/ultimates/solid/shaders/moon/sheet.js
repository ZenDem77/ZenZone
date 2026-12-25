import { LIGHT } from '../light.js';

export const SHEET = `
uniform vec4 uSheet;
uniform vec3 uSheetWay;
float sheet(vec3 p) {
  if (uSheet.w <= 0.) return 1.;
  float aside = dot(p, uSheetWay) - uSheet.x, ragged = (noise(vec3(aside * .35, dot(p.xz, uSheetWay.zx) * .11, 4.)) - .5) * uSheet.y * .5;
  return mix(1., mix(uSheet.z, 1., smoothstep(uSheet.y * 1.12 + .25, uSheet.y * .86, abs(aside + ragged))), uSheet.w);
}
`;

const MOONLIGHT = `${LIGHT.replace('float keyShade(', 'float openShade(')}${SHEET}
float keyShade(vec3 p, vec3 n, float turn) { return openShade(p, n, turn) * sheet(p); }
`;

export const moonlit = (source) => source.replace(LIGHT, () => MOONLIGHT);

const DUSK = `
uniform vec4 uFlood;
vec3 dusk(vec3 c) { return mix(c, dot(c, vec3(.3, .55, .15)) * vec3(.70, .68, 1.14), .84 * uFlood.x); }
void main() {`;

export const dusky = (source) => moonlit(source).replace('void main() {', () => DUSK).replace('hazed(c, vPoint, uEye)', 'hazed(dusk(c), vPoint, uEye)');
