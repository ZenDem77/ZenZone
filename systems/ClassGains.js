import { ClassSystem } from './ClassSystem.js';

const SLOTS = ['passive', 'heavy', 'skill', 'ultimate'];

export class ClassGains {
  static of(branch, stage, rank = 0) {
    const stages = ClassSystem.branchStages(branch);
    const earlier = stages.slice(0, Math.min(stages.indexOf(stage), ClassSystem.finalStage - 1));
    const isNew = (slot) => stage[slot]?.text && !earlier.some((other) => other[slot] === stage[slot]);
    const abilities = SLOTS.filter(isNew).map((slot) => ({ slot, ability: ClassSystem.improved(stage[slot], branch, slot, rank) }));
    const extras = Object.values(stage.extras ?? {}).map((ability) => ({ slot: 'passive', ability }));
    return [...abilities, ...extras];
  }
}
