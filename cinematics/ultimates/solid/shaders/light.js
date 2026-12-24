import { SAFE_NOISE, SHADE } from '../../../morning/solid/shaders/light.js';

export const FLAT_SHARE = 'uniform float uPlain;';

export const LIGHT = `
uniform float uTime;
${SAFE_NOISE}${SHADE}
uniform vec3 uKey, uKeyColor, uAmbient, uBounce, uHazeColor;
uniform vec4 uLamp[3], uFoes[12];
uniform vec3 uLampColor[3];
uniform float uFoeCount, uHaze;
float keyShade(vec3 p, vec3 n, float turn) {
  vec3 near = (uShadeNear * vec4(p, 1.)).xyz;
  if (max(abs(near.x), abs(near.y)) > .97) return 1.;
  return straightShade(uShadeNear, uNearSize, 0., p + n * .035, turn);
}
float foeShade(vec3 p, vec3 lamp) {
  vec3 to = lamp - p;
  float far = length(to), open = 1.;
  vec3 dir = to / max(far, .001);
  for (int i = 0; i < 12; i++) {
    if (float(i) >= uFoeCount) break;
    vec3 heart = uFoes[i].xyz - p;
    float along = clamp(dot(heart, dir), 0., far), gap = length(heart - dir * along), size = uFoes[i].w;
    open *= along <= 0. ? 1. : smoothstep(size * .6, size * (1.05 + along * .07), gap);
  }
  return open;
}
float restShade(vec3 p) {
  float open = 1.;
  for (int i = 0; i < 12; i++) {
    if (float(i) >= uFoeCount) break;
    vec3 to = uFoes[i].xyz - p;
    float size = uFoes[i].w;
    open *= 1. - .62 * exp(-dot(to.xz, to.xz) / (size * size) * 1.1) * smoothstep(size * 4., size * .7, to.y);
  }
  return open;
}
vec3 lampLight(vec3 p, vec3 n, float soft, bool shaded) {
  vec3 sum = vec3(0);
  for (int i = 0; i < 3; i++) {
    if (uLamp[i].w <= 0.) continue;
    vec3 to = uLamp[i].xyz - p;
    float d = dot(to, to), facing = max(dot(n, to / sqrt(d + .001)) * (1. - soft) + soft, 0.);
    float open = shaded && i == 0 ? foeShade(p, uLamp[i].xyz) : 1.;
    sum += uLampColor[i] * uLamp[i].w * facing * open / (d + 2.5);
  }
  return sum;
}
vec3 rolled(vec3 c, float most) {
  float level = max(c.r, max(c.g, c.b));
  return level > most ? c * (most + log(1. + level - most)) / level : c;
}
vec3 hazed(vec3 c, vec3 p, vec3 eye) { return mix(uHazeColor, c, exp(-pow(length(p - eye) * uHaze, 1.6))); }
`;
