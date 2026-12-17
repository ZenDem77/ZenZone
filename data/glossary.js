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
      standard: 'The wait before you can use something again. The [[heavy attack]] needs {heavyCooldown}s and your [[dash]] charges {dashCooldown}s. The icons at the bottom right count it down.',
      simple: 'A skill needs a rest after use. Its icon counts down.',
    },
  },
  {
    id: 'exp',
    term: { standard: 'Exp', simple: 'Exp' },
    definition: {
      standard: 'Experience earned by defeating enemies. Stronger enemies give much more. Fill the exp bar at the bottom to gain a [[level]].',
      simple: 'You get exp for beating enemies. Fill the bar to grow.',
    },
  },
  {
    id: 'level',
    term: { standard: 'Level', simple: 'Level' },
    definition: {
      standard: 'How strong you are. Each level gives {pointsPerLevel} [[stat point]] and fully heals you. The cap is {casualCap} in {casualName}, {challengerCap} in {challengerName} and {apexCap} in {apexName}. Each level you are above a target adds {levelFactor}% damage.',
      simple: 'Your level goes up with exp. Each level heals you. Each level gives a point.',
    },
  },
  {
    id: 'stat point',
    term: { standard: 'Stat point', simple: 'Point' },
    definition: {
      standard: 'Earned every [[level]]. Click a + on the stat panel or press 1 to 6 to spend it. Each stat holds up to {statCap} points ({moveSpeedCap} for [[movement speed]]).',
      simple: 'You get one each level. Click a plus to spend it.',
    },
  },
  {
    id: 'max hp',
    term: { standard: 'Max HP', simple: 'Max HP' },
    definition: {
      standard: 'The most health you can have. If your HP reaches 0 you fall and return to your last [[checkpoint]].',
      simple: 'Your most health. More points mean more health.',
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
      standard: 'Ignores part of the target\'s [[defense]]: {penetrationPerPoint}% per point, up to {penetrationMax}%. It matters most on harder [[difficulties|difficulty]], where enemies have more defense.',
      simple: 'It breaks through enemy armor. It helps more on harder games.',
    },
  },
  {
    id: 'defense',
    term: { standard: 'Defense', simple: 'Armor' },
    definition: {
      standard: 'Lowers the damage you take. A hit is multiplied by {defenseScale} / ({defenseScale} + defense), so {defenseScale} defense halves it. [[Penetration]] ignores part of it.',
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
      standard: 'The [[level]] you return to if you fall. In {casualName} every level is one. In {challengerName} they are levels {challengerOffsets} of every {challengerPeriod}. In {apexName} they are every {apexInterval}th level.',
      simple: 'If you fall, you go back here.',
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
];
