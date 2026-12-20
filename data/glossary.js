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
      standard: 'A red or gold ring that shrinks onto the attacker over the last {cueTime}s of a [[windup]]. The hit lands the moment it closes. For a shot, the ring closes on the projectile as it reaches you.',
      simple: 'A colored ring shrinks onto the enemy. The hit lands when it closes.',
    },
  },
  {
    id: 'normal attack',
    term: { standard: 'Normal attack', simple: 'Plain attack' },
    definition: {
      standard: 'An attack with no colored ring and a white outline. It deals x1 [[damage]] and never stuns you. Step away or [[dash]] to avoid it.',
      simple: 'An attack with no colored ring. It does not stun you.',
    },
  },
  {
    id: 'red attack',
    term: { standard: 'Red attack', simple: 'Red attack' },
    definition: {
      standard: 'An attack marked by a red outline and a red [[cue ring]]. It deals x{redMultiplier} [[damage]] and leaves you [[staggered|stagger]] for {redStun}s. [[Dash]] through it to stay safe.',
      simple: 'Red attacks hit harder. They stun you. Dash to stay safe.',
    },
  },
  {
    id: 'gold attack',
    term: { standard: 'Gold attack', simple: 'Gold attack' },
    definition: {
      standard: 'The strongest attack, marked in gold. It deals x{goldMultiplier} [[damage]], causes [[knockback]] and leaves you [[staggered|stagger]] for {goldStun}s. [[Dash]] through it, or beat it with a [[parry]] or an [[evade]].',
      simple: 'Gold attacks hit hardest. They push you back. Use Space or dash.',
    },
  },
  {
    id: 'parry',
    term: { standard: 'Parry', simple: 'Parry' },
    definition: {
      standard: 'Melee only. Press Space in the last {defendWindow}s before a [[gold attack]] lands. Your sword blocks it, the attacker is [[staggered|stagger]] for {parryStagger}s, and you get a [[dash]] charge back.',
      simple: 'Melee uses Space to block gold attacks. Press it as the ring closes.',
    },
  },
  {
    id: 'evade',
    term: { standard: 'Evade', simple: 'Evade' },
    definition: {
      standard: 'Ranged only. Press Space in the last {defendWindow}s before a [[gold attack]] lands. You slide aside, enemies and their shots slow down for {evadeSlow}s, and you get a [[dash]] charge back.',
      simple: 'Ranged uses Space to slide away. Press it as the ring closes.',
    },
  },
  {
    id: 'dodge',
    term: { standard: 'Dodge', simple: 'Dodge' },
    definition: {
      standard: 'Avoiding a hit. A [[dash]] whose [[invincibility]] covers a red or gold hit is a perfect dodge: you take no damage and see "Perfect dodge!".',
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
      standard: 'A short time when hits cannot hurt you. A [[dash]] gives {dashInvincibility}s. A successful [[parry]] or [[evade]] also gives a moment of it.',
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
      standard: 'Hold left mouse to [[charge]], then let go. Melee dashes forward and swings; ranged fires a huge arrow that can [[pierce]]. It has a {heavyCooldown}s [[cooldown]].',
      simple: 'Hold the left button. Let go for a big hit.',
    },
  },
  {
    id: 'charge',
    term: { standard: 'Charge', simple: 'Charge' },
    definition: {
      standard: 'Holding left mouse to power up a [[heavy attack]]. Charging starts after {tapThreshold}s of holding and is full after {chargeTime}s more. The bar under you shows the [[multiplier]].',
      simple: 'Hold the button. A bar fills under you.',
    },
  },
  {
    id: 'multiplier',
    term: { standard: 'Multiplier', simple: 'Multiplier' },
    definition: {
      standard: 'A number your [[damage]] is multiplied by. A full [[charge]] gives x{maxMultiplier}. Red hits use x{redMultiplier} and gold hits x{goldMultiplier}.',
      simple: 'It makes a hit stronger. x2 means twice the damage.',
    },
  },
  {
    id: 'cooldown',
    term: { standard: 'Cooldown', simple: 'Rest time' },
    definition: {
      standard: 'The wait before you can use something again. The [[heavy attack]] needs {heavyCooldown}s, your [[dash]] charges {dashCooldown}s and [[heal]] {healCooldown}s. The icons at the bottom right count it down.',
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
      standard: 'Shard, Crystal and Core, worth {casualMaterials} exp in {casualName}, {challengerMaterials} in {challengerName} and {apexMaterials} in {apexName}. Walk within {magnetRadius} px to pull a drop in. Drops vanish after {dropLifetime}s.',
      simple: 'Shiny drops from enemies. Walk close to grab them.',
    },
  },
  {
    id: 'inventory',
    term: { standard: 'Inventory', simple: 'Bag' },
    definition: {
      standard: 'Your satchel, where your [[materials|exp material]] are kept until you spend them. Press {characterKey} and open the Inventory ribbon to see them. Materials are spent from the Level page.',
      simple: 'Your bag. Press {characterKey} to open it.',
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
      standard: 'How strong you are. Each level raises your [[damage]], [[max HP]] and [[defense]] by {statGrowthPct}%, up to level {growthMaxLevel}; after that your stats stay the same. Spend [[materials|exp material]] on the Level page ({characterKey}) to level up. The cap is {casualCap} in {casualName}, {challengerCap} in {challengerName} and {apexCap} in {apexName}. Each level you are above a target adds {levelFactor}% damage.',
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
      standard: 'The most health you can have. Leveling up raises it but does not refill your HP; use [[heal]] for that. If your HP reaches 0 you fall (see [[checkpoint]]).',
      simple: 'Your most health. It grows each level.',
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
      standard: 'Ignores part of the target\'s [[defense]]: {penetrationPerLevel}% per [[level]] up to level {growthMaxLevel}, and never more than {penetrationMax}%.',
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
      standard: 'How fast you walk, in pixels per second. In water everyone moves at {waterSpeedPct}% speed.',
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
      standard: 'A green square, levels {eliteMin} to {eliteMax}. It lunges or shoots and can use [[red attacks|red attack]]. It notices you within {eliteDetect}px.',
      simple: 'A green square. It can use red attacks.',
    },
  },
  {
    id: 'legend',
    term: { standard: 'Legend', simple: 'Legend' },
    definition: {
      standard: 'A blue pentagon living only in the four map corners, levels {legendMin} to {legendMax}. It uses red and gold attacks and a wide slash, and explodes shortly after it dies.',
      simple: 'A blue pentagon in the corners. It explodes when it dies.',
    },
  },
  {
    id: 'boss',
    term: { standard: 'Boss', simple: 'Boss' },
    definition: {
      standard: '{bossName}, the octagon waiting behind the entrance at the top of the map. {bossName} mixes every attack color and returns each time you enter. Beat {bossName} to clear a [[difficulty]].',
      simple: '{bossName} is the boss. Beat {bossName} to win.',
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
      standard: 'The lowest [[level]] a fall can take you to. Falling costs {challengerLoss} level in {challengerName} and {apexLoss} levels in {apexName}, never below your last checkpoint, and you keep your materials. In {casualName} you lose nothing. Checkpoints are levels {challengerOffsets} of every {challengerPeriod} in {challengerName} and every {apexInterval}th level in {apexName}. Reaching one takes a [[checkpoint snapshot]].',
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
      standard: 'How hard the run is: {casualName}, {challengerName} or {apexName}. Beating {bossName} lets you move up. Harder difficulties have stronger enemies, more exp and a higher level cap.',
      simple: 'How hard the game is. Beat the boss to go harder.',
    },
  },
  {
    id: 'pierce',
    term: { standard: 'Pierce', simple: 'Pierce' },
    definition: {
      standard: 'Passing through enemies. The ranged [[heavy attack]] arrow pierces every enemy within its {heavyArrowReach}px reach and hits each one once.',
      simple: 'The big arrow goes through enemies. It hits each one.',
    },
  },
  {
    id: 'server save',
    term: { standard: 'Server save', simple: 'Online save' },
    definition: {
      standard: 'Your {slotCount} characters, kept on the game server with your account and never in the browser. Levels, items, checkpoints and boss wins are saved within {progressBatch}s of changing, and position and HP every {momentInterval}s and when you leave. Logging in anywhere loads the same saves.',
      simple: 'Your saves live on the server. They follow your account.',
    },
  },
  {
    id: 'reconnect hold',
    term: { standard: 'Reconnect hold', simple: 'Waiting for you' },
    definition: {
      standard: 'When your connection drops during solo play, the server pauses your run for {disconnectHold}s. Reconnect or log in again in time and you continue where you were, with the same enemies. After that the run is saved and closed.',
      simple: 'If your internet drops, your game waits {disconnectHold}s.',
    },
  },
  {
    id: 'pvp match',
    term: { standard: 'PvP match', simple: 'Player fight' },
    definition: {
      standard: 'A fight against another player, started by a request from the player list. The first to win {roundsToWin} rounds wins, and each round lasts up to {roundTime}s. In Save vs save you bring one of your characters as it is; in Standard you both pick any class and level. A match never changes your saves; only your wins and losses are recorded. Dropping for {pvpReconnect}s loses the round.',
      simple: 'Fight another player. Win {roundsToWin} rounds to win. Your saves do not change.',
    },
  },
  {
    id: 'heavy commit',
    term: { standard: 'Heavy commit', simple: 'Big hit wait' },
    definition: {
      standard: 'In a [[PvP match|pvp match]] a [[heavy attack]] counts as a [[gold attack]]. On release you stand still for {heavyCommit}s under a closing gold ring, your aim locks {aimLock}s before the strike, then it fires. The other player can [[parry]], [[evade]] or [[dash]] through it in the last {defendWindow}s. A parried attacker is [[staggered|stagger]] for {pvpParryStagger}s.',
      simple: 'In player fights, your big hit waits {heavyCommit}s with a gold ring. The other player can block it.',
    },
  },
  {
    id: 'coop boss run',
    term: { standard: 'Co-op boss run', simple: 'Team boss' },
    definition: {
      standard: 'A boss fight for up to {coopMaxPlayers} players from a boss lobby, each with one of their own characters at full HP. The boss gets HP for each player and x{coopDamagePerPlayer} more damage for each extra player, fixed when the fight starts. At 0 HP you are down with no revive. A win counts for everyone; a loss costs nothing.',
      simple: 'Fight a boss with friends. If you fall, you can watch. Losing costs nothing.',
    },
  },
];
