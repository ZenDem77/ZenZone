import { CAMERA, HEAD, NOISE } from '../../worldEnd/solid/shaders/common.js';

export const DEEP_WATER = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uShore;
uniform vec3 uHeadAt, uSide, uTop, uFace;
uniform vec2 uWide;
uniform float uSize, uEyes, uPupil, uWave, uBreath, uClosed, uSteps, uFlakes;
${CAMERA}${NOISE}
const vec3 MOON = normalize(vec3(-.52, .60, -.60)), FILL = normalize(vec3(.42, .62, .66));
const vec3 EMBER = vec3(3.4, .20, .04), CORE = vec3(3.7, .92, .13), IRIS = vec3(.50, .012, .010);
const vec3 EYE = vec3(.243, .062, .345);
const float BALL = .102, REACH = 1.45;
float square(float x) { return x * x; }
float blend(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float carve(float a, float b, float k) { return -blend(-a, b, k); }
float egg(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 w = p - a, v = b - a; return length(w - v * clamp(dot(w, v) / dot(v, v), 0., 1.)) - r; }
vec3 intoHead(vec3 p) { p = (p - uHeadAt) / uSize; return vec3(dot(p, uSide), dot(p, uTop), dot(p, uFace)); }
float snout(vec3 q) {
  float t = clamp((q.z - .05) / .85, 0., 1.);
  float wide = mix(.262, .128, t * (1.35 - .35 * t)), top = mix(.150, .036, t * (.55 + .45 * t)), low = -.20;
  vec3 e = vec3(q.x - (wide - .108), abs(q.y - (top + low) * .5) - ((top - low) * .5 - .108), q.z - .800);
  return length(max(e, 0.)) + min(max(e.x, max(e.y, e.z)), 0.) - .108;
}
float nostril(vec3 q) {
  vec3 p = q - vec3(.066, .006, .856);
  return length(vec3((p.x * .8 + p.y * .6) * .62, (p.y * .8 - p.x * .6) * 1.9, p.z * .5));
}
float under(vec3 q) { return dot(q - vec3(.243, .136, .0), vec3(-.33, .944, .0)); }
float brow(vec3 q) { return rod(q, vec3(.092, .076, .650), vec3(.262, .152, .420), .032); }
float temple(vec3 q) {
  return rod(q, vec3(.262, .152, .420), vec3(.372, .150, .040), .036);
}
float skull(vec3 q) {
  q.x = sqrt(q.x * q.x + .0004);
  float d = egg(q - vec3(0., .01, -.46), vec3(.49, .238, .80));
  d = blend(d, egg(q - vec3(0., -.12, -1.10), vec3(.36, .235, .78)), .22);
  d = blend(d, egg(q - vec3(.165, .060, -.36), vec3(.270, .172, .56)), .16);
  d = blend(d, egg(q - vec3(.400, -.150, -.46), vec3(.270, .215, .50)), .14);
  d = blend(d, snout(q) * .92, .18);
  d = blend(d, rod(q, vec3(.120, .085, .58), vec3(.072, .034, .80), .018), .05);
  d = carve(d, max(length(q - EYE - vec3(.010, .0, .030)) - .110, under(q)), .02);
  d = blend(d, min(rod(q, vec3(.118, .000, .640), vec3(.262, .012, .460), .030), rod(q, vec3(.262, .012, .460), vec3(.366, .108, .285), .036)), .035);
  d = blend(blend(d, temple(q), .075), brow(q), .030);
  d += .010 * exp(-square(q.x / .020)) * smoothstep(.55, .0, q.z) * smoothstep(.0, .1, q.y);
  d += .030 * exp(-square(nostril(q) / .017));
  float pit = fract(q.z * 7.2) - .5;
  return d + .016 * exp(-(square(pit) * .040 + square(q.y + .050)) / .0007) * smoothstep(.46, .56, q.z) * smoothstep(.80, .70, q.z);
}
float ball(vec3 q) { q.x = abs(q.x); return max(length(q - EYE) - BALL, under(q) - .004); }
float sceneAt(vec3 p) { vec3 q = intoHead(p); return min(skull(q), ball(q)) * uSize; }
vec2 within(vec3 ro, vec3 rd) {
  vec3 w = ro - uHeadAt + uFace * .32 * uSize;
  float b = dot(w, rd), c = dot(w, w) - square(REACH * uSize), h = b * b - c;
  return h < 0. ? vec2(-1.) : vec2(max(-b - sqrt(h), 0.), -b + sqrt(h));
}
float march(vec3 ro, vec3 rd, float far, int steps) {
  vec2 span = within(ro, rd);
  float t = span.x, end = min(span.y, far);
  if (span.y <= 0.) return -1.;
  for (int i = 0; i < steps; i++) {
    float d = sceneAt(ro + rd * t);
    if (d < .0016 * t) return t;
    t += d * .82;
    if (t > end) break;
  }
  return -1.;
}
vec3 facing(vec3 p) {
  vec3 n = vec3(0.);
  for (int i = min(int(uSteps), 0); i < 4; i++) {
    vec3 e = vec3((i + 3 >> 1) & 1, i >> 1 & 1, i & 1) * 2. - 1.;
    n += e * sceneAt(p + e * .004);
  }
  return normalize(n);
}
float scale(vec2 u, out float id) {
  vec2 v = vec2(u.x + u.y, u.y - u.x), cell = floor(v), f = v - cell;
  id = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
  float tail = 1. - (f.x + f.y) * .5, edge = min(f.x, f.y), keel = 1. - smoothstep(.0, .16, abs(f.x - f.y));
  return (.30 + .70 * tail + .10 * keel * tail) * smoothstep(.0, .17, edge) * (.86 + .28 * id);
}
float hide(vec3 q, out float id) {
  float around = atan(q.x, q.y + .34), other;
  float fine = scale(vec2(around * 15., q.z * 19.), id), wide = scale(vec2(around * 7.5, q.z * 9.5 + .3), other);
  float front = smoothstep(.36, .60, q.z);
  id = mix(id, other, front);
  return mix(fine, wide * .8 + .1, front) * (1. - smoothstep(.60, .79, q.z)) + (noise(q * 46.) - .5) * .16;
}
vec3 shoreAt(vec3 d, float blur) {
  vec3 open_ = mix(vec3(.010, .015, .021), vec3(.026, .040, .054), smoothstep(.05, .75, d.y));
  if (d.z > -.05) return open_;
  vec2 u = vec2(d.x, max(d.y, 0.)) / -d.z / uWide;
  float a = abs(u.x) * 2.;
  a = a > 1. ? 1. - (a - 1.) * .6 : a;
  vec3 c = textureLod(uShore, vec2(.5 + sign(u.x) * clamp(a, 0., 1.) * .5, 1. - min(u.y, 1.)), blur).rgb;
  return mix(c * 1.5, open_, smoothstep(.55, 1., u.y) * smoothstep(-.7, -.05, d.z));
}
vec3 eyeAt(vec3 q, vec3 n, vec3 v) {
  vec3 gaze = normalize(uEye - (uHeadAt + (uSide * sign(q.x) * EYE.x + uTop * EYE.y + uFace * EYE.z) * uSize));
  vec3 side = normalize(cross(uTop, gaze)), over = cross(gaze, side);
  vec2 s = vec2(dot(n, side), dot(n, over));
  float r = length(s) / .92, slit = abs(s.x) / max(.92 * uPupil * max(1. - square((s.y + .06) / .58), 0.), .004);
  float fiber = noise(vec3(normalize(s + 1e-5) * 9., r * 2.2)), web = noise(vec3(s * 26., 3.));
  vec3 iris = mix(mix(CORE, EMBER, smoothstep(.06, .42, r)), IRIS, smoothstep(.62, 1.05, r)) * (.62 + .72 * fiber) * (.8 + .4 * web);
  iris *= smoothstep(.75, 1.2, slit) * mix(1., .10, smoothstep(.92, 1.12, r));
  float lid = smoothstep(.0, .060, skull(q));
  vec3 sky = shoreAt(reflect(-v, n), 3.) * (.06 + .94 * pow(1. - max(dot(n, v), 0.), 4.));
  vec3 gloss = vec3(.75, .88, 1.) * (pow(max(dot(n, normalize(FILL + v)), 0.), 420.) * 2.6 + pow(max(dot(n, normalize(MOON + v)), 0.), 90.) * .5);
  return iris * uEyes * (.25 + .75 * lid) + gloss + sky;
}
vec3 snakeAt(vec3 p, vec3 rd) {
  vec3 q = intoHead(p), n = facing(p), v = -rd, m = vec3(abs(q.x), q.yz);
  if (ball(q) < skull(q)) return eyeAt(q, normalize(p - uHeadAt - (uSide * sign(q.x) * EYE.x + uTop * EYE.y + uFace * EYE.z) * uSize), v);
  float id, other;
  float h = hide(q, id);
  vec2 e = vec2(.004, 0.);
  vec3 g = vec3(hide(q + e.xyy, other), hide(q + e.yxy, other), hide(q + e.yyx, other)) - h;
  g = (uSide * g.x + uTop * g.y + uFace * g.z) / e.x;
  vec3 s = normalize(n - (g - dot(g, n) * n) * .021);
  float wet = noise(q * vec3(13., 5., 9.) + vec3(0., uTime * .25, 0.)), damp = smoothstep(.16, .0, p.y) * .6;
  float dim = clamp(sceneAt(p + n * .10) / .10, 0., 1.) * clamp(.35 + sceneAt(p + n * .34) / .34 * .65, 0., 1.) * mix(.35, 1., smoothstep(.02, .42, h));
  float moon = max(dot(s, MOON), 0.), soft = max(dot(s, FILL) * .88 + .12, 0.);
  vec3 skin = mix(vec3(.0018, .0024, .0033), vec3(.0074, .0096, .0126), id * .8 + .2 * wet) * (.55 + .7 * h);
  vec3 c = skin * (vec3(2.6, 3.3, 4.1) * moon + vec3(.95, 1.2, 1.5) * soft + vec3(.05, .08, .11) * max(s.y, 0.));
  float edge = pow(clamp(1. - dot(s, v), 0., 1.), 4.);
  vec3 mirror = shoreAt(reflect(rd, s), 4.) * (.045 + .80 * edge) * (.7 + damp);
  float hue = dot(s, v) * 2.7 + id * .7;
  vec3 oil = .55 + .45 * cos(6.2832 * (hue * .3 + vec3(.55, .42, .26)));
  float tight = mix(38., 130., wet);
  c += mirror * mix(vec3(1.), oil * 1.5, .5);
  c += vec3(.62, .82, 1.) * pow(max(dot(s, normalize(MOON + v)), 0.), tight) * 1.9 * (.35 + .65 * wet + damp);
  c += mix(vec3(.55, .72, .88), oil, .35) * pow(max(dot(s, normalize(FILL + v)), 0.), tight * .55) * .12 * (.4 + .6 * wet + damp);
  c += vec3(.30, .46, .60) * pow(clamp(1. - dot(n, v), 0., 1.), 3.) * max(dot(n, MOON) + .15, 0.) * .55;
  vec3 at = vec3(EYE.x + .10, EYE.y + .015, EYE.z + .13) - m;
  vec3 lamp = uSide * sign(q.x) * at.x + uTop * at.y + uFace * at.z;
  c += EMBER * vec3(.030, .02, .02) * uEyes * max(dot(s, normalize(lamp)) * .8 + .2, 0.) / (1. + dot(at, at) * 130.);
  c *= mix(1., dim, .85);
  return c * smoothstep(.008, .026, nostril(m));
}
float ripple(vec2 p) {
  vec2 off = (p - uHeadAt.xz) * vec2(1., .72);
  float near = length(off), line = clamp(1. - square(uHeadAt.y / uSize - .02) * 7., 0., 1.), h = 0.;
  h += sin(near * 8.5 - uTime * 4.2) * exp(-max(near - .9, 0.) * .85) * uWave * .030 * line;
  float age = uTime - uClosed;
  if (age > 0.) {
    float front = near - age * 1.15;
    h += cos(front * 13.) * exp(-front * front * 5.5) * .055 * exp(-age * .55) * smoothstep(0., .2, age);
    h -= .05 * exp(-near * near * 7.) * exp(-age * 2.4);
  }
  h += (noise(vec3(p * vec2(1.3, 2.4), uTime * .32)) - .5) * .040;
  h += (noise(vec3(p * vec2(4.2, 7.), uTime * .55 + 9.)) - .5) * .013;
  return h + (noise(vec3(p * 15., uTime * .9)) - .5) * .0032;
}
vec3 waterAt(vec3 p, vec3 rd, float t, out vec3 bounce, out float shine) {
  float fine = .012 + t * .0024, calm = exp(-max(t - 5., 0.) * .055);
  float h = ripple(p.xz);
  vec3 n = normalize(vec3((h - ripple(p.xz + vec2(fine, 0.))) / fine * calm, 1., (h - ripple(p.xz + vec2(0., fine))) / fine * calm));
  bounce = reflect(rd, n);
  bounce.y = abs(bounce.y) + .002;
  shine = .035 + .90 * pow(clamp(1. - dot(n, -rd), 0., 1.), 3.4);
  vec3 c = vec3(.0016, .0036, .0056);
  c += vec3(.55, .74, .92) * pow(max(dot(bounce, normalize(vec3(-.20, .17, -1.))), 0.), 420.) * .8;
  vec3 down = refract(rd, n, .76);
  for (float k = -1.; k < 2.; k += 2.) {
    vec3 at = uHeadAt + (uSide * k * (EYE.x + .03) + uTop * EYE.y + uFace * (EYE.z + .10)) * uSize;
    if (at.y > .05) continue;
    vec3 w = at - p, off = w - down * max(dot(w, down), 0.);
    float deep = max(-at.y, 0.), soft = 1. + deep * 1.6;
    vec2 s = vec2(dot(off, uSide) * k, dot(off, uTop));
    s = vec2(s.x + s.y * .40, s.y - s.x * .40) / vec2(.215, .066) / soft;
    float lens_ = dot(s, s), slit = mix(smoothstep(.02, .10, abs(s.x)), 1., clamp(deep * 1.3, 0., 1.));
    c += (EMBER * .10 * exp(-dot(off, off) * 7.) + mix(EMBER, CORE, exp(-lens_ * 2.)) * .60 * exp(-lens_ * 1.3) * slit) * uEyes * exp(-deep * 1.7) * smoothstep(.06, -.05, at.y);
  }
  float touch = sceneAt(p + vec3(0., h * .5, 0.));
  if (length(p - uHeadAt) < REACH * uSize) c += vec3(.20, .29, .36) * (smoothstep(.055, .0, touch) * (.35 + .65 * noise(vec3(p.xz * 13., uTime * 1.1))) + .10 * smoothstep(.30, .0, touch) * noise(vec3(p.xz * 6., uTime * .7)));
  return c;
}
vec3 glareAt(vec3 ro, vec3 rd, float limit) {
  vec3 sum = vec3(0.);
  for (float k = -1.; k < 2.; k += 2.) {
    vec3 out_ = normalize(uSide * k * .55 + uTop * .1 + uFace * .8), at = uHeadAt + (uSide * k * EYE.x + uTop * EYE.y + uFace * EYE.z + out_ * BALL) * uSize, w = at - ro;
    float t = dot(w, rd);
    if (t < 0. || t > limit + .4 || at.y < -.02) continue;
    vec3 off = w - rd * t;
    float d = dot(off, off);
    sum += EMBER * (.012 * exp(-d * 20.) + .0045 * exp(-d * 2.6)) * smoothstep(-.02, .12, at.y);
  }
  return sum * uEyes;
}
float breathAt(vec3 ro, vec3 rd, float t) {
  if (uBreath <= 0. || uBreath >= 1.) return 0.;
  float sum = 0.;
  for (float k = -1.; k < 2.; k += 2.) {
    vec3 at = uHeadAt + (uSide * k * (.09 + .22 * uBreath) + uTop * (.03 + .10 * uBreath) + uFace * (.94 + .34 * uBreath)) * uSize;
    float along = min(dot(at - ro, rd), t), size = .07 + .46 * uBreath;
    vec3 off = ro + rd * along - at;
    sum += exp(-dot(off, off) / (size * size)) * smoothstep(.20, .62, layered(off * 3.4 + vec3(k * 3., -uTime * .5, uTime * .2), 3));
  }
  return sum * sin(uBreath * 3.1416) * (1. - .5 * uBreath);
}
float snowAt(vec2 spot) {
  float sum = 0.;
  vec2 p = (spot - .5) * vec2(uLens.x / uLens.y, 1.);
  for (float i = 0.; i < uFlakes; i++) {
    float big = 9. + i * 8.;
    vec2 u = p * big + vec2(uTime * (.22 + .05 * i) + sin(uTime * .5 + i) * .3, uTime * (1.15 + .12 * i)) + i * 17.3, cell = floor(u);
    vec3 pick = hash3(vec3(cell, i));
    if (pick.z > .34) continue;
    vec2 off = u - cell - .22 - pick.xy * .56;
    sum += smoothstep(.075 + .10 * pick.z, .0, length(off * vec2(1., .72))) * (.35 + .5 / (1. + i));
  }
  return sum;
}
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c;
  float water = rd.y < -.0004 ? -ro.y / rd.y : 90., hit = march(ro, rd, water, int(uSteps)), t = 90.;
  if (hit > 0.) {
    t = hit;
    c = snakeAt(ro + rd * hit, rd);
  } else if (water < 90.) {
    vec3 p = ro + rd * water, bounce;
    float shine, back;
    t = water;
    c = waterAt(p, rd, water, bounce, shine);
    back = march(p, bounce, 30., int(uSteps * .55));
    vec3 seen_ = back > 0. ? snakeAt(p + bounce * back, bounce) : shoreAt(bounce, 1.6) + glareAt(p, bounce, 90.) * .8;
    c += seen_ * shine;
    c = mix(c, shoreAt(vec3(rd.x, .012, rd.z), 4.) * .62, smoothstep(16., 70., water) * .7);
  } else c = shoreAt(rd, .9);
  c += glareAt(ro, rd, t);
  vec3 far = ro + rd * min(t, 26.);
  float fog = layered(vec3(rd.x * 5. + uTime * .035, rd.y * 34., uTime * .05), 3) * exp(-abs(rd.y + .006) * 21.);
  c += vec3(.050, .070, .088) * fog * smoothstep(7., 16., t);
  float low = layered(vec3(far.xz * .55 + vec2(uTime * .10, 0.), uTime * .07), 3);
  c += vec3(.026, .037, .047) * low * low * 1.7 * exp(-abs(rd.y + .055) * 15.) * smoothstep(4.8, 7., t);
  c += vec3(.075, .10, .12) * breathAt(ro, rd, t);
  c += vec3(.13, .17, .21) * snowAt(vSpot);
  oColor = vec4(max(c, 0.), 1.);
}`;
