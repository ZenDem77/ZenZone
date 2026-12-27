import { CAMERA, HEAD, NOISE } from '../../worldEnd/solid/shaders/common.js';

export const FIGURE = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform vec3 uGlowAt;
uniform float uWind;
${CAMERA}${NOISE}
const vec3 EYE_SPOT = vec3(.098, 1.762, .070);
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float bone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float slab(vec3 p, vec3 a, vec3 b, float wide, float thin) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  vec3 q = pa - ba * h;
  return (length(vec3(q.xy, q.z * thin)) - wide) * .8;
}
float hoodAt(vec3 p) {
  vec3 q = p - vec3(.17, 1.70, 0.);
  vec2 f = vec2(dot(q.xy, vec2(-.55, .835)), dot(q.xy, vec2(.835, .55)));
  float d = length(vec3(f.x * .86, f.y * .95, q.z * 1.04)) - .150;
  d = smin(d, bone(p, vec3(.25, 1.74, 0.), vec3(.42, 1.67, .01), .100, .050), .09);
  d = smin(d, bone(p, vec3(.42, 1.67, .01), vec3(.62, 1.69, .03), .046, .004), .05);
  d = smin(d, bone(p, vec3(.13, 1.62, 0.), vec3(.01, 1.47, 0.), .105, .165), .08);
  d += .006 * sin(f.y * 46. + p.z * 18.) * smoothstep(.10, -.10, f.x);
  float mouth = length(vec3((f.x - .150) * .70, f.y * .98, (q.z - .055) * .92)) - .122;
  return smax(d, -mouth, .012);
}
float headAt(vec3 p) { return length((p - vec3(.155, 1.725, 0.)) * vec3(1., 1., 1.1)) - .088; }
float robeAt(vec3 p) {
  float down = clamp((1.12 - p.y) / 1.05, 0., 1.), wild = down * down;
  vec3 q = p - vec3(-.045 + .46 * wild + .03 * sin(p.y * 8.) * down, 0., 0.);
  float turn = atan(q.z, q.x), wide = .135 + .27 * pow(down, 1.35), deep = .155 + .19 * down;
  float folds = .036 * down * sin(turn * 9. + p.y * 3. + 2. * noise(p * 3.)) + .018 * down * sin(turn * 21. - p.y * 5.);
  float d = (length(q.xz / vec2(wide, deep)) - 1.) * min(wide, deep) - folds;
  float torn = .07 + .30 * pow(noise(vec3(turn * 3.2, 2., 6.)), 1.6) + .05 * noise(vec3(turn * 15., 1., 3.));
  d = smax(d, torn - p.y, .02);
  d = smax(d, p.y - 1.16, .06);
  float split = max(-(q.x + .05 - .10 * down), abs(p.z - .05) - .30 * down);
  return smax(d, -split, .03) * .55;
}
float tailsAt(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 3; i++) {
    float k = float(i), long_ = 1.12 - .16 * k, z = (k - 1.) * .11;
    vec3 q = p - vec3(.02 + .07 * k, .74 - .13 * k, z);
    float along = clamp(q.x / long_, 0., 1.);
    q.y += along * (.02 + .11 * k) + .085 * sin(along * 7.5 - k * 1.9) * along;
    q.z += .10 * sin(along * 5. + k * 2.3) * along;
    float wide = mix(.105, .002, pow(along, 1.25)) * smoothstep(-.12, .22, along) * (1. - .45 * along * noise(vec3(p.x * 15., k * 3., 1.)));
    vec3 b = abs(q - vec3(long_ * .5, 0., 0.)) - vec3(long_ * .5, wide, .005);
    d = min(d, (length(max(b, 0.)) + min(max(b.x, max(b.y, b.z)), 0.)) * .55);
  }
  return d;
}
float sleeve(vec3 p, vec3 a, vec3 b, vec3 c) {
  vec3 cuff = mix(b, c, .72);
  float d = smin(bone(p, a, b, .080, .060), bone(p, b, cuff, .058, .066), .035);
  d = smin(d, bone(p, mix(b, c, .40) - vec3(0., .02, 0.), cuff - vec3(-.05, .16, 0.), .040, .006), .05);
  d += .010 * (layered(p * 13., 3) - .45);
  return min(d, min(bone(p, cuff, c, .027, .025), length((p - c) * vec3(1., .82, 1.)) - .036));
}
float manAt(vec3 p) {
  float d = bone(p, vec3(-.06, .95, 0.), vec3(-.185, 1.16, 0.), .120, .105);
  d = smin(d, bone(p, vec3(-.185, 1.16, 0.), vec3(-.145, 1.35, 0.), .105, .145), .09);
  d = smin(d, bone(p, vec3(-.145, 1.35, 0.), vec3(-.02, 1.47, 0.), .140, .100), .08);
  d = smin(d, bone(p, vec3(-.02, 1.47, -.16), vec3(-.02, 1.47, .16), .080, .080), .08);
  d = smin(d, bone(p, vec3(.0, 1.49, 0.), vec3(.13, 1.64, 0.), .060, .054), .05);
  d = smin(d, bone(p, vec3(-.07, .93, .09), vec3(-.27, .52, .12), .098, .070), .06);
  d = smin(d, bone(p, vec3(-.27, .52, .12), vec3(-.05, .13, .13), .068, .046), .03);
  d = smin(d, bone(p, vec3(-.05, .11, .13), vec3(-.21, .030, .14), .046, .028), .03);
  d = smin(d, bone(p, vec3(-.05, .93, -.09), vec3(-.10, .50, -.12), .098, .070), .06);
  d = smin(d, bone(p, vec3(-.10, .50, -.12), vec3(.22, .15, -.13), .068, .046), .03);
  d = smin(d, bone(p, vec3(.22, .13, -.13), vec3(.07, .030, -.13), .046, .028), .03);
  d = smin(d, sleeve(p, vec3(-.03, 1.45, .19), vec3(-.33, 1.13, .27), vec3(-.690, 1.20, .02)), .04);
  d = smin(d, sleeve(p, vec3(-.03, 1.45, -.19), vec3(-.30, 1.03, -.25), vec3(-.645, .93, -.01)), .04);
  return d + .005 * (noise(p * 24.) - .5);
}
float poleAt(vec3 p) { return bone(p, vec3(-.505, .10, 0.), vec3(-.772, 1.68, 0.), .016, .019); }
float bladeAt(vec3 p) {
  float outer = length(p.xy - vec2(-0.8743, -0.2640)) - 1.8975, inner = length(p.xy - vec2(-1.1828, -1.2498)) - 2.7525;
  float d = max(max(outer, -inner), max(-.78 - p.x, p.x - .76)), thin = .014 * clamp(inner / .10, .08, 1.);
  return max(d, abs(p.z) - thin) * .8;
}
float edgeAt(float x) { return -1.2498 + sqrt(2.7525 * 2.7525 - (x - (-1.1828)) * (x - (-1.1828))); }
float dripsAt(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 7; i++) {
    float k = float(i), x = .13 + k * .092, long_ = .03 + .15 * fract(k * .618 + .2), y = edgeAt(x) + .006, fall = y - long_ - .03 - .16 * fract(k * .37 + .1);
    d = min(d, bone(p, vec3(x, y, 0.), vec3(x + .012, y - long_, 0.), .008, .0035));
    d = min(d, bone(p, vec3(x + .013, y - long_, 0.), vec3(x + .014, y - long_ - .014, 0.), .004, .008));
    d = min(d, bone(p, vec3(x + .02, fall, 0.), vec3(x + .022, fall - .016, 0.), .003, .007));
  }
  return d;
}
float bonesAt(vec3 p) {
  vec2 q = p.xy - vec2(-0.8743, -0.2640);
  float turn = atan(q.x, q.y), cell = clamp(floor(turn / .060 + .5), 2., 14.), small = 1. - .045 * (cell - 2.);
  vec3 s = vec3((turn - cell * .060) * 1.8975, length(q) - 1.8975, p.z) / small;
  float d = length(max(abs(s) - vec3(.030, .016, .014), 0.)) - .012;
  d = min(d, bone(s, vec3(.0, .015, 0.), vec3(-.045, .125, 0.), .024, .002)) * small;
  vec3 a = p - vec3(-.698, 1.24, 0.);
  float up = dot(a, vec3(-.1666, .9860, 0.)), ring = clamp(floor(up / .062 + .5), 0., 4.);
  vec3 b = vec3(dot(a, vec3(.9860, .1666, 0.)), up - ring * .062, p.z);
  d = min(d, length(max(abs(vec3(length(b.xz), b.y, 0.)) - vec3(.026, .015, 0.), 0.)) - .010);
  return min(d, bone(b, vec3(-.02, 0., 0.), vec3(-.080, .022, 0.), .014, .002)) * .7;
}
float jointAt(vec3 p) {
  float d = bone(p, vec3(-.790, 1.600, 0.), vec3(-.690, 1.560, 0.), .062, .046);
  d = smin(d, bone(p, vec3(-.790, 1.620, 0.), vec3(-.900, 1.800, 0.), .044, .003), .03);
  vec3 q = vec3(p.xy, p.z * 2.2);
  return min(d, smin(bone(q, vec3(-.80, 1.59, 0.), vec3(-1.00, 1.55, 0.), .060, .040), bone(q, vec3(-1.00, 1.55, 0.), vec3(-1.16, 1.36, 0.), .040, .002), .04) * .5);
}
float steelAt(vec3 p) { return min(min(poleAt(p), bladeAt(p)), min(bonesAt(p), jointAt(p))); }
float shape(vec3 p) {
  float d = min(manAt(p), min(hoodAt(p), headAt(p)));
  d = smin(d, robeAt(p), .04);
  return min(min(d, dripsAt(p)), min(tailsAt(p), steelAt(p)));
}
vec3 facing(vec3 p) {
  vec2 e = vec2(.0016, -.0016);
  return normalize(e.xyy * shape(p + e.xyy) + e.yyx * shape(p + e.yyx) + e.yxy * shape(p + e.yxy) + e.xxx * shape(p + e.xxx));
}
float reachAt(vec3 ro, vec3 rd, float far) {
  float t = 0.;
  vec3 low = (vec3(-1.20, -.02, -.55) - ro) / rd, high = (vec3(1.40, 2.05, .55) - ro) / rd, a = min(low, high), b = max(low, high);
  t = max(max(a.x, max(a.y, a.z)), 0.);
  float end = min(min(b.x, min(b.y, b.z)), far);
  for (int i = 0; i < 170 && t < end; i++) {
    float d = shape(ro + rd * t);
    if (d < .0007 * t * .5) return t;
    t += d * .82;
  }
  return 1e5;
}
vec3 behind(vec3 rd) {
  vec3 to = normalize(uGlowAt - uEye);
  float near = max(dot(rd, to), 0.), angle = acos(min(near, 1.));
  vec2 way = vec2(dot(rd - to * near, uRight), dot(rd - to * near, uUp));
  float turn = atan(way.y, way.x);
  float smoke = layered(vec3(rd.xy * 9., 2.) + layered3(vec3(rd.xy * 5., 7.), 3) * 2., 5);
  float shaft = pow(noise(vec3(cos(turn) * 7., sin(turn) * 7., 1.)), 2.) + .6 * pow(noise(vec3(cos(turn) * 19., sin(turn) * 19., 4.)), 2.);
  vec3 c = vec3(1.75, .040, .020) * exp(-angle * 11.) * (.25 + shaft * 1.7) + vec3(.26, .0035, .0035) * exp(-angle * 7.5) * (.15 + smoke * 1.5);
  c += vec3(2.6, .30, .16) * exp(-angle * 22.) * 1.1;
  return c * (.18 + 1.5 * smoke) + vec3(.004, .0014, .0025);
}
void main() {
  vec3 ro = uEye, rd = lookThrough(vSpot);
  float t = reachAt(ro, rd, 14.), ground = rd.y < 0. ? -ro.y / rd.y : 1e5;
  vec3 c;
  float body = 0.;
  if (t < ground && t < 1e4) {
    body = 1.;
    vec3 p = ro + rd * t, n = facing(p), to = normalize(uGlowAt - p);
    float graze = pow(1. - max(dot(n, -rd), 0.), 3.2), lit = max(dot(n, to), 0.);
    bool steel = steelAt(p) < .004;
    c = vec3(.004, .0025, .0035) + vec3(1.7, .035, .020) * graze * smoothstep(-.35, .55, dot(n, to)) * .85;
    c += vec3(1.4, .03, .02) * lit * .20;
    float cold = max(dot(n, normalize(vec3(-.7, .55, .55))), 0.);
    c += vec3(.030, .036, .052) * cold * (steel ? .45 : .20);
    if (bladeAt(p) < .004) c += vec3(1.1, .020, .018) * exp(-max(p.y - edgeAt(p.x), 0.) * 26.) * .55 + vec3(.80, .66, .62) * exp(-max(p.y - edgeAt(p.x), 0.) * 190.) * .7;
    if (steel) c += vec3(.55, .60, .70) * pow(max(dot(reflect(rd, n), normalize(vec3(-.6, .7, .35))), 0.), 14.) * .22 + vec3(1.8, .05, .03) * pow(1. - abs(dot(n, rd)), 2.) * .35;
    c += vec3(5., .10, .06) * smoothstep(.024, .010, length((p.xy - vec2(-.735, 1.585)) * vec2(1., 1.7))) * step(0., p.z);
    if (headAt(p) < .006) c = vec3(.001);
    float gore = smoothstep(.36, .10, length((p - vec3(-.24, 1.36, .10)) * vec3(1., .75, 1.))) + (steel ? smoothstep(-.10, .12, p.x) * 1.5 : 0.);
    c += vec3(.16, .002, .004) * clamp(gore, 0., 1.) * (.25 + 1.6 * pow(max(dot(reflect(rd, n), normalize(vec3(-.5, .6, .6))), 0.), 9.));
  } else {
    c = behind(rd);
    if (ground < 1e4) {
      vec3 p = ro + rd * ground;
      float rough = layered(vec3(p.xz * 5., 1.), 4), wet = smoothstep(.40, .56, layered(vec3(p.xz * 1.1, 4.), 4));
      vec3 n = normalize(vec3((layered3(vec3(p.xz * 6., 2.), 3).xy - .44) * mix(.5, .05, wet), 1.).xzy), r = reflect(rd, n);
      r.y = abs(r.y);
      float mirror = reachAt(p + vec3(0., .004, 0.), r, 8.), shade = reachAt(p + vec3(0., .01, 0.), normalize(uGlowAt - p), 6.) < 1e4 ? .12 : 1.;
      vec3 back = mirror < 1e4 ? vec3(.006, .002, .003) : behind(r);
      float away = length(p - vec3(0., 0., 0.));
      c = vec3(.030, .010, .011) * rough * (.4 + 5. * shade / (1. + away * .35)) + back * mix(.16, .62, wet) * mix(.5, 1., shade);
      c = mix(c, behind(normalize(vec3(rd.x, .012, rd.z))) * .8, 1. - exp(-max(ground - 6.5, 0.) * .13));
      t = ground;
    }
  }
  float haze = 0.;
  for (int i = 0; i < 26; i++) {
    float far = 3.2 + (float(i) + fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))) * .17;
    if (far > t) break;
    vec3 p = ro + rd * far;
    haze += pow(layered(p * 1.7 + vec3(3., 0., 1.), 4), 2.) * exp(-p.y * 1.1) * .17;
  }
  c += (vec3(.50, .010, .009) * pow(max(dot(rd, normalize(uGlowAt - ro)), 0.), 7.) + .004) * haze * (t > 9. ? .8 : .16);
  vec3 at = EYE_SPOT - ro;
  float deep = dot(at, uForward), open = reachAt(ro, normalize(at), 20.) > length(at) - .07 ? 1. : 0.;
  vec2 s = vec2(dot(at, uRight), dot(at, uUp)) / deep / uLens - (vSpot * 2. - 1.);
  s.x *= uLens.x / uLens.y;
  float d = length(s);
  c += open * (vec3(9., 1.3, .8) * exp(-d * 190.) + vec3(2.0, .035, .020) * exp(-d * 52.) + vec3(1.6, .03, .02) * exp(-abs(s.y) * 260.) * exp(-abs(s.x) * 7.) + vec3(.10, .002, .001) * exp(-d * 9.));
  gl_FragDepth = .5;
  oColor = vec4(max(c, 0.), 1. - body);
}`;
