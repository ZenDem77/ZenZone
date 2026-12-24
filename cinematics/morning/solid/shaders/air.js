import { CAMERA, HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { HAZE, LAMPS, SAFE_NOISE, SHADE } from './light.js';

export const DEPTH = `
uniform sampler2D uDepth;
uniform vec2 uClip;
float awayAt(vec2 spot) {
  float depth = textureLod(uDepth, spot, 0.).r;
  return 2. * uClip.x * uClip.y / (uClip.y + uClip.x - (depth * 2. - 1.) * (uClip.y - uClip.x));
}
`;

export const AIR = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
${CAMERA}${NOISE}${SAFE_NOISE}${SHADE}${LAMPS}${HAZE}${DEPTH}
uniform vec3 uSunColor;
uniform vec4 uAirSet;
vec3 pointAt(vec2 spot, float away) { vec2 s = (spot * 2. - 1.) * uLens; return (uForward + uRight * s.x + uUp * s.y) * away; }
float sheltered(vec2 spot, float away, float turn) {
  if (away > 140.) return 1.;
  vec2 px = 1. / vec2(textureSize(uDepth, 0));
  vec3 p = pointAt(spot, away);
  float l = awayAt(spot - vec2(px.x, 0.)), r = awayAt(spot + vec2(px.x, 0.)), b = awayAt(spot - vec2(0., px.y)), t = awayAt(spot + vec2(0., px.y));
  vec3 dx = abs(l - away) < abs(r - away) ? p - pointAt(spot - vec2(px.x, 0.), l) : pointAt(spot + vec2(px.x, 0.), r) - p;
  vec3 dy = abs(b - away) < abs(t - away) ? p - pointAt(spot - vec2(0., px.y), b) : pointAt(spot + vec2(0., px.y), t) - p;
  vec3 n = normalize(cross(dx, dy));
  float radius = uAirSet.w * (1. + away * .025), sum = 0.;
  vec2 size = vec2(radius / (away * uLens.x), radius / (away * uLens.y)) * .5;
  size *= min(1., .12 / max(size.y, 1e-4));
  for (int i = 0; i < 12; i++) {
    vec2 at = spot + spiral(i, 12, turn) * size;
    vec3 to = pointAt(at, awayAt(at)) - p;
    float d = dot(to, to), up = dot(to, n) - .02 * away * .1;
    sum += max(up / sqrt(d + .0001) - .08, 0.) * smoothstep(radius * radius * 2., 0., d);
  }
  return clamp(1. - sum / 12. * 2.1, 0., 1.);
}
void main() {
  float grain = speckle(gl_FragCoord.xy), away = awayAt(vSpot), turn = grain * 6.2832;
  vec3 ray = pointAt(vSpot, 1.), dir = normalize(ray);
  float reach = min(away * length(ray), uAirSet.y), s = max(dot(dir, uSun), 0.);
  float glow = .10 + .9 * pow(s, 3.) + 2.2 * pow(s, 18.);
  vec3 sum = vec3(0);
  for (int i = 0; i < 26; i++) {
    float from = (float(i) + grain) / 26., t = reach * from * from, wide = reach * 2. * from / 26.;
    vec3 p = uEye + dir * t;
    float thick = uAirSet.x * (.55 + .9 * noise(p * vec3(.16, .3, .16) + vec3(uTime * .12, 0., uTime * .05))) * (1. + 1.4 * exp(-max(p.y, 0.) * .5));
    vec3 light = vec3(0);
    if (uSunColor.r + uSunColor.b > .02) {
      vec3 near = (uShadeNear * vec4(p, 1.)).xyz;
      bool close = max(abs(near.x), abs(near.y)) < .96;
      vec3 at = close ? near * .5 + .5 : (uShadeFar * vec4(p, 1.)).xyz * .5 + .5;
      float lit = max(abs(at.x - .5), abs(at.y - .5)) < .5 ? texture(uShade, vec4(at.xy, close ? 0. : 1., at.z)) : 1.;
      light += uSunColor * lit * glow * .34;
    }
    if (uDoor.w > 0. || uWisp.w > 0.) {
      float lit = 1.;
      if (uLampSize.w > 0.) {
        vec4 clip = uShadeLamp * vec4(p, 1.);
        vec3 at = clip.xyz / max(clip.w, .01) * .5 + .5;
        if (clip.w > .6 && max(abs(at.x - .5), abs(at.y - .5)) < .5) lit = mix(1., texture(uShade, vec4(at.xy, 2., at.z)), uLampSize.w);
      }
      vec3 toDoor = uDoor.xyz - p, toWisp = uWisp.xyz - p;
      light += uDoorLight * uDoor.w * beam(p) * mix(1., lit, uLampOwner.x) * 1.5 / (dot(toDoor, toDoor) * .5 + 9.);
      light += uWispLight * uWisp.w * mix(1., lit, uLampOwner.y) * .9 / (dot(toWisp, toWisp) + .8);
    }
    if (uFire.w > 0.) { vec3 to = uFire.xyz - p; light += uFireLight * uFire.w * .5 / (dot(to, to) + 1.5); }
    sum += light * thick * wide * exp(-t * uAirSet.x * .5);
  }
  oColor = vec4(min(sum, vec3(12.)), mix(1., sheltered(vSpot, away, turn), uAirSet.z));
}`;

export const SOFTEN = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uAir;
uniform vec2 uAlong;
${DEPTH}
void main() {
  float here = awayAt(vSpot), total = 0.;
  vec4 sum = vec4(0);
  for (int i = -4; i <= 4; i++) {
    vec2 at = vSpot + uAlong * float(i);
    float gap = abs(awayAt(at) - here) / (here * .06 + .05), weight = exp(-float(i * i) * .085) * max(1. - gap, .0001);
    sum += textureLod(uAir, at, 0.) * weight;
    total += weight;
  }
  oColor = sum / total;
}`;

export const BLEND = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uAir;
${DEPTH}
void main() {
  vec2 size = vec2(textureSize(uAir, 0)), at = vSpot * size - .5, base = floor(at), f = at - base;
  float here = awayAt(vSpot), total = 0.;
  vec4 air = vec4(0);
  for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) {
    vec2 spot = (base + vec2(x, y) + .5) / size;
    float weight = (x == 0 ? 1. - f.x : f.x) * (y == 0 ? 1. - f.y : f.y) / (.02 + abs(awayAt(spot) - here) / here) + 1e-5;
    air += textureLod(uAir, spot, 0.) * weight;
    total += weight;
  }
  air /= total;
  vec3 c = textureLod(uTexture, vSpot, 0.).rgb;
  float bright = dot(c, vec3(.3, .6, .1)), rest = mix(air.a, 1., smoothstep(.5, 2.4, bright));
  oColor = vec4(c * mix(vec3(rest), vec3(1.), .12 * vec3(.6, .8, 1.4)) + air.rgb, 1.);
}`;

export const FOCUS = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture;
uniform vec3 uFocus;
${DEPTH}
float blurAt(float away) { return clamp(abs(1. / uFocus.x - 1. / away) * uFocus.y, 0., uFocus.z); }
void main() {
  vec2 px = 1. / vec2(textureSize(uTexture, 0));
  float unit = 1. / (720. * px.y), here = awayAt(vSpot), own = blurAt(here), total = 1., reach = .7, angle = 0.;
  vec3 sum = textureLod(uTexture, vSpot, 0.).rgb;
  for (int i = 0; i < 24; i++) {
    if (reach > uFocus.z) break;
    vec2 at = vSpot + vec2(cos(angle), sin(angle)) * reach * px / unit;
    vec3 c = min(textureLod(uTexture, at, 0.).rgb, vec3(24.));
    float away = awayAt(at), size = blurAt(away);
    if (away > here) size = min(size, own * 2.);
    sum += mix(sum / total, c, smoothstep(reach - .6, reach + .6, size));
    total += 1.;
    reach += 1.15 / reach;
    angle += 2.39996323;
  }
  oColor = vec4(sum / total, 1.);
}`;

export const AGX = `
uniform float uPunch, uColor;
uniform vec3 uShadows, uLights;
vec3 agx(vec3 c) {
  const mat3 into = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
  const mat3 back = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
  c = clamp(log2(max(into * c, vec3(1e-10))), -12.47393, 4.026069);
  c = (c + 12.47393) / 16.5;
  vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  float luma = dot(c, vec3(.2126, .7152, .0722));
  c = pow(max(c, vec3(0.)), vec3(uPunch));
  c *= mix(uShadows, uLights, smoothstep(.1, .8, luma));
  luma = dot(c, vec3(.2126, .7152, .0722));
  c = luma + (c - luma) * uColor;
  return clamp(back * c, 0., 1.);
}
`;

export const GRADE = `${HEAD}
in vec2 vSpot;
out vec4 oColor;
uniform sampler2D uTexture, uGlow;
uniform float uTime, uExposure, uBloom, uEdge, uGrain, uSplit, uSharp;
uniform vec3 uFlareColor;
uniform vec4 uFlare;
${NOISE}${SAFE_NOISE}${DEPTH}
vec3 seen(vec2 spot) { return textureLod(uTexture, clamp(spot, .0005, .9995), 0.).rgb; }
${AGX}vec3 flare(vec2 spot) {
  if (uFlare.z <= 0.) return vec3(0);
  float open = 0.;
  for (int i = 0; i < 9; i++) {
    vec2 at = uFlare.xy + spiral(i, 9, .3) * vec2(.012, .021);
    open += step(uClip.y * .5, awayAt(clamp(at, .001, .999)));
  }
  open *= uFlare.z / 9.;
  if (open <= 0.) return vec3(0);
  vec2 wide = vec2(1.7778, 1.), to = (spot - uFlare.xy) * wide;
  float l = length(to), turn = atan(to.y, to.x);
  float star = pow(.5 + .5 * cos(turn * 6. + .4), 26.) * exp(-l * 7.) * .5 + exp(-abs(to.y) * 95.) * exp(-abs(to.x) * 3.2) * .4;
  vec3 sum = uFlareColor * (star + exp(-l * 4.6) * .16);
  vec2 line = vec2(.5) - uFlare.xy;
  for (int i = 0; i < 4; i++) {
    float along = i == 0 ? .55 : i == 1 ? 1.32 : i == 2 ? 1.7 : 2.25, size = i == 0 ? .05 : i == 1 ? .085 : i == 2 ? .035 : .15;
    float d = length((spot - uFlare.xy - line * along) * wide) / size;
    vec3 hue = i == 0 ? vec3(1., .55, .25) : i == 1 ? vec3(.55, .8, .6) : i == 2 ? vec3(.9, .45, .7) : vec3(.4, .5, 1.);
    sum += hue * (smoothstep(1., .82, d) * .25 + smoothstep(.16, .0, abs(d - .92)) * .4) * .055;
  }
  return sum * open;
}
void main() {
  vec2 middle = vSpot - .5, px = 1. / vec2(textureSize(uTexture, 0));
  float r2 = dot(middle, middle);
  vec2 shift = middle * r2 * uSplit;
  vec3 c = vec3(seen(vSpot + shift).r, seen(vSpot).g, seen(vSpot - shift).b);
  vec3 around = (seen(vSpot + vec2(px.x, 0.)) + seen(vSpot - vec2(px.x, 0.)) + seen(vSpot + vec2(0., px.y)) + seen(vSpot - vec2(0., px.y))) * .25;
  c = max(c + clamp((c - around) * uSharp, -c * .25, c * .25 + .02), 0.);
  c += textureLod(uGlow, vSpot, 0.).rgb * uBloom + flare(vSpot);
  c *= uExposure * (1. - r2 * uEdge);
  c = agx(c);
  float film = mixed(vec3(gl_FragCoord.xy, floor(uTime * 24.))).x - .5;
  oColor = vec4(c + film * uGrain * (1.15 - dot(c, vec3(.33))), 1.);
}`;
