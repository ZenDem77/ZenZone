export const TUTORIAL_GROUPS = [
  { id: 'basics', title: { standard: 'Basics', simple: 'Basics' }, lessons: ['moving', 'attacking', 'heavy', 'dash'] },
  { id: 'combat', title: { standard: 'Combat', simple: 'Fighting' }, lessons: ['enemies', 'colors', 'defend', 'stun', 'skill'] },
  { id: 'world', title: { standard: 'World', simple: 'The world' }, lessons: ['levels', 'map', 'boss', 'saving', 'beyond'] },
];

export const TUTORIAL_LESSONS = [
  {
    id: 'moving',
    number: 1,
    room: 'moving',
    title: { standard: 'Moving', simple: 'Walking' },
    summary: { standard: 'Walk with W A S D.', simple: 'Learn to walk.', touch: { standard: 'Walk with your left thumb.', simple: 'Learn to walk.' } },
    steps: [
      {
        title: { standard: 'Move around', simple: 'Walk' },
        text: {
          standard: 'Use W A S D to walk. W moves up, S moves down, A moves left and D moves right.',
          simple: 'Press W, A, S or D. You will walk.', touch: { standard: 'Put your left thumb anywhere on the left side of the screen and slide it. You walk the way you slide.', simple: 'Slide your left thumb on the left side. You will walk.' },
        },
        keys: ['W', 'A', 'S', 'D'],
        task: { type: 'press', codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD'] },
        hint: { standard: 'Press any of the W, A, S or D keys.', simple: 'Try the W key.', touch: { standard: 'Touch the left side of the screen and slide your thumb.', simple: 'Slide your left thumb.' } },
      },
      {
        title: { standard: 'Reach the rings', simple: 'Find the rings' },
        text: {
          standard: 'Walk into the {ringCount} glowing rings in number order. The next ring glows brightest.',
          simple: 'Walk into each glowing ring. Go in number order.',
        },
        keys: ['W', 'A', 'S', 'D'],
        task: { type: 'rings' },
        hint: { standard: 'Follow the arrow to the brightest ring.', simple: 'Follow the arrow.' },
      },
    ],
  },
  {
    id: 'attacking',
    number: 2,
    room: 'attacking',
    title: { standard: 'Attacking', simple: 'Hitting' },
    summary: { standard: 'Hit the training dummy.', simple: 'Hit the dummy.' },
    steps: [
      {
        title: { standard: 'Target and attack', simple: 'Attack' },
        text: {
          standard: 'Walk up to the dummy until brackets close around it: it is now your [[target]]. Press left mouse and your {weapon} aims at it by itself.',
          simple: 'Walk to the dummy. See the brackets? Click the left mouse button.',
        },
        keys: ['LMB'],
        task: { type: 'press', codes: ['Mouse0'] },
        hint: { standard: 'Walk up to the dummy and click the left mouse button.', simple: 'Click the left mouse button.' },
      },
      {
        title: { standard: 'Keep hitting', simple: 'Hit it more' },
        text: {
          standard: 'Hit the dummy {count} times. Click once per attack; you can attack every {attackSpeed}s ([[attack speed]]). Holding the button charges a [[heavy attack]] instead.',
          simple: 'Hit the dummy {count} times. Click, do not hold.',
        },
        keys: ['LMB'],
        task: { type: 'hits', goal: 'attackHits' },
        hint: { standard: 'Stand close to the dummy and click left mouse.', simple: 'Walk close. Click the left button.' },
      },
    ],
  },
  {
    id: 'heavy',
    number: 3,
    room: 'heavy',
    title: { standard: 'Heavy attack', simple: 'Big hit' },
    summary: { standard: 'Charge a stronger attack.', simple: 'Make a big hit.' },
    steps: [
      {
        title: { katana: { standard: 'Charge it up', simple: 'Hold it' }, scythe: { standard: 'Charge it up', simple: 'Hold it' }, dagger: { standard: 'Charge it up', simple: 'Hold it' }, standard: 'Charge it up', simple: 'Fill the bar' },
        text: {
          katana: { standard: 'Hold left mouse to [[charge]]. A short moment is enough for a first try.', simple: 'Hold the left mouse button.' },
          scythe: { standard: 'Hold left mouse to [[charge]]. A short moment is enough for a first try.', simple: 'Hold the left mouse button.' },
          dagger: { standard: 'Hold left mouse to [[charge]]. A short moment is enough for a first try.', simple: 'Hold the left mouse button.' },
          standard: 'Hold left mouse. After {tapThreshold}s you start to [[charge]], and the bar under you fills over {chargeTime}s up to {maxMultiplier%} damage ([[multiplier]]).',
          simple: 'Hold the left mouse button. Watch the bar fill up.',
        },
        keys: ['HOLD LMB'],
        task: { type: 'heavyFull' },
        hint: { katana: { standard: 'Keep holding the button down.', simple: 'Keep holding the button down.' }, scythe: { standard: 'Keep holding the button down.', simple: 'Keep holding the button down.' }, dagger: { standard: 'Keep holding the button down.', simple: 'Keep holding the button down.' }, standard: 'Keep holding until the bar shows MAX.', simple: 'Keep holding the button down.' },
      },
      {
        title: { standard: 'Release', simple: 'Let go' },
        text: {
          katana: { standard: 'Now let go of the button. {heavyEffect}', simple: 'Now let go of the button. {heavyEffectSimple}' },
          scythe: { standard: 'Now let go of the button. {heavyEffect}', simple: 'Now let go of the button. {heavyEffectSimple}' },
          dagger: { standard: 'Now let go of the button. {heavyEffect}', simple: 'Now let go of the button. {heavyEffectSimple}' },
          standard: 'Release at full charge. {heavyEffect}',
          simple: 'Now let go of the button. {heavyEffectSimple}',
        },
        keys: ['HOLD LMB'],
        task: { type: 'heavyRelease' },
        hint: { katana: { standard: 'Hold the button again for a moment, then let go.', simple: 'Hold the button. Then let go.' }, scythe: { standard: 'Hold the button again for a moment, then let go.', simple: 'Hold the button. Then let go.' }, dagger: { standard: 'Hold the button again for a moment, then let go.', simple: 'Hold the button. Then let go.' }, standard: 'Charge to MAX again, then let go.', simple: 'Fill the bar. Then let go.' },
      },
      {
        without: ['katana', 'scythe', 'dagger'],
        title: { standard: 'Cooldown', simple: 'Wait for it' },
        text: {
          standard: 'The heavy attack now has a {heavyCooldown}s [[cooldown]]. The ring around the attack button fills up again as it recovers, with the time left above it. Normal attacks still work.',
          simple: 'The big hit needs a rest. Watch the ring around the attack button fill up.',
        },
        keys: [],
        task: { type: 'heavyReady' },
        hint: { standard: 'The ring around the attack button shows the time left.', simple: 'Look at the bottom right.' },
      },
    ],
  },
  {
    id: 'dash',
    number: 4,
    room: 'dash',
    title: { standard: 'Dash', simple: 'Quick jump' },
    summary: { standard: 'Dash through the gates.', simple: 'Zoom through gates.' },
    steps: [
      {
        title: { standard: 'Dash through two gates', simple: 'Dash twice' },
        text: {
          standard: 'Right mouse dashes the way you are moving. You have {dashCharges} charges. Dash through gates 1 and 2 using both.',
          simple: 'Click the right mouse button to dash. Dash through gates 1 and 2.',
        },
        keys: ['RMB'],
        task: { type: 'gates', gates: [0, 1] },
        hint: { standard: 'Walk toward a gate and press right mouse.', simple: 'Walk at a gate. Click right.' },
      },
      {
        title: { standard: 'Wait for the refill', simple: 'Wait' },
        text: {
          standard: 'Both charges refill {dashCooldown}s after your first dash. Watch the dots above the RMB icon.',
          simple: 'Your dashes come back soon. Watch the dots.',
        },
        keys: [],
        task: { type: 'dashRefilled' },
        hint: { standard: 'The dots above the RMB icon fill when ready.', simple: 'Look at the dots.' },
      },
      {
        title: { standard: 'Last gate', simple: 'One more' },
        text: {
          standard: 'Dash through gate 3. While dashing you have {dashInvincibility}s of [[invincibility]].',
          simple: 'Dash through gate 3.',
        },
        keys: ['RMB'],
        task: { type: 'gates', gates: [2] },
        hint: { standard: 'Walk toward gate 3 and press right mouse.', simple: 'Walk at gate 3. Click right.' },
      },
    ],
  },
  {
    id: 'enemies',
    number: 5,
    room: 'enemies',
    title: { standard: 'Enemy types', simple: 'Enemies' },
    summary: { standard: 'Meet every enemy shape.', simple: 'Meet the enemies.' },
    steps: [
      {
        title: { standard: 'Meet the enemies', simple: 'Meet the enemies' },
        text: {
          standard: 'Every enemy has its own shape. Walk up to each of the 4 shapes to read its card. These are statues, so they will not attack.',
          simple: 'Walk up to each shape. Read its card.',
        },
        keys: ['W', 'A', 'S', 'D'],
        task: { type: 'exhibits' },
        waitForNext: true,
        hint: { standard: 'Walk next to a shape without a green check.', simple: 'Walk to the next shape.' },
      },
    ],
  },
  {
    id: 'colors',
    number: 6,
    room: 'colors',
    title: { standard: 'Attack colors', simple: 'Attack colors' },
    summary: { standard: 'Normal, red, gold and blue attacks.', simple: 'Read attack colors.' },
    steps: [
      {
        title: { standard: 'Normal attacks', simple: 'White attacks' },
        text: {
          standard: 'Watch the dummy. Before every attack an enemy has a [[windup]]: it pulls back and grows a white outline. A [[normal attack]] has no colored ring.',
          simple: 'Watch the dummy. It pulls back first. Then it attacks.',
        },
        keys: [],
        dummyAttack: { type: 'normal' },
        task: { type: 'watch', attack: 'normal', goal: 'watchEach' },
        waitForNext: true,
        hint: { standard: 'Stay where you are and watch the dummy.', simple: 'Just watch.' },
      },
      {
        title: { standard: 'Red attacks', simple: 'Red attacks' },
        text: {
          standard: 'A [[red attack]] glows red, and a [[cue ring]] shrinks onto the enemy. The hit lands when the ring closes. A red hit stuns you for {redStun}s.',
          simple: 'Red attacks have a red ring. The hit lands when it closes.',
        },
        keys: [],
        dummyAttack: { type: 'red' },
        task: { type: 'watch', attack: 'red', goal: 'watchEach' },
        waitForNext: true,
        hint: { standard: 'Watch the ring shrink onto the dummy.', simple: 'Watch the red ring.' },
      },
      {
        title: { standard: 'Gold attacks', simple: 'Gold attacks' },
        text: {
          standard: 'A [[gold attack]] works the same way with a gold ring. It is the strongest: a gold hit stuns you for {goldStun}s and knocks you back.',
          simple: 'Gold attacks have a gold ring. They hit hardest.',
        },
        keys: [],
        dummyAttack: { type: 'gold' },
        task: { type: 'watch', attack: 'gold', goal: 'watchEach' },
        waitForNext: true,
        hint: { standard: 'Watch the gold ring shrink onto the dummy.', simple: 'Watch the gold ring.' },
      },
      {
        title: { standard: 'Dash through red', simple: 'Dodge red attacks' },
        text: {
          standard: 'Stand close to the dummy. Dash through or to the side just before the red ring closes: your dash makes you invincible for {dashInvincibility}s. Dodge {count} red attacks.',
          simple: 'Dash just as the red ring closes.',
        },
        keys: ['RMB'],
        dummyAttack: { type: 'red' },
        task: { type: 'dodge', attack: 'red', goal: 'redDodges' },
        hint: { standard: 'Stand close, wait until the ring is almost closed, then press right mouse.', simple: 'Walk close to the dummy first.' },
      },
      {
        title: { standard: 'Strike back at blue', simple: 'Hit blue attacks' },
        text: {
          standard: 'Dungeon bosses use a fourth color. A [[blue attack]] gathers power for {blueWindup}s and cannot be dodged or blocked. Break it first: land {blueMarks} normal hits, or one heavy, [[class skill]] or ultimate. Break {count}.',
          simple: 'Blue means attack! Hit it {blueMarks} times before the blue ring closes. Do not run.',
        },
        keys: ['LMB'],
        dummyAttack: { type: 'blue', style: 'surge' },
        task: { type: 'strikeBack', goal: 'blueBreaks' },
        hint: { standard: 'Stay close and keep hitting while the blue ring is up. Each hit puts out one mark below it.', simple: 'Stand close and keep hitting.' },
      },
    ],
  },
  {
    id: 'defend',
    number: 7,
    room: 'defend',
    title: { standard: 'Parry, evade or blink', simple: 'Block gold hits' },
    summary: { standard: 'Beat gold attacks with Space.', simple: 'Use Space on gold.' },
    steps: [
      {
        title: { standard: 'Your {defendName}', simple: 'Press Space' },
        text: {
          standard: 'Space is your [[{defendName}]]. It only works on [[gold attacks|gold attack]]. {defendEffect}',
          simple: 'Press Space. {defendEffectSimple}',
        },
        keys: ['SPACE'],
        dummyAttack: false,
        task: { type: 'press', codes: ['Space'] },
        hint: { standard: 'Press the Space bar.', simple: 'Press the Space bar.' },
      },
      {
        title: { standard: 'Beat gold attacks', simple: 'Beat gold attacks' },
        text: {
          standard: 'Press Space in the last {defendWindow}s before the gold ring closes. Too early and it fails. {defendSuccess} {count} times. Turn on Timing or slow the speed if you need help.',
          simple: 'Press Space as the gold ring closes. Do it {count} times.',
        },
        keys: ['SPACE'],
        dummyAttack: { type: 'gold' },
        task: { type: 'defend', goal: 'goldDefends' },
        hint: { standard: 'Wait until the gold ring is almost closed, then press Space.', simple: 'Wait for the ring. Then press Space.' },
      },
    ],
  },
  {
    id: 'stun',
    number: 8,
    room: 'stun',
    title: { standard: 'Stun and knockback', simple: 'Getting dizzy' },
    summary: { standard: 'What red and gold hits do.', simple: 'What hits do.' },
    steps: [
      {
        title: { standard: 'Take a red hit', simple: 'Get hit by red' },
        text: {
          standard: 'Practice mode cannot kill you, so let a red attack hit you. You are [[stunned|stagger]] for {redStun}s: no moving, attacking or dashing. Stars circle you and a bar shows the time left.',
          simple: 'Let the red attack hit you.',
        },
        keys: [],
        dummyAttack: { type: 'red' },
        task: { type: 'stagger', attack: 'red', goal: 'staggerEach' },
        hint: { standard: 'Stand next to the dummy and do not move.', simple: 'Stand close. Do not move.' },
      },
      {
        title: { standard: 'Take a gold hit', simple: 'Get hit by gold' },
        text: {
          standard: 'Now let a gold attack hit you. It causes [[knockback]] and stuns you for {goldStun}s, twice as long as red.',
          simple: 'Now let the gold attack hit you.',
        },
        keys: [],
        dummyAttack: { type: 'gold' },
        task: { type: 'stagger', attack: 'gold', goal: 'staggerEach' },
        hint: { standard: 'Walk back next to the dummy and wait.', simple: 'Walk close. Wait.' },
      },
      {
        title: { standard: 'Avoid the stun', simple: 'Stay safe' },
        text: {
          standard: 'A stun leaves you open to more hits. Dash through red and gold attacks, or {defendName} gold ones, to never be stunned.',
          simple: 'Dash to avoid red and gold. Use Space on gold.',
        },
        keys: ['RMB', 'SPACE'],
        dummyAttack: { types: ['red', 'gold'] },
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
    ],
  },
  {
    id: 'skill',
    without: ['katana', 'scythe', 'dagger'],
    number: 9,
    room: 'skill',
    title: { standard: 'Class skills', simple: 'Special skill' },
    summary: { standard: 'Try the skill of each path.', simple: 'Try a special skill.' },
    steps: [
      {
        title: { standard: 'Your first class skill', simple: 'Special skill' },
        text: {
          standard: 'At level {secondUpgradeLevel} a [[class upgrade]] gives you a [[class skill]] on {skillKey}. Try {skillName}, from the {skillPath} path. {skillText}',
          simple: 'This is {skillName}. Walk to the dummy and press {skillKey}.',
        },
        keys: ['E'],
        branch: 0,
        dummyAttack: false,
        task: { type: 'skillUse' },
        hint: { standard: 'Walk up to the dummy and press {skillKey}.', simple: 'Press {skillKey}.' },
      },
      {
        title: { standard: 'Wait for the cooldown', simple: 'Wait for it' },
        text: {
          standard: 'The {skillKey} button darkens and shows its [[cooldown]]. It takes {practiceCooldown}s here, but {skillCooldown}s in a run, so save it for a good moment.',
          simple: 'The skill needs a rest. Watch the {skillKey} button.',
        },
        keys: [],
        branch: 0,
        dummyAttack: false,
        task: { type: 'skillReady' },
        hint: { standard: 'Use {skillName}, then watch the {skillKey} button.', simple: 'Press {skillKey}. Then watch its button.' },
      },
      {
        title: { standard: 'The other path', simple: 'The other skill' },
        text: {
          standard: 'The {skillPath} path has {skillName} instead. {skillText}',
          simple: 'This is {skillName}. Press {skillKey} to try it.',
        },
        keys: ['E'],
        branch: 1,
        dummyAttack: false,
        task: { type: 'skillUse' },
        hint: { standard: 'Press {skillKey} to use it.', simple: 'Press {skillKey}.' },
      },
      {
        title: { standard: 'Your ultimate', simple: 'The biggest skill' },
        text: {
          standard: 'The final class, from level {finalLevel}, gives you an [[ultimate]] on {ultimateKey}. This is {ultimateName}, from the {finalName}. Hits, parries and perfect dodges charge it in a run. It is full now, so use it on the dummy.',
          simple: 'This is {ultimateName}. Walk to the dummy and press {ultimateKey}.',
        },
        keys: ['Q'],
        branch: 0,
        stage: 3,
        dummyAttack: false,
        task: { type: 'ultimateUse' },
        hint: { standard: 'Walk up to the dummy and press {ultimateKey}.', simple: 'Press {ultimateKey}.' },
      },
    ],
  },
  {
    id: 'levels',
    number: 10,
    room: 'levels',
    title: { standard: 'Materials and leveling', simple: 'Getting stronger' },
    summary: { standard: 'Pick up materials and level up.', simple: 'Level up.' },
    steps: [
      {
        title: { standard: 'Defeat the targets', simple: 'Beat the targets' },
        text: {
          standard: 'Defeat the {count} targets. Enemies do not give [[exp]] directly. They drop [[exp materials|exp material]] instead.',
          simple: 'Beat the {count} targets. They drop shiny [[materials|exp material]].',
        },
        keys: ['LMB'],
        task: { type: 'kills', goal: 'targetKills' },
        hint: { standard: 'Walk up to a target and attack it.', simple: 'Walk close. Click to hit.' },
      },
      {
        title: { standard: 'Pick up the materials', simple: 'Grab the drops' },
        text: {
          standard: 'Walk within {magnetRadius} px of a drop to pull it in. It goes into your satchel, the [[inventory]]. Drops vanish after {dropLifetime}s, so pick them up before you move on.',
          simple: 'Walk near the drops. They fly to you.',
        },
        keys: ['W', 'A', 'S', 'D'],
        task: { type: 'collect', goal: 'materialPickups' },
        hint: { standard: 'Walk toward the shiny drops.', simple: 'Walk to the drops.' },
      },
      {
        title: { standard: 'Level up on the Level page', simple: 'Level up' },
        text: {
          standard: 'Press {characterKey} to open your character screen. When you can afford a level it opens on the Level page, already set to the next [[target level]] with the materials it will spend. Press Level Up or Enter.',
          simple: 'Press {characterKey}. Press Level Up.',
        },
        keys: ['C'],
        task: { type: 'levelUp' },
        hint: { standard: 'If the button says In combat, close the screen and wait {combatGrace}s.', simple: 'Wait if it says In combat.' },
      },
      {
        title: { standard: 'Choose how far to go', simple: 'Pick a level' },
        text: {
          standard: 'Raise the [[target level]] with +, Max or the mouse wheel, and the page picks the materials, largest first. Click a material to add one, right-click to remove one. Exp left over is kept as [[level progress]] for the next level.',
          simple: 'Press + or Max to go higher. Extra exp is kept.', touch: { standard: 'Raise the [[target level]] with + or Max, and the page picks the materials, largest first. Tap a material to add one, and Take back to remove it. Exp left over is kept as [[level progress]] for the next level.', simple: 'Press + or Max to go higher. Extra exp is kept.' },
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Your six stats', simple: 'Your stats' },
        text: {
          standard: 'Your stats are [[max HP]], [[damage]], [[attack speed]], [[penetration]], [[defense]] and [[movement speed]]. They grow on their own each [[level]]. On the Stats page, click one to see where its number comes from.',
          simple: 'You have six stats. They grow each level. Click a violet word, like [[damage]].',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Class upgrades', simple: 'A stronger class' },
        text: {
          standard: '{bossName} drops one [[Hexa Crystal]] on each difficulty. Spend one on the Class page at level {firstUpgradeLevel} to pick a path and gain a [[passive]], and another at level {secondUpgradeLevel} to unlock a [[class skill]] on {skillKey}.',
          simple: 'Beat {bossName} to get a [[Hexa Crystal]]. Use it on the Class page to upgrade your class.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Minor upgrades', simple: 'Small upgrades' },
        text: {
          standard: 'From {challengerName} on, Legends sometimes drop a [[Penta Crystal]]. Spend one on the Class page to learn the next [[minor upgrade]], which improves your [[passive]], [[heavy attack]] or [[class skill]].',
          simple: 'From {challengerName} on, Legends can drop a [[Penta Crystal]]. Use it on the Class page for a small boost.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'What you can lose', simple: 'Falling' },
        text: {
          standard: 'If you fall in {challengerName} you lose {challengerLoss} level, and in {apexName} {apexLoss} level, but never below your last [[checkpoint]]. You keep your materials, and lost levels are not refunded. The Level page shows what is at risk.',
          simple: 'Falling costs a level. You keep your materials.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
    ],
  },
  {
    id: 'map',
    number: 11,
    room: 'map',
    title: { standard: 'The map', simple: 'The map' },
    summary: { standard: 'Ponds, corners and the minimap.', simple: 'Find your way.' },
    steps: [
      {
        title: { standard: 'Ponds', simple: 'Water' },
        text: {
          standard: 'Ponds dot the map. In water everyone moves at {waterSpeedPct}% speed, and a [[dash]] goes {waterDashPct}% as far. Walk into the pond and try it.',
          simple: 'Walk into the water. You will slow down.',
        },
        keys: ['W', 'A', 'S', 'D'],
        task: { type: 'water' },
        waitForNext: true,
        hint: { standard: 'Walk into the blue pond on the left.', simple: 'Walk into the blue water.' },
      },
      {
        title: { standard: 'Legend corners', simple: 'Find the corners' },
        text: {
          standard: 'In a run, the minimap at the top left shows the area around you, and {mapKey} opens the whole map. Here it is. [[Legends|legend]] live only in its four corners: click each corner to find them.',
          simple: 'This is the whole map. In a run, press {mapKey} to see it. Strong enemies hide in corners. Click each corner.', touch: { standard: 'In a run, the minimap at the top left shows the area around you. Tap it to open the whole map. Here it is. [[Legends|legend]] live only in its four corners: tap each corner to find them.', simple: 'This is the whole map. In a run, tap the small map to see it. Strong enemies hide in corners. Tap each corner.' },
        },
        keys: ['LMB'],
        mapPreview: true,
        task: { type: 'corners', goal: 'corners' },
        hint: { standard: 'Click near a corner of the map.', simple: 'Click a corner of the map.' },
      },
      {
        title: { standard: 'Finding {bossName}', simple: 'Find the boss' },
        text: {
          standard: 'The octagon at the top is the entrance to {bossName}, the [[boss]]. The white dot is where every run starts. Enemies chase you once you are inside their [[detection range]].',
          simple: 'The purple shape is the boss door. Go there when you feel strong.',
        },
        keys: [],
        mapPreview: true,
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
    ],
  },
  {
    id: 'boss',
    number: 12,
    room: 'boss',
    title: { standard: 'The boss room', simple: 'The boss' },
    summary: { standard: 'What happens at the entrance.', simple: 'Meet the boss.' },
    steps: [
      {
        title: { standard: 'The entrance', simple: 'The boss door' },
        text: {
          standard: 'The octagon at the top of the map leads to {bossName}, the [[boss]]. Walk into it.',
          simple: 'Walk into the boss door.',
        },
        keys: ['W', 'A', 'S', 'D'],
        task: { type: 'entrance' },
        hint: { standard: 'Walk into the spinning octagon.', simple: 'Walk into the octagon.' },
      },
      {
        title: { standard: 'The lock', simple: 'The door locks' },
        text: {
          standard: 'Once inside, the door seals behind you and only opens when {bossName} falls. Press Ready to watch {bossName} arrive, or Enter during the intro to skip it. This is only a preview: there is no fight.',
          simple: 'The door locks behind you. Press Ready to meet the boss.', touch: { standard: 'Once inside, the door seals behind you and only opens when {bossName} falls. Press Ready to watch {bossName} arrive. Tap the bottom right corner during the intro to skip it. This is only a preview: there is no fight.', simple: 'The door locks behind you. Press Ready to meet the boss.' },
        },
        keys: [],
        scene: 'bossRoom',
        ready: true,
        playsIntro: true,
        task: { type: 'intro' },
        hint: { standard: 'Press Ready to start the intro.', simple: 'Press Ready.' },
      },
      {
        title: { standard: 'The fight', simple: 'The fight' },
        text: {
          standard: '{bossName} uses every attack color, so watch for red and gold [[cue rings|cue ring]] and keep a [[dash]] ready. {bossName} returns every time you enter. In the first two worlds, a win takes you to the next [[difficulty]] for good. In the last one you can fight again.',
          simple: 'The boss uses every attack color. Win to go to the next world.',
        },
        keys: [],
        scene: 'bossRoom',
        showBoss: true,
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
    ],
  },
  {
    id: 'saving',
    number: 13,
    room: 'saving',
    title: { standard: 'Saving', simple: 'Saving' },
    summary: { standard: 'Checkpoints per difficulty.', simple: 'How saving works.' },
    steps: [
      {
        title: { standard: 'Save slots', simple: 'Saving' },
        text: {
          standard: 'You have {slotCount} save slots. The game saves when you level up, beat {bossName}, or close the page. Esc, then Save and exit, saves too. Each slot also remembers which guide tips you have seen, so a tip never shows twice.',
          simple: 'The game saves by itself. It saves when you level up.', touch: { standard: 'You have {slotCount} save slots. The game saves when you level up, beat {bossName}, or close the page. The pause button, then Save & Exit, saves too. Each slot also remembers which guide tips you have seen, so a tip never shows twice.', simple: 'The game saves by itself when you level up. Pause, then Save & Exit, saves too.' },
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: '{casualName}', simple: '{casualName}' },
        text: {
          standard: 'In {casualName} the [[checkpoint snapshot]] is taken when you fall, so you revive with your level, materials and [[level progress]] exactly as they were.',
          simple: 'In {casualName}, you keep everything.',
        },
        keys: [],
        track: 1,
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: '{challengerName}', simple: '{challengerName}' },
        text: {
          standard: 'In {challengerName}, a fall costs {challengerLoss} level and your [[level progress]]. Green levels are checkpoints, at levels {challengerOffsets} of every {challengerPeriod}: falling many times never takes you below the last one you reached. You keep your materials.',
          simple: 'A fall costs {challengerLoss} level. Never below the last green level.',
        },
        keys: [],
        track: 2,
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: '{apexName}', simple: '{apexName}' },
        text: {
          standard: 'In {apexName}, a fall costs {apexLoss} level, and only every {apexInterval}th level is a checkpoint, so falls can take you further back.',
          simple: 'A fall costs {apexLoss} level. Checkpoints are further apart.',
        },
        keys: [],
        track: 3,
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Moving up', simple: 'Going harder' },
        text: {
          standard: 'When you move up a [[difficulty]], your progress is saved as a checkpoint first, so you never revive below the level you came in with.',
          simple: 'Moving up saves your level first.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
    ],
  },
  {
    id: 'beyond',
    number: 14,
    room: 'saving',
    title: { standard: 'What comes later', simple: 'Later on' },
    summary: { standard: 'Dungeons, towns and new pages.', simple: 'New things to find.' },
    steps: [
      {
        title: { standard: 'Character and Journal', simple: 'Two screens' },
        text: {
          standard: 'Press {characterKey} for your character: Stats, Level, Skills, and later Class. Press {journalKey} for your Journal, which starts with your [[inventory]]. More of its pages appear when you can use them: [[Quests|quest]], Companion, [[Titles|title]] and Memories.',
          simple: '{characterKey}: you and your skills. {journalKey}: your Journal, with your bag. New pages appear when you need them.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Titles', simple: 'Titles' },
        text: {
          standard: 'Special deeds earn [[titles|title]] on every difficulty. Wear up to 3 at once on the Titles page of your Journal to use their effects.',
          simple: 'Do special things to get titles. Wear them to get stronger.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Companion', simple: 'A friend' },
        text: {
          standard: 'You do not have to walk alone. A companion never fights, but she helps in small ways, and your [[bond]] with her only grows. [[Keepsakes|keepsake]] from dungeon bosses sit on her page of your Journal.',
          simple: 'You can find a friend. She helps you, and she likes gifts.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Dungeons', simple: 'Dungeons' },
        text: {
          standard: 'From {challengerName} on, [[dungeon gates|dungeon gate]] open on the map. Clear the rooms, pick [[blessings|blessing]] and beat the boss at the end. Rank A dungeons on {apexName} give an [[Octa Crystal]].',
          simple: 'Later you can enter dungeons. Beat the boss at the end.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Towns and quests', simple: 'Towns' },
        text: {
          standard: 'On {apexName} there are a kingdom and villages. Press {talkKey} to talk. A gold ! offers a [[quest]] and a green ? pays you. The Quests page of your Journal holds up to {maxQuests}.',
          simple: 'In {apexName} there are towns. A gold ! means someone needs help.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
      {
        title: { standard: 'Memories', simple: 'Memories' },
        text: {
          standard: 'On {apexName} you can uncover an old story. What you find is kept on the Memories page of your Journal, where you can watch it again.',
          simple: 'You find old memories. Watch them again in your Journal.',
        },
        keys: [],
        hint: { standard: 'Press Next when you are ready.', simple: 'Press Next.' },
      },
    ],
  },
];

export const TUTORIAL_EXHIBITS = {
  common: {
    title: { standard: 'Common · Triangle', simple: 'Purple triangle' },
    text: {
      standard: 'Found all over the map at levels {commonMin} to {commonMax}. It only uses normal attacks, so you can always fight it head on. Drops at least {commonExp} exp in materials.',
      simple: 'The weakest enemy. It only uses plain attacks.',
    },
  },
  elite: {
    title: { standard: 'Elite · Square', simple: 'Violet square' },
    text: {
      standard: 'Found across the map at levels {eliteMin} to {eliteMax}. It lunges or shoots, and can use red attacks. Drops at least {eliteExp} exp in materials.',
      simple: 'Stronger. It can use red attacks.',
    },
  },
  legend: {
    title: { standard: 'Legend · Pentagon', simple: 'Dark violet pentagon' },
    text: {
      standard: 'Lives only in the four map corners, levels {legendMin} to {legendMax}. It uses red and gold attacks and a wide slash, and explodes shortly after dying. Drops at least {legendExp} exp in materials.',
      simple: 'Lives in the corners. Uses red and gold. It explodes when it dies.',
    },
  },
  boss: {
    title: { standard: 'Zen · Octagon', simple: 'Zen, the boss' },
    text: {
      standard: 'The boss, waiting behind the entrance at the top of the map. Zen mixes every attack color. Beat Zen to clear a difficulty and earn a [[Hexa Crystal]].',
      simple: 'The boss. Beat Zen to win.',
    },
  },
};

export const TUTORIAL_HEAVY = {
  melee: { effect: 'You dash forward with a huge swing.', effectSimple: 'You swing very hard.' },
  ranged: { effect: 'A huge arrow flies to your cursor and can [[pierce]].', effectSimple: 'You shoot a huge arrow.' },
  katana: { effect: 'You draw your blade in one wide cut.', effectSimple: 'You cut everything in front of you.' },
  scythe: { effect: 'You swing your scythe with all your weight.', effectSimple: 'You swing very hard.' },
  dagger: { effect: 'You cross both daggers through your target.', effectSimple: 'You cut with both daggers.' },
  mage: { effect: 'A burst goes off at your cursor. Every bolt that hit left a [[mark]], and each mark adds {perMark%} damage.', effectSimple: 'You make a blast. Enemies you shot first take much more.' },
  summon: { effect: 'A wolf leaps to your cursor, hits every enemy there, then fights beside you for up to {callLife}s ([[beast]]).', effectSimple: 'A wolf jumps to your cursor and helps you fight.' },
};

export const TUTORIAL_DEFEND = {
  melee: {
    name: 'parry',
    effect: 'Your sword blocks the hit and stuns the attacker for {parryStagger}s.',
    effectSimple: 'Your sword blocks gold attacks.',
    success: 'Parry',
  },
  katana: {
    name: 'parry',
    effect: 'You cut through the attacker and stun it for a moment.',
    effectSimple: 'You cut gold attacks.',
    success: 'Parry',
  },
  scythe: {
    name: 'parry',
    effect: 'You hook the attacker, swing it around you and stun it for a moment.',
    effectSimple: 'You hook gold attacks.',
    success: 'Hook',
  },
  dagger: {
    name: 'parry',
    effect: 'You catch the hit in your chain and stun the attacker for a moment.',
    effectSimple: 'You catch gold attacks in your chain.',
    success: 'Parry',
  },
  ranged: {
    name: 'evade',
    effect: 'You slide out of the way, and enemies slow down for {evadeSlow}s.',
    effectSimple: 'You slide away from gold attacks.',
    success: 'Evade',
  },
  mage: {
    name: 'blink',
    effect: 'You blink out of the way. The attacker is fully [[marked|mark]], and your heavy attack is ready at once.',
    effectSimple: 'You jump away from gold attacks. Your big hit is ready again.',
    success: 'Blink',
  },
  summon: {
    name: 'evade',
    effect: 'You slide out of the way, and enemies slow down for {evadeSlow}s. Your beasts do not.',
    effectSimple: 'You slide away from gold attacks. Your beasts keep biting.',
    success: 'Evade',
  },
};

export const TUTORIAL_KEY_CODES = {
  W: ['KeyW'],
  A: ['KeyA'],
  S: ['KeyS'],
  D: ['KeyD'],
  LMB: ['Mouse0'],
  'HOLD LMB': ['Mouse0'],
  RMB: ['Mouse2'],
  SPACE: ['Space'],
  C: ['KeyC'],
  E: ['KeyE'],
  Q: ['KeyQ'],
};

export const TUTORIAL_UI = {
  hubTitle: { standard: 'Tutorial', simple: 'Tutorial' },
  hubSubtitle: { standard: 'Pick any lesson', simple: 'Pick a lesson' },
  startHere: { standard: 'Start here', simple: 'Start here' },
  comingSoon: { standard: 'Coming soon', simple: 'Coming soon' },
  glossary: { standard: 'Glossary', simple: 'Word list' },
  glossaryNote: { standard: 'Violet words lead to other words.', simple: 'Violet words can be picked too.' },
  trackLabel: { standard: '{name}: green levels are checkpoints', simple: '{name}: green means checkpoint' },
  simpleMode: { standard: 'Simple Mode', simple: 'Simple Mode' },
  back: { standard: 'Back', simple: 'Back' },
  start: { standard: 'Start the lesson', simple: 'Start' },
  again: { standard: 'Play it again', simple: 'Play again' },
  nextUp: { standard: 'Next up', simple: 'Next' },
  finished: { standard: '{count} of {max} done', simple: '{count} of {max} done' },
  next: { standard: 'Next', simple: 'Next' },
  ready: { standard: 'Ready', simple: 'Ready' },
  readyHint: { standard: 'Read the text, then press Ready or Enter to start.', simple: 'Press Ready to start.', touch: { standard: 'Tap Ready to start', simple: 'Tap Ready to start' } },
  doneNext: { standard: 'Done! Press Next or Enter when ready.', simple: 'Done! Press Next.', touch: { standard: 'Done! Tap Next', simple: 'Done! Tap Next' } },
  skip: { standard: 'Skip step', simple: 'Skip' },
  replay: { standard: 'Replay', simple: 'Replay' },
  escToLeave: { standard: 'Esc to leave', simple: 'Esc to leave', touch: { standard: 'Pause button to leave', simple: 'Pause to leave' } },
  goodJob: { standard: 'Good job!', simple: 'Good job!' },
  lessonComplete: { standard: 'Lesson complete!', simple: 'You did it!' },
  stepOf: { standard: 'Step {step} of {steps}', simple: 'Step {step} of {steps}' },
  lessonOf: { standard: 'Lesson {number}', simple: 'Lesson {number}' },
  dummyAuto: { standard: 'Auto dummy', simple: 'Auto dummy' },
  dummyManual: { standard: 'Auto (Q hits)', simple: 'Auto (press Q)', touch: { standard: 'Auto dummy', simple: 'Auto dummy' } },
  speed: { standard: 'Speed: {speed}x', simple: 'Speed: {speed}x' },
  timing: { standard: 'Timing', simple: 'Timing' },
  resetRoom: { standard: 'Reset room', simple: 'Reset room' },
  dashThrough: { standard: 'Dash through it!', simple: 'Dash, do not walk!' },
};
