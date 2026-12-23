import { CAMERA, HEAD, NOISE, STARS, WORLD, ZEN } from './common.js';

const SPACE = `
in vec2 vSpot;
layout(location = 0) out vec4 oColor;
${CAMERA}${NOISE}${STARS}${ZEN}${WORLD}
uniform vec4 uWorldA, uWorldB, uZenAt, uSunAt;
uniform vec3 uSunTint, uHeldColor;
uniform float uHurt, uHot, uSeam, uLamps, uZenPower, uHeld, uZoomMap, uFire, uNebula;
vec3 behind(vec3 rd) {
  vec3 dir = normalize(uZenAt.xyz);
  float to = max(dot(rd, dir), 0.);
  float dust = layered(rd * 3. + 4., 5), fine = layered(rd * 7. + 1., 4);
  vec3 c = vec3(.004, .003, .012) + stars(rd);
  c += vec3(.10, .03, .24) * smoothstep(.4, .8, dust) * uNebula + vec3(.30, .08, .22) * smoothstep(.50, .80, fine) * smoothstep(.4, .7, dust) * .30 * uNebula;
  c += vec3(.14, .05, .36) * pow(to, 9.) * .35 * uNebula;
  if (uZenPower > 0.) {
    float facing;
    vec2 p = zenSpot(rd, dir, uZenAt.w, facing);
    if (facing > 0.) c = mix(c, vec3(0), smoothstep(.012, -.012, octagon(p, 1.))) + zenEclipse(p, uZenPower);
  }
  return c;
}
World makeWorld(vec4 place, int which) {
  World b;
  b.center = place.xyz; b.radius = place.w;
  face(b, which == 0 ? vec3(mix(.18, .62, uZoomMap), .18, 1.) : vec3(mix(.05, -.62, uZoomMap), mix(.20, .10, uZoomMap), 1.));
  b.air = which == 0 ? vec3(.26, .52, 1.) : vec3(1., .62, .42);
  b.seed = which == 0 ? 11.3 : 47.9;
  float wide = mix(.92, .66, uZoomMap);
  b.spread = which == 0 ? vec2(wide, 1.23) : vec2(wide, 1.25);
  b.sun = normalize(uSunAt.xyz); b.sunColor = uSunTint;
  b.hit = vec3(which == 0 ? 1. : -1., 0., 0.);
  b.hurt = uHurt; b.lamps = uLamps; b.burn = which == 0 ? 0. : uFire; b.hot = uHot; b.seam = uSeam;
  return b;
}
`;

export const GAP = `${HEAD}${SPACE}
uniform float uBolt, uBeams, uStrike;
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c = behind(rd);
  float far = 1e9;
  c = seeWorld(c, ro, rd, makeWorld(uWorldA, 0), 0, far);
  c = seeWorld(c, ro, rd, makeWorld(uWorldB, 1), 1, far);
  float t = -ro.z / rd.z;
  vec3 at = ro + rd * t;
  if (t > 0.) {
    float y = at.y, reach = length(at.xy) + 1e-3, turn = atan(at.y, at.x);
    vec3 white = mix(vec3(1.5, 1.3, 2.), uHeldColor * 2.2, uHeld), violet = mix(vec3(.62, .26, 1.5), uHeldColor, uHeld);
    float falloff = exp(-abs(y) / 34.);
    for (int i = 0; i < 2; i++) {
      float seed = floor(uStrike) + float(i) * 13., lively = 1. - .75 * fract(uStrike);
      float jag = (layered(vec3(y * .16, seed * 3.7, 1.), 4) - .47) * (9. + 9. * float(i)) + (layered(vec3(y * .9, seed * 1.9, 5.), 3) - .45) * 2.4;
      float side = abs(at.x - jag * smoothstep(0., 14., abs(y) + 4.));
      float power = uBolt * lively * (i == 0 ? 1. : .45) * (1. - uHeld);
      c += white * exp(-side * 2.6) * falloff * 2.4 * power + violet * exp(-side * .42) * falloff * .34 * power;
    }
    c += mix(vec3(1.3, .5, .22), uHeldColor, uHeld) * exp(-abs(at.x) * .20) * exp(-abs(y) / 18.) * .05 * uBolt;
    vec2 k = vec2(cos(turn), sin(turn));
    float beam = pow(noise(vec3(k * 5., uTime * .5)), 7.) * 8. + pow(noise(vec3(k * 15., 9. + uTime * .3)), 9.) * 10.;
    c += mix(vec3(.80, .58, 1.5), uHeldColor * 1.3, uHeld) * beam * exp(-reach / 44.) * .17 * smoothstep(0., 6., reach) * uBeams;
  }
  oColor = vec4(max(c, 0.), 1.);
  gl_FragDepth = far > 1e8 ? .99999 : depthOf(ro + rd * far);
}`;

export const TOUCH = `${HEAD}${SPACE}
uniform float uBlend, uWave, uRipple, uSlit, uSheet, uShell, uShellPower, uBubble;
float honey(float a, float b) { float h = max(uBlend - abs(a - b), 0.) / uBlend; return min(a, b) - h * h * uBlend * .25; }
float swell(vec3 p) {
  float far = length(p), ring = uRipple * 34.;
  return sin((far - ring) * .20) * exp(-pow((far - ring * .72) / (16. + ring * .42), 2.)) * uWave;
}
float surface(vec3 p) {
  float a = length(p - uWorldA.xyz) - uWorldA.w, b = length(p - uWorldB.xyz) - uWorldB.w;
  float d = honey(a, b) - swell(p);
  return d;
}
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c = behind(rd);
  float far = 1e9, along = -dot(ro, rd), miss = length(ro + rd * along), bound = 232.;
  if (miss < bound) {
    float half_ = sqrt(bound * bound - miss * miss), t = max(along - half_, 0.), end = along + half_, near = 9., d = 0.;
    bool hit = false;
    for (int i = 0; i < 90; i++) {
      d = surface(ro + rd * t);
      near = min(near, d / (t * uPixel));
      if (d < t * uPixel * .5) { hit = true; break; }
      t += d * .82;
      if (t > end) break;
    }
    vec3 air = vec3(0);
    for (int i = 0; i < 2; i++) {
      vec4 place = i == 0 ? uWorldA : uWorldB;
      vec3 oc = ro - place.xyz, closest = oc + rd * -dot(oc, rd);
      float d2 = length(closest);
      air += (i == 0 ? vec3(.26, .52, 1.) : vec3(1., .62, .42)) * uSunTint * smoothstep(-.35, .45, dot(closest / d2, normalize(uSunAt.xyz))) * exp(-max(d2 - place.w, 0.) / 2.2) * .55 * step(place.w, d2);
    }
    c += air * (hit ? 0. : 1.);
    float cover = hit ? 1. : clamp(1. - near, 0., 1.) * step(near, 1.);
    if (cover > 0.) {
      vec3 p = ro + rd * t;
      float e = max(t * uPixel * 1.2, .12);
      vec2 k = vec2(1., -1.);
      vec3 n = normalize(k.xyy * surface(p + k.xyy * e) + k.yyx * surface(p + k.yyx * e) + k.yxy * surface(p + k.yxy * e) + k.xxx * surface(p + k.xxx * e));
      float a = length(p - uWorldA.xyz) - uWorldA.w, b = length(p - uWorldB.xyz) - uWorldB.w, share = clamp(.5 + .5 * (a - b) / uBlend, 0., 1.);
      vec3 one = share < .98 ? paintWorld(makeWorld(uWorldA, 0), 0, p, n, rd, t) : vec3(0), two = share > .02 ? paintWorld(makeWorld(uWorldB, 1), 1, p, n, rd, t) : vec3(0);
      vec3 body = mix(one, two, smoothstep(.02, .98, share));
      float crest = max(swell(p), 0.) / max(uWave, .01);
      body += mix(vec3(1.2, .45, .16), vec3(1.3, 1., 1.9), smoothstep(90., 20., length(p))) * crest * crest * .16 * step(.02, uWave);
      c = mix(c, body, cover);
      far = t;
    }
  }
  float tx = -ro.x / rd.x;
  vec3 plane = ro + rd * tx;
  float reach = length(plane.yz);
  if (uSheet > 0. && tx > 0. && tx < far + 2.) {
    float turn = atan(plane.y, plane.z);
    vec2 k = vec2(cos(turn), sin(turn));
    float strands = pow(noise(vec3(k * 13., reach * .020 - uTime * .22)), 3.) * 2.6 + pow(noise(vec3(k * 44., reach * .05 - uTime * .35)), 5.) * 4.;
    float base = smoothstep(uSlit * .82, uSlit * 1.02, reach);
    c += mix(vec3(1.7, 1.3, 2.1), vec3(.85, .28, .95), smoothstep(uSlit, uSlit * 3.6, reach)) * strands * base * exp(-(reach - uSlit) / (uSlit * 1.5)) * 1.15 * uSheet;
    c += vec3(1.6, 1.3, 2.) * exp(-abs(reach - uSlit) * .42) * 1.5 * uSheet;
  }
  c += mix(vec3(.50, .28, 1.), uHeldColor * .8, uHeld) * exp(-max(miss - uSlit * .4, 0.) / 30.) * .16 * (uSheet + uHeld);
  if (uBubble > 0.) {
    float rim = miss < uBubble ? pow(miss / uBubble, 5.) : exp(-(miss - uBubble) * .55);
    float weave = pow(layered(vec3(normalize(ro + rd * along) * 6. + uTime * .3), 3) * 1.7, 4.);
    c += uHeldColor * (rim * 1.7 + (miss < uBubble ? .10 + weave * .35 * rim : 0.));
    float ray = pow(noise(vec3(normalize(plane.yz) * 9., uTime * .4)), 5.) * 5.;
    c += uHeldColor * ray * exp(-max(reach - uBubble, 0.) / 26.) * smoothstep(uBubble * .9, uBubble * 1.1, reach) * step(0., tx) * .8;
  }
  if (uShellPower > 0.) {
    float rim = miss < uShell ? pow(miss / uShell, 9.) : exp(-(miss - uShell) * .25);
    float rough = .7 + .6 * layered(normalize(ro + rd * along) * 5., 4);
    c += mix(vec3(1.9, 1.5, 2.4), uHeldColor * 2.2, uHeld) * rim * rough * uShellPower;
  }
  oColor = vec4(max(c, 0.), 1.);
  gl_FragDepth = far > 1e8 ? .99999 : depthOf(ro + rd * far);
}`;
