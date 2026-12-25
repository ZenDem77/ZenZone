import { SAFE_NOISE, SHADE } from '../../../morning/solid/shaders/light.js';
import { CAMERA, HEAD, NOISE, STARS, ZEN } from './common.js';
import { EMBER, WORLD } from './planet.js';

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
  float to = max(dot(rd, normalize(vec3(0., .395, -1.))), 0.), share = (1. - exp(-far * mix(.0060, .0016, smoothstep(4., 60., ro.y)))) * uLit * .9;
  return vec4(mix(vec3(.020, .012, .056) * (.5 + 2.4 * pow(to, 5.)), vec3(.150, .020, .030) * (.5 + 1.1 * pow(to, 4.)), uRed), share);
}
vec3 worldLight(vec3 n) {
  return (vec3(.05, .20, .21) * max(dot(n, normalize(vec3(-.74, .5, -1.))), 0.) + vec3(.34, .15, .06) * max(dot(n, normalize(vec3(.70, .6, -1.))), 0.)) * uDawn;
}
vec3 nightLight(vec3 p, vec3 n, float open) {
  vec3 toZen = uZen.xyz - p;
  float far = length(toZen);
  vec3 sky = mix(vec3(.060, .064, .130), vec3(.235, .040, .062), uRed);
  vec3 glow = vec3(.66, .40, 1.62) * max(dot(n, toZen / far), 0.) * mix(26. / (26. + far * far), .78, uZenGlow) * open;
  return mix(vec3(1.) + glow * .5, sky + glow + worldLight(n) + vec3(.62, .50, .92) * uAfter * (.4 + .6 * max(n.y, 0.)), uLit);
}
`;

export const NEAR_SHADE = `
float shadeAt(vec3 p, vec3 n, float turn) {
  if (uLit <= .01) return 1.;
  vec3 near = (uShadeNear * vec4(p, 1.)).xyz;
  if (max(abs(near.x), abs(near.y)) > .97) return 1.;
  return mix(1., straightShade(uShadeNear, uNearSize, 0., p + n * .04, turn), uLit);
}
`;

export const NIGHT = `${HEAD}
in vec2 vSpot;
layout(location = 0) out vec4 oColor;
${CAMERA}${NOISE}${SAFE_NOISE}${SHADE}${STARS}${EMBER}${WORLD}${ZEN}${NIGHT_LIGHT}${NEAR_SHADE}
uniform sampler2D uRoom, uNight;
uniform vec4 uWorldA, uWorldB;
uniform float uTear, uGrip, uHole, uBurn, uLamps, uUnderZen, uDeck, uBolt;
const vec3 EAST = vec3(0., .395, -1.);
const float HIGH = 62., PIT = 15.;
float jag(float height, float seed) { return (layered(vec3(height * 3.2, seed, 3.), 4) - .47) * .16 + (layered(vec3(height * 21., seed, 8.), 3) - .44) * .045; }
vec3 ownSky(vec3 rd) {
  float y = rd.y, to = max(dot(rd, normalize(EAST)), 0.);
  vec3 c = mix(vec3(.017, .010, .046), vec3(.0016, .0018, .0085), smoothstep(0., .55, y));
  c += vec3(.050, .022, .14) * exp(-max(y, 0.) * 8.5) * (.25 + .8 * pow(to, 7.));
  vec3 lane = normalize(vec3(.62, .52, -.38));
  float across = dot(rd, lane), milky = exp(-across * across * 26.), dust = layered(rd * 5.2 + 3., 5), veins = layered(rd * 13. + 8., 4);
  c += mix(vec3(.10, .075, .24), vec3(.34, .25, .42), smoothstep(.45, .7, dust)) * milky * (.10 + pow(dust * 1.7, 3.) * .42) * smoothstep(.62, .40, veins * .9 + .12) * smoothstep(0., .2, y);
  return c + stars(rd) * (1. + milky * 1.4) * smoothstep(.02, .25, y);
}
World makeWorld(vec4 place, int which) {
  World b;
  vec3 dir = normalize(place.xyz);
  b.center = place.xyz; b.radius = place.w;
  face(b, -dir + (which == 0 ? vec3(.34, .04, .22) : vec3(-.34, .0, .22)));
  b.air = which == 0 ? vec3(.24, .50, 1.) : vec3(1., .58, .36);
  b.seed = which == 0 ? 11.3 : 47.9;
  b.spread = which == 0 ? vec2(.92, 1.23) : vec2(.92, 1.25);
  b.sun = normalize(which == 0 ? vec3(.66, .26, -.52) : vec3(-.68, .24, -.52));
  b.sunColor = which == 0 ? vec3(1.30, 1.22, 1.52) : vec3(1.46, 1.16, 1.30);
  b.hit = normalize(vec3(.58, -.60, .50));
  b.hurt = 0.; b.lamps = uLamps; b.burn = which == 0 ? 0. : uBurn; b.hot = 0.; b.seam = 0.;
  return b;
}
vec3 beyond(vec3 rd, inout float far) {
  vec3 dir = normalize(EAST);
  float to = max(dot(rd, dir), 0.);
  vec3 c = mix(vec3(.007, .004, .024), vec3(.036, .014, .100), pow(to, 3.)), bend = layered3(rd * 2.2 + 1., 3) - .44;
  float dust = layered(rd * 3.1 + 5. + bend * 1.6, 6), fine = layered(rd * 9. + 1. + bend * 3., 5), lanes = layered(rd * 6. + 11. + bend * 2.4, 5);
  c += vec3(.20, .065, .50) * pow(smoothstep(.38, .78, dust), 1.6) * (.4 + 1.1 * pow(to, 4.)) + vec3(.46, .11, .34) * smoothstep(.50, .78, fine) * smoothstep(.42, .7, dust) * .5;
  c *= mix(1., .30, smoothstep(.50, .64, lanes) * smoothstep(.36, .5, dust));
  c += vec3(.55, .42, .95) * pow(smoothstep(.52, .80, dust), 3.) * pow(to, 6.) * .5;
  c += stars(rd) * 1.3 * (1. - smoothstep(0., .6, pow(to, 18.)));
  c = mix(c, c * vec3(1.15, .20, .26) + vec3(.085, .006, .012) * (.3 + dust), uRed * .85);
  c = seeWorld(c, vec3(0), rd, makeWorld(uWorldA, 0), 0, far);
  return seeWorld(c, vec3(0), rd, makeWorld(uWorldB, 1), 1, far);
}
vec2 finger(vec2 at, float slide, out vec3 bulge, out float along) {
  float d = 9.;
  bulge = vec3(0., 0., 1.);
  along = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 p = at - vec2(-slide, -.215 + float(i) * .138);
    p.y += p.x * (float(i) - 1.5) * .13;
    float reach = .29 - .028 * abs(float(i) - 1.4), k = clamp(p.x / reach, -1., 1.);
    float joint = .0075 * (exp(-pow((k - .02) / .13, 2.)) + exp(-pow((k - .58) / .10, 2.))) - .0045 * (exp(-pow((k - .30) / .16, 2.)) + exp(-pow((k - .80) / .10, 2.)));
    float r = mix(.060, .034, smoothstep(0., 1., k)) + joint + .012 * smoothstep(-.1, -.9, k);
    p.y += .012 * sin(k * 3.1 + float(i)) * (1. - k);
    float near = length(vec2(p.x - reach * k, p.y)) - r;
    if (near < d) { d = near; along = k; bulge = vec3((p.x - reach * k) / r, p.y / r, sqrt(max(1. - pow(1. + near / r, 2.), 0.))); }
  }
  return vec2(d, 0.);
}
vec3 torn(vec3 rd, vec3 night, inout float far, out float open, out float held) {
  open = 0.;
  held = 0.;
  if (uTear <= 0.) return night;
  float azimuth = atan(rd.x, -rd.z), height = asin(clamp(rd.y, -1., 1.)) - .376, side = azimuth < jag(height, 2.) * .8 ? -1. : 1.;
  float length_ = mix(.16, 1.7, smoothstep(0., .16, uTear)), profile = sqrt(max(1. - pow(height / length_, 2.), 0.));
  float wide = (.012 * smoothstep(0., .05, uTear) + 1.25 * pow(uTear, 2.2)) * profile;
  float middle = jag(height, 2.) * .8, edge = wide + (jag(height, 5. + side) * (.25 + .9 * uTear) + .010) * smoothstep(0., .25, profile) * smoothstep(0., .08, uTear);
  float d = abs(azimuth - middle) - edge - smoothstep(.93, 1., uTear) * 4., blur = uPixel * .9;
  vec3 c = night;
  float fiber = .008 + .020 * layered(vec3(height * 46., side, 1.), 3), bright = smoothstep(0., .1, profile);
  float rays = .35 + 1.5 * pow(layered(vec3(height * 11., side, uTime * .25), 3) * 1.6, 3.);
  c += vec3(.50, .24, 1.45) * (exp(-max(d, 0.) * 9.) * .42 + exp(-max(d, 0.) * 30.) * .5) * rays * bright;
  float cracks = cells(vec3(azimuth * 17., height * 17., side * 3.)).x, spread_ = exp(-max(d - fiber, 0.) * 15.);
  c += vec3(.95, .60, 1.9) * smoothstep(.055, .0, cracks) * spread_ * spread_ * bright * 1.1;
  float lip = smoothstep(blur, -blur, d - fiber) * bright, ply = clamp((d + .002) / fiber, 0., 1.);
  c = mix(c, mix(vec3(3.6, 3.0, 4.6), vec3(.20, .12, .42), smoothstep(.0, .85, ply)) * (.65 + .7 * noise(vec3(height * 90., side * 3., azimuth * 60.))), lip);
  if (uGrip > 0.) {
    vec3 bulge;
    float along, f = finger(vec2(d - fiber, height + .02), (1. - uGrip) * .44 + .02, bulge, along).x, depth_ = smoothstep(0., -.03, f);
    c *= 1. - .75 * exp(-max(f, 0.) * 26.) * step(0., d) * bright;
    vec3 n = normalize(vec3(bulge.x * side, bulge.y, bulge.z + .15) + (layered3(vec3(azimuth * 40., height * 40., 2.), 3) - .45) * .5);
    float glow = max(dot(n, normalize(vec3(-side * .92, .12, .30))), 0.), tip = smoothstep(.45, 1., along);
    vec3 skin = vec3(.004, .0025, .012) + stars(rd * 1.7) * .5 * depth_ + vec3(.012, .007, .040) * max(n.y, 0.);
    float crease = exp(-pow((along - .02) / .025, 2.)) + exp(-pow((along - .58) / .020, 2.)), nail = smoothstep(.62, .50, length(vec2((along - .97) * 1.9, bulge.y * .85))) * tip;
    skin += vec3(1.25, .86, 2.3) * pow(glow, 3.) * (.10 + .8 * smoothstep(.35, -.4, along)) + vec3(.62, .34, 1.7) * pow(1. - bulge.z, 4.) * .9;
    skin = mix(skin * (1. - crease * .5), vec3(.085, .050, .20) + vec3(.8, .55, 1.6) * pow(max(n.y * .7 + .3, 0.), 4.) * .35, nail * .85);
    held = smoothstep(blur, -blur, f) * step(0., d);
    c = mix(c, skin, held);
  }
  open = smoothstep(blur, -blur, d) * smoothstep(0., .02, profile);
  if (open <= 0.) return c;
  float deep = 1e9;
  vec3 other = beyond(rd, deep) * smoothstep(0., .05 + .05 * uTear, -d) + vec3(1.35, .95, 2.5) * (exp(d * mix(190., 60., uTear)) * 1.1 + exp(d * 14.) * .16 * (1. - uTear));
  return mix(c, other, open);
}
vec4 deck(vec3 ro, vec3 rd, float open) {
  if (uDeck <= 0. || rd.y < .015 || ro.y > HIGH - 1.) return vec4(0);
  float t = (HIGH - ro.y) / rd.y;
  vec2 at = ro.xz + rd.xz * t;
  vec3 toZen = normalize(uZen.xyz - ro);
  vec2 heart = ro.xz + toZen.xz / max(toZen.y, .16) * (HIGH - ro.y), q = at - heart;
  float r = length(q), turn = (2.6 * exp(-r / 120.) + .5 * exp(-r / 420.)) * uZenGlow + uTime * .012 * uZenGlow, s = sin(turn), c = cos(turn);
  q = mat2(c, -s, s, c) * q;
  vec3 w = vec3(q * .0105, 2. + uTime * .016);
  w.xy += (layered3(w * .8, 3).xy - .44) * 1.7;
  int fine = int(clamp(9. - t * .010, 4., 7.));
  float d = layered(w * 1.7, fine), ahead = layered(w * 1.7 - vec3(q / max(r, 1.) * .15, 0.), 4);
  float cover = mix(.455, .505, max(open, uDawn * .7)), body = smoothstep(cover, cover + .17, d) * smoothstep(26., 105., r + (d - .47) * 90.);
  float thin = exp(-body * 2.4), edge = clamp((d - ahead) * 5.5 + .25, 0., 1.6);
  vec3 lit = mix(vec3(.50, .28, 1.35), vec3(1.25, .22, .30), uRed * .75) * uZenGlow * (exp(-r / 130.) * 2.3 + exp(-r / 420.) * .28) * (.18 + thin * .95) * (.35 + edge);
  lit += mix(vec3(.020, .018, .050), vec3(.095, .012, .022), uRed) * (.6 + edge * .7) + worldLight(normalize(vec3(-q.x * .4, 60., 140.))) * edge * .55;
  float flick = uBolt * smoothstep(.55, .75, noise(vec3(q * .006, floor(uTime * 7.))));
  lit += mix(vec3(.9, .7, 2.), vec3(2., .6, .7), uRed) * flick * (.3 + body) * exp(-r / 300.);
  return vec4(lit, body * mix(.94, .72, open) * smoothstep(.015, .10, rd.y) * uDeck);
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
  return mix(near, far * (.7 + .7 * wild), smoothstep(26., 95., reach));
}
float pitRim(vec2 at) { return length(max(abs(at - vec2(0., -6.75)) - vec2(17., 6.5), 0.)) - 7.4 + (layered(vec3(at * .20, 9.), 4) - .47) * 9.; }
vec3 pitGlow() { return mix(vec3(.62, .20, 1.7), vec3(1.7, .42, .12), clamp(uRed * .85, 0., 1.)); }
vec3 insidePit(vec3 ro, vec3 rd, float t) {
  vec3 p = ro + rd * t;
  float stride = (PIT / max(-rd.y, .12)) / 18., wall = 0.;
  vec3 last = p;
  for (int i = 0; i < 18; i++) {
    last = p;
    p += rd * stride;
    if (pitRim(p.xz) > -max(-p.y, 0.) * .22) { wall = 1.; break; }
    if (p.y < -PIT) break;
  }
  if (wall > .5) for (int i = 0; i < 4; i++) { vec3 half_ = (p + last) * .5; if (pitRim(half_.xz) > -max(-half_.y, 0.) * .22) p = half_; else last = half_; }
  float deep = clamp(-p.y / PIT, 0., 1.);
  vec3 glow = pitGlow();
  if (wall > .5) {
    float strata = layered(vec3(p.x * .28, p.y * 1.9, p.z * .28), 5);
    vec3 rough = layered3(p * 1.1, 4) - .46, rock = mix(vec3(.040, .028, .036), vec3(.175, .115, .110), strata * 1.4 - .15);
    float under = max(-(rough.y) * 2.1 + .32, 0.), gap = smoothstep(.0, .14, cells(p * vec3(.35, .8, .35)).x);
    return rock * (glow * under * (.10 + 1.9 * deep * deep) + vec3(.16, .085, .17) * (1. - deep) * (1. - deep)) * mix(.25, 1., gap);
  }
  vec3 flow = vec3(p.xz * .13, uTime * .06);
  flow.xy += (layered3(flow * .9, 3).xy - .45) * 1.2;
  float crust = layered(flow * 1.6, 5), vein = smoothstep(.030, .0, abs(crust - .47)), hot = smoothstep(.56, .72, layered(flow * .8 + 4., 3)), bank = exp(-abs(crust - .47) * 16.);
  return vec3(.016, .009, .014) * (.6 + crust) + glow * (bank * .075 + .020) + mix(glow, vec3(2.4, 1.3, .8), hot * .5) * vein * (.45 + 2.6 * hot);
}
vec3 ground(vec3 ro, vec3 rd, float t, out vec3 n) {
  vec3 p = ro + rd * t;
  n = normalize(p + vec3(0., GLOBE, 0.));
  float rim = uHole > 0. ? pitRim(p.xz) : 9., pit = smoothstep(.15, -.15, rim) * uHole;
  vec3 bump = layered3(vec3(p.xz * .5, 1.), 5) - .47, hill = layered3(vec3(p.xz * .035, 5.), 6) - .48, c = vec3(0);
  bump = mix(bump, bump * .5 + hill * 2.4, smoothstep(16., 60., length(p.xz)));
  if (pit < 1.) {
    float open = shadeAt(p, n, speckle(gl_FragCoord.xy) * 6.2832);
    c = groundColor(p, t) * nightLight(p, normalize(n + bump * .7 * uLit), open);
    c = mix(c, vec3(.040, .026, .030) * (.6 + bump.x * 2.) * nightLight(p, normalize(n + bump), open) * 2.2, smoothstep(2.6, .2, rim + bump.y * 3.) * uHole);
    c += pitGlow() * exp(-max(rim, 0.) * .9) * uHole * .35;
  }
  if (pit > 0.) c = mix(c, insidePit(ro, rd, t), pit);
  vec2 under = p.xz - uZen.xz;
  c *= 1. - .55 * exp(-dot(under, under) / (uZen.w * uZen.w * 1.1)) * exp(-max(uZen.y - 1., 0.) * .35) * uUnderZen * (uHole > 0. ? 0. : 1.);
  vec4 mist = mistAt(ro, rd, t);
  return omened(mix(c, mist.rgb, mist.a), p);
}
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c;
  float far = 1e9, open = 0., veil = 0., held = 0.;
  float b = dot(ro, rd) + GLOBE * rd.y, k = dot(ro, ro) + 2. * GLOBE * ro.y, h = b * b - k, t = h > 0. ? -b - sqrt(h) : -1.;
  if (t > 0.) {
    vec3 n;
    c = ground(ro, rd, t, n);
    far = t + HOLE_DEPTH * uHole;
  } else {
    vec3 night = ownSky(rd);
    night = mix(night, night * vec3(1.6, .4, .35) + vec3(.045, .004, .007), uRed * .8);
    vec4 cloud = deck(ro, rd, 0.);
    night = mix(night, cloud.rgb, cloud.a);
    c = torn(rd, night, far, open, held);
    veil = cloud.a;
    if (open > 0.) { vec4 low = deck(ro, rd, 1.); c = mix(c, low.rgb, low.a * open); }
    float miss = b < 0. ? length(ro + vec3(0., GLOBE, 0.) + rd * -b) - GLOBE : 1e3;
    c += mix(vec3(.14, .09, .40), vec3(.66, .10, .08), uRed) * (exp(-miss / 1.1) * 1.3 + exp(-miss / 5.) * .4 + exp(-miss / 24.) * .16) * uLit * smoothstep(1., 40., ro.y) * 1.2;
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
      float body = smoothstep(.012, -.012, octagon(p, 1.));
      vec3 bright = zenEclipse(p, 1.) * mix(1., .62, veil * (1. - open)) * mix(1., .07, held * (1. - body));
      vec3 shining = mix(c, vec3(0), body) + bright;
      vec3 dull = mix(c + vec3(.16, .08, .5) * exp(-max(octagon(p, 1.), 0.) * 2.1) * .30, plain.rgb, plain.a);
      c = mix(dull, shining, uZenGlow);
      if (body > .5) far = min(far, zenFar);
    }
  }
  oColor = vec4(max(c, 0.), 1.);
  gl_FragDepth = far > 1e8 ? .99999 : depthOf(ro + rd * min(far, 3900.));
}`;
