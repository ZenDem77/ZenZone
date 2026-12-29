import { CONFIG } from '../../data/config.js';
import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { Button } from '../Button.js';
import { PlaqueRenderer } from '../PlaqueRenderer.js';

export class DangerButton extends Button {
  renderPlaque(ctx, mouse) {
    const { theme } = CONFIG;
    const { fill, hover } = SAVE_BOOK_VIEW.danger;
    const lit = this.isLit(mouse);
    PlaqueRenderer.render(ctx, this, { fill: lit ? hover : fill, trim: theme.buttonTrim, ink: theme.ink, lit, enabled: this.enabled, gems: this.gems });
  }
}
