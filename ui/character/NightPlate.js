import { STORY_PAGE } from '../../data/storyQuest.js';
import { SeededRandom } from '../../render/SeededRandom.js';

export class NightPlate {
  static render(ctx, { x, y, width, height }, { chosen = false, hovered = false } = {}) {
    const { radius, background, border, chosen: edge, inner, stars } = STORY_PAGE;
    const random = new SeededRandom(stars.seed);
    const night = ctx.createLinearGradient(x, y, x, y + height);
    background.forEach((color, index) => night.addColorStop(index, color));
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = night;
    ctx.fill();
    ctx.strokeStyle = chosen ? edge : hovered ? border : inner;
    ctx.lineWidth = chosen ? 4 : 2;
    ctx.stroke();
    ctx.fillStyle = stars.color;
    for (let index = 0; index < stars.count; index++) {
      ctx.globalAlpha = random.range(0.12, 0.45);
      ctx.beginPath();
      ctx.arc(x + random.range(8, width - 8), y + random.range(8, height - 8), random.range(...stars.size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
