export const GLOSSARY_TERMS = [
  {
    id: 'windup',
    term: { standard: 'Windup', simple: 'Windup' },
    definition: {
      standard: 'The moment before an enemy attacks. It pulls back and its outline grows thicker. Red and gold windups also show a [[cue ring]] for the last {cueTime}s.',
      simple: 'The enemy pulls back first. Then it attacks.',
    },
  },
  {
    id: 'cue ring',
    term: { standard: 'Cue ring', simple: 'Cue ring' },
    definition: {
      standard: 'A red or gold ring that shrinks onto the attacker over the last {cueTime}s of a [[windup]]. The hit lands the moment it closes, and the attack no longer turns once the ring shows. For a shot, the ring closes on the projectile as it reaches you.',
      simple: 'A colored ring shrinks onto the enemy. The hit lands when it closes. It will not turn anymore.',
    },
  },
  {
    id: 'normal attack',
    term: { standard: 'Normal attack', simple: 'Plain attack' },
    definition: {
      standard: 'An attack with no colored ring and a white outline. It deals 100% [[damage]] and never stuns you. Step away or [[dash]] to avoid it.',
      simple: 'An attack with no colored ring. It does not stun you.',
    },
  },
  {
    id: 'red attack',
    term: { standard: 'Red attack', simple: 'Red attack' },
    definition: {
      standard: 'An attack marked by a red outline and a red [[cue ring]]. It deals {redMultiplier%} [[damage]] ({earlyRed%} from Commons, Elites and Legends on {casualName} and {challengerName}) and leaves you [[staggered|stagger]] for {redStun}s. [[Dash]] through it to stay safe. A red lunge always rushes its whole marked lane, so step or dash out of it, not straight back.',
      simple: 'Red attacks hit harder. They stun you. Dash to stay safe. Get out of the red lane, not straight back.',
    },
  },
  {
    id: 'gold attack',
    term: { standard: 'Gold attack', simple: 'Gold attack' },
    definition: {
      standard: 'The strongest attack, marked in gold. It deals {goldMultiplier%} [[damage]] ({earlyGold%} from Legends on {casualName} and {challengerName}), causes [[knockback]] and leaves you [[staggered|stagger]] for {goldStun}s. [[Dash]] through it, or beat it with a [[parry]], an [[evade]] or a [[blink]].',
      simple: 'Gold attacks hit hardest. They push you back. Use Space or dash.',
    },
  },
  {
    id: 'blue attack',
    term: { standard: 'Blue attack', simple: 'Blue attack' },
    definition: {
      standard: 'A boss gathers power inside a six-sided blue ring. [[Dash]], [[parry]], [[evade]] and [[blink]] do not stop it. Strike back instead: normal hits put out the marks below the boss, and one heavy, a [[class skill]] or an ultimate puts them all out. That breaks the attack and stuns the boss for at least {blueStun}s. Dungeon bosses give you {blueWindup}s for {blueMarks} marks, and {bossName} in {apexName} gives you {zenBlueWindup}s for {zenBlueMarks}. Fail, and it hits the whole room and empties your dashes.',
      simple: 'Do not run from blue. Hit the boss until all marks are gone.',
    },
  },
  {
    id: 'break bar',
    term: { standard: 'Break bar', simple: 'Break bar' },
    definition: {
      standard: 'The yellow bar under a dungeon boss\'s HP. Heavies, parries, evades and perfect dodges fill it, and breaking a [[blue attack]] adds {blueBreakPct}%. When it is full the boss collapses for {breakTime}s and takes {breakBonusPct}% more [[damage]].',
      simple: 'Fill the yellow bar and the boss falls down. Then hit it hard.',
    },
  },
  {
    id: 'parry',
    term: { standard: 'Parry', simple: 'Parry' },
    definition: {
      standard: 'Swordsman, Ronin and Reaper only. Press Space in the last {defendWindow}s before a [[gold attack]] lands. Your blade stops it, the attacker is [[staggered|stagger]] for up to {parryStagger}s, and you get a [[dash]] charge back.',
      simple: 'The Swordsman, the Ronin and the Reaper use Space against gold attacks. Press it as the ring closes.',
    },
  },
  {
    id: 'evade',
    term: { standard: 'Evade', simple: 'Evade' },
    definition: {
      standard: 'Archer and Summoner only. Press Space in the last {defendWindow}s before a [[gold attack]] lands. You slide aside, enemies and their shots slow down for {evadeSlow}s, and you get a [[dash]] charge back.',
      simple: 'The Archer and the Summoner use Space to slide away. Press it as the ring closes.',
    },
  },
  {
    id: 'blink',
    term: { standard: 'Blink', simple: 'Blink' },
    definition: {
      standard: 'Mage only. Press Space in the last {defendWindow}s before a [[gold attack]] lands. You jump a short way, the attacker is fully [[marked|mark]], your [[heavy attack]] is ready at once, and you get a [[dash]] charge back.',
      simple: 'The Mage uses Space to jump away. Press it as the ring closes.',
    },
  },
  {
    id: 'dodge',
    term: { standard: 'Dodge', simple: 'Dodge' },
    definition: {
      standard: 'Avoiding a hit. A [[dash]] whose [[invincibility]] covers a red or gold hit is a perfect dodge: you take no damage and see "Perfect dodge!". It only counts if the attack would have hit you.',
      simple: 'Dash as a red or gold hit lands. You take no damage.',
    },
  },
  {
    id: 'dash',
    term: { standard: 'Dash', simple: 'Dash' },
    definition: {
      standard: 'Right mouse: a quick burst the way you are moving, with {dashInvincibility}s of [[invincibility]]. You have {dashCharges} charges, and both refill {dashCooldown}s after your first dash. Dashes are shorter in water.',
      simple: 'Right click to zoom forward. You get {dashCharges} dashes. They come back soon.',
    },
  },
  {
    id: 'invincibility',
    term: { standard: 'Invincibility', simple: 'Safe time' },
    definition: {
      standard: 'A short time when hits cannot hurt you. A [[dash]] gives {dashInvincibility}s. A successful [[parry]], [[evade]] or [[blink]] also gives a moment of it.',
      simple: 'For a moment, nothing can hurt you. Dashing gives you this.',
    },
  },
  {
    id: 'stagger',
    term: { standard: 'Stagger', simple: 'Stun' },
    definition: {
      standard: 'Being stunned: no moving, attacking or dashing. A [[red attack]] staggers you for {redStun}s and a [[gold attack]] for {goldStun}s. Stars and a bar show the time left. Enemies are staggered by a [[parry]] or a [[heavy attack]].',
      simple: 'You get dizzy. You cannot move or attack. Stars spin around you.',
    },
  },
  {
    id: 'knockback',
    term: { standard: 'Knockback', simple: 'Push back' },
    definition: {
      standard: 'Being pushed away by a hit. A [[gold attack]] throws you {knockbackDistance}px. Your [[heavy attack]] pushes enemies back too.',
      simple: 'A big hit pushes you away.',
    },
  },
  {
    id: 'heavy attack',
    term: { standard: 'Heavy attack', simple: 'Big hit' },
    definition: {
      standard: 'Hold left mouse to [[charge]], then let go. The Swordsman dashes forward and swings, the Archer fires a huge arrow at the cursor that can [[pierce]], the Summoner calls a [[beast]] to the cursor, the Mage sets off every [[mark]] there, the Ronin makes one wide cut, and the Reaper swings with all his weight. Its [[cooldown]] is {heavyCooldown}s at most.',
      simple: 'Hold the left button. Let go for a big hit.',
    },
  },
  {
    id: 'beast',
    term: { standard: 'Beast', simple: 'Beast' },
    definition: {
      standard: 'An animal the Summoner calls with a bell. Nothing can hurt it. It attacks the enemy your last shot hit, then a boss, then the nearest enemy fighting you. If you do not attack for {calmTime}s, it stops and comes back to you.',
      simple: 'An animal that fights for the Summoner. Shoot an enemy, and it bites that one.',
    },
  },
  {
    id: 'mark',
    term: { standard: 'Mark', simple: 'Mark' },
    definition: {
      standard: 'A small sign the Mage\'s bolts leave on an enemy, up to {markMost} for {markTime}s. The [[heavy attack]] uses them up, and each one adds damage. Later the marks become [[burns|burn]] or [[soaks|soak]].',
      simple: 'Your shots leave marks. Your big hit makes them explode.',
    },
  },
  {
    id: 'burn',
    term: { standard: 'Burn', simple: 'On fire' },
    definition: {
      standard: 'Fire bolts set an enemy on fire, up to {burnMost} burns for {burnTime}s. Burns hurt it every second, and lightning makes a burning enemy explode. Fire never breaks a [[blue attack]].',
      simple: 'Fire hurts the enemy again and again. Lightning makes it explode.',
    },
  },
  {
    id: 'soak',
    term: { standard: 'Soak', simple: 'Wet' },
    definition: {
      standard: 'Water bolts soak an enemy up to {soakMost} times for {soakTime}s. Each soak slows it by {soakSlowPct}%, and ice [[freezes|freeze]] it. More soaks freeze it for longer.',
      simple: 'A wet enemy is slow. Ice can freeze it.',
    },
  },
  {
    id: 'freeze',
    term: { standard: 'Freeze', simple: 'Frozen' },
    definition: {
      standard: 'A frozen enemy cannot move until the ice melts. Your next hit shatters the ice and hurts everyone nearby. After thawing, an enemy cannot be held again for {iceWait}s. Bosses are held half as long, and not again for {iceBossWait}s.',
      simple: 'A frozen enemy cannot move. Hit it to break the ice.',
    },
  },
  {
    id: 'charge',
    term: { standard: 'Charge', simple: 'Charge' },
    definition: {
      katana: { standard: 'Holding left mouse to power up a [[heavy attack]]. Let go to use it.', simple: 'Hold the button, then let go.' },
      scythe: { standard: 'Holding left mouse to power up a [[heavy attack]]. Let go to use it.', simple: 'Hold the button, then let go.' },
      dagger: { standard: 'Holding left mouse to power up a [[heavy attack]]. Let go to use it.', simple: 'Hold the button, then let go.' },
      standard: 'Holding left mouse to power up a [[heavy attack]]. Charging starts after {tapThreshold}s of holding and is full after {chargeTime}s more. The bar under you shows the [[multiplier]].',
      simple: 'Hold the button. A bar fills under you.',
    },
  },
  {
    id: 'multiplier',
    term: { standard: 'Multiplier', simple: 'Multiplier' },
    definition: {
      katana: { standard: 'How strong a hit is, as a percent of [[damage]]: 100% is a plain hit. Red hits deal up to {redMultiplier%} and gold hits up to {goldMultiplier%}.', simple: 'It makes a hit stronger. 200% means twice the damage.' },
      scythe: { standard: 'How strong a hit is, as a percent of [[damage]]: 100% is a plain hit. Red hits deal up to {redMultiplier%} and gold hits up to {goldMultiplier%}.', simple: 'It makes a hit stronger. 200% means twice the damage.' },
      dagger: { standard: 'How strong a hit is, as a percent of [[damage]]: 100% is a plain hit. Red hits deal up to {redMultiplier%} and gold hits up to {goldMultiplier%}.', simple: 'It makes a hit stronger. 200% means twice the damage.' },
      standard: 'How strong a hit is, as a percent of [[damage]]: 100% is a plain hit. A full [[charge]] gives {maxMultiplier%}. Red hits deal up to {redMultiplier%} and gold hits up to {goldMultiplier%}.',
      simple: 'It makes a hit stronger. 200% means twice the damage.',
    },
  },
  {
    id: 'cooldown',
    term: { standard: 'Cooldown', simple: 'Rest time' },
    definition: {
      standard: 'The wait before you can use something again. The [[heavy attack]] needs {heavyCooldown}s at most, your [[dash]] charges {dashCooldown}s and [[heal]] {healCooldown}s. The icons at the bottom right count it down.',
      simple: 'A skill needs a rest after use. Its icon counts down.',
    },
  },
  {
    id: 'exp',
    term: { standard: 'Exp', simple: 'Exp' },
    definition: {
      standard: 'Experience. Enemies drop it as [[exp materials|exp material]]. Spend materials on the Level page to gain a [[level]]. Stronger and higher level enemies drop more.',
      simple: 'Enemies drop exp as materials. Spend them to grow.',
    },
  },
  {
    id: 'exp material',
    term: { standard: 'Exp material', simple: 'Material' },
    definition: {
      standard: 'Shard, Crystal and Core, worth {casualMaterials} exp in {casualName}, {challengerMaterials} in {challengerName} and {apexMaterials} in {apexName}. Materials from {casualName} and {challengerName} keep only {oldWorth%} of their worth in {apexName}. Walk within {magnetRadius} px to pull a drop in. Drops vanish after {dropLifetime}s.',
      simple: 'Shiny drops from enemies. Walk close to grab them.',
    },
  },
  {
    id: 'inventory',
    term: { standard: 'Inventory', simple: 'Bag' },
    definition: {
      standard: 'Your satchel, where your [[materials|exp material]] are kept until you spend them. Press {journalKey} to open your Journal and see them on the Inventory page. Materials are spent on the Level page of your character screen ({characterKey}).',
      simple: 'Your bag. Press {journalKey} to open it.',
    },
  },
  {
    id: 'level progress',
    term: { standard: 'Level progress', simple: 'Progress' },
    definition: {
      standard: 'Exp already put into your current [[level]]. When a level-up spends more exp than it needs, the rest is kept here and counts toward the next level. The bar on the Level page shows it against the cost of the next level.',
      simple: 'Extra exp is kept for your next level.',
    },
  },
  {
    id: 'target',
    term: { standard: 'Target', simple: 'Target' },
    definition: {
      standard: 'The enemy with brackets around it. Attacks and skills aim at it by themselves. It is the one you are fighting, then a boss, then the nearest. Point at another enemy to switch. With no target, you aim with the mouse. Some skills can be aimed by hand: hold the key, then let go.',
      simple: 'The enemy with brackets around it. Your attacks go to it. Point at another enemy to switch.',
    },
  },
  {
    id: 'target level',
    term: { standard: 'Target level', simple: 'Goal level' },
    definition: {
      standard: 'The [[level]] a level-up will reach. Pick it on the Level page with - and +, Max or the mouse wheel, and the page picks the [[materials|exp material]] to spend. You cannot level up in combat, for {combatGrace}s after a hit, or in the boss room.',
      simple: 'The level you want. The page picks the materials.',
    },
  },
  {
    id: 'level',
    term: { standard: 'Level', simple: 'Level' },
    definition: {
      standard: 'How strong you are. Each level raises your [[damage]], [[max HP]] and [[defense]] by {statGrowthPct}%, up to level {growthMaxLevel}; after that your stats stay the same. Spend [[materials|exp material]] on the Level page ({characterKey}) to level up. The cap is {casualCap} in {casualName}, {challengerCap} in {challengerName} and {apexCap} in {apexName}. Each level you are above a target adds {levelFactor}% damage, and each level below takes as much away, though never more than {levelLossPct}% in {casualName} and {challengerName}.',
      simple: 'Spend materials to level up. Each level makes you stronger.',
    },
  },
  {
    id: 'heal',
    term: { standard: 'Heal', simple: 'Heal' },
    definition: {
      standard: 'Press {healKey} to restore {healPct}% of your [[max HP]] over {healDuration}s while you glow green. Taking damage stops the rest of the heal. [[Cooldown]]: {healCooldown}s.',
      simple: 'Press {healKey} to heal over time. Getting hit stops it.',
    },
  },
  {
    id: 'max hp',
    term: { standard: 'Max HP', simple: 'Max HP' },
    definition: {
      standard: 'The most health you can have. Leveling up raises it and heals you by the same amount; use [[heal]] for the rest. If your HP reaches 0 you fall (see [[checkpoint]]).',
      simple: 'Your most health. It grows each level, and you heal by that much.',
    },
  },
  {
    id: 'damage',
    term: { standard: 'Damage', simple: 'Damage' },
    definition: {
      standard: 'How much health each hit removes before the target\'s [[defense]]. Attack colors and [[multipliers|multiplier]] raise it.',
      simple: 'How hard you hit.',
    },
  },
  {
    id: 'attack speed',
    term: { standard: 'Attack speed', simple: 'Attack speed' },
    definition: {
      standard: 'The time between your normal attacks. Lower is faster. Your class starts at {attackSpeed}s.',
      simple: 'How often you can hit. Lower is faster.',
    },
  },
  {
    id: 'penetration',
    term: { standard: 'Penetration', simple: 'Armor break' },
    definition: {
      standard: 'Ignores part of the target\'s [[defense]]: it grows with every [[level]] and reaches {penetrationMax}% at level {growthMaxLevel}, which is also the most it can be.',
      simple: 'It breaks through enemy armor. It grows each level.',
    },
  },
  {
    id: 'defense',
    term: { standard: 'Defense', simple: 'Armor' },
    definition: {
      standard: 'Lowers the damage you take. A hit is multiplied by K / (K + defense), where K is {defenseConstant} at level 1 and grows {statGrowthPct}% per [[level]] of the one being hit, up to level {growthMaxLevel}. [[Penetration]] ignores part of it.',
      simple: 'Armor makes hits hurt less.',
    },
  },
  {
    id: 'movement speed',
    term: { standard: 'Movement speed', simple: 'Speed' },
    definition: {
      standard: 'How fast you walk. Higher is faster. In water everyone moves at {waterSpeedPct}% speed.',
      simple: 'How fast you walk. Water slows you down.',
    },
  },
  {
    id: 'common',
    term: { standard: 'Common', simple: 'Common' },
    definition: {
      standard: 'A purple triangle found all over the map, levels {commonMin} to {commonMax}. It only uses [[normal attacks|normal attack]] and notices you within {commonDetect}px.',
      simple: 'The weakest enemy. It is a purple triangle.',
    },
  },
  {
    id: 'elite',
    term: { standard: 'Elite', simple: 'Elite' },
    definition: {
      standard: 'A violet square, levels {eliteMin} to {eliteMax}. It lunges or shoots and can use [[red attacks|red attack]]. It notices you within {eliteDetect}px.',
      simple: 'A violet square. It can use red attacks.',
    },
  },
  {
    id: 'legend',
    term: { standard: 'Legend', simple: 'Legend' },
    definition: {
      standard: 'A dark violet pentagon living only in the four map corners, levels {legendMin} to {legendMax}. It uses red and gold attacks and a wide slash, and explodes shortly after it dies.',
      simple: 'A dark violet pentagon in the corners. It explodes when it dies.',
    },
  },
  {
    id: 'boss',
    term: { standard: 'Boss', simple: 'Boss' },
    definition: {
      standard: '{bossName}, the octagon waiting behind the entrance at the top of the map. {bossName} mixes every attack color and returns each time you enter. From {challengerName} on, {bossName} attacks in combos and leaves an opening after each one. In {apexName}, {bossName} is level {apexBossLevel}, which weakens your hits by up to {apexBossGuardPct}%, and learns how you dodge. {bossName} can also grab you, chain you or trade places with you there, and a key shows up whenever you can fight back. Once per fight comes [[an ultimate|zen ultimate]]. Beat {bossName} to clear a [[difficulty]].',
      simple: '{bossName} is the boss. Dodge the attacks, then hit back. Beat {bossName} to win.',
    },
  },
  {
    id: 'zen ultimate',
    term: { standard: '{bossName}\'s ultimate', simple: '{bossName}\'s ultimate' },
    definition: {
      standard: 'Once per fight in {apexName}, {bossName} crashes two worlds together with you in between. The two small worlds under the HP bar show when. Every hit you take brings them closer. A [[parry]], an [[evade]], a [[dash]] through a red or gold attack or a broken [[blue attack]] pushes them apart. The ultimate comes once they touch below {zenUltHalfPct}% HP, or at {zenUltLastPct}% HP at the latest. The room darkens {zenUltWarning}s before it, so heal or raise a shield. Press Space as the gold ring closes to take {zenUltParry%} [[damage]] instead of {zenUltHit%} and stun {bossName} for {zenUltStun}s.',
      simple: '{bossName} crashes two worlds into you, once per fight. Press Space when the gold ring closes.',
    },
  },
  {
    id: 'detection range',
    term: { standard: 'Detection range', simple: 'Sight range' },
    definition: {
      standard: 'How close you must be before an enemy notices you and chases: {commonDetect}px for commons, {eliteDetect}px for elites and {legendDetect}px for legends. Enemies that lose you walk home and heal.',
      simple: 'Get close and enemies see you. Then they chase you.',
    },
  },
  {
    id: 'checkpoint',
    term: { standard: 'Checkpoint', simple: 'Checkpoint' },
    definition: {
      standard: 'The lowest [[level]] a fall can take you to. Falling costs {challengerLoss} level in {challengerName} and {apexLoss} level in {apexName}, never below your last checkpoint, and you keep your materials. In {casualName} you lose nothing. Checkpoints are levels {challengerOffsets} of every {challengerPeriod} in {challengerName} and every {apexInterval}th level in {apexName}. Reaching one takes a [[checkpoint snapshot]].',
      simple: 'A fall never takes you below this level.',
    },
  },
  {
    id: 'checkpoint snapshot',
    term: { standard: 'Checkpoint snapshot', simple: 'Snapshot' },
    definition: {
      standard: 'A record of the [[checkpoint]] [[level]] you reached on this [[difficulty]]. Falls can never take you below it, even if you fall many times. In {casualName} it is taken when you fall, so you lose nothing.',
      simple: 'Saves your checkpoint level.',
    },
  },
  {
    id: 'difficulty',
    term: { standard: 'Difficulty', simple: 'Difficulty' },
    definition: {
      standard: 'The game has {worldTotal} worlds, each with its own difficulty: {casualName}, {challengerName} and {apexName}. Beating {bossName} takes you to the next one for good. Each has stronger enemies, better materials and a higher level cap.',
      simple: 'There are {worldTotal} worlds. Beat {bossName} to go to the next one.',
    },
  },
  {
    id: 'camp',
    term: { standard: 'Camp', simple: 'Camp' },
    definition: {
      standard: 'A group of enemies around a campfire, found from {challengerName} on. When one notices you, the rest soon join. Defeat them all to open their chest of [[materials|exp material]].',
      simple: 'A group of enemies. Beat them all to get a chest.',
    },
  },
  {
    id: 'sneak attack',
    term: { standard: 'Sneak attack', simple: 'Sneak attack' },
    definition: {
      standard: 'Your first hit on a sleeping enemy, which deals {sneakPct}% more [[damage]]. Enemies sleep from {challengerName} on.',
      simple: 'Hit a sleeping enemy first. It hurts more.',
    },
  },
  {
    id: 'waypoint',
    term: { standard: 'Waypoint', simple: 'Waypoint' },
    definition: {
      standard: 'A stone you wake by walking up to it, found from {challengerName} on. Press {mapKey} to open the map and travel to any awake one while no enemy is fighting you.',
      simple: 'Walk to the stone. Then you can go back to it from the map.',
    },
  },
  {
    id: 'settlement',
    term: { standard: 'Kingdom and villages', simple: 'Towns' },
    definition: {
      standard: 'Safe places on {apexName}. Enemies can’t enter or hurt you there, and you can’t attack. Press {talkKey} near a resident to talk.',
      simple: 'Safe places on {apexName}. No enemies can come in. Press {talkKey} to talk to people.',
    },
  },
  {
    id: 'title',
    term: { standard: 'Titles', simple: 'Titles' },
    definition: {
      standard: 'Rewards for special deeds. Wear up to 3 at once on the Titles page of your Journal ({journalKey}) for their effects. You keep titles when you die. Some are hidden and give only a hint.',
      simple: 'You get titles for special things. Wear up to 3 to use their powers. You never lose them.',
    },
  },
  {
    id: 'quest',
    term: { standard: 'Quests and trust', simple: 'Quests' },
    definition: {
      standard: 'People in the kingdom and villages ask for help. A gold ! offers a quest and a green ? pays you. Carry up to {maxQuests}, and see them on the Quests page of your Journal ({journalKey}). Every quest earns trust, which opens better quests and bigger rewards.',
      simple: 'A gold ! means someone needs help. Do it, then go back to the green ? for a reward. You can have {maxQuests} quests.',
    },
  },
  {
    id: 'hexa crystal',
    term: { standard: 'Hexa Crystal', simple: 'Hexa Crystal' },
    definition: {
      standard: 'A rare crystal {bossName} drops the first time you beat him on each [[difficulty]], three in all. You never lose it by falling. Each [[class upgrade]] costs {upgradeCost}.',
      simple: 'Beat {bossName} to get one. Use it to upgrade your class.',
    },
  },
  {
    id: 'class upgrade',
    term: { standard: 'Class upgrade', simple: 'Class upgrade' },
    definition: {
      standard: 'A stronger form of your class, chosen on the Class page of your character screen ({characterKey}). The first, at [[level]] {firstUpgradeLevel}, sets your path and gives a [[passive]]. The second, at level {secondUpgradeLevel}, gives a [[class skill]]. Each costs {upgradeCost} [[Hexa Crystal]].',
      simple: 'Make your class stronger at levels {firstUpgradeLevel} and {secondUpgradeLevel}. Press {characterKey} and open the Class page.',
    },
  },
  {
    id: 'penta crystal',
    term: { standard: 'Penta Crystal', simple: 'Penta Crystal' },
    definition: {
      katana: { standard: 'A rare crystal from a [[legend]] on {challengerName} ({pentaChancePct}% chance, sure on the {pentaGuarantee}th without one) or {apexName} ({pentaApexChancePct}%, sure on the {pentaApexGuarantee}th). It never vanishes from the ground and you never lose it by falling. Each [[minor upgrade]] costs {minorCost}.', simple: 'Legends drop it sometimes, from {challengerName} on. Use it for small class upgrades.' },
      scythe: { standard: 'A rare crystal from a [[legend]] on {challengerName} ({pentaChancePct}% chance, sure on the {pentaGuarantee}th without one) or {apexName} ({pentaApexChancePct}%, sure on the {pentaApexGuarantee}th). It never vanishes from the ground and you never lose it by falling. Each [[minor upgrade]] costs {minorCost}.', simple: 'Legends drop it sometimes, from {challengerName} on. Use it for small class upgrades.' },
      dagger: { standard: 'A rare crystal from a [[legend]] on {challengerName} ({pentaChancePct}% chance, sure on the {pentaGuarantee}th without one) or {apexName} ({pentaApexChancePct}%, sure on the {pentaApexGuarantee}th). It never vanishes from the ground and you never lose it by falling. Each [[minor upgrade]] costs {minorCost}.', simple: 'Legends drop it sometimes, from {challengerName} on. Use it for small class upgrades.' },
      standard: 'A rare crystal from a [[legend]] on {challengerName} ({pentaChancePct}% chance, sure on the {pentaGuarantee}th without one) or {apexName} ({pentaApexChancePct}%, sure on the {pentaApexGuarantee}th). It never vanishes from the ground and you never lose it by falling. Each [[minor upgrade]] costs {minorCost}, and {switchCost} can switch your path after the second [[class upgrade]].',
      simple: 'Legends drop it sometimes, from {challengerName} on. Use it for small class upgrades, or save {switchCost} to switch your path.',
    },
  },
  {
    id: 'totem',
    term: { standard: 'Totem', simple: 'Totem' },
    definition: {
      standard: 'A reward from some [[quest]] givers in {apexName}, and for three stars at Moonglass. A deadly hit breaks one instead of you: you keep {totemSharePct}% HP, nothing hurts you for {totemGuard}s and enemies nearby are pushed away. It works once per boss fight, and every {totemRestMinutes} minutes elsewhere. Falling still costs a [[level]]. You can carry {totemLimit}.',
      simple: 'A deadly hit breaks it, and you stay alive. You can carry {totemLimit}.',
    },
  },
  {
    id: 'safe stun',
    term: { standard: 'Safe stun', simple: 'Safe stun' },
    definition: {
      standard: 'In [[Moonglass|moonglass]] a stunned boss lies still for a long time, and nothing can hurt you until it ends, so play your longest combo. The bar under its HP shows the time left. It trembles in the last {safeStunWarning}s, then pushes you away. Each boss is stunned in its own way, shown under its name.',
      simple: 'In Moonglass a stunned boss cannot hurt you. Hit it as much as you can. It shakes before it wakes.',
    },
  },
  {
    id: 'moonglass',
    term: { standard: 'Moonglass', simple: 'Moonglass' },
    definition: {
      standard: 'A still pool in the far northeast of {apexName}. Look in from its edge to choose a boss and fight it as often as you like, purely for fun. Bosses drop nothing there, a fall costs nothing, and you come back as you went in. Each boss has its own fixed [[level]], so a higher level hits it harder and takes less damage. Each boss has 3 stars to earn, and your best time earns one of four ranks. The timer shows the best rank you can still reach.',
      simple: 'A pool in {apexName}. Choose a boss and fight for fun. You lose nothing. Win faster for a better rank.',
    },
  },
  {
    id: 'usable item',
    term: { standard: 'Usable item', simple: 'Usable item' },
    definition: {
      standard: 'An item with a job of its own: Waystone Shard, Campfire Kit, Hunter’s Whistle, Fate Coin, [[Lucky Clover]], [[Meat Bait]] and [[Gate Key]]s. Click it in the [[inventory]] and press Use. A Fate Coin is tossed while you choose a [[blessing]].',
      simple: 'Click it in your bag and press Use.',
    },
  },
  {
    id: 'lucky clover',
    term: { standard: 'Lucky Clover', simple: 'Lucky Clover' },
    definition: {
      standard: 'A [[usable item]] that makes the next [[legend]] to fall surely drop a [[Penta Crystal]], on {challengerName} and {apexName}. The luck has no time limit and stays if you fall. {cloverChestPct}% of dungeon boss chests hold one, and you can carry one.',
      simple: 'Use it, then beat a Legend. It drops a Penta Crystal for sure.',
    },
  },
  {
    id: 'meat bait',
    term: { standard: 'Meat Bait', simple: 'Meat Bait' },
    definition: {
      standard: 'A [[usable item]] from camp chests and Elites. Up to {baitMost} awake Commons and Elites nearby come and eat. Until they are done they hardly notice you, and your first hit on each is a sneak attack, but it wakes everyone at the meat. Something in Lake Stillwater would like it too.',
      simple: 'Enemies come to eat it. Hit them while they eat!',
    },
  },
  {
    id: 'gate key',
    term: { standard: 'Gate Key', simple: 'Gate Key' },
    definition: {
      standard: 'A [[usable item]] that opens an extra [[dungeon gate]] in front of you, only on {apexName}. Its letter is the rank, and the place decides which dungeon it is. A Gate Key A needs level {keyLevelA}, a Gate Key S level {keyLevelS}. One such gate can be open at a time, and it stays until its boss falls.',
      simple: 'It opens a dungeon where you stand. Its letter is the rank.',
    },
  },
  {
    id: 'keepsake',
    term: { standard: 'Keepsake', simple: 'Keepsake' },
    definition: {
      standard: 'Something small a dungeon boss leaves behind the first time you beat it. Keepsakes sit on the shelf of the Companion page in your Journal.',
      simple: 'A small gift from a boss. You get each one once.',
    },
  },
  {
    id: 'bond',
    term: { standard: 'Bond', simple: 'Bond' },
    definition: {
      standard: 'How close you and your companion are. It grows as you explore, help people and win, and it never drops. She never fights, but she pulls in drops, makes campfires heal more and leans toward hidden places.',
      simple: 'How much your little friend likes you. It never goes down.',
    },
  },
  {
    id: 'minor upgrade',
    term: { standard: 'Minor upgrade', simple: 'Small upgrade' },
    definition: {
      standard: 'A small boost to your [[passive]], [[heavy attack]] or [[class skill]], learned in order on the Class page. Each path has four, and you keep them if you switch paths.',
      simple: 'A small boost for your class. Get it on the Class page.',
    },
  },
  {
    id: 'ultimate',
    term: { standard: 'Ultimate', simple: 'Ultimate' },
    definition: {
      standard: 'The strongest skill, given by the final class at the end of a path on the Class page, which opens at level {finalLevel} for {finalCost} [[octa crystal]]s. Hitting enemies charges it, and each parry or perfect dodge adds {ultimateDefensePct}%. When it is full, press {ultimateKey}: time stops until it lands. It needs an enemy in range and has a short [[cooldown]].',
      simple: 'A huge attack from the final class. Fight to fill it, then press {ultimateKey}.',
    },
  },
  {
    id: 'dungeon gate',
    term: { standard: 'Dungeon gate', simple: 'Dungeon gate' },
    definition: {
      standard: 'A portal to a dungeon, found on Challenger and Apex. Its letter is its rank, from C up to S. On {apexName}, rank A is always level {rankALevel} and rank S level {rankSLevel}. Stand in it to go in. Enemies inside give {dungeonExpPct}% more exp on {challengerName} and less on {apexName}, and a gate more than {gateGrace} levels below you gives even less. There is no way out until its boss falls, and falling yourself resets its rooms. Beating the boss closes the gate, and a new one opens elsewhere after about {gateMinutes} minutes.',
      simple: 'Stand in it to enter a dungeon. Beat the boss to get out. A new one opens later.',
    },
  },
  {
    id: 'blessing',
    term: { standard: 'Blessing', simple: 'Blessing' },
    definition: {
      standard: 'A bonus you pick after a fight in a dungeon, one of three. Picking the same one again makes it stronger. All of them end when you leave the [[dungeon|dungeon gate]] or fall.',
      simple: 'A bonus you pick in a dungeon. It ends when you leave.',
    },
  },
  {
    id: 'octa crystal',
    term: { standard: 'Octa Crystal', simple: 'Octa Crystal' },
    definition: {
      standard: 'A crystal from the boss of every rank A [[dungeon|dungeon gate]], found on Apex from level {keyLevelA}. You never lose it by falling. The last [[class upgrade]] costs {finalCost} and needs level {finalLevel}.',
      simple: 'Beat a rank A dungeon to get one. {finalCost} unlock your final class.',
    },
  },
  {
    id: 'status icon',
    term: { standard: 'Status icon', simple: 'Effect icon' },
    definition: {
      standard: 'A small icon above your HP bar for each temporary effect on you. Green circles are buffs, which help you, and red squares are debuffs, which hurt you. The dark sweep shows the time running out. Point at an icon to read what it does.',
      simple: 'Small icons above your HP. Green is good and red is bad. Point at one to read it.',
    },
  },
  {
    id: 'passive',
    term: { standard: 'Passive', simple: 'Passive' },
    definition: {
      standard: 'A power from a [[class upgrade]] that works without a key. Some are always on, and others start when you meet a condition. The Class page labels each one by what it does, such as Rage, Long range or Rapid fire.',
      simple: 'A power that works by itself. A short label on the Class page says what it does.',
    },
  },
  {
    id: 'class skill',
    term: { standard: 'Class skill', simple: 'Class skill' },
    definition: {
      standard: 'A strong skill from a [[class upgrade]], usually the second. Press {skillKey} to use it, then wait for its [[cooldown]]. Slows and stuns from it are half as strong on {bossName}.',
      simple: 'Press {skillKey} to use your special skill. Then wait.',
    },
  },
  {
    id: 'pierce',
    term: { standard: 'Pierce', simple: 'Pierce' },
    definition: {
      standard: 'Passing through enemies. The Archer\'s [[heavy attack]] arrow pierces every enemy within its {heavyArrowReach}px reach and hits each one once.',
      simple: 'The big arrow goes through enemies. It hits each one.',
    },
  },
  {
    id: 'batak',
    locked: true,
    term: { standard: 'Batak', simple: 'Batak' },
    definition: {
      standard: 'Filipino slang for someone who grinds endlessly or plays incredibly well. Praise or teasing, depending on who says it.',
      simple: 'A Filipino word for someone who plays a lot, or plays very well.',
    },
  },
];
