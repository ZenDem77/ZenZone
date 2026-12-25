import { CAMERA, HEAD, NOISE, STARS, ZEN } from './common.js';
import { EMBER, WORLD } from './planet.js';

const SPACE = `
in vec2 vSpot;
layout(location = 0) out vec4 oColor;
${CAMERA}${NOISE}${STARS}${ZEN}${EMBER}${WORLD}
uniform vec4 uWorldA, uWorldB, uZenAt, uSunAt;
uniform vec3 uSunTint, uHeldColor;
uniform float uHurt, uHot, uSeam, uLamps, uZenPower, uHeld, uZoomMap, uFire, uNebula;
vec3 behind(vec3 rd) {
  vec3 dir = normalize(uZenAt.xyz), bend = layered3(rd * 2.2 + 1., 3) - .44;
  float to = max(dot(rd, dir), 0.);
  float dust = layered(rd * 3. + 4. + bend * 1.6, 6), fine = layered(rd * 8. + 1. + bend * 3., 5), lanes = layered(rd * 6. + 11. + bend * 2.4, 5);
  vec3 c = vec3(.10, .03, .26) * pow(smoothstep(.38, .78, dust), 1.6) + vec3(.34, .09, .25) * smoothstep(.50, .78, fine) * smoothstep(.42, .7, dust) * .45;
  c = c * mix(1., .30, smoothstep(.50, .64, lanes) * smoothstep(.36, .5, dust)) * uNebula + vec3(.003, .0025, .010) + stars(rd);
  c += (vec3(.12, .045, .34) * pow(to, 9.) * .35 + vec3(.5, .36, .9) * pow(smoothstep(.50, .80, dust), 3.) * pow(to, 7.) * .6) * uNebula;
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
  b.air = which == 0 ? vec3(.24, .50, 1.) : vec3(1., .58, .36);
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
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c = behind(rd);
  float far = 1e9;
  c = seeWorld(c, ro, rd, makeWorld(uWorldA, 0), 0, far);
  c = seeWorld(c, ro, rd, makeWorld(uWorldB, 1), 1, far);
  oColor = vec4(max(c, 0.), 1.);
  gl_FragDepth = far > 1e8 ? .99999 : depthOf(ro + rd * far);
}`;

export const TOUCH = `${HEAD}${SPACE}
uniform float uBlend, uWave, uRipple, uSlit, uShell, uShellPower, uBubble, uCore;
float honey(float a, float b) { float h = max(uBlend - abs(a - b), 0.) / uBlend; return min(a, b) - h * h * uBlend * .25; }
float swell(vec3 p) {
  float far = length(p), ring = uRipple * 34.;
  return sin((far - ring) * .20) * exp(-pow((far - ring * .72) / (16. + ring * .42), 2.)) * uWave;
}
float lumps(vec3 p) {
  float reach = length(p.yz), near = exp(-abs(p.x) / (uSlit * .30 + 1.));
  if (near < .02) return 0.;
  float turn = atan(p.y, p.z);
  return (noise(vec3(cos(turn) * 6., sin(turn) * 6., reach * .10 - uTime * .5)) + .5 * noise(vec3(cos(turn) * 17., sin(turn) * 17., reach * .22)) - .75) * near * uSlit * .20 * smoothstep(4., 14., uSlit);
}
float surface(vec3 p) {
  float a = length(p - uWorldA.xyz) - uWorldA.w, b = length(p - uWorldB.xyz) - uWorldB.w;
  return honey(a, b) - swell(p) - lumps(p) * (1. - uHeld);
}
void main() {
  vec3 rd = lookThrough(vSpot), ro = uEye, c = behind(rd);
  float far = 1e9, along = -dot(ro, rd), miss = length(ro + rd * along), bound = 232.;
  if (miss < bound) {
    float half_ = sqrt(bound * bound - miss * miss), t = max(along - half_, 0.), end = along + half_, near = 9., d = 0.;
    bool hit = false;
    for (int i = 0; i < 96; i++) {
      d = surface(ro + rd * t);
      near = min(near, d / (t * uPixel));
      if (d < t * uPixel * .5) { hit = true; break; }
      t += d * .78;
      if (t > end) break;
    }
    vec3 air = vec3(0);
    for (int i = 0; i < 2; i++) {
      vec4 place = i == 0 ? uWorldA : uWorldB;
      vec3 oc = ro - place.xyz, closest = oc + rd * -dot(oc, rd);
      float d2 = length(closest), past = max(d2 - place.w, 0.) / place.w;
      air += (i == 0 ? vec3(.24, .50, 1.) : vec3(1., .58, .36)) * uSunTint * smoothstep(-.32, .45, dot(closest / d2, normalize(uSunAt.xyz))) * (exp(-past / .0085) * .85 + exp(-past / .034) * .22 + exp(-past / .12) * .035) * step(place.w, d2);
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
      float crest = max(swell(p), 0.) / max(uWave, .01), reach = length(p), molten = uCore * smoothstep(uSlit * .55 + 5., uSlit * .18, abs(p.x) + lumps(p) * 1.5);
      body += mix(vec3(1.2, .45, .16), vec3(1.3, 1., 1.9), smoothstep(90., 20., reach)) * crest * crest * .13 * step(.02, uWave);
      if (molten > 0.) {
        float flow = layered(p * .16 + vec3(uTime * .7, 0., 0.), 5), crust = smoothstep(.55, .42, flow) * (1. - molten * .6);
        body = mix(body, ember(clamp(.42 + molten * .65 + (flow - .47) * 1.6, 0., 1.3)) * mix(1.5, .12, crust) + vec3(.7, .5, 1.2) * molten * molten * .9, molten);
      }
      c = mix(c, body, cover);
      far = t;
    }
  }
  c += mix(vec3(.62, .30, .80), uHeldColor * .8, uHeld) * exp(-max(miss - uSlit * .4, 0.) / 26.) * .13 * (uCore + uHeld);
  float tx = -ro.x / rd.x;
  vec3 plane = ro + rd * tx;
  float reach = length(plane.yz);
  if (uBubble > 0.) {
    float rim = miss < uBubble ? pow(miss / uBubble, 5.) : exp(-(miss - uBubble) * .55);
    vec3 way = normalize(ro + rd * along);
    float weave = pow(layered(vec3(way * 6. + uTime * .3), 4) * 1.7, 4.), web = smoothstep(.09, .0, cells(way * 7. + uTime * .05).x);
    c += uHeldColor * (rim * 1.7 + (miss < uBubble ? .06 + (weave * .45 + web * .5) * rim : 0.));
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
