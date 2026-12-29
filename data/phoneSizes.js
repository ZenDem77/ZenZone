import { BLESSING_VIEW } from './blessings.js';
import { COMPANION_VIEW } from './companion.js';
import { CONFIG } from './config.js';
import { BOSS_PANEL } from './dungeonBosses.js';
import { DUNGEON_VIEW } from './dungeons.js';
import { DIALOGUE, PAGE_NOTE, STORY_SPOT, SUBTITLE } from './friends.js';
import { QUEST_PAGE, QUEST_VIEW } from './quests.js';
import { RESIDENT_VIEW, TALK_CARD } from './settlements.js';
import { CHAPTER_CARD, STORY_PAGE } from './storyQuest.js';
import { TITLE_CARD, TITLE_PAGE } from './titles.js';
import { TOUCH } from './touch.js';
import { FATE_TOSS } from './usableItems.js';

export const PHONE_TEXT_LEAST = 20;

export const PHONE_SCALE = {
  prompt: 1.55,
  deleted: 1.5,
  end: 1.3,
  talk: 1.4,
  blessings: 1.4,
  lesson: 1.45,
  term: 1.45,
  banner: 1.3,
  notice: 1.35,
  title: 1.5,
  quest: 1.55,
  dungeon: 1.55,
};

export const PHONE_VIEW = {
  play: { close: 1.4, least: 1.1, room: { x: 40, y: 40 } },
  boss: { close: 1.25, least: 1, room: { x: 60, y: 90 } },
  reach: 700,
  hold: 1.5,
  out: 6,
  back: 1.6,
  look: 4,
};

export const PHONE_BOOK = {
  dim: 0.88,
  margin: 16,
  gap: 9,
  between: 24,
  widest: 954,
  border: 9,
  radius: 16,
  news: 14,
  dot: 8,
  tile: { width: 134, height: 90, radius: 12, icon: 20, iconLine: 3.2, iconY: 34, label: 21, labelY: 71, padding: 5, tall: { icon: 15, iconY: 23, label: 20, labelY: 52, lineHeight: 22 }, edge: '#1a1008', line: 2.5, active: '#ffd98a', activeLine: 5 },
  action: { tall: 78, height: 62 },
  hero: { color: '#5a3b22', icon: [{ type: 'circle', cx: 0, cy: -0.42, r: 0.42, fill: true }, { type: 'fill', points: [[-0.8, 0.9], [-0.62, 0.28], [0, 0.1], [0.62, 0.28], [0.8, 0.9]] }] },
};

export const PHONE_JOURNAL = {
  ...PHONE_BOOK,
  scale: 1.56,
  widest: 1240,
  tile: { width: 164, height: 107, radius: 12, icon: 22, iconLine: 3.2, iconY: 40, label: 23, labelY: 84, padding: 6, tall: { icon: 15, iconY: 23, label: 20, labelY: 52, lineHeight: 22 }, edge: '#1a1008', line: 2.5, active: '#ffd98a', activeLine: 5 },
};

export const PHONE_CARDS = {
  classes: { top: 98, margin: 14 },
  saves: { top: 98, margin: 14 },
  lessons: { top: 88, bottom: 92, margin: 14 },
  glossary: { bottom: 92 },
};

export const PHONE_SIZES = [
  [TOUCH, {
    cluster: 1.5,
    stick: { radius: 90, knob: 42, rest: { x: 186, y: 556 } },
    topButtons: { size: 78, margin: 14, fontSize: 40, infoY: 100 },
    pause: { line: 3 },
    action: { y: 312, radius: 56 },
    skip: { size: 26, width: 300, height: 100 },
    zones: [
      { left: 280, top: 0, right: 1000, bottom: 84 },
      { left: 1000, top: 0, right: 1280, bottom: 130 },
      { left: 330, top: 580, right: 840, bottom: 720 },
      { left: 820, top: 420, right: 1280, bottom: 720 },
      { left: 1000, top: 250, right: 1280, bottom: 720 },
    ],
  }],
  [CONFIG.skillCluster, {
    icons: {
      attack: { offsetX: -137, offsetY: -120, size: 118 },
      dash: { offsetX: -47, offsetY: -50, size: 82 },
      defend: { offsetX: -45, offsetY: -178, size: 82 },
      skill: { offsetX: -244, offsetY: -48, size: 82 },
      ultimate: { offsetX: -253, offsetY: -151, size: 96 },
      heal: { offsetX: -157, offsetY: -231, size: 66 },
    },
    ultimateHint: { width: 330, padding: 14, lineHeight: 30, titleSize: 22, textSize: 20 },
  }],
  [CONFIG.minimap, { keyHint: { offset: 24, size: 21 }, picture: { width: 260, height: 280 } }],
  [CONFIG.hud, {
    healthBar: { width: 310, height: 18, bottom: 22, fontSize: 20 },
    levelBadge: { gap: 13, fontSize: 21, outline: { width: 5 } },
    statusBar: { size: 46, gap: 8, lift: 12, corner: 9, glyph: { lineWidth: 3 }, count: { size: 20, outline: 4 }, tooltip: { width: 430, padding: 16, gap: 12, corner: 12, nameSize: 24, textSize: 21, lineHeight: 29 } },
    runInfo: { fontSize: 21 },
    topButtons: { glyphLineWidth: 3, pulse: { radius: 11 } },
  }],
  [CONFIG.enemyView, { label: { size: 17, offset: 15, area: { width: 84, height: 26 } }, hpBar: { offset: 10, height: 9 } }],
  [CONFIG.bossRoom, { bossHpBar: { width: 560, height: 18, y: 38, labelSize: 22, labelGap: 7 }, lockLabel: { bottom: 74, size: 20 } }],
  [BOSS_PANEL, { gap: 9, bar: { height: 10 }, title: { size: 20 } }],
  [CONFIG.characterScreen, {
    portrait: { info: { lineGap: 26 }, slots: { radius: 27 } },
    text: { small: 13 },
    button: { height: 42 },
    inventory: { countSize: 13 },
  }],
  [COMPANION_VIEW, { bar: { reach: 14 } }],
  [QUEST_PAGE, { card: { height: 98 }, button: { height: 34, fontSize: 14 } }],
  [STORY_PAGE, { text: { line: 13, small: 13, body: 14 }, chapters: { lineHeight: 13 }, button: { width: 78, height: 42, fontSize: 14 } }],
  [TITLE_CARD, { width: 384, shift: 60, small: 14 }],
  [TITLE_PAGE, { tabs: { height: 36, top: -2 } }],
  [QUEST_VIEW, { name: { size: 16 }, hint: { size: 15, drop: 66 } }],
  [RESIDENT_VIEW, { label: { name: 18, hint: 15, gap: 21, drop: 50 } }],
  [STORY_SPOT, { label: 17, hint: 15 }],
  [DUNGEON_VIEW, { gate: { labelSize: 17, subSize: 15, subGap: 20, labelLift: 112 } }],
  [CONFIG.menus.plaque, { detailSize: 21, detailMin: 20, detailGap: 18 }],
  [CONFIG.menus.backButton, { x: 20, y: 10, width: 170, height: 74, fontSize: 27 }],
  [CONFIG.menus.main, {
    left: 110,
    title: { y: 88, size: 98 },
    subtitle: { y: 160, size: 29 },
    divider: { y: 192, width: 460 },
    button: { width: 460, height: 82, y: 214, gap: 11, tall: 104, fontSize: 32 },
  }],
  [CONFIG.menus.settings.touch, { note: { size: 21 }, name: { size: 27 }, tabs: { height: 70 }, controls: { choice: { fontSize: 23, height: 66 }, slider: { icon: 62, iconGap: 14 } } }],
  [CONFIG.menus.pause.touch, { detail: { size: 21 }, unsaved: { size: 18 }, button: { fontSize: 31 } }],
  [CONFIG.menus.classSelect, {
    filter: { width: 480, height: 64, y: 8, right: null, fontSize: 26 },
    card: { gap: 24 },
    pager: { perPage: 2, arrow: { width: 108, height: 74, margin: 20, top: 10, glyph: 15, line: 5 }, dots: { y: 84, gap: 26, radius: 4 } },
  }],
  [CONFIG.menus.classCard, { paths: { single: { nameGap: 0 }, fork: { radius: 5.4, iconX: 15, nameX: 27 } } }],
  [CONFIG.menus.slotSelect, { titleY: 44, columns: 2, deleted: { width: 290, height: 74, right: 20, y: 10, fontSize: 24 } }],
  [CONFIG.menus.slotCard, { detail: { size: 15 }, time: { size: 14 }, slot: { size: 14 } }],
  [CONFIG.menus.saveBook, { buttons: { fontSize: 24 } }],
  [CONFIG.menus.deletedPanel, { row: { height: 74 }, button: { height: 52 }, close: { height: 52 } }],
  [CONFIG.menus.deletePrompt, { button: { height: 56 } }],
  [CONFIG.menus.namePrompt, { button: { height: 54 } }],
  [CONFIG.endScreen, {
    panel: { width: 900 },
    button: { width: 420, height: 66, spacing: 78 },
    warning: { line: { size: 19 } },
  }],
  [CONFIG.worldMap, {
    zoom: { margin: 96 },
    iconSize: 19,
    reach: 40,
    regions: { size: 24, outlineWidth: 5 },
    header: { x: 28, y: 52, size: 38, gap: 34, small: 24 },
    legend: { bottom: 84, width: 274, padding: 14, row: 35, icon: 25, size: 12, font: 21 },
    hint: { bottom: 38, size: 21, height: 50, padding: 26 },
    close: { margin: 18, size: 84, fontSize: 48 },
    panel: { top: 120, width: 410, height: 390, padding: 26, title: 31, labelY: 42, small: 21, textY: 78, body: 23, textHeight: 130, button: 76, buttonFont: 28, warningGap: 58 },
  }],
  [CONFIG.loading, { text: { titleY: 466, title: 48, subtitleY: 512, subtitle: 25, tipY: 626, tip: 25, width: 1160 }, bar: { y: 556, width: 460, height: 5, star: 12 } }],
  [TALK_CARD, { height: 190, textHeight: 76, footer: 16, choice: { width: 136, height: 50, bottom: 12, fontSize: 18, noteSize: 16, noteBottom: 30 } }],
  [BLESSING_VIEW, { titleY: 128, hintY: 536, card: { y: 184, footer: 14.5 } }],
  [FATE_TOSS, { button: { y: 552, height: 52 } }],
  [DIALOGUE, { panel: { height: 290 }, name: { y: 528, size: 29 }, text: { y: 566, height: 118, size: 33, width: 840 }, hint: { size: 22, bottom: 22 } }],
  [SUBTITLE, { size: 31, name: 22, lineHeight: 38, width: 980, y: 548 }],
  [PAGE_NOTE, { width: 380, size: 24, lineHeight: 29 }],
  [CHAPTER_CARD, { label: { size: 25, y: 284 }, title: { size: 46, y: 334 }, goal: { size: 25, y: 382, width: 1000 } }],
  [CONFIG.tutorial, {
    panel: { headerSize: 14, padding: 14, compact: true },
    text: { simpleSize: 21 },
    options: { touch: { y: 104, width: 236, height: 60, gap: 7, fontSize: 21, strike: { x: 16, y: 372 } } },
    checkpointTrack: { labelSize: 20 },
    glossaryPage: { touch: { rows: 7, chipHeight: 56, chipGap: 3, chipSize: 18, hintSize: 17, turner: { width: 140, height: 62, bottom: 12, fontSize: 26 } } },
    hub: { titleY: 44, columns: 3, buttons: { width: 230, height: 74, y: 638, spacing: 12, fontSize: 26 }, toggle: { width: 316, height: 74, fontSize: 25 } },
  }],
  [CONFIG.guide.card, { width: 500, padding: 30, titleSize: 32, textSize: { standard: 26, simple: 28 }, touch: { button: { height: 72, fontSize: 25, paddingX: 28, gap: 14 }, footerSize: 22 } }],
];
