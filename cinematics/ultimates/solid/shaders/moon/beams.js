import { SHADE } from '../../../../morning/solid/shaders/light.js';
import { airWith, MIST } from '../air.js';

export const BEAMS = airWith(`${SHADE}${MIST}
uniform vec4 uSheet, uBeam;
uniform vec3 uSheetWay, uKeyColor;
vec4 medium(vec3 p) {
  vec4 found = mist(p);
  if (uBeam.x <= 0.) return found;
  float aside = dot(p, uSheetWay) - uSheet.x, band = mix(1., smoothstep(uSheet.y * 1.1 + .3, uSheet.y * .82, abs(aside)), uSheet.w);
  if (band <= 0.) return found;
  vec3 at = (uShadeNear * vec4(p, 1.)).xyz * .5 + .5;
  float lit = max(abs(at.x - .5), abs(at.y - .5)) < .49 ? texture(uShade, vec4(at.xy, 0., at.z)) : 1.;
  float up = dot(p, normalize(cross(uSheetWay, uKey))), strand = noise(vec3(aside * uBeam.y, up * uBeam.y * .8, uTime * .1)) * .7 + noise(vec3(aside * uBeam.y * 2.7, up * uBeam.y * 2.2, 3.)) * .3;
  float ahead = max(dot(normalize(p - uEye), uKey), 0.), glow = .30 + 1.5 * pow(ahead, 5.);
  float thick = exp(-max(p.y, 0.) * uBeam.z) * band * lit;
  found.rgb += uKeyColor * uGlowColor * thick * glow * uBeam.x * (.05 + 9. * pow(strand, 5.));
  found.a += thick * uBeam.x * .03;
  return found;
}
`);
