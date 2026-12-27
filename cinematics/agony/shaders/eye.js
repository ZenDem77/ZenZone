import { CAMERA, HEAD, NOISE } from '../../worldEnd/solid/shaders/common.js';

export const EYE = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform float uOpen, uRed, uPupil, uBlade, uVeins;
uniform vec2 uGaze;
uniform vec3 uKey, uKeyColor, uFill;
${CAMERA}${NOISE}
const float CORNEA = .55, CURVE = .576, IRIS = .47;
float alongLid(float x) { return clamp((x + .95) / 1.90, 0., 1.); }
float arch(float u) { u = pow(u, .84); return pow(max(4. * u * (1. - u), 0.), 1.02); }
float axisAt(float u) { return mix(-.16, .10, u); }
float lowLid(float x) { float u = alongLid(x); return axisAt(u) - .37 * arch(u); }
float wideLid(float x) { float u = alongLid(x); return axisAt(u) + .47 * arch(u); }
float topLid(float x) { return mix(lowLid(x) - .004, wideLid(x), uOpen); }
vec3 lookAway() { return normalize(vec3(uGaze, 1.)); }
vec4 bladeIn(vec2 s) {
  if (uBlade <= 0.) return vec4(0);
  s = mat2(.94, .34, -.34, .94) * (s - vec2(-.02, .02)) / uBlade;
  float outer = length(s - vec2(.06, -.52)) - .94, inner = length(s - vec2(.17, -.70)) - .965;
  float blade = max(max(outer, -inner), s.x - .60), px = .012;
  float on = smoothstep(px, -px, blade), edge = smoothstep(.055, .0, inner) * on;
  vec3 steel = mix(vec3(.018, .014, .018), vec3(.085, .070, .080), smoothstep(-.7, .5, s.x + .25 * noise(vec3(s * vec2(3., 26.), 1.)))) + vec3(1.3, .030, .030) * edge + vec3(1.0, .82, .78) * smoothstep(.016, .0, inner) * on;
  float pole = smoothstep(px, -px, abs(s.x - .60 + s.y * .06) - .026) * smoothstep(.40, .34, s.y);
  return vec4(mix(vec3(.05, .035, .035) * pole, steel, on), max(on, pole));
}
vec4 roomIn(vec3 r) {
  vec2 s = r.xy / (1. + max(r.z, -.6));
  vec2 w = (mat2(.98, -.17, .17, .98) * (s - vec2(-.43, .50))) / vec2(.11, .15);
  float pane = smoothstep(1., .1, length(w * vec2(1., .8)));
  vec3 room = uKeyColor * pane * 1.5 + uFill * (.4 + .6 * smoothstep(-.4, .9, r.y));
  vec4 blade = bladeIn(s);
  return vec4(mix(room, blade.rgb, blade.a), blade.a);
}
vec3 fibers(vec2 q, float turn) {
  float r = length(q);
  vec2 way = q / max(r, 1e-4);
  float bend = noise(vec3(way * 3., 5.)) * .5;
  float thin = 1. - abs(2. * noise(vec3(way * 21. + bend, r * 2.6 + turn)) - 1.);
  float mid = 1. - abs(2. * noise(vec3(way * 10., r * 3.4 + turn * 2. + 4.)) - 1.);
  float wavy = 1. - abs(2. * noise(vec3(way * 33. + bend, r * 1.7 + 9.)) - 1.);
  float crypt = smoothstep(.30, .62, noise(vec3(way * 5.2, r * 5.5 + 2.)));
  return vec3(pow(thin, 2.4) * .55 + pow(mid, 2.) * .35 + pow(wavy, 3.) * .3, crypt, mid);
}
vec3 irisAt(vec2 q, vec3 light, out vec3 glow) {
  float r = length(q) / IRIS, hole = uPupil * (1. + .05 * (noise(vec3(normalize(q + 1e-5) * 4., 1.)) - .5));
  vec3 f = fibers(q / IRIS, 0.), g = fibers(q / IRIS + light.xy * .022, 0.);
  float relief = clamp(1. + (f.x - g.x) * 1.7, .25, 2.2);
  float collar = exp(-pow((r - hole - .17 - .04 * f.z) / .05, 2.));
  vec3 gray = mix(vec3(.034, .035, .036), vec3(.30, .295, .28), f.x * (.35 + .65 * f.y));
  gray = mix(gray, vec3(.24, .19, .13) * (.4 + f.x), .5 * smoothstep(hole + .34, hole, r)) * (1. + collar * .7);
  gray *= relief;
  float limbus = smoothstep(1.03, .70, r), rim = smoothstep(hole - .012, hole + .03, r);
  float spread = smoothstep(0., .35, uRed * 1.75 - r - .45 * (noise(vec3(normalize(q + 1e-5) * 7., r * 1.5)) - .3) + hole);
  float patches = smoothstep(.30, .66, noise(vec3(normalize(q + 1e-5) * 3.6, r * 3.2 + 8.)));
  vec3 ember = mix(vec3(.035, .0002, .001), vec3(2.3, .022, .012), pow(f.x, 1.8) * (.12 + .88 * f.y) * (.18 + .82 * patches)) + vec3(3.4, .20, .04) * collar * f.x * f.x * (.4 + f.y) + vec3(2.2, .05, .015) * exp(-(r - hole) * 6.) * f.x;
  glow = ember * spread * smoothstep(1.02, .62, r) * rim * smoothstep(0., .3, uRed);
  return mix(gray, vec3(.10, .004, .008) * relief, spread) * limbus * rim;
}
float veinNet(vec2 p) {
  vec3 warp = layered3(vec3(p * 4., 3.), 4) - .45;
  vec2 q = p + warp.xy * vec2(.10, .15);
  q.y += .5 * p.x * p.y * sign(p.x);
  float a = 1. - abs(2. * noise(vec3(q * vec2(1.1, 6.), 1.)) - 1.), b = 1. - abs(2. * noise(vec3(q * vec2(2.2, 12.), 7.)) - 1.), c = 1. - abs(2. * noise(vec3(q * vec2(5., 25.), 13.)) - 1.);
  float broken = smoothstep(.34, .56, noise(vec3(p * 5., 17.)));
  return smoothstep(.93, .995, a) + (.75 * smoothstep(.90, .995, b) + .6 * smoothstep(.86, .99, c)) * broken;
}
vec3 ballAt(vec3 ro, vec3 rd, float t, float bulge) {
  vec3 p = ro + rd * t, away = lookAway(), v = -rd;
  vec3 dome = normalize(p - away * CORNEA), n = normalize(mix(normalize(p), dome, bulge));
  vec3 side = normalize(cross(vec3(0., 1., 0.), away)), over = cross(away, side);
  vec2 flat_ = vec2(dot(p, side), dot(p, over));
  float ring = length(flat_) / IRIS;
  float lidGap = topLid(p.x) - p.y, lowGap = p.y - lowLid(p.x);
  float shade = smoothstep(-.02, .34, lidGap + .035 * sin(p.x * 46. + noise(vec3(p.x * 9., 1., 1.)) * 5.)) * smoothstep(-.03, .12, lowGap);
  shade = mix(.02, 1., shade) * smoothstep(1.0, .38, abs(p.x)) * smoothstep(-.02, .20, lowGap);
  float dusk = mix(.62, .34, uRed) * shade;
  float key = max(dot(n, uKey), 0.) * .8 + .2 * max(dot(n, uKey) * .5 + .5, 0.);
  float corner = smoothstep(.35, 1., abs(p.x));
  vec3 white = mix(vec3(.50, .465, .445), vec3(.46, .20, .18), pow(corner, 1.4) * (.6 + .4 * uVeins));
  white = mix(white, vec3(.40, .115, .10), uRed * (.30 + .45 * corner) * (.5 + layered(vec3(p.xy * 3.5, 5.), 3)));
  float net = veinNet(p.xy + vec2(0., .1)) * mix(.12, 1., smoothstep(.42, .95, length(p.xy) + (uVeins - .5) * .6)) * uVeins * 1.25;
  white = mix(white, vec3(.34, .018, .022), clamp(net, 0., .92));
  white = mix(white, vec3(.42, .115, .11), smoothstep(-.80, -.93, p.x));
  white *= .92 + .16 * layered(vec3(p.xy * 6., 2.), 3);
  vec3 lit = uKeyColor * key * shade + uFill * (1.2 + n.y) * shade;
  vec3 c = white * lit;
  c = c * dusk + white * uRed * vec3(1.9, .02, .01) * exp(-max(ring - 1., 0.) * 4.5) * .6 * shade;
  if (ring < 1.06) {
    vec3 into = refract(rd, dome, 1. / 1.376);
    float deep = (.80 - dot(p, away)) / dot(into, away);
    vec3 q = p + into * deep, glow;
    vec2 at = vec2(dot(q, side), dot(q, over));
    vec3 iris = irisAt(at, uKey, glow);
    float cup = 1. + .8 * smoothstep(.2, 1., dot(normalize(at + 1e-4), -normalize(uKey.xy)) * length(at) / IRIS);
    vec3 inner = iris * (uKeyColor * (.45 + .55 * shade) * shade * cup + uFill) + glow * mix(.55, 1., shade);
    c = mix(inner, c, smoothstep(.93, 1.05, ring));
  }
  vec3 rough = (layered3(vec3(p.xy * 11., 6.), 2) - .37) * .035 * (1. - bulge), nWet = normalize(n + rough);
  float f = .035 + .965 * pow(1. - max(dot(nWet, v), 0.), 5.);
  vec4 room = roomIn(reflect(rd, nWet));
  c = mix(c, room.rgb, room.a * smoothstep(.7, 1., bulge) * .93 * smoothstep(.0, .12, lidGap));
  c += room.rgb * (1. - room.a * bulge) * mix(f * .5, .36, bulge) * mix(.18, 1., smoothstep(.0, .16, lidGap)) * smoothstep(-.01, .05, lowGap);
  float pool = exp(-pow((lowGap - .04) / .009, 2.)) * smoothstep(.7, .2, abs(p.x));
  c += (uKeyColor * .07 + uRed * vec3(.35, .01, .005)) * pool * noise(vec3(p.x * 13., 3., 3.));
  return c;
}
float ballHit(vec3 ro, vec3 rd, vec3 at, float size) {
  vec3 o = ro - at;
  float b = dot(o, rd), h = b * b - dot(o, o) + size * size;
  return h < 0. ? 1e5 : -b - sqrt(h);
}
void main() {
  vec3 ro = uEye, rd = lookThrough(vSpot), away = lookAway();
  float white = ballHit(ro, rd, vec3(0), 1.), clear = ballHit(ro, rd, away * CORNEA, CURVE);
  float bulge = clear < 1e4 ? smoothstep(-.02, .035, white - clear) : 0.;
  float ball = min(white, clear < white ? clear : white);
  vec3 c = vec3(0);
  if (ball < 1e4) {
    vec2 p = (ro + rd * ball).xy;
    float edge = min(topLid(p.x) - p.y, p.y - lowLid(p.x));
    float seen = smoothstep(.0, .022, edge) * smoothstep(.95, .82, abs(p.x)) * step(.004, uOpen);
    if (seen > 0.) c = ballAt(ro, rd, ball, bulge) * seen;
  }
  gl_FragDepth = .9999;
  oColor = vec4(max(c, 0.), 1.);
}`;
