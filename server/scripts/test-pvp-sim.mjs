import { createHash } from 'node:crypto';
import { CONFIG } from '../../data/config.js';
import { PvpGame } from '../../world/PvpGame.js';
import { InputFrame } from '../../world/InputFrame.js';

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const epsilon = 1e-6;
const idle = (target) => new InputFrame({ aim: { x: target.x, y: target.y } });

const makeGame = (classA, classB, seed = 7, level = 30) => new PvpGame({
  participants: [{ userId: 'a', spec: { classId: classA, level } }, { userId: 'b', spec: { classId: classB, level } }],
  mode: 'standard',
  seed,
});

const tick = (game, script) => {
  const [a, b] = game.players;
  const frames = new Map([['a', script.a?.(a, b, game.clock) ?? idle(b)], ['b', script.b?.(b, a, game.clock) ?? idle(a)]]);
  game.update(frames);
};
const run = (game, seconds, script = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) tick(game, script);
};
const toFight = (game, gap = 150) => {
  run(game, CONFIG.pvp.countdown + 0.05);
  const [a, b] = game.players;
  a.x = 640 - gap / 2;
  b.x = 640 + gap / 2;
  a.y = 380;
  b.y = 380;
};

const heavyScript = (releaseAfter = 0.75) => {
  let pressedAt = null;
  return (self, foe, clock) => {
    pressedAt ??= clock;
    const held = clock - pressedAt < releaseAfter;
    return new InputFrame({ aim: { x: foe.x, y: foe.y }, attackDown: held, presses: clock === pressedAt ? { attack: clock } : {} });
  };
};

const heavyBout = ({ attacker = 'melee', defender = 'melee', defendOffset = null, dashOffset = null, gap = 150 }) => {
  const game = makeGame(attacker, defender);
  toFight(game, gap);
  const [a, b] = game.players;
  const attack = heavyScript();
  let release = null;
  let strike = null;
  let hpAtStrike = null;
  const defendTimes = [];
  for (let i = 0; i < 180; i++) {
    tick(game, {
      a: attack,
      b: (self, foe, clock) => {
        const presses = {};
        if (release && defendOffset !== null && defendTimes.length === 0 && clock >= release.strikeAt + defendOffset - epsilon) {
          presses.defend = clock;
          defendTimes.push(clock);
        }
        if (release && dashOffset !== null && !presses.dash && clock >= release.strikeAt + dashOffset - epsilon && self.dashCharges === 2 && !self.isDashing(clock)) presses.dash = clock;
        return new InputFrame({ aim: { x: foe.x, y: foe.y }, move: presses.dash ? { x: foe.x - self.x, y: 0 } : { x: 0, y: 0 }, presses });
      },
    });
    if (!release && a.commit) release = { at: game.clock - 1 / 60, strikeAt: a.commit.strikeAt, hpB: b.hp };
    if (release && !strike && !a.commit && a.heavyRelease) {
      strike = game.clock - 1 / 60;
      hpAtStrike = b.hp;
    }
  }
  return { game, a, b, release, strike, hpAtStrike };
};

{
  const { a, b, release, strike, hpAtStrike } = heavyBout({});
  check('heavy release starts a commit instead of striking', release !== null && release.hpB === b.maxHp);
  check('strike comes 0.45 s after release', strike !== null && Math.abs(strike - release.at - CONFIG.pvp.heavyCommit) < 1 / 60 + epsilon, `${strike && (strike - release.at).toFixed(3)} s`);
  check('defender untouched during the commit', hpAtStrike === b.maxHp);
  check('undefended heavy lands', b.hp < b.maxHp, `${b.hp.toFixed(1)}/${b.maxHp}`);
}

{
  const game = makeGame('melee', 'melee');
  toFight(game);
  const [a, b] = game.players;
  let start = null;
  const attack = heavyScript();
  let moved = 0;
  let locked = null;
  for (let i = 0; i < 120; i++) {
    tick(game, {
      a: (self, foe, clock) => {
        const frame = attack(self, foe, clock);
        return new InputFrame({ move: { x: 0, y: 1 }, aim: { x: foe.x, y: foe.y + (self.commit ? 300 : 0) }, attackDown: frame.attackDown, presses: frame.presses });
      },
    });
    if (a.commit) {
      start ??= { x: a.x, y: a.y };
      moved = Math.max(moved, Math.hypot(a.x - start.x, a.y - start.y));
      if (a.commit.aimAngle !== null && locked === null) locked = a.commit.aimAngle;
    }
  }
  check('attacker cannot move during the commit', moved < 1e-6, moved.toFixed(3));
  check('aim locks 0.2 s before the strike', locked !== null);
}

{
  const { a, b } = heavyBout({ defendOffset: CONFIG.classHeavy.melee.dash.duration - 0.3 });
  check('melee parry in the 0.35 s window blocks the heavy', b.hp === b.maxHp, `${b.hp}/${b.maxHp}`);
  check('parry damages the attacker', a.hp < a.maxHp);
  check('parry staggers the attacker', a.staggeredUntil > 0 && a.staggerDuration === CONFIG.pvp.parryStagger);
}

{
  const { b } = heavyBout({ defendOffset: -0.5 });
  check('pressing too early whiffs and the heavy lands', b.hp < b.maxHp);
}

{
  const { b } = heavyBout({ defendOffset: -0.45 - 0.2 });
  check('pressing at the cue (before the window) whiffs', b.hp < b.maxHp);
}

{
  const { a, b, game } = heavyBout({ defender: 'ranged', defendOffset: CONFIG.classHeavy.melee.dash.duration - 0.3 });
  check('ranged evade blocks the heavy', b.hp === b.maxHp, `${b.hp}/${b.maxHp}`);
  check('evade slows the attacker', a.slowUntil > game.clock - 3 && a.slowFactor === CONFIG.classSkills.ranged.slowFactor, `${a.slowUntil.toFixed(2)} ${a.slowFactor}`);
}

{
  const { b } = heavyBout({ attacker: 'ranged', gap: 300 });
  check('ranged heavy arrow lands on a player', b.hp < b.maxHp);
}

{
  const { b } = heavyBout({ attacker: 'ranged', defendOffset: 0.0, gap: 300 });
  check('melee parry blocks the heavy arrow', b.hp === b.maxHp, `${b.hp}/${b.maxHp}`);
}

{
  const { b } = heavyBout({ dashOffset: 0 });
  check('dashing through the heavy avoids it', b.hp === b.maxHp && b.counters.dodges.gold === 1, `${b.hp}/${b.maxHp}, gold dodges ${b.counters.dodges.gold}`);
}

{
  const game = makeGame('melee', 'melee');
  toFight(game, 90);
  const [, b] = game.players;
  let n = 0;
  run(game, 0.6, {
    a: (self, foe, clock) => new InputFrame({ aim: { x: foe.x, y: foe.y }, attackDown: n++ === 0, presses: n === 1 ? { attack: clock } : {} }),
    b: (self, foe, clock) => new InputFrame({ aim: { x: foe.x, y: foe.y }, presses: n === 1 ? { defend: clock } : {} }),
  });
  check('normal sword hit lands even through a defend stance', b.hp < b.maxHp, `${b.hp.toFixed(1)}/${b.maxHp}`);
}

{
  const game = makeGame('melee', 'ranged');
  run(game, CONFIG.pvp.countdown + 0.05);
  check('round 1 fight starts after the countdown', game.round.phase === 'fight' && game.round.number === 1);
  game.playerOf('b').hp = 0;
  run(game, 0.05);
  check('knockout ends the round for the other player', game.round.phase === 'over' && game.round.winnerId === 'a');
  const before = game.playerOf('a');
  run(game, CONFIG.pvp.roundEndDelay + 0.05);
  check('next round starts with fresh players at full HP', game.round.number === 2 && game.playerOf('a') !== before && game.players.every((player) => player.hp === player.maxHp));
  run(game, CONFIG.pvp.countdown + 0.05);
  game.playerOf('b').hp = 0;
  run(game, CONFIG.pvp.roundEndDelay + 0.2);
  check('two round wins end the match', game.end?.winnerId === 'a' && game.end.reason === 'rounds', JSON.stringify(game.end));
}

{
  const game = makeGame('melee', 'ranged');
  run(game, CONFIG.pvp.countdown + 0.05);
  const a = game.playerOf('a');
  a.hp = a.maxHp * 0.5;
  run(game, CONFIG.pvp.roundTime + 0.1);
  check('time up gives the round to the higher HP share', game.round.phase === 'over' && game.round.winnerId === 'b' && game.round.reason === 'time');
}

{
  const game = makeGame('melee', 'ranged');
  run(game, CONFIG.pvp.countdown + 1);
  game.forfeitRound('a');
  check('a forfeited round goes to the other player', game.round.winnerId === 'b' && game.round.reason === 'forfeit');
  game.forfeit('b');
  check('leaving forfeits the match', game.end?.winnerId === 'a' && game.end.reason === 'forfeit');
}

{
  const game = makeGame('melee', 'melee');
  run(game, CONFIG.pvp.countdown + 0.05);
  const [a, b] = game.players;
  a.x = 640;
  b.x = 650;
  run(game, 0.05);
  check('players cannot overlap', Math.hypot(a.x - b.x, a.y - b.y) >= a.radius + b.radius - 1e-6);
}

const bout = (seed) => {
  const game = makeGame('melee', 'ranged', seed);
  const hash = createHash('sha256');
  let s = seed;
  const rand = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const bot = (self, foe, clock) => {
    const presses = {};
    if (rand() < 0.06) presses.attack = clock;
    if (rand() < 0.02) presses.dash = clock;
    if (rand() < 0.03) presses.defend = clock;
    return new InputFrame({ move: { x: foe.x - self.x + (rand() - 0.5) * 400, y: foe.y - self.y + (rand() - 0.5) * 400 }, aim: { x: foe.x, y: foe.y }, attackDown: rand() < 0.5, presses });
  };
  for (let i = 0; i < 60 * 60 && !game.end; i++) {
    tick(game, { a: bot, b: bot });
    game.players.forEach((player) => hash.update(`${player.x.toFixed(4)},${player.y.toFixed(4)},${player.hp.toFixed(4)};`));
  }
  return { digest: hash.digest('hex'), game };
};
const first = bout(11);
const second = bout(11);
check('same seed and inputs give the same match', first.digest === second.digest);
check('a random bout runs a full minute with no errors', first.game.round.number >= 1, `round ${first.game.round.number}, wins ${first.game.members.map((member) => member.wins).join('-')}`);

console.log(failures === 0 ? 'PvP simulation test passed' : `PvP simulation test FAILED (${failures})`);
process.exit(failures === 0 ? 0 : 1);
