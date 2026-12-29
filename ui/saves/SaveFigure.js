import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { MenuFigure } from '../menu/MenuFigure.js';

export class SaveFigure extends MenuFigure {
  render(ctx, context) {
    super.render(ctx, context);
    const { run } = context.state.game;
    if (run.companion.found) this.renderCompanion(ctx, run);
  }

  renderCompanion(ctx, run) {
    const { x, y, scale, sway } = SAVE_BOOK_VIEW.companion;
    const { center, share, time } = this;
    CompanionRenderer.render(ctx, { x: center.x + x * share, y: center.y + y + Math.sin(time * 2) * sway, time, scale: scale * share, form: CompanionRenderer.form(run) });
  }
}
