export const GUIDE_MOMENTS = [
  {
    id: 'welcome',
    pages: [
      {
        target: 'player',
        title: { standard: 'Only one walks out', simple: 'Your goal' },
        text: {
          standard: 'You are locked in with {bossName}. Defeat enemies, collect the materials they drop and level up. When you are strong enough, find the boss entrance and defeat {bossName}. Only one of you walks out.',
          simple: 'Beat enemies and level up. Then find {bossName} and win. Only one walks out.',
        },
      },
      {
        target: 'minimapEntrance',
        title: { standard: 'The boss entrance', simple: 'The boss door' },
        text: {
          standard: 'The octagon on the minimap marks the boss entrance. Walk into it to face {bossName}.',
          simple: 'The octagon on the small map is the boss door.',
        },
      },
      {
        target: 'player',
        title: { standard: 'Moving', simple: 'Walking' },
        text: {
          standard: 'Walk with W A S D. W moves up, S down, A left and D right. Try it now.',
          simple: 'Press W, A, S or D to walk. Try it now.', touch: { standard: 'Put your left thumb on the left side of the screen and slide it to walk. The buttons on the right are your attacks. Try it now.', simple: 'Slide your left thumb on the left side to walk. Try it now.' },
        },
      },
    ],
    tryIt: { keys: ['W', 'A', 'S', 'D'], text: { standard: 'Walk with', simple: 'Walk' } },
  },
  {
    id: 'attack',
    pages: [
      {
        target: 'enemy',
        title: { standard: 'An enemy noticed you', simple: 'An enemy saw you' },
        text: {
          standard: 'This enemy has seen you and is coming to fight. Defeat it to make it drop materials.',
          simple: 'This enemy is coming for you. Beat it.',
        },
      },
      {
        target: 'attackIcon',
        title: { standard: 'Attacking', simple: 'Hitting' },
        text: {
          standard: 'Brackets show your target. Click left mouse and your {weapon} aims at it by itself, every {attackSpeed}s. Point at another enemy to switch.',
          simple: 'Brackets show who you hit. Click the left mouse button.',
        },
      },
    ],
  },
  {
    id: 'heavy',
    pages: [
      {
        target: 'attackIcon',
        title: { standard: 'Heavy attack', simple: 'Big hit' },
        text: {
          katana: { standard: 'Hold left mouse to charge a heavy attack, and let go to use it. {heavyEffect}', simple: 'Hold the left mouse button, then let go. {heavyEffectSimple}' },
          scythe: { standard: 'Hold left mouse to charge a heavy attack, and let go to use it. {heavyEffect}', simple: 'Hold the left mouse button, then let go. {heavyEffectSimple}' },
          dagger: { standard: 'Hold left mouse to charge a heavy attack, and let go to use it. {heavyEffect}', simple: 'Hold the left mouse button, then let go. {heavyEffectSimple}' },
          standard: 'Hold left mouse to charge a heavy attack. After {tapThreshold}s the charge starts and fills over {chargeTime}s, up to {maxMultiplier%} damage. Let go to use it. {heavyEffect} Then it needs {heavyCooldown}s before you can use it again.',
          simple: 'Hold the left mouse button, then let go. {heavyEffectSimple} Then wait {heavyCooldown}s.',
        },
      },
    ],
  },
  {
    id: 'dash',
    pages: [
      {
        target: 'enemy',
        title: { standard: 'An attack is coming', simple: 'Watch out' },
        text: {
          standard: 'This enemy is winding up an attack. Get out of the way before it lands.',
          simple: 'This enemy is about to hit you.',
        },
      },
      {
        target: 'dashIcon',
        title: { standard: 'Dashing', simple: 'Dash' },
        text: {
          standard: 'Press right mouse to dash the way you are moving. You cannot be hit for {dashInvincibility}s. You have {dashCharges} charges, and both refill {dashCooldown}s after your first dash.',
          simple: 'Press the right mouse button to dash away. You have {dashCharges} dashes.',
        },
      },
    ],
    tryIt: { keys: ['RMB'], check: 'dash', text: { standard: 'Dash with', simple: 'Dash' } },
  },
  {
    id: 'red',
    freeze: true,
    pages: [
      {
        target: 'ring',
        title: { standard: 'Red attack', simple: 'Red means dash' },
        text: {
          standard: 'A red ring means a red attack. It hits hard and stuns you for {redStun}s. You cannot {defendName} it: Space does not work against red.',
          simple: 'Red ring: a big hit. Space does not work.',
        },
      },
      {
        target: 'dashIcon',
        title: { standard: 'Red means dash', simple: 'Dash away' },
        text: {
          standard: 'Dash with right mouse before the ring closes on the enemy.',
          simple: 'Press the right mouse button before the ring closes.',
        },
      },
    ],
  },
  {
    id: 'gold',
    freeze: true,
    pages: [
      {
        target: 'ring',
        title: { standard: 'Gold attack', simple: 'Gold means Space', touch: { standard: 'Gold attack', simple: 'Gold means guard' } },
        text: {
          standard: 'A gold ring means a gold attack, the strongest kind. If it hits, it stuns you for {goldStun}s.',
          simple: 'Gold ring: the biggest hit.',
        },
      },
      {
        target: 'defendIcon',
        title: { standard: 'Gold means {defendName}', simple: 'Press Space', touch: { standard: 'Gold means {defendName}', simple: 'Press guard' } },
        text: {
          standard: 'Press Space in the last {defendWindow}s before the hit, as the ring closes, to {defendName}. {defendEffect} Try it on this attack.',
          simple: 'Press Space when the ring closes. Try it now.',
        },
      },
    ],
    tryIt: { keys: ['SPACE'], check: 'defend', text: { standard: '{defendSuccess} with', simple: '{defendSuccess} with' } },
  },
  {
    id: 'stun',
    pages: [
      {
        target: 'stun',
        title: { standard: 'Stunned', simple: 'Stunned' },
        text: {
          standard: 'You are stunned. A red hit stuns you for {redStun}s and a gold hit for {goldStun}s. Nothing works until the bar under you runs out and the stars fade.',
          simple: 'You are stunned. You cannot move until the bar runs out.',
        },
      },
    ],
  },
  {
    id: 'legend',
    pages: [
      {
        target: 'enemy',
        title: { standard: 'A legend', simple: 'A legend' },
        text: {
          standard: 'Pentagons are legends, the strongest enemies on the map. A legend explodes when defeated: stay out of the red circle, or dash through it.',
          simple: 'This enemy explodes when it dies. Get out of the red circle, or dash through it.',
        },
      },
    ],
  },
  {
    id: 'materials',
    pages: [
      {
        target: 'pickup',
        title: { standard: 'Materials', simple: 'Materials' },
        text: {
          standard: 'You picked up a material. Materials go straight into your inventory.',
          simple: 'You got a material. It goes in your bag.',
        },
      },
      {
        target: 'characterButton',
        title: { standard: 'Spend them on levels', simple: 'Use them to level up' },
        text: {
          standard: 'Materials are spent on levels, on the Level page of your character screen. Press {characterKey} or click this button to open it.',
          simple: 'Use materials to level up. Press {characterKey}.',
        },
      },
    ],
  },
  {
    id: 'levelUp',
    pages: [
      {
        target: 'characterButton',
        title: { standard: 'You can level up', simple: 'Level up!' },
        text: {
          standard: 'You have enough materials for a new level. Press {characterKey} or click this button to open your character screen.',
          simple: 'You can level up. Press {characterKey} or click this button.',
        },
      },
    ],
  },
  {
    id: 'levelBook',
    where: 'book',
    pages: [
      {
        target: 'levelSelector',
        title: { standard: 'Choose a level', simple: 'Pick a level' },
        text: {
          standard: 'Choose the target level with - and +, or Max for the highest you can reach. The mouse wheel works too.',
          simple: 'Press + or - to pick a level.',
        },
      },
      {
        target: 'levelUpButton',
        title: { standard: 'Level up', simple: 'Level up' },
        text: {
          standard: 'Then press Level Up. The materials are spent and your stats grow.',
          simple: 'Press Level Up. You get stronger.',
        },
      },
    ],
  },
  {
    id: 'heal',
    pages: [
      {
        target: 'hpBar',
        title: { standard: 'Low HP', simple: 'Low health' },
        text: {
          standard: 'Your HP is below half. If it reaches zero, you fall.',
          simple: 'Your health is low.',
        },
      },
      {
        target: 'healIcon',
        title: { standard: 'Healing', simple: 'Heal' },
        text: {
          standard: 'Press {healKey} to restore {healPct}% of your max HP over {healDuration}s. Taking damage stops the rest of the heal. Then it needs {healCooldown}s before you can heal again.',
          simple: 'Press {healKey} to heal. Then wait {healCooldown}s.',
        },
      },
    ],
  },
  {
    id: 'bossEntrance',
    pages: [
      {
        target: 'entrance',
        title: { standard: 'The boss entrance', simple: 'The boss door' },
        text: {
          standard: 'This is the way to {bossName}. Once inside, the door locks until {bossName} falls, and you cannot level up in the boss room. {bossName} is level {bossLevel} here, and reaching at least level {bossGoal} first is recommended. In the first two worlds, winning takes you to the next one for good.',
          simple: 'This door leads to {bossName}. You cannot level up inside. Try to reach level {bossGoal} first. If you win, you go to the next world.',
        },
      },
    ],
  },
  {
    id: 'death',
    where: 'end',
    pages: [
      {
        target: 'reviveButton',
        title: { standard: 'You fell', simple: 'You fell' },
        text: {
          standard: 'Revive starts you again at the map center on a fresh map. On {casualName} you keep everything: your level, level progress and materials. Harder difficulties cost levels when you fall.',
          simple: 'Press Revive to try again. On {casualName} you keep everything.',
        },
      },
    ],
  },
  {
    id: 'usableItem',
    pages: [
      {
        target: 'journalButton',
        title: { standard: 'Something to use', simple: 'You can use this' },
        text: {
          standard: 'You found an item you can use. Everything you carry is on the Inventory page of your Journal: press {journalKey} or click this button, choose the item to see what it does, then press Use.',
          simple: 'You found an item. Press {journalKey} or click this button. Choose the item, then press Use.',
        },
      },
    ],
  },
  {
    id: 'companionPage',
    page: 'companion',
    pages: [
      {
        target: 'journalButton',
        title: { standard: 'Someone is with you', simple: 'A new friend' },
        text: {
          standard: 'Your little companion has a page of her own in your Journal. Press {journalKey} to see how she helps and what brings you closer.',
          simple: 'Your new friend has a page in your Journal. Press {journalKey}.',
        },
      },
    ],
  },
  {
    id: 'titlesPage',
    page: 'titles',
    pages: [
      {
        target: 'journalButton',
        title: { standard: 'Titles', simple: 'Titles' },
        text: {
          standard: 'Special deeds earn titles, and your Journal has a new page for them. Worn titles make you a little stronger. Press {journalKey} to see them.',
          simple: 'You can wear titles to get stronger. Press {journalKey} to see them.',
        },
      },
    ],
  },
  {
    id: 'classPage',
    page: 'class',
    pages: [
      {
        target: 'characterButton',
        title: { standard: 'A stronger class', simple: 'A stronger class' },
        text: {
          katana: { standard: 'Your character screen has a Class page now. At level {firstUpgradeLevel}, {upgradeCost} Hexa Crystal there makes your class stronger.', simple: 'Press {characterKey} and open Class. At level {firstUpgradeLevel} you can make your class stronger.' },
          scythe: { standard: 'Your character screen has a Class page now. At level {firstUpgradeLevel}, {upgradeCost} Hexa Crystal there makes your class stronger.', simple: 'Press {characterKey} and open Class. At level {firstUpgradeLevel} you can make your class stronger.' },
          dagger: { standard: 'Your character screen has a Class page now. At level {firstUpgradeLevel}, {upgradeCost} Hexa Crystal there makes your class stronger.', simple: 'Press {characterKey} and open Class. At level {firstUpgradeLevel} you can make your class stronger.' },
          standard: 'Your character screen has a Class page now. At level {firstUpgradeLevel}, {upgradeCost} Hexa Crystal there lets you choose one of two paths for your class.',
          simple: 'Press {characterKey} and open Class. At level {firstUpgradeLevel} you can pick a path.',
        },
      },
    ],
  },
  {
    id: 'challenger',
    difficulty: 2,
    pages: [
      {
        target: 'difficultyLabel',
        title: { standard: 'Welcome to {challengerName}', simple: '{challengerName}' },
        text: {
          standard: 'On {challengerName}, a fall costs {challengerLoss} level and your level progress. Checkpoints are at levels {challengerOffsets} of every {challengerPeriod}, and a fall never takes you below the last one you reached.',
          simple: 'Falling now costs {challengerLoss} level. Checkpoints keep you safe.',
        },
      },
      {
        target: 'minimap',
        title: { standard: 'Dungeon gates', simple: 'Dungeon gates' },
        text: {
          standard: 'Dungeon gates open on this map, marked with the letter of their rank. Stand in one for {gateDwell}s to go in. A boss waits in the last room.',
          simple: 'Look for a letter on the small map. It is a dungeon. Stand in the gate to go in.',
        },
      },
    ],
  },
  {
    id: 'apex',
    difficulty: 3,
    pages: [
      {
        target: 'difficultyLabel',
        title: { standard: 'Welcome to {apexName}', simple: '{apexName}' },
        text: {
          standard: 'On {apexName}, a fall costs {apexLoss} level, and only every {apexInterval}th level is a checkpoint. Enemy levels now follow yours, so they grow as you do.',
          simple: 'Falling now costs {apexLoss} level. Enemies grow with you.',
        },
      },
      {
        target: 'minimap',
        title: { standard: 'People live here', simple: 'People live here' },
        text: {
          standard: 'There are a kingdom and villages on this map. Press {talkKey} to talk to someone. A gold ! means they need help.',
          simple: 'Find the towns. Press {talkKey} to talk. A gold ! means they need help.',
        },
      },
      {
        target: 'journalButton',
        title: { standard: 'Quests and Memories', simple: 'Two new pages' },
        text: {
          standard: 'Press {journalKey} to open your Journal. It has two new pages: Quests lists what you promised to do, up to {maxQuests} at once, and Memories keeps the story you uncover.',
          simple: 'Your Journal has new pages for quests and memories.',
        },
      },
    ],
  },
  {
    id: 'lessons',
    pages: [
      {
        target: 'pauseButton',
        title: { standard: 'Master each skill', simple: 'Practice' },
        text: {
          standard: 'You know the basics now. Pause with Esc or this button, then choose Tutorial: there you can practice each mechanic in a safe room, from the {defendName} to the boss fight.',
          simple: 'Pause, then choose Tutorial to practice in short lessons.',
          touch: {
            standard: 'You know the basics now. Pause with this button, then choose Tutorial: there you can practice each mechanic in a safe room, from the {defendName} to the boss fight.',
            simple: 'Pause, then choose Tutorial to practice in short lessons.',
          },
        },
      },
    ],
  },
];

export const GUIDE_UI = {
  continue: { standard: 'Click to continue ▸', simple: 'Click to go on ▸' },
  page: { standard: '{page} / {pages}', simple: '{page} / {pages}' },
  skipTip: { standard: 'Skip tip', simple: 'Skip tip' },
  skipGuide: { standard: 'Skip guide', simple: 'Skip guide' },
  goodJob: { standard: 'Good job!', simple: 'Good job!' },
};
