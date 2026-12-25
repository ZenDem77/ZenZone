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
