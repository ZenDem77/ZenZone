import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { AGX, DEPTH } from '../../../morning/solid/shaders/air.js';

export const INK = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uGlow, uMarks;
uniform float uExposure, uCut, uSeed, uLine, uDetail;
uniform vec2 uFocus, uPrint;
uniform vec3 uShape;
uniform vec4 uBurst, uFine, uFront, uDots;
uniform vec3 uPaper, uLight, uDark, uSoft, uFaint, uStroke, uOutline, uHalo, uMark, uHot;
${NOISE}${DEPTH}${AGX}
const float TAU = 6.2831853;
const vec2 SCREEN = vec2(1.7778, 1.), FLAT = vec2(.5625, 1.);
float value(vec2 spot) {
  vec3 seen = textureLod(uTexture, clamp(spot, .0005, .9995), 0.).rgb + textureLod(uGlow, spot, 0.).rgb * .3;
  return dot(agx(seen * uExposure), vec3(.30, .52, .18));
}
float body(vec2 spot) { return smoothstep(.75, .25, textureLod(uTexture, clamp(spot, .0005, .9995), 0.).a); }
float faceAt(vec2 spot) {
  float mask = textureLod(uTexture, clamp(spot, .0005, .9995), 0.).a;
  return smoothstep(.07, .13, mask) * smoothstep(.36, .28, mask);
}
vec2 shape(vec2 spot, float reach, float level) {
  vec2 sum = vec2(0);
  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 2.39996, far = sqrt((float(i) + .5) / 12.) * reach;
    sum += textureLod(uMarks, vec2(spot.x, 1. - spot.y) + vec2(cos(angle), sin(angle)) * far * FLAT, level).rg;
  }
  return pow(sum / 12., vec2(.4545));
}
float strokes(vec2 p, vec4 kind, float seed) {
  float far = length(p), cell = (atan(p.y, p.x) / TAU + .5) * kind.x + (noise(vec3(p * 2.1, seed)) - .5) * .5, best = 0.;
  float soft = .0024 * kind.x / (max(far, .05) * TAU);
  for (int k = -1; k <= 1; k++) {
    float id = floor(cell) + float(k);
    vec3 r = hash3(vec3(mod(id, kind.x), seed, kind.x));
    float start = kind.y * (.72 + r.y * r.y * 1.5), along = far - start;
    if (along <= 0.) continue;
    float across = cell - (id + .5 + (r.x - .5) * .9), reach = kind.z * (.12 + r.z * r.z) * smoothstep(0., .75, along);
    reach *= .78 + .44 * noise(vec3(far * 11., r.x * 31., seed));
    float bristle = noise(vec3(across / max(kind.z, .01) * 16. + r.x * 40., far * 2.6, seed + 5.));
    float dry = smoothstep(.56, .66, bristle) * kind.w * smoothstep(.55, .0, along) + smoothstep(.70, .76, bristle) * kind.w;
    best = max(best, smoothstep(reach + soft, reach - soft, abs(across)) * (1. - clamp(dry, 0., 1.)));
  }
  return best;
}
float drops(vec2 p, float rows, float near, float amount, float seed) {
  float far = max(length(p), 1e-4), best = 0.;
  vec2 u = vec2(atan(p.y, p.x), log(far)) / TAU * rows;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 cell = floor(u) + vec2(x, y);
    vec3 r = hash3(vec3(mod(cell.x, rows), cell.y + 32., seed));
    if (r.z > amount) continue;
    vec2 middle = cell + .5 + (r.xy - .5) * .7;
    float wide = fract(r.z * 53.), size = (.05 + .36 * wide * wide * wide) * smoothstep(near, near * 1.7, exp(middle.y * TAU / rows));
    best = max(best, smoothstep(size + .02, size - .02, length((u - middle) * vec2(1., .42)) * (.72 + .8 * noise(vec3((u - middle) * 5. + r.xy * 30., seed)))));
  }
  return best;
}
float krackle(vec2 at, float size, float seed) {
  vec2 grid = at / size;
  float best = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 cell = floor(grid) + vec2(x, y);
    vec3 r = hash3(vec3(cell, seed));
    vec2 middle = cell + .5 + (r.xy - .5) * .8, spot = middle * size / SCREEN;
    vec2 near = pow(textureLod(uMarks, vec2(spot.x, 1. - spot.y), 5.).rg, vec2(.4545));
    float grown = (.15 + .85 * r.z) * smoothstep(.10, .55, max(near.r, near.g)) * .72;
    best = max(best, smoothstep(grown + .05, grown - .05, length(grid - middle)));
  }
  return best;
}
float dots(vec2 at, float tone) {
  vec2 grid = mat2(.8, -.6, .6, .8) * at / .0142;
  float size = sqrt(clamp(tone, 0., 1.)) * .66;
  return smoothstep(size + .09, size - .09, length(fract(grid) - .5)) * step(.02, tone);
}
void main() {
  vec2 at = vSpot * SCREEN, from = at - uFocus * SCREEN;
  vec2 spot = vSpot + (noise3(vec3(at * 3.2, uSeed)).xy - .5) * .0075 * FLAT;
  float far = length(from), angle = atan(from.y, from.x);
  float press = noise(vec3(at * 6., uSeed + 3.)), reach = uLine * (.45 + 1.5 * press * press);
  float inside = body(spot), away = awayAt(spot), big = inside, small = inside, ring = inside, fold = 0., face = faceAt(spot), rim = face;
  for (int i = 0; i < 6; i++) {
    vec2 way = vec2(cos(float(i) * .5236), sin(float(i) * .5236)) * FLAT;
    vec2 a = spot + way * reach, b = spot - way * reach;
    float ba = body(a), bb = body(b);
    big = max(big, max(ba, bb));
    small = min(small, min(ba, bb));
    ring = max(ring, max(body(spot + way * reach * 3.1), body(spot - way * reach * 3.1)));
    rim = max(rim, max(faceAt(spot + way * .0062), faceAt(spot - way * .0062)));
    float first = awayAt(a), second = awayAt(b);
    fold = max(fold, abs(first + second - 2. * away) / min(away, min(first, second)));
  }
  float edge = big - small, crease = smoothstep(.05, .10, fold) * inside;
  vec2 px = vec2(.0016) * FLAT;
  float here = value(spot), painted = length(vec2(value(spot + vec2(px.x, 0.)) - value(spot - vec2(px.x, 0.)), value(spot + vec2(0., px.y)) - value(spot - vec2(0., px.y))));
  float sky = step(200., away);
  float bristles = noise(vec3(at.x * 13. + at.y * 9., at.y * 95. - at.x * 60., uSeed)) - .5, tooth = noise(vec3(at * 95., 3.)) - .5;
  float ink = here + bristles * .16 + tooth * .10;

  vec3 color = uPaper;
  vec2 print = spot + uPrint;
  float shade = value(print), ground = 1. - step(200., awayAt(print));
  float tone = ground * (1. - smoothstep(.0, .5, shade)) * .8 + smoothstep(.35, 1.15, far) * .5;
  color = mix(color, uFaint, dots(at + uPrint, tone * uDots.z));
  color = mix(color, uFaint, strokes(from + uPrint * SCREEN, uFine, uSeed + 11.));
  color = mix(color, uSoft, smoothstep(.10, .22, fold) * (1. - inside) * (1. - sky) * .8 * uDetail);
  color = mix(color, uStroke, strokes(from, uBurst, uSeed));

  float rough = (noise(vec3(at * 34., uSeed)) - .5) * uShape.x + (noise(vec3(angle * 26., far * 5., uSeed + 1.)) - .5) * uShape.x;
  vec2 field = shape(spot, .016, 1.), torn = field + rough * smoothstep(.0, .12, field), wash = shape(spot, .17, 4.);
  float mark = smoothstep(.46, .54, torn.r), blast = smoothstep(.46, .54, torn.g), cracks = uDots.x > 0. ? krackle(at, .036, uSeed + 2.) * uDots.x : 0.;
  float streaked = smoothstep(.60, .70, noise(vec3(angle * 40., far * 2.2, uSeed + 8.)));
  if (uShape.z > 0.) {
    color = mix(color, uSoft, smoothstep(.12, .62, wash.g * (1. + rough * 1.6)) * .85);
    color = mix(color, uHot, cracks);
    color = mix(color, uSoft, smoothstep(.20, .28, torn.g));
    color = mix(color, mix(uMark, uHot, streaked * smoothstep(1., .72, field.g)), blast);
  }
  vec3 marked = mix(uMark, uHot, streaked * .9 * smoothstep(.98, .80, field.r));
  if (uShape.y < .5) {
    color = mix(color, uSoft, cracks * (1. - uShape.z));
    color = mix(color, uHalo, smoothstep(.14, .22, torn.r));
    color = mix(color, marked, mark);
  }

  float lit = smoothstep(uCut - .02, uCut + .02, ink), middle = smoothstep(uCut * .42, uCut * .9, ink) * (1. - lit);
  float stripe = abs(fract((at.x + at.y * .62) * 62. + noise(vec3(at * 8., 1.)) * 1.2) - .5) * 2.;
  float hatch = smoothstep(1. - middle, 1.12 - middle, stripe) * step(.03, middle);
  vec3 skin = mix(mix(uDark, uSoft, hatch), uLight, lit);
  skin = mix(skin, uOutline, smoothstep(.16, .34, painted) * .9);
  skin = mix(mix(skin, uDark, rim), uLight, face);
  color = mix(color, uHalo, ring * (1. - big));
  color = mix(color, skin, inside);
  color = mix(color, uOutline, max(edge, crease * .95));

  if (uShape.y > .5) {
    color = mix(color, uSoft, smoothstep(.18, .75, wash.r) * uDots.y * .7);
    color = mix(color, uHot, cracks);
    color = mix(color, uHalo, smoothstep(.14, .22, torn.r));
    color = mix(color, marked, mark);
  }
  color = mix(color, uStroke, strokes(from, uFront, uSeed + 21.));
  color = mix(color, uStroke, drops(from, 26., uFront.y * .55, uDots.w, uSeed + 4.));
  oColor = vec4(color * (1. - .07 * noise(vec3(at * 340., 7.))), 1.);
}`;
