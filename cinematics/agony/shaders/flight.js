import { CAMERA, HEAD, NOISE } from '../../worldEnd/solid/shaders/common.js';

export const FLIGHT = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform float uHigh, uRushing, uFar, uSoft;
uniform vec3 uSun;
${CAMERA}${NOISE}
vec2 cellAt(vec2 c) { return vec2(noise(vec3(c * .731 + 3.1, 5.)), noise(vec3(c * .617 + 8.7, 11.))); }
float hash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
vec2 swirl(float a) { return vec2(cos(a), sin(a)); }
float forestAt(vec2 p) { return smoothstep(.46, .58, layered(vec3(p * .0105, 2.), 4)) * smoothstep(9., 34., length(p)); }
float seaAt(vec2 p) { return smoothstep(-90., 90., length(p) + 900. * (layered(vec3(p * .00085, 6.), 5) - .5) - 1900.); }
float riverAt(vec2 p) {
  vec2 q = p + 90. * (layered3(vec3(p * .0032, 3.), 3).xy - .45);
  return abs(noise(vec3(q * .0024, 13.)) - .5) * 420.;
}
float hillAt(vec2 p) {
  float sum = 0., share = .5;
  vec2 w = p + 260. * (layered3(vec3(p * .0016, 8.), 3).xy - .45);
  vec3 q = vec3(mat2(.86, .51, -.51, .86) * w * .0021, 1.);
  for (int i = 0; i < 5; i++) { float n = 1. - abs(2. * noise(q) - 1.); sum += n * n * share; q = vec3(mat2(.8, .6, -.6, .8) * q.xy * 2.07 + 5.1, q.z * 1.3 + 2.7); share *= .5; }
  return sum * smoothstep(260., 900., length(p));
}
void trees(inout vec3 c, vec2 p, float px, float woods) {
  vec3 dark = vec3(.012, .022, .022), lit = vec3(.075, .105, .10);
  float small = smoothstep(2.6, .8, px);
  vec3 flat_ = mix(dark, lit, .32 + .5 * (noise(vec3(p * .16, 4.)) - .5));
  c = mix(c, flat_, woods * (1. - small));
  if (small <= 0. || woods <= .01) return;
  vec3 near = mix(c, dark * .6, woods * .75);
  vec2 g = p / 5.2, id = floor(g);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 cell = id + vec2(x, y);
    float pick = hash(cell);
    if (pick > .9 || forestAt(cell * 5.2) < .25) continue;
    vec2 q = p - (cell + .5 + .55 * (vec2(hash(cell + 7.), hash(cell + 19.)) - .5)) * 5.2;
    float size = 1.7 + 1.5 * hash(cell + 31.), turn = atan(q.y, q.x);
    float edge = size * (1. + .13 * sin(turn * 7. + pick * 40.));
    float shadow = smoothstep(edge + .5, edge - .6, length(q + uSun.xz * 2.1));
    near = mix(near, dark * .3, shadow * .8);
    float leaf = smoothstep(edge + px, edge - px, length(q));
    float light = clamp(dot(q / size, uSun.xz) * .75 + .42 + .5 * (noise(vec3(p * 1.3, pick)) - .5), 0., 1.);
    near = mix(near, mix(dark, lit, light), leaf);
  }
  c = mix(c, near, small);
}
void town(inout vec3 c, inout vec3 glow, vec2 p, vec2 at, float size, float px, float seed) {
  vec2 q = p - at;
  float d = length(q);
  if (d > size * 1.6) return;
  float bent = d + size * .06 * sin(atan(q.y, q.x) * 5. + seed);
  c = mix(c, vec3(.058, .054, .052), smoothstep(size * 1.05, size * .9, bent));
  float wall = abs(bent - size) - size * .028;
  float tower = 1e5;
  for (int i = 0; i < 8; i++) tower = min(tower, length(q - swirl(float(i) * .785 + seed) * size) - size * .065);
  float stone = min(wall, tower);
  c = mix(c, c * .25, smoothstep(px, -px, min(wall, tower) - size * .05) * .8);
  c = mix(c, vec3(.17, .18, .20) * (.7 + .5 * dot(normalize(q + 1e-3), uSun.xz)), smoothstep(px, -px, stone));
  float step_ = size * .105;
  vec2 g = q / step_, id = floor(g), f = (fract(g) - .5) * step_;
  float pick = hash(id + seed * 7.), street = smoothstep(.9, .8, length(id + .5) * step_ / size);
  if (street > 0. && pick > .16) {
    vec2 b = step_ * (vec2(.27) + .11 * vec2(hash(id + 3.), hash(id + 5.)));
    float roof = box(f, b);
    c = mix(c, c * .3, smoothstep(px, -px, box(f + uSun.xz * step_ * .16, b)) * street);
    float ridge = (pick > .55 ? f.x / b.x : f.y / b.y);
    vec3 tile = mix(vec3(.085, .052, .05), vec3(.07, .075, .09), hash(id + 11.)) * (ridge * (pick > .55 ? uSun.x : uSun.z) > 0. ? 1.9 : .8);
    c = mix(c, tile, smoothstep(px, -px, roof) * street);
    float lamp = step(.45, hash(id + 13.));
    glow += vec3(1.5, .62, .20) * lamp * street * exp(-max(length(f - b * .9) - px * .4, 0.) / (step_ * .13 + px * .6)) * .55;
  }
  float keep = box(q, vec2(size * .17)), rook = 1e5;
  for (int i = 0; i < 4; i++) rook = min(rook, length(q - swirl(.785 + float(i) * 1.571) * size * .24) - size * .07);
  c = mix(c, c * .2, smoothstep(px, -px, min(box(q + uSun.xz * size * .13, vec2(size * .17)), rook)) * .85);
  c = mix(c, vec3(.24, .25, .28) * (.65 + .4 * smoothstep(-.2, .2, dot(q / size, uSun.xz))), smoothstep(px, -px, min(keep, rook)));
  glow += vec3(1.7, .75, .28) * exp(-max(d - size * .02, 0.) / (size * .05 + px)) * .5;
}
void foes(inout vec3 c, vec2 p, float px) {
  if (length(p) > 14.) return;
  for (int i = 0; i < 6; i++) {
    float k = float(i), a = k * 1.05 + .5 * sin(k * 7.), far = 4.6 + 1.9 * fract(k * .618);
    vec2 q = p - swirl(a) * far;
    float sides = 3. + mod(k, 3.), spin = atan(q.y, q.x) + k * 1.7, slice_ = 6.2832 / sides;
    float body = cos(floor(.5 + spin / slice_) * slice_ - spin) * length(q) - .50;
    vec3 hue = i % 3 == 0 ? vec3(.16, .035, .030) : i % 3 == 1 ? vec3(.12, .10, .045) : vec3(.075, .04, .16);
    c = mix(c, c * .25, smoothstep(px + .1, -px, length(q + uSun.xz * .5) - .60) * .8);
    c = mix(c, hue * (.7 + 1.3 * smoothstep(-.4, .6, dot(q, uSun.xz))), smoothstep(px, -px, body));
    c = mix(c, vec3(.34, .36, .42), smoothstep(px * 1.6 + .03, 0., abs(body)) * (.15 + .7 * smoothstep(-.1, .5, dot(q, uSun.xz))));
  }
}
void himself(inout vec3 c, inout vec3 glow, vec2 p, float px) {
  float d = length(p);
  float pool = d + 1.3 * (noise(vec3(p * 1.4, 3.)) - .5) + .7 * (noise(vec3(p * 4., 7.)) - .5);
  float wet = smoothstep(2.9, 2.5, pool);
  c = mix(c, vec3(.022, .0012, .002), wet * .95);
  glow += vec3(.16, .012, .014) * wet * smoothstep(.52, .60, noise(vec3(p * vec2(2.2, 4.), 8.))) * .35;
  vec2 q = p + vec2(.1, -.05);
  float cloak = length(q * vec2(1., .82)) - .74 - .16 * sin(atan(q.y, q.x) * 5. + 1.);
  c = mix(c, vec3(.05, .012, .014), smoothstep(px, -px, cloak - .05));
  c = mix(c, vec3(.006, .004, .006), smoothstep(px, -px, cloak));
  float hood = length(p - vec2(.22, 0.)) - .34;
  c = mix(c, vec3(.03, .024, .028), smoothstep(px, -px, abs(hood) - .02) * .8);
  vec2 s = mat2(.8, .6, -.6, .8) * p;
  float pole = box(s - vec2(.1, 0.), vec2(2.1, .05));
  float moon_ = max(length(s - vec2(1.55, -.05)) - 1.35, -(length(s - vec2(1.28, -.42)) - 1.36));
  moon_ = max(moon_, -s.y);
  c = mix(c, vec3(.060, .045, .050), smoothstep(px, -px, pole));
  c = mix(c, vec3(.20, .022, .028), smoothstep(px, -px, moon_));
  float dot_ = max(px * 1.4, .07);
  glow += vec3(5.5, .30, .16) * exp(-length(p - vec2(.34, .08)) / dot_) + vec3(.7, .012, .008) * exp(-d / (dot_ * 4.)) * smoothstep(.08, .4, px * 4.);
}
vec3 landAt(vec2 p, float px, out vec3 glow) {
  glow = vec3(0);
  float rough = layered(vec3(p * .05, 1.), 5), grass = noise(vec3(p * 2.1, 2.)) * smoothstep(1.2, .2, px);
  vec3 c = mix(vec3(.038, .046, .045), vec3(.082, .088, .080), rough) * (.85 + .4 * grass);
  float fields = smoothstep(.5, .6, noise(vec3(p * .006, 21.))) * smoothstep(40., 90., length(p));
  vec2 plot = mat2(.94, .34, -.34, .94) * p / vec2(38., 24.), id = floor(plot);
  vec3 crop = mix(vec3(.075, .072, .058), vec3(.046, .060, .052), hash(id)) * (.86 + .2 * sin((hash(id + 2.) > .5 ? p.x : p.y) * 1.6) * smoothstep(1.6, .4, px));
  vec2 hedge = abs(fract(plot) - .5) * vec2(38., 24.);
  crop *= mix(.35, 1., smoothstep(0., 1.6 + px, min(19. - hedge.x, 12. - hedge.y)));
  c = mix(c, mix(crop, vec3(.058, .064, .053), smoothstep(1.6, 5., px)), fields);
  float path = abs(p.y - 7. * sin(p.x * .045) - .22 * p.x - 6.) - 1.6;
  c = mix(c, vec3(.12, .112, .10) * (.8 + .4 * rough), smoothstep(px + .5, -px, path) * smoothstep(420., 300., length(p)));
  float hill = hillAt(p);
  vec2 e = vec2(9. + px * 2., 0.);
  vec2 slope = vec2(hillAt(p + e) - hill, hillAt(p + e.yx) - hill) / e.x * 170.;
  float sun = clamp(dot(normalize(vec3(-slope.x, 1.3, -slope.y)), uSun), 0., 1.);
  c = mix(c, mix(vec3(.045, .047, .054), vec3(.36, .38, .44), smoothstep(.62, .80, hill)), smoothstep(.36, .56, hill));
  c *= mix(1., .15 + 1.9 * sun, smoothstep(.12, .4, hill));
  float river = riverAt(p), water = smoothstep(px, -px, river - 7. - 4. * rough) * smoothstep(60., 130., length(p)) * smoothstep(.5, .34, hill);
  float woods = forestAt(p) * (1. - water) * (1. - fields * .85) * smoothstep(.6, .42, hill) * smoothstep(-1., 6., path);
  trees(c, p, px, woods);
  vec3 deep = vec3(.010, .017, .026) + vec3(.10, .12, .15) * pow(noise(vec3(p * .5, 3.)), 6.) * smoothstep(2., .3, px) + vec3(.045, .055, .075) * smoothstep(.40, .62, layered(vec3(p * .0011, 9.), 5));
  float sea = seaAt(p);
  c = mix(c, deep, max(water, smoothstep(.35, .65, sea)));
  c += vec3(.10, .12, .14) * exp(-pow((sea - .4) * 9., 2.)) * smoothstep(1500., 900., uHigh);
  if (uHigh < 1600.) {
    town(c, glow, p, vec2(76., -48.), 30., px, 1.3);
    town(c, glow, p, vec2(-190., 120.), 46., px, 2.9);
    town(c, glow, p, vec2(230., 210.), 38., px, 4.1);
    town(c, glow, p, vec2(-330., -270.), 60., px, 5.7);
  }
  vec2 cell = floor(p / 340.), at = (cell + .5 + .5 * (vec2(hash(cell + 41.), hash(cell + 43.)) - .5)) * 340.;
  float city = exp(-length(p - at) / (10. + px * 1.1)) * step(.42, hash(cell + 47.)) * (1. - smoothstep(.2, .5, seaAt(at))) * smoothstep(250., 500., length(at));
  glow += vec3(1.3, .58, .22) * city * .9;
  foes(c, p, px);
  himself(c, glow, p, px);
  return c;
}
vec4 layerAt(vec3 ro, vec3 rd, float high, float seed, float cover) {
  if (ro.y <= high) return vec4(0);
  float t = (ro.y - high) / -rd.y;
  vec2 p = (ro.xz + rd.xz * t) / high;
  vec3 q = vec3(p * 1.15, seed);
  vec3 warp = layered3(q * 1.7, 3) - .45;
  float a = layered(q + warp * .55, 6), b = layered(q + warp * .55 + vec3(uSun.xz * .11, 0.), 4);
  float dense = smoothstep(cover, cover + .19, a) * smoothstep(.0, .22, length(p) + .42 * smoothstep(high * 1.3, high * 3., ro.y));
  float light = clamp(.42 + (a - b) * 4.6, .05, 1.2);
  vec3 c = mix(vec3(.055, .064, .092), vec3(.46, .52, .64), light) + vec3(.24, .006, .005) * exp(-length(p) * 4.5) * .8;
  return vec4(c, dense * .94);
}
void main() {
  vec3 ro = uEye, rd = lookThrough(vSpot);
  float t = ro.y / max(-rd.y, 1e-3), px = t * uPixel * .75;
  vec3 glow, c = landAt(ro.xz + rd.xz * t, px, glow);
  c = c * 1.25 + glow;
  float haze = 1. - exp(-uHigh / 5200.);
  c = mix(c, vec3(.050, .066, .100), haze * .55);
  vec3 high = vec3(46., 330., 1500.);
  vec4 one = layerAt(ro, rd, high.x, 3., .53), two = layerAt(ro, rd, high.y, 17., .50), three = layerAt(ro, rd, high.z, 29., .49);
  c = mix(c, one.rgb, one.a * smoothstep(60., 6., uHigh / high.x));
  c = mix(c, two.rgb, two.a);
  c = mix(c, three.rgb, three.a);
  for (int i = 0; i < 3; i++) {
    float gap = log(uHigh / high[i]), inside = exp(-gap * gap * 38.);
    vec2 s = (vSpot - .5) * vec2(1.78, 1.);
    float puff = layered(vec3(s * 2.2 * exp(gap * 5.), float(i) * 9. + gap * 5.), 5);
    c = mix(c, vec3(.17, .20, .27) + vec3(.40, .44, .52) * smoothstep(.36, .7, puff), inside * smoothstep(.12, .62, puff + inside * .42));
  }
  vec2 s = (vSpot - .5) * vec2(1.78, 1.);
  float turn = atan(s.y, s.x), far = length(s);
  float line = pow(noise(vec3(swirl(turn) * 24., 3. + log(far + .02) * .7 + uRushing * 5.)), 7.) * smoothstep(.22, .85, far);
  c += vec3(.55, .60, .70) * line * uSoft * 2.4;
  gl_FragDepth = .5;
  oColor = vec4(max(c, 0.), 1.);
}`;
