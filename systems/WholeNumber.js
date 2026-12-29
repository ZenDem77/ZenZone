import { CONFIG } from '../data/config.js';

export class WholeNumber {
  static commas = new Intl.NumberFormat('en-US');

  static up(value) {
    return Math.ceil(value - CONFIG.wholeNumbers.epsilon) || 0;
  }

  static text(value) {
    return WholeNumber.commas.format(WholeNumber.up(value));
  }

  static percent(multiplier) {
    return `${WholeNumber.commas.format(Math.round(multiplier * 100))}%`;
  }
}
