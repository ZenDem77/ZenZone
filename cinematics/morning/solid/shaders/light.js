export const SAFE_NOISE = `
vec3 mixed(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float speckle(vec2 spot) { return fract(52.9829189 * fract(dot(spot + 5.588238 * mod(floor(uTime * 60.), 64.), vec2(.06711056, .00583715)))); }
vec2 spiral(int index, int count, float turn) {
  float reach = sqrt((float(index) + .5) / float(count)), angle = float(index) * 2.39996323 + turn;
  return reach * vec2(cos(angle), sin(angle));
}
`;

export const SHADE = `
precision highp sampler2DArray;
precision highp sampler2DArrayShadow;
uniform sampler2DArrayShadow uShade;
uniform sampler2DArray uShadeDepth;
uniform mat4 uShadeNear, uShadeFar, uShadeLamp;
uniform vec4 uNearSize, uFarSize, uLampSize;
float distanceOf(float depth) { return uLampSize.x * uLampSize.y / (uLampSize.y - depth * (uLampSize.y - uLampSize.x)); }
float softened(vec3 s, float layer, float reach, float turn) {
  float sum = 0.;
  for (int i = 0; i < 16; i++) sum += texture(uShade, vec4(s.xy + spiral(i, 16, turn) * reach, layer, s.z));
  return sum / 16.;
}
float straightShade(mat4 view, vec4 size, float layer, vec3 p, float turn) {
  vec3 s = (view * vec4(p, 1.)).xyz * .5 + .5;
  vec2 brink = abs(s.xy - .5);
  float inside = smoothstep(.5, .45, max(brink.x, brink.y)) * step(s.z, 1.);
  if (inside <= 0.) return 1.;
  float found = 0., sum = 0., search = size.z * 14. / size.x;
  for (int i = 0; i < 8; i++) {
    float depth = textureLod(uShadeDepth, vec3(s.xy + spiral(i, 8, turn) * search, layer), 0.).r;
    float hit = step(depth, s.z);
    found += hit;
    sum += depth * hit;
  }
  if (found < .5) return 1.;
  float gap = max(s.z - sum / found, 0.) * size.y;
  return mix(1., softened(s, layer, max(size.w, gap * size.z) / size.x, turn), inside);
}
float sunShade(vec3 p, vec3 n, float turn) {
  vec3 near = (uShadeNear * vec4(p, 1.)).xyz;
  if (max(abs(near.x), abs(near.y)) < .9) return min(straightShade(uShadeNear, uNearSize, 0., p + n * .035, turn), 1.);
  return straightShade(uShadeFar, uFarSize, 1., p + n * .22, turn);
}
float lampShade(vec3 p, vec3 n, float turn) {
  if (uLampSize.w <= 0.) return 1.;
  vec4 clip = uShadeLamp * vec4(p + n * .05, 1.);
  if (clip.w < .2) return 1.;
  vec3 s = clip.xyz / clip.w * .5 + .5;
  vec2 brink = abs(s.xy - .5);
  float inside = smoothstep(.5, .4, max(brink.x, brink.y));
  if (inside <= 0. || s.z >= 1.) return 1.;
  float here = clip.w, search = uLampSize.z * .22, found = 0., sum = 0.;
  for (int i = 0; i < 8; i++) {
    float depth = distanceOf(textureLod(uShadeDepth, vec3(s.xy + spiral(i, 8, turn) * search, 2.), 0.).r);
    float hit = step(depth, here - .06);
    found += hit;
    sum += depth * hit;
  }
  if (found < .5) return 1.;
  float wall = sum / found, reach = clamp(uLampSize.z * (here - wall) / wall / here, .002, .09);
  return mix(1., softened(vec3(s.xy, s.z - .00002), 2., reach, turn), inside * uLampSize.w);
}
`;

export const LAMPS = `
uniform vec4 uDoor, uGate, uWisp, uFire, uLampOwner;
uniform vec3 uDoorLight, uWispLight, uFireLight;
uniform vec4 uFolk[10];
uniform float uFolkCount;
float beam(vec3 p) {
  float k = uDoor.z / (uDoor.z - min(p.z, 0.));
  vec2 q = (mix(uDoor.xy, p.xy, k) - uGate.xy) / max(uGate.zw, vec2(.04));
  return smoothstep(1.3, .72, length(q)) * smoothstep(.6, -.2, p.z);
}
float reached(vec3 to, vec3 n) { return max(dot(n, to) * .82 + .18, 0.); }
vec3 doorLight(vec3 p, vec3 n, float shade) {
  if (uDoor.w <= 0.) return vec3(0);
  vec3 straight = vec3(uDoor.xy, uDoor.z) - p, wide = vec3(uDoor.xy, -.3) - p;
  float a = dot(straight, straight), b = dot(wide, wide);
  float through = beam(p) * reached(straight / sqrt(a), n) * mix(1., shade, uLampOwner.x) / (a * .55 + 3.);
  return uDoorLight * uDoor.w * (through + uLampOwner.z * reached(wide / sqrt(b), n) * mix(1., shade, uLampOwner.x * .5) / (b + 2.));
}
vec3 wispLight(vec3 p, vec3 n, float shade) {
  if (uWisp.w <= 0.) return vec3(0);
  vec3 to = uWisp.xyz - p;
  float d = dot(to, to);
  return uWispLight * uWisp.w * reached(to / sqrt(d), n) * mix(1., shade, uLampOwner.y) / (d + 1.4);
}
vec3 fireLight(vec3 p, vec3 n) {
  if (uFire.w <= 0.) return vec3(0);
  vec3 to = uFire.xyz - p;
  float d = dot(to, to), far = sqrt(d), open = 1.;
  if (d < 420.) for (int i = 0; i < 10; i++) {
    if (float(i) >= uFolkCount) break;
    vec3 heart = uFolk[i].xyz - p;
    float along = clamp(dot(heart, to / far), 0., far), gap = length(heart - to / far * along);
    open *= along <= 0. ? 1. : smoothstep(uFolk[i].w * .72, uFolk[i].w * (1. + along * .1), gap);
  }
  return uFireLight * uFire.w * reached(to / far, n) * open / (d + 2.2);
}
vec3 lamps(vec3 p, vec3 n, float shade) { return doorLight(p, n, shade) + wispLight(p, n, shade) + fireLight(p, n); }
float folkRest(vec3 p, vec3 n) {
  float open = 1.;
  for (int i = 0; i < 10; i++) {
    if (float(i) >= uFolkCount) break;
    vec3 to = uFolk[i].xyz - p;
    float d = length(to), size = uFolk[i].w;
    open *= 1. - clamp(dot(n, to / d) * .5 + .5, 0., 1.) * min(1., size * size / (d * d)) * .8;
  }
  return open;
}
`;

export const HAZE = `
uniform vec3 uHazeColor, uFarColor, uSun;
uniform float uHaze;
uniform vec3 uMist;
vec3 airColor(vec3 dir) {
  float s = max(dot(dir, uSun), 0.);
  return mix(uFarColor, uHazeColor, .16 + .34 * pow(s, 2.) + .5 * pow(s, 9.));
}
vec3 hazy(vec3 c, vec3 p, vec3 eye) {
  vec3 to = p - eye;
  float far = length(to), fall = to.y * uMist.y;
  float low = uMist.x * exp(-uMist.y * (eye.y - uMist.z)) * far * (abs(fall) > 1e-3 ? (1. - exp(-fall)) / fall : 1.);
  float thick = 1. - exp(-far * uHaze - min(low, 6.));
  return mix(c, airColor(to / far), thick);
}
`;
