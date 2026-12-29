import { BondPart } from './BondPart.js';
import { KeepsakePart } from './KeepsakePart.js';
import { PartsTab } from './PartsTab.js';

export class CompanionTab extends PartsTab {
  constructor(definition) {
    super(definition, [BondPart, KeepsakePart]);
  }
}
