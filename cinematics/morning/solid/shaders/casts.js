import { HEAD } from '../../../worldEnd/solid/shaders/common.js';

export const CAST_FRAGMENT = `${HEAD}
void main() {}`;

export const CAST_CARD_FRAGMENT = `${HEAD}
in vec2 vSpot;
uniform sampler2D uPicture;
uniform vec4 uCell;
uniform float uLeast;
void main() { if (texture(uPicture, uCell.xy + (vSpot * vec2(.5, -.5) + .5) * uCell.zw).a < uLeast) discard; }`;
