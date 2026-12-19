export const COOP_BOSSES = {
  warden: {
    id: 'warden',
    placeholder: true,
    name: 'Trial Warden',
    level: 30,
    stats: { hp: 8000, damage: 50, defense: 190 },
    sides: 6,
    radius: 72,
    color: '#7a4d8c',
    moveSpeed: 120,
    windups: { normal: 0.4, red: 0.8, gold: 0.9 },
    recovery: 0.8,
    typeWeights: { normal: 0.5, red: 0.3, gold: 0.2 },
    attackPool: {
      normal: ['lunge', 'projectile', 'slash'],
      red: ['lunge', 'slash'],
      gold: ['slash', 'projectile'],
    },
    redGuaranteeAfterNormals: 2,
    goldGuaranteeAfterReds: 2,
    goldCloseRange: 375,
    behavior: {
      leashMultiplier: 1,
      homeTolerance: 6,
      aimLockBeforeHit: 0.2,
      lunge: { triggerRange: 360, maxDistance: 360, travelDuration: 0.2 },
      slash: { triggerRange: 255, radius: 270, arcDegrees: 150, sweepDuration: 0.12, visualDuration: 0.2 },
      goldSlash: { triggerRange: 345, radius: 375, arcDegrees: 180, sweepDuration: 0.12, visualDuration: 0.25 },
      projectile: { triggerRange: 975, speed: 420, radius: 10, range: 1650, count: 3, spreadDegrees: 15, minColoredRange: 0 },
      goldProjectile: { triggerRange: 2000, speed: 400, radius: 72, range: 2400 },
    },
  },
};

export const COOP_BOSS_ORDER = ['warden'];
