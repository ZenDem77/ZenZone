import { SaveFormat } from '../../../systems/SaveFormat.js';
import { CharacterRows } from './CharacterRows.js';

export class SaveMigration {
  static convert(userId, data) {
    const slots = SaveFormat.bundleSlots(data);
    if (slots === null) return { error: 'bundle version is newer than this code', rows: [], skipped: [] };
    const rows = [];
    const skipped = [];
    Object.entries(data?.slots ?? {}).forEach(([slot, raw]) => {
      if (!slots[slot] && !raw?.deleted) skipped.push({ slot: Number(slot), reason: 'record failed validation' });
    });
    Object.entries(slots).forEach(([slot, entry]) => {
      if (entry.deleted) return;
      rows.push(CharacterRows.fromSlotEntry(userId, Number(slot), entry));
    });
    return { error: null, rows, skipped };
  }

  static compare(expected, actual) {
    const fields = Object.keys(expected).filter((key) => !['user_id'].includes(key));
    return fields.filter((key) => SaveMigration.stable(expected[key]) !== SaveMigration.stable(actual?.[key]));
  }

  static stable(value) {
    if (Array.isArray(value)) return `[${value.map((item) => SaveMigration.stable(item)).join(',')}]`;
    if (value && typeof value === 'object') {
      return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${SaveMigration.stable(value[key])}`).join(',')}}`;
    }
    return JSON.stringify(value ?? null);
  }
}
