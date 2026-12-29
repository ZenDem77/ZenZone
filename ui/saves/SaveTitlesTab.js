import { TitlesTab } from '../character/TitlesTab.js';

export class SaveTitlesTab extends TitlesTab {
  chooseRow() {}

  renderRows(ctx, rect, run, simple) {
    this.shown.forEach(({ id }, index) => {
      const row = this.rows.rect(rect, index);
      const facts = TitlesTab.facts(id, run, simple);
      this.row(ctx, row, { chosen: facts.worn });
      this.renderTitle(ctx, row, facts);
    });
  }
}
