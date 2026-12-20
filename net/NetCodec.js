import { MeleePlayer } from '../entities/MeleePlayer.js';
import { RangedPlayer } from '../entities/RangedPlayer.js';
import { Enemy } from '../entities/Enemy.js';
import { Boss } from '../entities/Boss.js';
import { Arrow } from '../entities/Arrow.js';
import { Projectile } from '../entities/Projectile.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { Inventory } from '../systems/Inventory.js';
import { HeavyCharge } from '../entities/HeavyCharge.js';
import { HealSkill } from '../entities/HealSkill.js';
import { Sword } from '../entities/Sword.js';
import { Bow } from '../entities/Bow.js';

const TYPES = { MeleePlayer, RangedPlayer, Enemy, Boss, Arrow, Projectile, ItemDrop, Inventory, HeavyCharge, HealSkill, Sword, Bow };
const ENEMY_SKIP = new Set(['brain', 'path', 'pathGoal']);
const MAX_DEPTH = 8;

export class NetCodec {
  static typeName(value) {
    const name = value?.constructor?.name;
    return name && TYPES[name] === value.constructor ? name : null;
  }

  static encodeEntity(entity, idOf) {
    const fields = {};
    NetCodec.fieldsOf(entity).forEach((key) => {
      fields[key] = NetCodec.encode(entity[key], idOf, 1);
    });
    if (entity instanceof Enemy) fields.brain = NetCodec.encodeBrain(entity.brain);
    return fields;
  }

  static fieldsOf(entity) {
    const skip = entity instanceof Enemy ? ENEMY_SKIP : null;
    return Object.keys(entity).filter((key) => typeof entity[key] !== 'function' && !skip?.has(key));
  }

  static encodeBrain(brain) {
    const dodge = brain?.heavyDodge;
    if (!dodge) return null;
    return { heavyDodge: { textAt: dodge.textAt, settings: dodge.settings } };
  }

  static encode(value, idOf, depth = 0) {
    if (value === null || value === undefined) return value ?? null;
    if (typeof value === 'function') return undefined;
    if (typeof value !== 'object') return value;
    if (depth > MAX_DEPTH) return null;
    const id = depth > 0 ? idOf(value) : null;
    if (id !== null && id !== undefined) return { $r: id };
    if (Array.isArray(value)) return value.map((item) => NetCodec.encode(item, idOf, depth + 1));
    if (value instanceof Set) return { $s: [...value].map((item) => NetCodec.encode(item, idOf, depth + 1)) };
    if (value instanceof Map) return { $m: [...value].map(([key, item]) => [key, NetCodec.encode(item, idOf, depth + 1)]) };
    const type = NetCodec.typeName(value);
    const result = type ? { $t: type } : {};
    Object.keys(value).forEach((key) => {
      const item = value[key];
      if (typeof item === 'function') return;
      if (type && value instanceof Enemy && ENEMY_SKIP.has(key)) return;
      result[key] = NetCodec.encode(item, idOf, depth + 1);
    });
    return result;
  }

  static decode(data, resolve, target) {
    if (data === null || typeof data !== 'object') return data;
    if (Array.isArray(data)) return data.map((item) => NetCodec.decode(item, resolve));
    if ('$r' in data) return resolve(data.$r);
    if ('$s' in data) return new Set(data.$s.map((item) => NetCodec.decode(item, resolve)));
    if ('$m' in data) return new Map(data.$m.map(([key, item]) => [key, NetCodec.decode(item, resolve)]));
    if ('$t' in data) {
      const type = TYPES[data.$t];
      const instance = target instanceof type ? target : Object.create(type.prototype);
      Object.keys(data).forEach((key) => {
        if (key !== '$t') instance[key] = NetCodec.decode(data[key], resolve, instance[key]);
      });
      return instance;
    }
    const result = {};
    Object.keys(data).forEach((key) => {
      result[key] = NetCodec.decode(data[key], resolve);
    });
    return result;
  }

  static createEntity(type, fields, resolve) {
    const instance = Object.create(TYPES[type].prototype);
    NetCodec.applyFields(instance, fields, resolve);
    return instance;
  }

  static applyFields(entity, fields, resolve) {
    Object.keys(fields).forEach((key) => {
      entity[key] = NetCodec.decode(fields[key], resolve, entity[key]);
    });
  }

  static encodeEvent(data, idOf) {
    const result = {};
    Object.keys(data ?? {}).forEach((key) => {
      result[key] = NetCodec.encode(data[key], idOf, 1);
    });
    return result;
  }

  static decodeEvent(data, resolve) {
    const result = {};
    Object.keys(data ?? {}).forEach((key) => {
      result[key] = NetCodec.decode(data[key], resolve);
    });
    return result;
  }
}
