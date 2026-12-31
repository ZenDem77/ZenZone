export const FLAME = `
in vec3 vWay;
uniform float uFlame, uFlameLight;
uniform vec3 uFlames[4];
vec3 flameOf(vec3 n, vec3 v) {
  float tongue = step(uFlame, 1.5), ahead = dot(normalize(vWay), v) * tongue, heart = max(dot(n, v), 0.) + ahead * ahead * .5 - clamp(vLocal.y, 0., 1.) * tongue * .46;
  vec3 c = mix(uFlames[0], uFlames[1], smoothstep(.20, .27, heart));
  c = mix(c, uFlames[2], smoothstep(.46, .53, heart));
  return mix(c, uFlames[3], smoothstep(.70, .77, heart));
}
`;

export const FLOW = `
uniform vec4 uFlow;
vec3 flowing(vec3 point, float own) {
  if (uFlow.y <= 0.) return point;
  float share = clamp(point.y, 0., 1.), beat = uFlow.x * (4.6 + 2.2 * fract(own * .37)) + own * 2.1 - share * 4.4;
  point.xz += vec2(sin(beat), cos(beat * .83 + 1.7)) * uFlow.y * share * share;
  return point;
}
`;
