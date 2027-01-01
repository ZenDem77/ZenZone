export const EVENING = `
uniform vec3 uSkyLow, uSkyMid, uSkyHigh, uMoonDir, uMoonColor, uSandColor;
uniform vec4 uMoon;
vec3 evening(vec3 dir) {
  float h = max(dir.y, 0.), toward = max(dot(normalize(dir.xz + 1e-5), normalize(uMoonDir.xz)), 0.);
  vec3 c = mix(uSkyLow * (.45 + .75 * toward * toward), uSkyMid, smoothstep(.0, .22, h));
  c = mix(c, uSkyHigh, smoothstep(.12, .68, h));
  c += uMoonColor * (pow(max(dot(dir, uMoonDir), 0.), 40.) * .22) * uMoon.y;
  return dir.y < 0. ? mix(c, uSandColor * .6, smoothstep(0., -.12, dir.y)) : c;
}
`;

export const COVER = `
uniform sampler2D uCoverMask;
uniform vec4 uStarAt, uCover;
uniform vec3 uStarX, uStarY, uStarZ, uCoverWay;
float coverOf(vec3 p) {
  if (uCover.x <= 0.) return 1.;
  float down = dot(uCoverWay, uStarY), t = dot(uStarAt.xyz - p, uStarY) / (abs(down) < .05 ? .05 : down);
  if (t < 0.) return 1.;
  vec3 q = (p + uCoverWay * t - uStarAt.xyz) / uStarAt.w;
  vec2 at = vec2(dot(q, uStarX), dot(q, uStarZ));
  float far = length(at);
  if (far > 1.08) return 1.;
  float sum = 0.;
  for (int i = 0; i < 6; i++) {
    float a = (float(i) / 5. - .5) * uCover.y, c = cos(a), s = sin(a);
    sum += textureLod(uCoverMask, vec2(at.x * c - at.y * s, at.x * s + at.y * c) * .46 + .5, uCover.z).a;
  }
  return 1. - uCover.x * sum / 6.;
}
`;
