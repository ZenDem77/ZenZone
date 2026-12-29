import { MENU_LAYOUT } from '../../data/menuScreens.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

export class MenuLayout {
  static get left() {
    return ScreenFit.edge + MENU_LAYOUT.margin;
  }

  static get right() {
    return ScreenFit.right - MENU_LAYOUT.margin;
  }

  static get panel() {
    const { top, width, height } = MENU_LAYOUT.panel;
    return { x: MenuLayout.right - width, y: top, width, height };
  }

  static get content() {
    const { x, y, width, height } = MenuLayout.panel;
    const { padding } = MENU_LAYOUT.panel;
    return { x: x + padding.x, y: y + padding.y, width: width - padding.x * 2, height: height - padding.y * 2 };
  }

  static get action() {
    const { board, action, panel } = MENU_LAYOUT;
    return { x: MenuLayout.panel.x - board, y: action.y, width: panel.width + board * 2, height: action.height };
  }

  static get close() {
    const { size, top } = MENU_LAYOUT.close;
    return { x: MenuLayout.right - size, y: top, width: size, height: size };
  }

  static corner({ x, y, width }) {
    const { size, out } = MENU_LAYOUT.corner;
    return { x: x + width - size + out, y: y - out, width: size, height: size };
  }

  static between(from) {
    const to = MenuLayout.panel.x - MENU_LAYOUT.board;
    return { x: (from + to) / 2, room: to - from };
  }

  static columnArea({ x, room }) {
    const { top, height } = MENU_LAYOUT.panel;
    return { x: x - room / 2, y: top, width: room, height };
  }
}
