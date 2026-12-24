import { HEAD, NOISE } from '../../../worldEnd/solid/shaders/common.js';
import { FLAT_SHARE, LIGHT } from './light.js';

export const HERO_FRAGMENT = `${HEAD}
in vec3 vNormal, vPoint, vLocal;
flat in float vId;
out vec4 oColor;
uniform vec3 uEye, uBase, uBaseB, uShine, uRimColor, uFace, uFaceColor;
uniform float uSkin, uFlat, uSplitAt, uCharge, uBold;
uniform sampler2D uPaint;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uEye - vPoint);
  if (!gl_FrontFacing) n = -n;
  vec3 base = mix(uBase, uBaseB, smoothstep(uSplitAt - .01, uSplitAt + .01, vLocal.x) * step(-8., uSplitAt));
  float face = 0.;
  if (uSkin > .5) {
    vec3 paint = textureLod(uPaint, .5 + vLocal.xz * .262, .5).rgb;
    float onto = smoothstep(-.42, -.30, vLocal.y);
    vec2 bright = vec2(dot(paint, vec3(.3, .5, .2)), max(paint.r, max(paint.g, paint.b)) - min(paint.r, min(paint.g, paint.b))) - vec2(dot(base, vec3(.3, .5, .2)), max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b)));
    face = smoothstep(.32, .40, max(bright.x, bright.y)) * onto;
    base = mix(base, paint, onto);
  }
  base = min(base * mix(1., .8 / max(max(uBase.r, max(uBase.g, uBase.b)), .05), uBold), 1.);
  if (uFlat > .5) { oColor = vec4(mix(base * (.35 + uAmbient) + uRimColor * .02, base, uPlain), 0.); return; }
  float turn = speckle(gl_FragCoord.xy) * 6.2832, sunny = keyShade(vPoint, n, turn);
  float d = dot(n, uKey), cel = smoothstep(-.02, .09, d) * .74 + max(d, 0.) * .4;
  vec3 up = mix(uBounce * 1.2, uAmbient * 1.2, n.y * .5 + .5);
  float f = dot(n, uFace);
  vec3 own = uFaceColor * (smoothstep(.05, .16, f) * .7 + max(f, 0.) * .3);
  vec3 c = base * (uKeyColor * cel * sunny + own + up + rolled(lampLight(vPoint, n, .15, false), 1.4));
  float edge = 1. - max(dot(n, v), 0.), rim = smoothstep(.55, .9, edge);
  c += uRimColor * rim * (.35 + .65 * smoothstep(-.4, .5, dot(n, uKey))) * (.35 + base);
  vec3 h = normalize(uKey + v);
  c += uKeyColor * sunny * pow(max(dot(n, h), 0.), 60.) * .3 * (.2 + base) + uShine * (1. + uCharge * 2.6);
  oColor = vec4(mix(hazed(c, vPoint, uEye), base + uShine, uPlain), face * .2);
}`;

export const FOE_FRAGMENT = `${HEAD}
in vec2 vSpot;
in vec3 vPoint;
out vec4 oColor;
uniform sampler2D uPicture;
uniform vec4 uCell;
uniform vec3 uEye, uAcross, uTall, uRimColor, uHotColor;
uniform float uFlash, uGone, uThin;
${NOISE}${FLAT_SHARE}${LIGHT}
void main() {
  vec2 at = vSpot * vec2(.5, -.5) + .5;
  vec4 paint = texture(uPicture, uCell.xy + at * uCell.zw);
  if (paint.a < .5 || (uThin > 0. && speckle(gl_FragCoord.xy + 5.) < uThin)) discard;
  vec3 flat_ = paint.rgb / max(paint.a, .01);
  float grain = noise(vec3(vSpot * 5., 3.)) * .75 + noise(vec3(vSpot * 13., 6.)) * .25;
  if (uGone > 0. && grain < uGone * 1.1 - .05) discard;
  vec2 q = vSpot / .62;
  float l = min(length(q), .985);
  vec3 out_ = normalize(uEye - vPoint), n = normalize(normalize(uAcross) * q.x + normalize(uTall) * q.y + out_ * sqrt(1. - l * l) * 1.1);
  float turn = speckle(gl_FragCoord.xy) * 6.2832, d = dot(n, uKey);
  vec3 c = flat_ * (uKeyColor * (smoothstep(-.04, .12, d) * .7 + max(d, 0.) * .4) * keyShade(vPoint + n * .5, n, turn) + mix(uBounce, uAmbient, n.y * .5 + .5) * 1.2 + rolled(lampLight(vPoint, n, .15, false), 1.8));
  float inside = texture(uPicture, uCell.xy + (at + normalize(vSpot + .001) * vec2(1., -1.) * .045) * uCell.zw).a;
  c += uRimColor * (1. - inside) * 1.1;
  c = mix(c, uHotColor * 2.2, uFlash);
  c += uHotColor * 3. * step(.001, uGone) * smoothstep(uGone * 1.1 + .1, uGone * 1.1 - .05, grain);
  oColor = vec4(mix(hazed(c, vPoint, uEye), flat_, uPlain), 0.);
}`;
