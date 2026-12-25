import { groundOf } from '../field.js';
import { CRUST, riven } from './rift.js';
import { moonlit } from './sheet.js';

export const RINGS = 10;

export const FLOOR_FRAGMENT = riven(moonlit(groundOf({
  given: `
uniform sampler2D uMirror;
uniform vec4 uFlood, uMirrorSet, uRings[${RINGS}];
uniform vec3 uRight, uForward, uTilt, uSkyLow, uSkyHigh;
uniform float uDetail;
vec3 worn(vec2 at) {
  vec4 slab = cells(vec3(at * .62 + (noise3(vec3(at * .7, 3.)).xy - .5) * .5, 2.5)), chip = cells(vec3(at * 2.3, 6.5));
  float gap = smoothstep(.085, .015, slab.x), crack = smoothstep(.05, .0, chip.x) * step(.55, slab.y);
  return vec3(gap, crack, slab.z);
}
vec2 ringed(vec2 at) {
  vec2 sum = vec2(0);
  for (int i = 0; i < ${RINGS}; i++) {
    if (uRings[i].w <= 0.) continue;
    vec2 to = at - uRings[i].xy;
    float far = length(to), gap = far - uRings[i].z;
    sum += to / max(far, .05) * uRings[i].w * cos(gap * 5.5) * exp(-gap * gap * 1.6);
  }
  return sum;
}
vec3 plainSky(vec3 r) {
  vec3 c = mix(uSkyLow, uSkyHigh, smoothstep(-.04, .5, r.y)) * .8;
  return c + uKeyColor * (pow(max(dot(r, normalize(uTilt)), 0.), 180.) * 1.6 + pow(max(dot(r, normalize(uTilt)), 0.), 14.) * .06);
}
vec3 mirrored(vec2 at, float rough, float turn) {
  vec3 sum = vec3(0);
  float total = 0.;
  for (int i = 0; i < 6; i++) {
    float step_ = (float(i) + fract(turn * .159)) / 6. - .5, weight = 1. - abs(step_);
    vec2 spot = at + vec2(sin(turn + float(i) * 2.4) * .12, step_) * rough;
    sum += min(textureLod(uMirror, clamp(spot, .002, .998), 0.).rgb, vec3(14.)) * weight;
    total += weight;
  }
  return sum / total;
}
`,
  added: `${CRUST}float shore = uFlood.y + (noise(vec3(vPoint.xz * .55, 5.)) - .5) * 2.2 - length(vPoint.xz), flood = uFlood.x * smoothstep(0., 1.1, shore) * (1. - .86 * broken);
  if (flood > .003) {
    float pool = smoothstep(.34, .56, layered(vec3(vPoint.xz * .19, 11.), 4)), calm = 1. / (1. + far * .06);
    vec2 tilt = ringed(vPoint.xz) * uFlood.w + (noise3(vec3(vPoint.xz * vec2(1.3, 1.9), uTime * .55)).xy - .5) * .055 * uFlood.z + grain.xy * .10 * (1. - pool) * near;
    vec3 wave = normalize(vec3(-tilt.x, 1., -tilt.y)), ahead = normalize(vec3(uForward.x, 0., uForward.z) + 1e-5);
    vec3 bottom = mix(c, dot(c, vec3(.3, .55, .15)) * vec3(.74, .72, 1.18), .8) * mix(.40, .20, pool);
    if (uDetail > 0. && far < 30.) {
      vec3 own = worn(vPoint.xz), side_ = worn(vPoint.xz + vec2(.05, 0.)), front_ = worn(vPoint.xz + vec2(0., .05));
      float shown = (1. - pool) * smoothstep(30., 12., far) * uDetail;
      bottom *= mix(1., (.7 + .75 * own.z) * (1. - .85 * own.x) * (1. - .55 * own.y), shown);
      wave = normalize(wave + vec3(own.x - side_.x, 0., own.x - front_.x) * .35 * shown + vec3(own.y - side_.y, 0., own.y - front_.y) * .12 * shown);
    }
    float grazing = 1. - clamp(dot(view, wave), 0., 1.), strength = min(1., mix(.09, 1., pow(grazing, 3.6)) * mix(.72, 1., pool)) * uMirrorSet.w;
    vec3 seen = uMirrorSet.z > 0. ? mirrored(gl_FragCoord.xy * uMirrorSet.xy + vec2(dot(wave, uRight), dot(wave, ahead)) * vec2(.32, .55) * calm, mix(.075, .012, pool), turn) : plainSky(reflect(-view, wave));
    vec3 wet = bottom * (1. - strength) + seen * strength + uKeyColor * sunny * pow(max(dot(wave, h), 0.), 260.) * .35;
    c = mix(c, wet, flood) + mix(uGlowColor, uHotColor, .4) * exp(-shore * shore * 1.6) * uFlood.x * .22 * step(uFlood.y, 60.);
  }
  `,
})));
