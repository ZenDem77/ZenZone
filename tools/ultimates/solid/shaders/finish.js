import { HEAD, NOISE } from './common.js';

export const SHRINK = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uCut;
void main() {
  vec3 sum = vec3(0);
  float total = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    float weight = (2. - abs(float(x))) * (2. - abs(float(y)));
    vec3 color = min(textureLod(uTexture, vSpot + vec2(x, y) * uStep, 0.).rgb, vec3(40.));
    if (uCut > 0.) color *= smoothstep(uCut * .6, uCut * 1.6, max(color.r, max(color.g, color.b)));
    sum += color * weight;
    total += weight;
  }
  oColor = vec4(sum / total, 1.);
}`;

export const GROW = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec2 uStep;
uniform float uGain;
void main() {
  vec3 sum = vec3(0);
  float total = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    float weight = (2. - abs(float(x))) * (2. - abs(float(y)));
    sum += textureLod(uTexture, vSpot + vec2(x, y) * uStep, 0.).rgb * weight;
    total += weight;
  }
  oColor = vec4(sum / total * uGain, 1.);
}`;

export const LENS_PASS = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uGlow;
uniform float uTime, uExposure, uPlain, uBloom, uEdge, uGrain, uSplit, uRush, uGray, uInk, uCut;
uniform vec2 uCenter;
uniform vec4 uRing, uVeil;
uniform vec3 uTint, uPaper, uLine, uHalf;
${NOISE}
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 seen(vec2 spot) { return textureLod(uTexture, clamp(spot, .001, .999), 0.).rgb; }
vec3 split(vec2 spot, vec2 shift) { return vec3(seen(spot + shift).r, seen(spot).g, seen(spot - shift).b); }
float value(vec2 spot) {
  vec3 c = film((seen(spot) + textureLod(uGlow, spot, 0.).rgb * .55) * uExposure);
  return dot(c, vec3(.30, .52, .18));
}
vec3 inked(vec2 spot) {
  vec2 px = 1. / vec2(textureSize(uTexture, 0));
  float here = value(spot), a = value(spot + px * vec2(1.6, 0.)), b = value(spot - px * vec2(1.6, 0.)), c = value(spot + px * vec2(0., 1.6)), d = value(spot - px * vec2(0., 1.6));
  float line = smoothstep(.10, .26, length(vec2(a - b, c - d)));
  vec2 at = spot * vec2(1.7778, 1.);
  float tooth = (noise(vec3(at * 95., 3.)) - .5) * .16;
  float light = smoothstep(uCut - .02, uCut + .02, here + tooth * .55);
  float stripe = abs(fract((at.x + at.y * .62) * 62. + noise(vec3(at * 9., 1.)) * 1.2) - .5) * 2.;
  float middle = smoothstep(uCut * .34, uCut * .98, here) * (1. - light);
  float hatch = smoothstep(1. - middle * 1.15, 1. - middle * 1.15 + .16, stripe) * step(.02, middle);
  vec3 color = mix(uPaper, uLine, light);
  color = mix(color, uHalf, hatch * .95);
  return mix(color, mix(uLine, uPaper, light), line * .85);
}
void main() {
  vec2 spot = vSpot, away = spot - uCenter, wide = away * vec2(1.7778, 1.);
  float far = length(wide);
  if (uRing.w > 0.) spot += normalize(away + 1e-5) * exp(-pow((far - uRing.x) / uRing.y, 2.)) * uRing.w * uRing.z;
  if (uInk > .5) { oColor = vec4(inked(spot), 1.); return; }
  vec2 middle = vSpot - .5;
  float r2 = dot(middle, middle);
  vec3 c;
  if (uRush > .0005) {
    float jitter = hash3(vec3(gl_FragCoord.xy, 3.)).x;
    c = vec3(0);
    for (int i = 0; i < 12; i++) {
      float share = (float(i) + jitter) / 12.;
      vec2 at = spot - away * share * uRush * smoothstep(.02, .55, far);
      c += split(at, middle * r2 * uSplit * (1. + share));
    }
    c /= 12.;
  } else c = split(spot, middle * r2 * uSplit);
  vec3 plain = pow(max(c, 0.), vec3(1. / 2.2));
  plain = mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += textureLod(uGlow, spot, 0.).rgb * uBloom;
  c *= uExposure * uTint * (1. - r2 * uEdge);
  float gray = dot(c, vec3(.25, .60, .15));
  c = mix(c, vec3(gray) * vec3(.92, .92, 1.10), uGray);
  c = pow(film(c), vec3(1. / 2.2));
  c = mix(c, c * c * (3. - 2. * c), .22);
  c += (hash3(vec3(gl_FragCoord.xy, floor(uTime * 24.))).x - .5) * uGrain;
  c = mix(c, clamp(plain, 0., 1.), uPlain);
  oColor = vec4(mix(c, uVeil.rgb, uVeil.a), 1.);
}`;
