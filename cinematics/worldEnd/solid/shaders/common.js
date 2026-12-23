export const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
`;

export const SCREEN_VERTEX = `#version 300 es
out vec2 vSpot;
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vSpot = corner;
  gl_Position = vec4(corner * 2. - 1., .99999, 1.);
}`;

export const NOISE = `
uniform sampler3D uNoise;
vec3 hash3(vec3 p) { return texelFetch(uNoise, ivec3(p) & 63, 0).xyz; }
vec3 noise3(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return textureLod(uNoise, (i + f + .5) / 64., 0.).xyz;
}
float noise(vec3 p) { return noise3(p).x; }
const mat3 TURN = mat3(.00, .80, .60, -.80, .36, -.48, -.60, -.48, .64);
float layered(vec3 p, int octaves) {
  float sum = 0., share = .5;
  for (int i = 0; i < octaves; i++) { sum += share * noise(p); p = TURN * p * 2.03 + 7.1; share *= .5; }
  return sum;
}
vec3 layered3(vec3 p, int octaves) {
  vec3 sum = vec3(0);
  float share = .5;
  for (int i = 0; i < octaves; i++) { sum += share * noise3(p); p = TURN * p * 2.03 + 7.1; share *= .5; }
  return sum;
}
vec4 cells(vec3 p) {
  vec3 i = floor(p), f = p - i, id = vec3(0);
  float near = 9., next = 9.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z), r = hash3(i + g), d = g + r - f;
    float l = dot(d, d);
    if (l < near) { next = near; near = l; id = r; } else if (l < next) next = l;
  }
  return vec4(sqrt(next) - sqrt(near), id);
}
`;

export const CAMERA = `
uniform vec3 uEye, uRight, uUp, uForward;
uniform vec2 uLens;
uniform float uTime, uPixel;
uniform mat4 uMatrix;
vec3 lookThrough(vec2 spot) { vec2 s = (spot * 2. - 1.) * uLens; return normalize(uForward + uRight * s.x + uUp * s.y); }
float depthOf(vec3 point) { vec4 clip = uMatrix * vec4(point, 1.); return clamp(clip.z / clip.w * .5 + .5, 0., .99998); }
`;

export const ZEN = `
const vec3 VIOLET = vec3(.36, .14, 1.);
float octagon(vec2 p, float r) {
  const vec3 k = vec3(-.9238795325, .3826834323, .4142135623);
  p = abs(p);
  p -= 2. * min(dot(vec2(k.x, k.y), p), 0.) * vec2(k.x, k.y);
  p -= 2. * min(dot(vec2(-k.x, k.y), p), 0.) * vec2(-k.x, k.y);
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
float glareEye(vec2 p, float side) {
  p.x *= side;
  p -= vec2(.40, .10);
  float lid = dot(p - vec2(0., .06), normalize(vec2(-.50, 1.)));
  float ball = length(p * vec2(1., 1.25)) - .255;
  return max(lid, ball);
}
float mouthLine(vec2 p) { vec2 q = abs(p - vec2(0., -.40)) - vec2(.10, .028); return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .012; }
vec2 zenSpot(vec3 rd, vec3 dir, float size, out float facing) {
  vec3 r = normalize(uRight - dir * dot(uRight, dir)), u = normalize(uUp - dir * dot(uUp, dir));
  facing = dot(rd, dir);
  return vec2(dot(rd, r), dot(rd, u)) / max(facing, .001) / size;
}
vec3 zenEclipse(vec2 p, float power) {
  float d = octagon(p, 1.), a = atan(p.y, p.x), l = length(p);
  vec2 c = vec2(cos(a), sin(a));
  float ray = layered(vec3(c * 3.2, l * .35 - uTime * .10), 4), fine = layered(vec3(c * 13., l * .5 - uTime * .2), 3);
  float e = max(d, 0.);
  float rim = exp(-e * 34.) * 2.6 + exp(-e * 9.) * .42;
  float corona = pow(ray * 1.5, 4.6) * exp(-e * 1.05) * .85 + pow(fine * 1.38, 7.) * exp(-e * .7) * .55 + exp(-e * .6) * .035;
  vec3 glow = mix(VIOLET * 1.25, vec3(1., .93, 1.08), exp(-e * 9.)) * rim + mix(VIOLET, vec3(.8, .6, 1.3), exp(-e * 2.2)) * corona;
  float inside = smoothstep(.012, -.012, d), eyes = min(glareEye(p, 1.), glareEye(p, -1.));
  vec3 face = vec3(.006, .003, .016) + vec3(.78, .62, 1.25) * (smoothstep(.012, -.012, eyes) * 2.1 + exp(-max(eyes, 0.) * 15.) * .10);
  return mix(glow, face, inside) * power;
}
uniform vec4 uZenLook;
float lash(vec2 p) {
  const vec2 end = vec2(.9799, .1994);
  p = vec2(abs(p.x), -p.y);
  return (end.y * p.x > end.x * p.y ? length(p - end * .147) : abs(length(p) - .147)) - .052;
}
vec4 zenFlat(vec2 p, float blur) {
  float open = uZenLook.y, tall = max(open, .02);
  vec2 turn = vec2(cos(uZenLook.x), sin(uZenLook.x)), q = p - uZenLook.zw, wide = vec2(q.x, (q.y - .10) / tall + .10);
  float d = octagon(vec2(dot(turn, p), turn.x * p.y - turn.y * p.x), 1.);
  float shut = lash(vec2(abs(q.x) - .288, q.y - .052)) + open * .3;
  float eyes = min(shut, min(glareEye(wide, 1.), glareEye(wide, -1.)) * tall + step(open, 0.));
  float mouth = mix(length((q + vec2(0., .304)) * vec2(1., 1.1)) - .072, mouthLine(q), open);
  vec3 c = mix(vec3(.036, .024, .107), vec3(.327, .198, 1.), smoothstep(-.075 - blur, -.075 + blur, d));
  c = mix(c, vec3(.672, .552, 1.), smoothstep(blur, -blur, min(eyes, mouth)));
  return vec4(c, smoothstep(blur, -blur, d));
}
`;

export const STARS = `
vec3 stars(vec3 rd) {
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) {
    float s = 90. + 70. * float(i);
    vec3 q = rd * s, id = floor(q), r = hash3(id + float(i) * 31.);
    float l = length(q - id - .2 - .6 * r);
    c += smoothstep(.16, .0, l) * step(.93, r.z) * mix(vec3(.7, .8, 1.), vec3(1., .85, .75), r.x) * (.25 + 1.6 * r.y * r.y);
  }
  return c;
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
float cloudy(vec3 q, float seed) { vec3 w = q * 2.6 + seed; w += .75 * (layered3(w + 3., 3) - .45); return layered(w * 1.55, 5); }
vec3 paintWorld(World b, int which, vec3 p, vec3 n, vec3 rd, float t) {
  vec3 m = normalize(p - b.center), q = vec3(dot(m, b.ax), dot(m, b.ay), dot(m, b.az));
  float angle = acos(clamp(dot(m, b.hit), -1., 1.)), rough = layered(q * 6. + b.seed, 3) - .45;
  float zone = b.hurt > 0. ? smoothstep(b.hurt, b.hurt * .12, angle + rough * .42) : 0.;
  vec4 split = zone > 0. ? cells(q * 12. + layered(q * 9., 2) * .9) : vec4(1., .5, .5, .5);
  vec4 spot = patchSpot(q, b.seed, b.spread);
  float level = log2(max(1., uPixel * t / b.radius * 1024. / b.spread.x / max(.25, -dot(n, rd))));
  float height = layered(q * 2.1 + b.seed, 5), sea = smoothstep(.482, .470, height) * (1. - spot.z * smoothstep(b.spread.x * .98, b.spread.x * .6, spot.w));
  vec3 ink = mapColor(which, spot.xy, level);
  vec3 deep = which == 0 ? vec3(.018, .085, .17) : vec3(.045, .095, .13);
  vec3 ground = mix(ink * 1.1, deep * mix(.6, 1.7, smoothstep(.36, .475, height)), sea);
  ground = mix(ground, vec3(.62, .56, .40), smoothstep(.030, .0, abs(height - .483)) * .30 * step(.01, sea) * (1. - spot.z));
  vec3 bump = layered3(q * 15. + 1.7, 4) - .47;
  vec3 nb = normalize(n + bump * .42 * (1. - sea) + (split.yzw - .5) * 1.05 * zone);
  float cloud = smoothstep(.47, .66, cloudy(q + vec3(uTime * .004, 0, 0), b.seed));
  cloud *= b.hurt > 0. ? smoothstep(b.hurt * .42, b.hurt, angle + rough * .3) : 1.;
  float ring = b.hurt > 0. ? exp(-pow((angle - b.hurt * 1.02 + rough * .12) / .035, 2.)) : 0.;
  cloud = clamp(cloud + ring * .85, 0., 1.);
  float facing = dot(nb, b.sun), day = smoothstep(-.06, .42, facing);
  vec3 warm = mix(vec3(1.), vec3(1.25, .62, .38), exp(-abs(facing - .06) * 9.) * .8);
  vec3 toHeart = -p;
  float far2 = dot(toHeart, toHeart), near = b.hot > 0. ? max(dot(nb, toHeart / sqrt(far2)) * .8 + .35, 0.) * 340. / (150. + far2) : 0.;
  vec3 heat = vec3(.72, .52, 1.35) * near * b.hot;
  vec3 seam = b.seam > 0. ? vec3(1.6, 1.25, 2.1) * exp(-abs(p.x) * .75) * b.seam * (.6 + .8 * noise(p * .7 + uTime)) : vec3(0);
  vec3 c = ground * (b.sunColor * day * warm + heat + vec3(.026, .024, .046));
  c += sea * b.sunColor * pow(max(dot(n, normalize(b.sun - rd)), 0.), 70.) * .7 * day;
  float crack = smoothstep(.17, .015, split.x) * zone, dark = smoothstep(.42, .0, split.x) * zone;
  c *= mix(1., .28 + split.y, zone * .85);
  vec3 fire = mix(vec3(1.5, .18, .02), vec3(1.7, .72, .22), smoothstep(.15, .6, zone));
  fire = mix(fire, vec3(1.7, 1.35, 2.), smoothstep(.62, 1., zone));
  c += fire * (crack * 3. * zone + dark * .2 * zone) + seam;
  vec3 g = q * 52., id = floor(g), r = hash3(id + b.seed);
  float town = smoothstep(.30, .0, length(g - id - .25 - .5 * r)) * step(.80, r.x) * smoothstep(.40, .62, layered(q * 6. + 3., 3)) * (1. - sea);
  c += vec3(1., .62, .26) * town * 2.2 * step(r.z, b.lamps) * (1. - smoothstep(-.12, .10, facing)) * (1. - zone);
  float burning = 0.;
  if (b.burn > 0.) {
    float f = layered(q * 9. + vec3(0, uTime * .12, 0), 4);
    burning = smoothstep(b.burn, b.burn * .35, angle + (f - .45) * 1.1);
    float vein = cells(q * 22.).x;
    c *= 1. - burning * .55;
    c += vec3(1.5, .42, .07) * burning * (smoothstep(.16, .01, vein) * .95 * burning + pow(f * 1.45, 5.) * .8);
  }
  vec3 puff = vec3(.92, .94, 1.) * (b.sunColor * smoothstep(-.10, .5, dot(n, b.sun)) * warm + heat * 1.1 + vec3(.020, .020, .040));
  c = mix(c, puff, cloud * .86 * (1. - burning * .8));
  float lit = smoothstep(-.35, .45, dot(m, b.sun)), edge = pow(max(1. - max(dot(n, -rd), 0.), 0.), 3.);
  return c + b.air * b.sunColor * lit * edge * .85;
}
vec3 seeWorld(vec3 back, vec3 ro, vec3 rd, World b, int which, inout float far) {
  vec3 oc = ro - b.center;
  float along = -dot(oc, rd);
  if (along <= 0.) return back;
  vec3 closest = oc + rd * along;
  float d = length(closest), lit = smoothstep(-.35, .45, dot(closest / d, b.sun));
  back += b.air * b.sunColor * lit * exp(-max(d - b.radius, 0.) / (b.radius * .020)) * .55 * step(b.radius, d);
  float cover = clamp((b.radius - d) / (uPixel * along) + .5, 0., 1.);
  if (cover <= 0.) return back;
  float t = along - sqrt(max(b.radius * b.radius - d * d, 0.));
  vec3 p = ro + rd * t, n = normalize(p - b.center);
  far = min(far, t);
  return mix(back, paintWorld(b, which, p, n, rd, t), cover);
}
void face(inout World b, vec3 toward) { b.az = normalize(toward); b.ax = normalize(cross(vec3(0, 1, 0), b.az)); b.ay = cross(b.az, b.ax); }
`;
