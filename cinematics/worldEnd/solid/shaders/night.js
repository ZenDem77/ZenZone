import { CAMERA, HEAD, NOISE, STARS, WORLD, ZEN } from './common.js';

export const NIGHT_LIGHT = `
const float GLOBE = 900.;
const float AWAY_FROM_EXIT = .78, HOLE_DEPTH = .5;
vec2 continued(vec2 room) {
  vec2 mirrored = 1. - abs(fract(room * .5) * 2. - 1.);
  float past = max(-room.y, room.y - 1.);
  return vec2(mirrored.x, past > 0. ? AWAY_FROM_EXIT - abs(mod(past, AWAY_FROM_EXIT * 2.) - AWAY_FROM_EXIT) : mirrored.y);
}
uniform vec4 uZen, uOmen, uOmenGlow, uPools[3], uPoolColors[3];
uniform vec3 uOmenVeil;
uniform float uLit, uRed, uZenGlow, uDawn, uAfter;
vec3 pooled(vec3 seen, vec2 spot, vec4 pool, vec4 color) { return mix(seen, color.rgb, color.a * clamp((pool.w - length(spot - pool.xy)) / (pool.w - pool.z), 0., 1.)); }
vec3 omened(vec3 c, vec3 p) {
  if (uOmen.x + uOmen.y + uPoolColors[0].a <= 0.) return c;
  float far = length(p.xz - uZen.xz);
  vec3 seen = mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  for (int i = 0; i < 2; i++) seen = pooled(seen, p.xz, uPools[i], uPoolColors[i]);
  seen = mix(seen, uOmenVeil, uOmen.x * clamp((far - uOmen.z) / (uOmen.w - uOmen.z), 0., 1.)) + uOmenGlow.rgb * uOmen.y * max(1. - far / uOmenGlow.w, 0.);
  seen = pooled(seen, p.xz, uPools[2], uPoolColors[2]);
  return mix(seen / 12.92, pow((max(seen, 0.) + .055) / 1.055, vec3(2.4)), step(.04045, seen));
}
vec4 mistAt(vec3 ro, vec3 rd, float far) {
  float to = max(dot(rd, normalize(vec3(0., .395, -1.))), 0.), share = (1. - exp(-far * mix(.0065, .0020, smoothstep(4., 60., ro.y)))) * uLit * .92;
  return vec4(mix(vec3(.030, .016, .075) * (.5 + 1.8 * pow(to, 5.)), vec3(.16, .024, .030) * (.6 + .9 * pow(to, 4.)), uRed), share);
}
vec3 nightLight(vec3 p, vec3 n) {
  vec3 toZen = uZen.xyz - p;
  float far = length(toZen);
  vec3 sky = mix(vec3(.105, .110, .200), vec3(.30, .055, .075), uRed);
  vec3 glow = vec3(.62, .36, 1.6) * max(dot(n, toZen / far), 0.) * mix(26. / (26. + far * far), .55, uZenGlow);
  vec3 left = vec3(.03, .15, .13) * max(dot(n, normalize(vec3(-.74, .5, -1.))), 0.), right = vec3(.22, .10, .05) * max(dot(n, normalize(vec3(.70, .6, -1.))), 0.);
  return mix(vec3(1.) + glow * .5, sky + glow + (left + right) * uDawn + vec3(.62, .50, .92) * uAfter * (.4 + .6 * max(n.y, 0.)), uLit);
}
`;

export const NIGHT = `${HEAD}
in vec2 vSpot;
layout(location = 0) out vec4 oColor;
${CAMERA}${NOISE}${STARS}${WORLD}${ZEN}${NIGHT_LIGHT}
uniform sampler2D uRoom, uNight;
uniform vec4 uWorldA, uWorldB;
uniform float uTear, uGrip, uHole, uBurn, uLamps, uShade;
const vec3 EAST = vec3(0., .395, -1.);
float jag(float height, float seed) { return (layered(vec3(height * 3.2, seed, 3.), 4) - .47) * .16 + (layered(vec3(height * 21., seed, 8.), 3) - .44) * .045; }
vec3 ownSky(vec3 rd) {
  float y = rd.y, to = max(dot(rd, normalize(EAST)), 0.);
  vec3 c = mix(vec3(.024, .013, .056), vec3(.0024, .0024, .0095), smoothstep(0., .55, y));
  c += vec3(.060, .026, .15) * exp(-max(y, 0.) * 8.5) * (.25 + .8 * pow(to, 7.));
  float veil = layered(vec3(rd.xz / (max(rd.y, 0.) + .16) * 1.3, 2.) + vec3(uTime * .01, 0, 0), 5);
  c += vec3(.14, .09, .30) * smoothstep(.46, .82, veil) * (.10 + .25 * pow(to, 6.)) * smoothstep(0., .16, y);
  return c + stars(rd) * smoothstep(.02, .25, y);
}
World makeWorld(vec4 place, int which) {
  World b;
  vec3 dir = normalize(place.xyz);
  b.center = place.xyz; b.radius = place.w;
  face(b, -dir + (which == 0 ? vec3(.34, .04, .22) : vec3(-.34, .0, .22)));
  b.air = which == 0 ? vec3(.26, .52, 1.) : vec3(1., .62, .42);
  b.seed = which == 0 ? 11.3 : 47.9;
  b.spread = which == 0 ? vec2(.92, 1.23) : vec2(.92, 1.25);
  b.sun = normalize(which == 0 ? vec3(.60, .22, -.72) : vec3(-.62, .20, -.74));
  b.sunColor = which == 0 ? vec3(1.05, .96, 1.28) : vec3(1.15, .92, 1.10);
  b.hit = normalize(vec3(.58, -.60, .50));
  b.hurt = 0.; b.lamps = uLamps; b.burn = which == 0 ? 0. : uBurn; b.hot = 0.; b.seam = 0.;
  return b;
}
vec3 beyond(vec3 rd, inout float far) {
  vec3 dir = normalize(EAST);
  float to = max(dot(rd, dir), 0.);
  vec3 c = mix(vec3(.012, .006, .034), vec3(.050, .018, .125), pow(to, 3.));
  float dust = layered(rd * 3.1 + 5., 5), fine = layered(rd * 8. + 1., 4);
  c += vec3(.22, .07, .52) * smoothstep(.42, .80, dust) * (.35 + .9 * pow(to, 4.)) + vec3(.40, .10, .34) * smoothstep(.52, .8, fine) * smoothstep(.4, .7, dust) * .28;
  c += stars(rd) * 1.3 * (1. - smoothstep(0., .6, pow(to, 18.)));
  c += vec3(.20, .07, .46) * pow(to, 16.) * .16;
  c = mix(c, c * vec3(1.05, .22, .26) + vec3(.10, .006, .010) * (.4 + dust), uRed * .85);
  c = seeWorld(c, vec3(0), rd, makeWorld(uWorldA, 0), 0, far);
  return seeWorld(c, vec3(0), rd, makeWorld(uWorldB, 1), 1, far);
}
float fingers(vec2 at, float slide) {
  float d = 9.;
  for (int i = 0; i < 4; i++) {
    vec2 p = at - vec2(-slide, -.215 + float(i) * .138);
    p.y += p.x * (float(i) - 1.5) * .13;
    float reach = .29 - .028 * abs(float(i) - 1.4), k = clamp(p.x / reach, -1., 1.), r = mix(.060, .036, max(k, 0.));
    d = min(d, length(vec2(p.x - reach * k, p.y)) - r + .0035 * smoothstep(.02, 0., abs(abs(k - .28) - .28)));
  }
  return d;
}
vec3 torn(vec3 rd, vec3 night, inout float far, out float open) {
  open = 0.;
  if (uTear <= 0.) return night;
  float azimuth = atan(rd.x, -rd.z), height = asin(clamp(rd.y, -1., 1.)) - .376, side = azimuth < jag(height, 2.) * .8 ? -1. : 1.;
  float length_ = mix(.16, 1.7, smoothstep(0., .16, uTear)), profile = sqrt(max(1. - pow(height / length_, 2.), 0.));
  float wide = (.012 * smoothstep(0., .05, uTear) + 1.25 * pow(uTear, 2.2)) * profile;
  float middle = jag(height, 2.) * .8, edge = wide + (jag(height, 5. + side) * (.25 + .9 * uTear) + .010) * smoothstep(0., .25, profile) * smoothstep(0., .08, uTear);
  float d = abs(azimuth - middle) - edge - smoothstep(.93, 1., uTear) * 4., blur = uPixel * .9;
  vec3 c = night;
  float fiber = .010 + .016 * layered(vec3(height * 46., side, 1.), 3);
  c += vec3(.62, .30, 1.7) * exp(-max(d, 0.) * 11.) * .55 * smoothstep(0., .1, profile);
  c = mix(c, vec3(1.35, 1.15, 1.75) * (.75 + .5 * noise(vec3(height * 90., side * 3., azimuth * 60.))), smoothstep(blur, -blur, d - fiber) * smoothstep(0., .1, profile));
  if (uGrip > 0.) {
    float f = fingers(vec2(d - fiber, height + .02), (1. - uGrip) * .44 + .02);
    vec3 skin = vec3(.010, .005, .026) + stars(rd * 1.7) * .5 + vec3(.05, .02, .13) * smoothstep(-.035, 0., f);
    c = mix(c + VIOLET * exp(-max(f, 0.) * 60.) * .5, skin + vec3(.62, .34, 1.7) * smoothstep(-.010, -.001, f) * 1.4, smoothstep(blur, -blur, f) * step(0., d));
  }
  open = smoothstep(blur, -blur, d) * smoothstep(0., .02, profile);
  if (open <= 0.) return c;
  float deep = 1e9;
  vec3 other = beyond(rd, deep) * smoothstep(0., .05 + .05 * uTear, -d) + vec3(1.1, .75, 2.2) * exp(d * mix(160., 46., uTear)) * .7;
  return mix(c, other, open);
}
vec3 groundColor(vec3 p, float t) {
  vec2 at = p.xz * 26.6667 + vec2(640., 540.), room = at / vec2(1280., 720.);
  float level = log2(max(1., uPixel * t * 26.6667 / max(.12, abs(normalize(p - uEye).y))));
  vec2 out_ = max(abs(room - .5) - .5, 0.) * vec2(1280., 720.) / 26.6667;
  float away = length(out_), reach = length(p.xz);
  vec3 near = textureLod(uRoom, continued(room), away > 0. ? max(level, 1.) : level).rgb;
  near *= mix(vec3(1.), textureLod(uRoom, vec2(.5), 11.).rgb / max(textureLod(uRoom, continued(room), 6.).rgb, .01), smoothstep(0., 9., away));
  float wild = layered(vec3(p.xz * .035, 4.), 4);
  vec2 chart = .5 + p.xz / vec2(720., 540.) + (layered3(vec3(p.xz * .006, 2.), 3).xy - .45) * .10;
  vec3 far = textureLod(uNight, chart, log2(max(1., uPixel * t * 2.84 / max(.12, abs(normalize(p - uEye).y))))).rgb;
  vec3 c = mix(near, far * (.7 + .7 * wild), smoothstep(26., 95., reach));
  if (uHole > 0.) {
    float rim = length(max(abs(p.xz - vec2(0., -6.75)) - vec2(17., 6.5), 0.)) - 7.4 + (layered(vec3(p.xz * .20, 9.), 4) - .47) * 9.;
    float pit = smoothstep(.25, -.25, rim) * uHole;
    vec4 broken = cells(vec3(p.xz * .30, 1.));
    vec3 inside = vec3(.012, .007, .020) * (.5 + broken.y) + mix(vec3(.55, .13, 1.5), vec3(1.6, .45, .10), noise(vec3(p.xz * .1, 3.))) * smoothstep(.16, .0, broken.x) * 1.4;
    c = mix(c, inside, pit) + vec3(.60, .25, 1.4) * exp(-abs(rim) * 2.2) * uHole * .8;
  }
  return c;
}
vec3 ground(vec3 ro, vec3 rd, float t, out vec3 n) {
  vec3 p = ro + rd * t;
  n = normalize(p + vec3(0., GLOBE, 0.));
  vec3 bump = layered3(vec3(p.xz * .5, 1.), 4) - .47;
  vec3 light = nightLight(p, normalize(n + bump * .5 * uLit));
  vec3 c = groundColor(p, t);
  float pits = uHole > 0. ? 0. : 1.;
  c *= light;
  vec2 under = p.xz - uZen.xz;
  c *= 1. - .55 * exp(-dot(under, under) / (uZen.w * uZen.w * 1.1)) * exp(-max(uZen.y - 1., 0.) * .35) * uShade * pits;
  vec4 mist = mistAt(ro, rd, t);
  return omened(mix(c, mist.rgb, mist.a), p);
}
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c;
  float far = 1e9, open = 0.;
  float b = dot(ro, rd) + GLOBE * rd.y, k = dot(ro, ro) + 2. * GLOBE * ro.y, h = b * b - k, t = h > 0. ? -b - sqrt(h) : -1.;
  if (t > 0.) {
    vec3 n;
    c = ground(ro, rd, t, n);
    far = t + HOLE_DEPTH * uHole;
  } else {
    vec3 night = ownSky(rd);
    night = mix(night, night * vec3(1.6, .4, .35) + vec3(.06, .005, .007), uRed * .8);
    c = torn(rd, night, far, open);
    float miss = b < 0. ? length(ro + vec3(0., GLOBE, 0.) + rd * -b) - GLOBE : 1e3;
    c += mix(vec3(.16, .10, .42), vec3(.62, .09, .07), uRed) * (exp(-miss / 1.6) + exp(-miss / 12.) * .35) * uLit * smoothstep(1., 40., ro.y) * 1.3;
    c += vec3(1.1, .8, 1.9) * uAfter * pow(max(rd.y, 0.), 2.);
  }
  vec3 toZen = uZen.xyz - ro;
  float zenFar = length(toZen), facing;
  vec3 dir = toZen / zenFar;
  float size = uZen.w / zenFar;
  if (size > .002) {
    vec2 p = zenSpot(rd, dir, size, facing);
    if (facing > 0. && zenFar < far + uZen.w * 4.) {
      float blur = uPixel / size * 1.2;
      vec4 plain = zenFlat(p, max(blur, .004));
      vec3 bright = zenEclipse(p, 1.);
      float body = smoothstep(.012, -.012, octagon(p, 1.));
      vec3 shining = mix(c, vec3(0), body) + bright;
      vec3 dull = mix(c + vec3(.16, .08, .5) * exp(-max(octagon(p, 1.), 0.) * 2.1) * .30, plain.rgb, plain.a);
      c = mix(dull, shining, uZenGlow);
      if (body > .5) far = min(far, zenFar);
    }
  }
  oColor = vec4(max(c, 0.), 1.);
  gl_FragDepth = far > 1e8 ? .99999 : depthOf(ro + rd * min(far, 3900.));
}`;
