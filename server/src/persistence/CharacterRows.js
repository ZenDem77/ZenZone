import { CONFIG } from '../../../data/config.js';

const MOMENT_FIELDS = ['hp', 'dashCharges', 'dashCooldown', 'attackCooldown', 'heavyCooldown', 'healCooldown', 'healLeft'];

export class CharacterRows {
  static fromSlotEntry(userId, slot, entry) {
    const { record, checkpoints } = entry;
    return {
      user_id: userId,
      slot,
      class_id: record.classId,
      format_version: record.version,
      level: record.level,
      level_progress: record.levelProgress,
      inventory: { ...(record.inventory ?? {}) },
      difficulty: record.difficulty,
      bosses_defeated: [...(record.bossesDefeated ?? [])],
      coop_bosses_defeated: {},
      checkpoints: CharacterRows.cleanCheckpoints(checkpoints),
      playtime: record.playtime,
      moment: CharacterRows.momentFromSnapshot(record.snapshot),
      update_notice: record.updateNotice === true,
    };
  }

  static cleanCheckpoints(checkpoints) {
    const result = {};
    CONFIG.difficulty.levels.forEach((_, index) => {
      const checkpoint = checkpoints?.[index + 1];
      if (checkpoint) result[index + 1] = { level: checkpoint.level, levelProgress: checkpoint.levelProgress, inventory: { ...checkpoint.inventory } };
    });
    return result;
  }

  static momentFromSnapshot(snapshot) {
    const player = snapshot?.player;
    if (!player || (snapshot.area !== 'map' && snapshot.area !== 'bossRoom')) return null;
    const moment = { area: 'map' };
    if (snapshot.area === 'bossRoom') moment.atEntrance = true;
    else {
      moment.x = player.x;
      moment.y = player.y;
    }
    MOMENT_FIELDS.forEach((field) => {
      if (Number.isFinite(player[field])) moment[field] = player[field];
    });
    return moment;
  }

  static toRecord(row) {
    return {
      slot: row.slot,
      version: row.format_version,
      classId: row.class_id,
      level: row.level,
      levelProgress: row.level_progress,
      inventory: { ...(row.inventory ?? {}) },
      difficulty: row.difficulty,
      playtime: row.playtime,
      bossesDefeated: [...(row.bosses_defeated ?? [])],
      coopBossesDefeated: { ...(row.coop_bosses_defeated ?? {}) },
      checkpoints: { ...(row.checkpoints ?? {}) },
      moment: row.moment ?? null,
      updateNotice: row.update_notice === true,
      revision: row.revision,
    };
  }

  static progressColumns(record) {
    return {
      class_id: record.classId,
      format_version: record.version,
      level: record.level,
      level_progress: record.levelProgress,
      inventory: { ...(record.inventory ?? {}) },
      difficulty: record.difficulty,
      bosses_defeated: [...(record.bossesDefeated ?? [])],
      coop_bosses_defeated: { ...(record.coopBossesDefeated ?? {}) },
      checkpoints: CharacterRows.cleanCheckpoints(record.checkpoints),
      playtime: Math.floor(record.playtime),
      update_notice: record.updateNotice === true,
    };
  }

  static summary(row) {
    return {
      slot: row.slot,
      classId: row.class_id,
      level: row.level,
      levelProgress: row.level_progress,
      difficulty: row.difficulty,
      playtime: row.playtime,
      bossesDefeated: row.bosses_defeated,
      inventory: row.inventory,
      checkpoints: row.checkpoints,
      moment: row.moment,
    };
  }
}
