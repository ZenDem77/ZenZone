import { CONFIG } from '../../data/config.js';
import { CLASSES, getClass } from '../../data/classes.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { OnlineText } from '../../systems/online/OnlineText.js';

export class PvpSelect {
  constructor() {
    const settings = CONFIG.online.ui.lobby.pvp;
    this.settings = settings;
    const { width } = CONFIG.canvas;
    const { modeButton } = settings;
    const modesWidth = CONFIG.pvp.modes.length * modeButton.width + (CONFIG.pvp.modes.length - 1) * modeButton.gap;
    this.modeButtons = CONFIG.pvp.modes.map((mode, index) => ({
      mode,
      button: new Button({ x: (width - modesWidth) / 2 + index * (modeButton.width + modeButton.gap), y: settings.modeY, width: modeButton.width, height: modeButton.height, label: '', fontSize: settings.buttonSize }),
    }));
    this.left = (width - settings.panelWidth * 2 - settings.panelGap) / 2;
    this.right = this.left + settings.panelWidth + settings.panelGap;
    const third = (settings.panelWidth - settings.controlGap * (CONFIG.save.slotCount - 1)) / CONFIG.save.slotCount;
    this.slotButtons = Array.from({ length: CONFIG.save.slotCount }, (_, index) => new Button({
      x: this.left + index * (third + settings.controlGap), y: settings.controlsY, width: third, height: settings.controlHeight, label: '', fontSize: settings.buttonSize - 3,
    }));
    const classWidth = (settings.panelWidth - settings.controlGap * (CLASSES.length - 1)) / CLASSES.length;
    this.classButtons = CLASSES.map((classDef, index) => ({
      classId: classDef.id,
      button: new Button({ x: this.left + index * (classWidth + settings.controlGap), y: settings.controlsY, width: classWidth, height: settings.controlHeight, label: classDef.name, fontSize: settings.buttonSize }),
    }));
    const stepY = settings.controlsY + settings.controlHeight + settings.controlGap;
    const steps = [-10, -1, 1, 10];
    const middle = settings.panelWidth - steps.length * (settings.stepWidth + settings.controlGap);
    this.stepButtons = steps.map((step, index) => ({
      step,
      button: new Button({
        x: this.left + (index < 2 ? index * (settings.stepWidth + settings.controlGap) : middle + 2 * settings.controlGap + index * (settings.stepWidth + settings.controlGap)),
        y: stepY,
        width: settings.stepWidth,
        height: settings.controlHeight,
        label: step > 0 ? `+${step}` : `${step}`,
        fontSize: settings.buttonSize,
      }),
    }));
    this.levelBox = { x: this.left + 2 * (settings.stepWidth + settings.controlGap), y: stepY, width: middle, height: settings.controlHeight };
    this.readyButton = new Button({ ...settings.readyButton, label: '', fontSize: settings.buttonSize });
  }

  members(lobby, selfId) {
    const self = lobby.members.find((member) => member.userId === selfId) ?? null;
    const other = lobby.members.find((member) => member.userId !== selfId) ?? null;
    return { self, other };
  }

  buttons(lobby, selfId, open) {
    if (!open) return [];
    const { self } = this.members(lobby, selfId);
    const list = [this.readyButton];
    if (lobby.hostId === selfId) list.push(...this.modeButtons.map((entry) => entry.button));
    if (lobby.mode === 'save') list.push(...this.slotButtons);
    else list.push(...this.classButtons.map((entry) => entry.button), ...(self?.pick ? this.stepButtons.map((entry) => entry.button) : []));
    return list;
  }

  isHovered(mouse, lobby, selfId, open) {
    return this.buttons(lobby, selfId, open).some((button) => button.isHovered(mouse));
  }

  update(input, { lobby, selfId, characters, open }) {
    if (!open) return null;
    const { self } = this.members(lobby, selfId);
    if (lobby.hostId === selfId) {
      const mode = this.modeButtons.find((entry) => entry.mode !== lobby.mode && entry.button.isClicked(input));
      if (mode) return { type: 'mode', mode: mode.mode };
    }
    if (lobby.mode === 'save') {
      const slot = this.slotButtons.findIndex((button, index) => characters?.some((entry) => entry.slot === index + 1) && button.isClicked(input));
      if (slot >= 0) return { type: 'slot', slot: slot + 1 };
    } else {
      const level = self?.pick?.level ?? CONFIG.pvp.defaultLevel;
      const picked = this.classButtons.find((entry) => entry.button.isClicked(input));
      if (picked) return { type: 'fighter', classId: picked.classId, level };
      const step = self?.pick ? this.stepButtons.find((entry) => entry.button.isClicked(input)) : null;
      if (step) {
        const { min, max } = CONFIG.pvp.levels;
        const next = Math.min(max, Math.max(min, level + step.step));
        if (next !== level) return { type: 'fighter', classId: self.pick.classId, level: next };
      }
    }
    if (self?.pick && this.readyButton.isClicked(input)) return { type: 'ready', ready: !self.ready };
    return null;
  }

  render(ctx, mouse, { lobby, selfId, characters, open, simple, startsIn }) {
    const settings = this.settings;
    const { theme } = CONFIG;
    const { self, other } = this.members(lobby, selfId);
    const host = lobby.hostId === selfId;
    this.modeButtons.forEach(({ mode, button }) => {
      button.label = OnlineText.pick(mode === 'save' ? 'pvpModeSave' : 'pvpModeStandard', simple);
      button.enabled = open && host;
      button.render(ctx, mouse);
      if (mode === lobby.mode) this.outline(ctx, button, settings.selectedOutline);
    });
    this.renderPanel(ctx, this.left, self, simple);
    this.renderPanel(ctx, this.right, other, simple);
    const centerX = CONFIG.canvas.width / 2;
    const centerY = settings.panelY + settings.panelHeight / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    if (startsIn !== null) {
      ctx.font = `bold ${settings.countdownSize}px ${theme.font}`;
      ctx.fillText(String(Math.max(1, Math.ceil(startsIn))), centerX, centerY);
    } else {
      ctx.font = `bold ${settings.vsSize}px ${theme.font}`;
      ctx.fillText(OnlineText.pick('pvpVs', simple), centerX, centerY);
    }
    if (open) this.renderControls(ctx, mouse, lobby, self, characters, simple);
  }

  renderControls(ctx, mouse, lobby, self, characters, simple) {
    const settings = this.settings;
    const picked = self?.pick ?? null;
    if (lobby.mode === 'save') {
      this.slotButtons.forEach((button, index) => {
        const slot = index + 1;
        const entry = characters?.find((character) => character.slot === slot);
        button.label = entry
          ? OnlineText.pick('lobbySlot', simple, { slot, className: getClass(entry.classId)?.name ?? entry.classId, level: entry.level })
          : OnlineText.pick(characters ? 'lobbySlotEmpty' : 'lobbySlotsLoading', simple, { slot });
        button.enabled = Boolean(entry);
        button.render(ctx, mouse);
        if (picked?.slot === slot) this.outline(ctx, button, settings.selectedOutline);
      });
    } else {
      this.classButtons.forEach(({ classId, button }) => {
        button.render(ctx, mouse);
        if (picked?.classId === classId) this.outline(ctx, button, settings.selectedOutline);
      });
      if (picked) {
        this.stepButtons.forEach(({ step, button }) => {
          const { min, max } = CONFIG.pvp.levels;
          button.enabled = step < 0 ? picked.level > min : picked.level < max;
          button.render(ctx, mouse);
        });
        const box = this.levelBox;
        ctx.fillStyle = CONFIG.theme.panel;
        ctx.strokeStyle = CONFIG.theme.outline;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.width, box.height, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = CONFIG.theme.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        TextFit.fillLine(ctx, OnlineText.pick('pvpLevel', simple, { level: picked.level }), box.x + box.width / 2, box.y + box.height / 2, box.width - 12, settings.buttonSize + 4, { bold: true });
      }
    }
    this.readyButton.label = OnlineText.pick(self?.ready ? 'unreadyButton' : 'readyButton', simple);
    this.readyButton.enabled = Boolean(picked);
    this.readyButton.render(ctx, mouse);
  }

  renderPanel(ctx, x, member, simple) {
    const settings = this.settings;
    const { theme } = CONFIG;
    const top = settings.panelY;
    ctx.fillStyle = theme.panel;
    ctx.strokeStyle = member?.ready ? settings.readyColor : theme.outline;
    ctx.lineWidth = member?.ready ? 5 : 3;
    ctx.beginPath();
    ctx.roundRect(x, top, settings.panelWidth, settings.panelHeight, 14);
    ctx.fill();
    ctx.stroke();
    const centerX = x + settings.panelWidth / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, member?.username ?? '', centerX, top + 34, settings.panelWidth - 40, settings.nameSize, { bold: true });
    const classDef = member?.pick ? getClass(member.pick.classId) : null;
    const portraitY = top + 120;
    ctx.beginPath();
    ctx.arc(centerX, portraitY, settings.portraitRadius, 0, Math.PI * 2);
    ctx.fillStyle = classDef?.color ?? theme.panelHover;
    ctx.fill();
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = theme.text;
    if (!classDef) {
      TextFit.fillLine(ctx, OnlineText.pick('pvpChoosing', simple), centerX, top + 200, settings.panelWidth - 40, settings.classSize);
    } else {
      TextFit.fillLine(ctx, classDef.name, centerX, top + 192, settings.panelWidth - 40, settings.classSize, { bold: true });
      TextFit.fillLine(ctx, OnlineText.pick('pvpLevel', simple, { level: member.pick.level }), centerX, top + 232, settings.panelWidth - 40, settings.levelSize, { bold: true });
    }
    if (!member) return;
    ctx.fillStyle = member.ready ? settings.readyColor : theme.textMuted;
    TextFit.fillLine(ctx, OnlineText.pick(member.ready ? 'lobbyReady' : 'lobbyNotReady', simple), centerX, top + settings.panelHeight - 14, settings.panelWidth - 40, settings.tagSize, { bold: true });
  }

  outline(ctx, button, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(button.x - 4, button.y - 4, button.width + 8, button.height + 8, 10);
    ctx.stroke();
  }
}
