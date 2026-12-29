import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from '../../../ultimates/solid/shaders/light.js';

export const PASH_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aNormal;
uniform mat4 uMatrix, uModel;
uniform float uGrow;
uniform vec4 uSway;
out vec3 vNormal, vPoint, vLocal;
void main() {
  float down = uSway.w == 0. ? 0. : clamp((uSway.z - aPoint.y) / uSway.w, 0., 1.6);
  vec3 p = aPoint + aNormal * uGrow + vec3(uSway.x, length(uSway.xy) * .12 * down, uSway.y) * down * sqrt(down);
  vec4 world = uModel * vec4(p, 1.);
  vNormal = mat3(uModel) * aNormal;
  vPoint = world.xyz;
  vLocal = aPoint;
  gl_Position = uMatrix * world;
}`;

export const PASH_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
out vec4 oColor;
uniform vec3 uEye, uBase, uBaseB, uRimColor, uFace, uFaceColor, uShadeColor, uEyeColor;
uniform float uEdge, uHair, uCloth, uWraps, uFaced, uEcho, uGlow;
uniform vec4 uCell, uFaceSet;
uniform sampler2D uPicture;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  if (uEdge > .5) { oColor = vec4(mix(hazed(uBase * (.4 + uAmbient) + uEyeColor * uEcho * .16, vPoint, uEye), uBase, uPlain), 0.); return; }
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint), base = uBase;
  if (!gl_FrontFacing) n = -n;
  float strand = 0., painted = 0.;
  if (uHair > 0.) {
    strand = noise(vec3(vLocal.x * 13. + noise(vLocal * 3.) * 2., vLocal.y * 1.6, vLocal.z * 9.)) * .65 + noise(vec3(vLocal.x * 30., vLocal.y * 2.6, vLocal.z * 22.)) * .35;
    base = mix(uBaseB, base, smoothstep(.22, .62, strand));
    n = normalize(n + (strand - .5) * vec3(.55, 0., .35) * uHair);
  }
  if (uCloth > 0.) {
    float weave = noise(vLocal * vec3(36., 11., 36.)) * .5 + noise(vLocal * 5.) * .5;
    base *= .82 + .36 * weave;
    n = normalize(n + (noise3(vLocal * vec3(5., 2.2, 5.)) - .5) * .28 * uCloth);
  }
  if (uWraps > 0.) {
    float around = vLocal.z + vLocal.x * .22 + vLocal.y * .16, stripe = abs(fract(around * 6.5) - .5) * 2.;
    base = mix(base, uBaseB * (.72 + .28 * smoothstep(.02, .3, stripe)), smoothstep(-.60, -.56, vLocal.z));
  }
  if (uFaced > 0. && vLocal.z < 0.) {
    vec2 at = vec2(vLocal.x, vLocal.y - uFaceSet.y) / uFaceSet.x * vec2(uFaceSet.z, -1.) * .5 + .5;
    if (abs(at.x - .5) < .49 && abs(at.y - .5) < .49) {
      vec4 paint = textureLod(uPicture, uCell.xy + at * uCell.zw, 0.) * smoothstep(-.1, -.3, vLocal.z);
      base = base * (1. - paint.a) + paint.rgb;
      painted = paint.a;
    }
    float blush = exp(-dot(vec2(abs(vLocal.x) - .40, vLocal.y - .42), vec2(abs(vLocal.x) - .40, vLocal.y - .42)) * 26.);
    base = mix(base, base * vec3(1.12, .74, .66), blush * .55 * (1. - painted));
  }
  float turn = speckle(gl_FragCoord.xy) * 6.2832, sunny = keyShade(vPoint, n, turn), d = dot(n, uKey);
  float cel = smoothstep(-.02, .10, d) * .74 + max(d, 0.) * .4, f = dot(n, uFace);
  vec3 up = mix(uBounce * 1.2, uAmbient * 1.2, n.y * .5 + .5);
  vec3 c = base * (uKeyColor * cel * sunny + uFaceColor * (smoothstep(.05, .18, f) * .7 + max(f, 0.) * .3) + up + rolled(lampLight(vPoint, n, .15, false), 1.6));
  float edge = 1. - max(dot(n, v), 0.), rim = smoothstep(.55, .92, edge);
  c += uRimColor * rim * (.35 + .65 * smoothstep(-.4, .5, d)) * (.35 + base);
  c += uKeyColor * sunny * pow(max(dot(n, normalize(uKey + v)), 0.), mix(46., 16., uHair)) * mix(.16, .34, uHair) * (.25 + base) * (1. - uCloth * .8);
  if (uEcho > 0.) {
    vec3 dark = uShadeColor * (.5 + .5 * up) + base * .05 + uEyeColor * rim * .62 + uRimColor * rim * .25;
    c = mix(c, dark, uEcho * .94);
    if (uFaced > 0.) {
      vec2 e = vec2(abs(vLocal.x) - uFaceSet.w, vLocal.y - uFaceSet.y - .03);
      float slit = smoothstep(.15, .09, length(e * vec2(1., 2.1) + vec2(0., e.x * .5)));
      c += uEyeColor * (slit * 5.5 + exp(-dot(e, e) * 34.) * .55) * uEcho * uGlow * step(vLocal.z, -.2);
    }
  }
  oColor = vec4(mix(hazed(c, vPoint, uEye), base, uPlain), painted * .2);
}`;

export const WIND_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
out vec4 oColor;
uniform vec3 uEye, uHotColor, uGlowColor, uDeepColor, uKey;
uniform vec4 uWind;
uniform float uTime;
${NOISE}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  vec3 q = vLocal * vec3(3.2, 3.2, 1.3) + vec3(0., 0., -uTime * uWind.y);
  vec3 bent = q + (noise3(q * .8) - .5) * 1.3;
  float flow = noise(bent * vec3(1.4, 1.4, .55)) * .6 + noise(bent * vec3(3.6, 3.6, 1.1) + 9.) * .4;
  float lines = pow(1. - abs(flow * 2. - 1.), 7.), edge = pow(1. - abs(dot(n, v)), 1.7);
  float worn = noise(vLocal * 3.4 + vec3(0., 0., -uTime * 2.)) * .7 + noise(vLocal * 9.) * .3, tail = smoothstep(.95, .1, vLocal.z);
  float left = smoothstep(uWind.z * 1.25 - .22, uWind.z * 1.25 + .04, worn) * tail;
  if (left < .004) discard;
  float lit = smoothstep(-.05, .12, dot(n, uKey)) * .6 + smoothstep(-.6, 1., dot(n, normalize(uKey + v * .8))) * .5;
  vec3 body = mix(uDeepColor * 1.6 + uGlowColor * .12, uHotColor * .62, lit) * (.62 + flow * .6);
  vec3 c = body + uHotColor * (edge * 1.15 + lines * .6) + uGlowColor * smoothstep(.2, .0, abs(worn - uWind.z * 1.25)) * step(.02, uWind.z) * 1.2;
  float a = clamp(.58 + .4 * edge + .3 * lines + .12 * lit, 0., .95) * left * uWind.x;
  oColor = vec4(c * a * uWind.w, a);
}`;

export const SHARD_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uKey, uSkyLow, uSkyHigh, uHotColor, uGlowColor, uDeepColor;
uniform float uUnder;
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  vec3 r = reflect(-v, n);
  float edge = pow(1. - max(dot(n, v), 0.), 3.), rim = smoothstep(.62, .95, max(abs(vLocal.x), abs(vLocal.z)));
  vec3 sky = mix(uSkyLow, uSkyHigh, smoothstep(-.1, .7, r.y));
  vec3 c = uDeepColor * .3 + sky * (.45 + edge) + uHotColor * (pow(max(dot(r, uKey), 0.), 22.) * 3.4 + pow(max(dot(r, uKey), 0.), 4.) * .35) + uGlowColor * rim * .8;
  oColor = vec4(c, 0.);
}`;
