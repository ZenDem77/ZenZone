import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from '../../../ultimates/solid/shaders/light.js';

export const RINGS = 10;

const PLATES = `
uniform vec4 uBreak;
vec2 mixedAt(vec2 p) { return hash3(vec3(p, 21.)).xy; }
vec4 plates(vec2 at, out vec2 heart) {
  vec2 i = floor(at), f = at - i;
  float near = 9., next = 9.;
  vec2 id = vec2(0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 g = vec2(x, y), r = mixedAt(i + g), d = g + r - f;
    float l = dot(d, d);
    if (l < near) { next = near; near = l; id = r; heart = i + g + r; } else if (l < next) next = l;
  }
  return vec4(sqrt(next) - sqrt(near), id, 0.);
}
`;

export const WATER_FRAGMENT = `${HEAD}
in vec3 vPoint;
out vec4 oColor;
uniform vec3 uEye, uRight, uForward, uGlowColor, uHotColor, uDeepColor, uSkyLow, uSkyHigh, uRimColor;
uniform sampler2D uGround, uMirror, uPalm;
uniform vec4 uPalmPatch, uPatch, uMirrorSet, uRings[${RINGS}], uPool, uStir;
uniform float uUnder;
${NOISE}${FLAT_SHARE}${LIGHT}${PLATES}
vec3 ringed(vec2 at) {
  vec3 sum = vec3(0);
  for (int i = 0; i < ${RINGS}; i++) {
    if (uRings[i].w <= 0.) continue;
    vec2 to = at - uRings[i].xy;
    float far = length(to), gap = far - uRings[i].z, hold = exp(-gap * gap * 2.2) * uRings[i].w;
    sum += vec3(to / max(far, .05) * cos(gap * 5.) * hold, max(cos(gap * 5.), 0.) * hold);
  }
  return sum;
}
vec3 mirrored(vec2 at, float rough, float turn) {
  vec3 sum = vec3(0);
  float total = 0.;
  for (int i = 0; i < 5; i++) {
    float step_ = (float(i) + fract(turn * .159)) / 5. - .5, weight = 1. - abs(step_);
    sum += min(textureLod(uMirror, clamp(at + vec2(sin(turn + float(i) * 2.4) * .15, step_) * rough, .002, .998), 0.).rgb, vec3(12.)) * weight;
    total += weight;
  }
  return sum / total;
}
void main() {
  vec3 base = texture(uGround, (vPoint.xz - uPatch.xy) / uPatch.zw).rgb;
  if (uPlain > .999) { oColor = vec4(base, 1.); return; }
  vec4 stone = texture(uPalm, (vPoint.xz - uPalmPatch.xy) / uPalmPatch.zw);
  if (uUnder < .5 && stone.a < .5 && uPlain < .5) discard;
  vec3 to = uEye - vPoint, view = normalize(to);
  float far = length(to), turn = speckle(gl_FragCoord.xy) * 6.2832, near = smoothstep(70., 6., far), side = uUnder > .5 ? -1. : 1.;
  vec3 ring = ringed(vPoint.xz);
  vec2 ripple = (noise3(vec3(vPoint.xz * vec2(.8, 1.1), uTime * .4)).xy - .5) * uStir.x + (noise3(vec3(vPoint.xz * 3.1, uTime * .9)).xy - .5) * uStir.x * .5 * near;
  vec2 tilt = ring.xy * uStir.y + ripple;
  vec2 heart = vec2(0), out_ = vPoint.xz - uBreak.xy;
  float crack = 0., hole = 0., lip = 0., glint = 0., away = length(out_);
  if (away < uBreak.z * 1.3 + 2.) {
    float zoom = .62;
    vec4 plate = plates(vPoint.xz * zoom, heart);
    float mine = length(heart / zoom - uBreak.xy), reach = uBreak.z * (.72 + .5 * plate.y);
    float inside = smoothstep(reach, reach - .5, mine), worn = 1. - clamp(mine / max(uBreak.z * 1.2, .01), 0., 1.);
    float open = uBreak.w * (.78 + .44 * plate.z);
    hole = step(mine, open);
    float gap = plate.x / zoom;
    crack = inside * smoothstep(.07, .015, gap) * worn;
    lip = inside * exp(-gap * 5.) * worn;
    tilt += (plate.yz - .5) * inside * worn * .62;
    glint = inside * worn * plate.y;
  }
  vec3 wave = normalize(vec3(-tilt.x, 1., -tilt.y)) * vec3(1., side, 1.), ahead = normalize(vec3(uForward.x, 0., uForward.z) + 1e-5);
  float grazing = 1. - clamp(dot(view, wave), 0., 1.), pool = smoothstep(uPool.z + .3, uPool.z - .3, length(vPoint.xz - uPool.xy));
  vec3 c;
  if (uUnder > .5) {
    vec2 bend = vec2(dot(wave, uRight), dot(wave, ahead)) * vec2(.35, .5) / (1. + far * .04);
    vec3 above = mirrored(gl_FragCoord.xy * uMirrorSet.xy + bend, .022, turn) * uMirrorSet.z;
    float window = smoothstep(.86, .42, grazing);
    float net = pow(1. - abs(noise(vec3(vPoint.xz * 1.1 + tilt * 3., uTime * .5)) * 2. - 1.), 5.);
    c = mix(uDeepColor * .32, above * .8 + uGlowColor * .05, window) + uGlowColor * net * (.10 + .5 * exp(-away * .28)) * (.3 + window);
    c += (uHotColor * 2.2 + uGlowColor) * crack * 1.2 + uGlowColor * lip * .8;
    c = mix(c, uHotColor * (1.5 + 1.2 * smoothstep(uBreak.w, 0., away)), hole);
  } else {
    if (hole > .5 && uPlain < .5) discard;
    vec3 down = refract(-view, wave, .75);
    vec2 deep_ = vPoint.xz + down.xz / max(-down.y, .3) * .5 * pool;
    vec4 under = texture(uPalm, (deep_ - uPalmPatch.xy) / uPalmPatch.zw);
    float grain = layered(vec3(vPoint.xz * 1.4, 3.), 4);
    vec3 rock = under.rgb / max(under.a, .5) * (.62 + .76 * grain);
    rock = mix(vec3(dot(rock, vec3(.3, .55, .15))) * vec3(1.02, .98, 1.08), rock, .38);
    float net = pow(1. - abs(noise(vec3(vPoint.xz * .9 + tilt * 3., uTime * .4)) * 2. - 1.), 6.);
    vec3 body = mix(rock * .95, rock * vec3(.46, .45, .56) + uDeepColor * .3 + uGlowColor * net * .05 * near, pool);
    float sunny = keyShade(vPoint, vec3(0., 1., 0.), turn), rest = restShade(vPoint);
    body *= (.5 + .5 * sunny) * mix(.45, 1., rest);
    float strength = mix(.24, .95, pow(grazing, 2.6)) * uMirrorSet.w * mix(.12, 1., pool);
    vec2 bend = vec2(dot(wave, uRight), dot(wave, ahead)) * vec2(.30, .52) / (1. + far * .05);
    vec3 r = reflect(-view, wave), plain = mix(uSkyLow, uSkyHigh, smoothstep(0., .5, r.y));
    vec3 seen = uMirrorSet.z > 0. ? mirrored(gl_FragCoord.xy * uMirrorSet.xy + bend, mix(.05, .008, pool), turn) : plain;
    c = body * (1. - strength) + seen * strength;
    c += uKeyColor * sunny * pow(max(dot(wave, normalize(uKey + view)), 0.), 240.) * .9;
    c += uGlowColor * ring.z * .22 * near + uHotColor * pow(max(ring.z, 0.), 3.) * .20;
    c += uHotColor * exp(-pow((length(vPoint.xz - uPool.xy) - uPool.z) * 3.2, 2.)) * .55;
    c += glint * uGlowColor * .16;
    c = mix(c, uDeepColor * .04, crack);
    c += (uHotColor * crack * .5 + uGlowColor * lip * .55) * uStir.z;
    vec3 depth_ = vPoint - view * 3.2 / max(view.y, .15);
    float rays = pow(noise(vec3(atan(depth_.z - uBreak.y, depth_.x - uBreak.x) * 3., 2., uTime * .5)), 2.);
    c = mix(c, uDeepColor * .10 + uGlowColor * (.10 + rays * .5) * uStir.z * smoothstep(uBreak.w * .1, uBreak.w, away) + uHotColor * uStir.z * .04, hole);
  }
  oColor = vec4(mix(hazed(c, vPoint, uEye), base, uPlain), 1.);
}`;
