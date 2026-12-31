const [plan, seed, ticks = 40, classId = ''] = process.argv.slice(2);
process.env.HUNT_CLASS = classId;
const { PLANS: USUAL_PLANS } = await import('./plans.mjs');
const { ODD_PLANS } = await import('./oddPlans.mjs');
const PLANS = { ...USUAL_PLANS, ...ODD_PLANS };
const { setup, go } = PLANS[plan](Number(seed));
const { game } = setup;
const trail = [];
const update = game.update.bind(game);
game.update = () => {
  update();
  const { player, boss, ultimateScene, paused, skillCast, storyScene } = game.currentState;
  trail.push(`${game.currentStateName} x${player?.x?.toFixed(0)} y${player?.y?.toFixed(0)} hp${player?.hp?.toFixed(1)} forced:${Boolean(player?.forcedMove)} held:${Boolean(player?.captor)} heavyDash:${player?.isHeavyDashing?.()} scene:${ultimateScene?.constructor.name ?? storyScene?.constructor.name ?? '-'} cast:${Boolean(skillCast)} paused:${paused} boss:${boss ? `${boss.x.toFixed(0)},${boss.y.toFixed(0)} ${boss.state}` : '-'}`);
  if (trail.length > Number(ticks)) trail.shift();
};
let problem = null;
try {
  problem = go();
} catch (error) {
  problem = error.stack;
}
console.log(setup.about, 'tick', setup.tick, problem);
console.log(trail.filter((line, index) => line !== trail[index - 1]).join('\n'));
if (setup.save && problem) console.log(JSON.stringify(JSON.parse(setup.save).snapshot?.boss));
process.exit();
