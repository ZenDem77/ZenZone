export const EMBER = `
vec3 ember(float heat) {
  float t = clamp(heat, 0., 1.4);
  return vec3(1., .15, .018) * t * 1.7 + vec3(1.45, .66, .13) * pow(t, 2.6) * 2.4 + vec3(.7, .72, 1.5) * pow(t, 6.) * 3.;
}
`;

export const WORLD = `
uniform sampler2D uMapA, uMapB;
struct World {
  vec3 center; float radius; vec3 ax, ay, az; vec3 air; float seed; vec2 spread;
  vec3 sun, sunColor, hit; float hurt, lamps, burn, hot, seam;
};
vec4 patchSpot(vec3 q, float seed, vec2 spread) {
  vec3 w = q + (layered3(q * 2.6 + seed, 3) - .45) * .5, a = abs(w), axis = vec3(0., 0., -1.), side = vec3(-1., 0., 0.), top = vec3(0., 1., 0.);
  float front = 0.;
  if (w.z > max(a.x, a.y) * .82) { axis = vec3(0., 0., 1.); side = vec3(1., 0., 0.); front = 1.; }
  else if (a.x > a.y) { float s = w.x > 0. ? 1. : -1.; axis = vec3(s, 0., 0.); side = vec3(0., 0., -s); }
  else if (a.y > a.z) { float s = w.y > 0. ? 1. : -1.; axis = vec3(0., s, 0.); side = vec3(1., 0., 0.); top = vec3(0., 0., -s); }
  float lean = acos(clamp(dot(q, axis), -1., 1.));
  vec2 place = vec2(dot(q, side), -dot(q, top)) + 1e-5;
  return vec4(.5 + .5 * place / length(place) * lean / spread.x * vec2(1., spread.y), front, lean);
}
vec3 mapColor(int which, vec2 spot, float level) { return which == 0 ? textureLod(uMapA, spot, level).rgb : textureLod(uMapB, spot, level).rgb; }
float ridges(vec3 p, int octaves) {
  float sum = 0., share = .5, hold = 1.;
  for (int i = 0; i < octaves; i++) {
    float n = 1. - abs(noise(p) * 2. - 1.);
    n *= n * hold;
    hold = clamp(n * 1.9, 0., 1.);
    sum += n * share;
    p = TURN * p * 2.07 + 3.7;
    share *= .5;
  }
  return sum;
}
float landAt(vec3 q, float seed, int octaves) {
  vec3 w = q + (layered3(q * 1.7 + seed, 2) - .37) * .34;
  float base = layered(w * 2.1 + seed, octaves);
  return base + ridges(w * 5.2 + seed, octaves - 1) * smoothstep(.455, .60, base) * .22;
}
vec3 whirl(vec3 q, vec3 axis, float size, float turn) {
  float d = length(q - axis), angle = turn * exp(-d * d / (size * size)), s = sin(angle), c = cos(angle);
  return q * c + cross(axis, q) * s + axis * dot(axis, q) * (1. - c);
}
float cloudy(vec3 q, float seed, int octaves) {
  q = whirl(whirl(q, normalize(vec3(.42, .34, .84)), .30, 3.6), normalize(vec3(-.52, -.30, .80)), .24, -3.2);
  vec3 w = q * vec3(2.3, 3.1, 2.3) + seed;
  w += .85 * (layered3(w + 3., 3) - .45);
  return layered(w * 1.5, octaves) + (octaves > 4 ? (layered(w * 11. + 2., octaves - 3) - .42) * .13 : 0.);
}
vec3 inside(World b, vec3 v) { return vec3(dot(v, b.ax), dot(v, b.ay), dot(v, b.az)); }
vec3 paintWorld(World b, int which, vec3 p, vec3 n, vec3 rd, float t) {
  vec3 m = normalize(p - b.center), q = inside(b, m), sunny = inside(b, b.sun);
  float size = uPixel * t / b.radius, facing_ = max(.2, -dot(n, rd));
  int fine = int(clamp(log2(.24 / size), 4., 9.));
  float angle = acos(clamp(dot(m, b.hit), -1., 1.)), rough = layered(q * 6. + b.seed, 4) - .47;
  float zone = b.hurt > 0. ? smoothstep(b.hurt, b.hurt * .10, angle + rough * .5) : 0.;
  vec3 t1 = normalize(cross(n, vec3(.13, .97, .2))), t2 = cross(n, t1);
  float e = max(size * 1.4, .0016), h = landAt(q, b.seed, fine);
  vec2 slope = vec2(landAt(normalize(q + inside(b, t1) * e), b.seed, fine), landAt(normalize(q + inside(b, t2) * e), b.seed, fine)) - h;
  vec4 spot = patchSpot(q, b.seed, b.spread);
  float level = max(log2(max(1., size * 1024. / b.spread.x / facing_)), 3.4);
  vec3 ink = mapColor(which, spot.xy, level);
  float wet = ink.b - max(ink.r, ink.g * .86), tooth = layered(q * 38. + 4., 3) - .43;
  float river = smoothstep(.012, .034, wet + tooth * .05) * spot.z;
  float sea = max(smoothstep(.4565, .4525, h), river), shelf = smoothstep(.36, .455, h);
  vec3 nb = normalize(n - (t1 * slope.x + t2 * slope.y) / e * .30 * (1. - sea));
  float steep = clamp(1. - dot(nb, n), 0., 1.) * 2.6, damp = layered(q * 3.3 + 40., 4), wood = smoothstep(.46, .52, damp + tooth * .35 - (h - .5) * .5);
  vec3 grass = which == 0 ? mix(vec3(.150, .235, .060), vec3(.040, .105, .030), wood) : mix(vec3(.500, .315, .085), vec3(.290, .105, .022), wood);
  vec3 dry = which == 0 ? vec3(.300, .285, .125) : vec3(.620, .440, .180), stone = which == 0 ? vec3(.215, .190, .170) : vec3(.235, .125, .080);
  vec3 cap = which == 0 ? vec3(.86, .90, .98) : vec3(.86, .74, .56), sand = which == 0 ? vec3(.56, .49, .34) : vec3(.72, .56, .34);
  vec3 ground = mix(grass, dry, smoothstep(.50, .42, damp + tooth * .2) * .8);
  ground = mix(ground, ink * 1.15, .34 * spot.z);
  ground = mix(ground, sand, smoothstep(.470, .4565, h) * .8);
  ground = mix(ground, stone, clamp(smoothstep(.56, .63, h + tooth * .06) + steep * .8, 0., 1.));
  ground = mix(ground, cap, smoothstep(.635, .665, h + tooth * .10 + abs(q.y) * .05));
  vec3 deep = which == 0 ? vec3(.006, .036, .095) : vec3(.012, .060, .080), shallow = which == 0 ? vec3(.030, .200, .225) : vec3(.075, .215, .185);
  ground = mix(ground * (.72 + tooth * .9 + .3), mix(deep, shallow, max(shelf * shelf * shelf, river * .7)), sea);
  vec3 q2 = inside(b, normalize(m * b.radius * 1.012 + rd * (b.radius * .012 / facing_) * -1.));
  vec3 drift = vec3(uTime * .004, 0., 0.);
  float over = cloudy(q2 + drift, b.seed, fine), toward = cloudy(normalize(q2 + sunny * .030) + drift, b.seed, max(fine - 2, 4));
  float free_ = b.hurt > 0. ? smoothstep(b.hurt * .42, b.hurt * 1.05, angle + rough * .3) : 1.;
  float cloud = smoothstep(.525, .660, over) * free_, shadow = smoothstep(.525, .68, toward) * free_;
  float ring = b.hurt > 0. ? exp(-pow((angle - b.hurt * 1.04 + rough * .13) / .040, 2.)) : 0.;
  cloud = clamp(cloud + ring * (.55 + over * .9), 0., 1.);
  float facing = dot(nb, b.sun), day = smoothstep(-.05, .62, facing) * 1.12, level_ = dot(n, b.sun);
  vec3 warm = mix(vec3(1.), vec3(1.35, .56, .28), exp(-abs(level_ - .04) * 8.) * .85);
  vec3 toHeart = -p;
  float far2 = dot(toHeart, toHeart), near = b.hot > 0. ? max(dot(nb, toHeart / sqrt(far2)) * .85 + .3, 0.) * 340. / (150. + far2) : 0.;
  vec3 heat = vec3(.78, .50, 1.30) * near * b.hot;
  vec3 seam = b.seam > 0. ? vec3(1.6, 1.25, 2.1) * exp(-abs(p.x) * .75) * b.seam * (.6 + .8 * noise(p * .7 + uTime)) : vec3(0);
  vec3 c = ground * (b.sunColor * day * warm * (1. - shadow * .55) + heat + vec3(.018, .017, .040));
  vec3 ripple = normalize(n + (layered3(q * 90., 2) - .37) * .05), half_ = normalize(b.sun - rd);
  c += sea * b.sunColor * warm * (pow(max(dot(ripple, half_), 0.), 190.) * 2.6 + pow(max(dot(n, half_), 0.), 26.) * .16) * smoothstep(-.05, .2, level_) * (1. - shadow);
  if (zone > 0.) {
    vec3 w = q + (layered3(q * 7., 3) - .45) * .11;
    vec4 plates = cells(w * 10.), chips = cells(w * 31. + 5.);
    vec3 sunk = normalize(w + inside(b, rd) * .010);
    float open = smoothstep(.20, .015, cells(sunk * 10.).x) , thin = smoothstep(.17, .01, chips.x) * smoothstep(.25, .8, zone + rough);
    float crust = zone * zone, molten = clamp(zone * 1.35 + rough * .9 - .10, 0., 1.35);
    vec3 nt = normalize(nb + (plates.yzw - .5) * .95 * zone + (chips.yzw - .5) * .5 * zone);
    float lit = smoothstep(-.1, .6, dot(nt, b.sun));
    vec3 char_ = ground * .32 + vec3(.020, .014, .016);
    vec3 slab = char_ * (b.sunColor * lit * warm * 1.2 + heat * 1.3 + vec3(.02, .018, .035)) * (.7 + .8 * chips.y);
    slab += ember(molten * .62) * exp(-plates.x * 11.) * .22 * crust;
    vec3 flow = ember(molten * (.62 + .55 * layered(w * 24. - vec3(uTime * .10), 3))) * (1. + zone * 1.4);
    c = mix(c, slab, smoothstep(.04, .5, zone));
    c = mix(c, flow, clamp(open * smoothstep(.05, .35, zone) + thin * .75 * crust, 0., 1.));
    c = mix(c, mix(ember(1.12), vec3(5.2, 4.2, 6.4), .5), smoothstep(.84, 1.02, zone + rough * .35));
  }
  c += seam;
  vec3 g = q * 128., id = floor(g), r = hash3(id + b.seed), g2 = q * 61. + 9., id2 = floor(g2), r2 = hash3(id2 + b.seed);
  float dark = (1. - smoothstep(-.16, .06, level_)) * (1. - sea) * (1. - zone);
  if (dark > .01 && b.lamps > 0.) {
    float hub = smoothstep(.485, .60, layered(q * 6.5 + 3., 4)), spark = smoothstep(.36, .0, length(g - id - .5 - (r - .5) * .5)) * step(.50, r.x) * 1.5 + smoothstep(.26, .0, length(g2 - id2 - .5 - (r2 - .5) * .6)) * step(.74, r2.x) * 2.4;
    float grid = smoothstep(.10, .0, abs(noise(q * 34.) - .5)) * .35;
    c += (vec3(1., .60, .24) * spark * hub + vec3(1., .42, .12) * hub * hub * (.05 + grid * .35)) * dark * 1.7 * step(mix(r.z, r2.z, .5), b.lamps) * (1. - cloud * .8);
  }
  float burning = 0.;
  if (b.burn > 0.) {
    float f = layered(q * 8. + vec3(0, uTime * .10, 0), 5), wind = layered(q * 23. - vec3(uTime * .25, 0., 0.), 3);
    float reach = b.burn - (angle + (f - .47) * 1.5), front = exp(-pow(reach / .045, 2.)) + exp(-pow((reach - .34 - wind * .22) / .028, 2.)) * .7;
    burning = smoothstep(0., .22, reach);
    float vein = smoothstep(.55, .80, wind) * burning * smoothstep(1.2, .1, reach);
    c = mix(c, c * vec3(.20, .16, .15), burning * .85);
    c += ember(clamp(front * (.55 + wind * .9), 0., 1.1)) * 1.7 + ember(vein * .8) * 1.1;
    c += vec3(1., .22, .04) * exp(-max(-reach, 0.) * 9.) * .10 * step(reach, 0.);
  }
  float thick = clamp((over - .525) * 5., 0., 1.), relief = clamp(1. + (over - toward) * 7., .28, 1.5);
  vec3 puff = vec3(.93, .95, 1.) * (b.sunColor * smoothstep(-.10, .55, level_) * warm * relief * 1.1 + heat * 1.2 + vec3(.016, .017, .038));
  puff += ember(.55) * burning * .10 + ember(.7) * zone * .35;
  puff = mix(puff, puff * vec3(.24, .19, .18), burning * .7);
  c = mix(c, puff, cloud * mix(.72, .97, thick) * (1. - smoothstep(.4, .9, zone)));
  float lit = smoothstep(-.32, .45, dot(m, b.sun)), edge = pow(max(1. - max(dot(n, -rd), 0.), 0.), 3.2);
  vec3 veil = b.air * b.sunColor * lit * mix(vec3(1.), warm, .7);
  return mix(c, veil * .62, clamp(edge * .75 + .055 * lit, 0., .8)) + veil * edge * edge * .75;
}
vec3 seeWorld(vec3 back, vec3 ro, vec3 rd, World b, int which, inout float far) {
  vec3 oc = ro - b.center;
  float along = -dot(oc, rd);
  if (along <= 0.) return back;
  vec3 closest = oc + rd * along;
  float d = length(closest), lit = smoothstep(-.32, .45, dot(closest / d, b.sun)), past = max(d - b.radius, 0.) / b.radius;
  vec3 low = mix(vec3(1.), vec3(1.4, .62, .34), exp(-abs(dot(closest / d, b.sun) - .02) * 5.) * .8);
  back = mix(back, back * .55, exp(-past / .010) * step(b.radius, d) * .6);
  back += b.air * b.sunColor * low * lit * (exp(-past / .0085) * .85 + exp(-past / .034) * .22 + exp(-past / .12) * .035) * step(b.radius, d);
  float cover = clamp((b.radius - d) / (uPixel * along) + .5, 0., 1.);
  if (cover <= 0.) return back;
  float t = along - sqrt(max(b.radius * b.radius - d * d, 0.));
  vec3 p = ro + rd * t, n = normalize(p - b.center);
  far = min(far, t);
  return mix(back, paintWorld(b, which, p, n, rd, t), cover);
}
void face(inout World b, vec3 toward) { b.az = normalize(toward); b.ax = normalize(cross(vec3(0, 1, 0), b.az)); b.ay = cross(b.az, b.ax); }
`;
