import { CAMERA, HEAD, NOISE } from '../../worldEnd/solid/shaders/common.js';

export const WORLD = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform float uSpread, uLid, uSteps;
uniform vec3 uSun;
${CAMERA}${NOISE}
const float IRIS = .42, PUPIL = .075;
float ridged(vec3 p, int octaves) {
  float sum = 0., share = .5, held = 1.;
  for (int i = 0; i < octaves; i++) { float n = 1. - abs(2. * noise(p) - 1.); n *= n; sum += n * share * held; held = clamp(n * 1.6, 0., 1.); p = TURN * p * 2.07 + 3.7; share *= .5; }
  return sum;
}
float landAt(vec3 p) {
  float shore = layered(p * 2.3 + layered3(p * 3.1 + 5., 3) * .8, 6);
  return smoothstep(.40, .60, shore);
}
float highAt(vec3 p) { float land = landAt(p); return land * (.25 + .9 * ridged(p * 7.5, 6)); }
float cloudsAt(vec3 p) {
  float turn = 1.3 * exp(-dot(p.xy, p.xy) * 1.4);
  vec3 q = vec3(cos(turn) * p.x - sin(turn) * p.y, sin(turn) * p.x + cos(turn) * p.y, p.z);
  float c = layered(q * vec3(3.2, 4.4, 3.2) + layered3(q * 4. + 2., 4) * 1.35, 7);
  return smoothstep(.47, .70, c) * smoothstep(IRIS * .82, IRIS * 1.35, length(p.xy) + .10 * (noise(p * 8.) - .5));
}
vec3 worldAt(vec3 p, vec3 rd) {
  vec2 q = p.xy;
  float r = length(q) / IRIS;
  vec2 way = q / max(length(q), 1e-4), e = vec2(.0035, 0.);
  float h = highAt(p);
  vec3 slope = vec3(highAt(normalize(p + e.xyy)) - h, highAt(normalize(p + e.yxy)) - h, highAt(normalize(p + e.yyx)) - h) / e.x;
  vec3 n = normalize(p - (slope - p * dot(slope, p)) * .070);
  float land = landAt(p), sun = max(dot(n, uSun), 0.), day = smoothstep(-.1, .5, dot(p, uSun));
  vec3 ground = mix(vec3(.050, .058, .050), vec3(.17, .15, .13), smoothstep(.3, .8, h));
  ground = mix(ground, vec3(.42, .43, .46), smoothstep(.72, .95, h));
  vec3 sea = mix(vec3(.014, .022, .034), vec3(.035, .055, .070), smoothstep(.25, .5, layered(p * 5., 4)));
  vec3 c = mix(sea, ground, land) * (vec3(2.0, 2.1, 2.3) * sun + vec3(.05, .06, .09));
  c += (1. - land) * vec3(.8, .9, 1.) * pow(max(dot(reflect(rd, p), uSun), 0.), 60.) * .5;
  float bend = (noise(vec3(way * 3., 1.)) - .5) * .5, fine = noise(p * 26.);
  float a = 1. - abs(2. * noise(vec3(way * 15. + bend, r * 2.4 + 3.)) - 1.), b = 1. - abs(2. * noise(vec3(way * 34. + bend, r * 3.5 + 7.)) - 1.), w = 1. - abs(2. * noise(vec3(way * 7., r * 1.7)) - 1.);
  float fiber = pow(a, 5.) * .9 + pow(b, 4.) * .5 + pow(w, 7.) * .9;
  float edge = r + .09 * (noise(vec3(way * 9., 2.)) - .5) + .07 * (fine - .5);
  float inside = smoothstep(uSpread * 1.05, uSpread * .72, edge), hole = smoothstep(PUPIL / IRIS * .85, PUPIL / IRIS * 1.35, r + .05 * (fine - .5));
  float valley = pow(1. - smoothstep(.12, .62, h), 1.5), rise = smoothstep(.3, .8, h);
  float river = smoothstep(.20, 1.05, fiber) * (.42 + .50 * valley);
  vec3 burn = vec3(1.55, .012, .007) * river * (.45 + .75 * a) + vec3(2.6, .22, .04) * pow(river, 2.6) * smoothstep(1., .12, r) + vec3(1.3, .014, .008) * exp(-abs(r - .30) * 8.) * fiber * (.3 + valley);
  burn += vec3(.42, .004, .004) * rise * max(dot(n, normalize(vec3(-way, .5))), 0.) * smoothstep(1., .2, r);
  c = mix(c, c * vec3(.42, .16, .16), inside);
  c += burn * inside * hole;
  c *= mix(.035, 1., max(hole, 1. - inside));
  float limb = smoothstep(.17, .0, abs(edge - uSpread * .97));
  c *= 1. - .80 * limb;
  float far = 1. - abs(2. * noise(vec3(p.xy * vec2(3.4, 9.) + layered3(p * 5., 3).xy * 1.1, 4.)) - 1.);
  float vein = smoothstep(.93, .998, far) * smoothstep(1.0, 1.35, r) * smoothstep(2.3, 1.1, r);
  c += vec3(1.1, .012, .008) * vein * uSpread;
  float cloud = cloudsAt(p), over = cloudsAt(normalize(p + uSun * .035));
  vec3 fluff = vec3(.80, .82, .86) * (max(dot(p, uSun), 0.) * 1.75 * exp(-over * 1.5) + .07) + vec3(.9, .02, .012) * exp(-max(r - 1., 0.) * 4.2) * .38 * uSpread;
  c = mix(c, fluff, cloud * .93);
  c *= mix(.35, 1., day);
  float d = length(q - vec2(0., .0));
  c += vec3(7., 1.5, .9) * exp(-d * 340.) * uSpread;
  return c;
}
float lidEdge(float x, float side) {
  float u = clamp((x + .96) / 1.92, 0., 1.), bent = pow(u, .88), arch = pow(max(4. * bent * (1. - bent), 0.), .74), base = mix(-.13, .09, u);
  return side > 0. ? base + mix(1.6, .50, uLid) * arch : base - mix(1.6, .41, uLid) * arch;
}
float gapAt(vec3 p) { return max(p.y - lidEdge(p.x, 1.), lidEdge(p.x, -1.) - p.y); }
float stormAt(vec3 p, int octaves) {
  float gap = gapAt(p);
  if (gap < -.16) return 0.;
  float roof = 1.26 + .16 * smoothstep(0., .5, gap), slab = smoothstep(1.02, 1.09, length(p)) * smoothstep(roof + .06, roof - .10, p.z + .16 * gap);
  float puff = layered(p * 5.2 + vec3(0., 0., 3.), octaves), roll = 1. - abs(2. * noise(p * 2.6 + 9.) - 1.);
  return clamp((gap + (puff - .46) * .60 + (roll - .5) * .13) * 13., 0., 1.) * slab;
}
void main() {
  vec3 ro = uEye, rd = lookThrough(vSpot);
  float b = dot(ro, rd), h = b * b - dot(ro, ro) + 1., t = h > 0. ? -b - sqrt(h) : 1e5;
  vec3 stars = vec3(smoothstep(.985, 1., noise(rd * 210.))) * .5, c = stars;
  float near = sqrt(max(dot(ro, ro) - b * b, 0.));
  vec3 rim = normalize(ro + rd * -b);
  if (t < 1e4) {
    vec3 p = ro + rd * t;
    c = worldAt(p, rd);
    float air = pow(1. - max(dot(p, -rd), 0.), 3.);
    c = mix(c, vec3(.26, .32, .44) * (.12 + 1.1 * max(dot(p, uSun), 0.)), air * .75);
  } else c += vec3(.20, .30, .50) * exp(-(near - 1.) * 26.) * (.15 + max(dot(rim, uSun), 0.) * 1.3);
  float clear = 1., grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  vec3 storm = vec3(0);
  float from = (ro.z - 1.46) / -rd.z, to = min(t, (ro.z - .1) / -rd.z), stride = (to - from) / uSteps;
  for (int i = 0; i < int(uSteps); i++) {
    float at = from + (float(i) + grain) * stride;
    vec3 p = ro + rd * at;
    float thick = stormAt(p, 6);
    if (thick < .01) continue;
    float shade = 0.;
    for (int k = 1; k <= 4; k++) shade += stormAt(p + uSun * float(k) * .042, 5);
    float gap = max(gapAt(p), 0.);
    vec3 light = vec3(.50, .60, .82) * exp(-shade * 1.9) * (.10 + 1.0 * smoothstep(.04, .55, gap)) + vec3(.006, .006, .010);
    vec3 way = -p + vec3(0., 0., 1.);
    float spill = stormAt(p + normalize(way) * .06, 3);
    light += vec3(1.7, .016, .010) * exp(-gap * 13.) * exp(-spill * 2.8) * uSpread * .55 / (1. + dot(way, way) * 1.6);
    float block = 1. - exp(-thick * stride * 44.);
    storm += light * vec3(.34, .34, .38) * block * clear;
    clear *= 1. - block;
    if (clear < .01) break;
  }
  c = c * clear + storm;
  gl_FragDepth = .5;
  oColor = vec4(max(c, 0.), 1.);
}`;
