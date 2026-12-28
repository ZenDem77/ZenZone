import { MOON } from './moon.js';

export const SCROLL_CHAPTERS = [
  {
    id: 'cuts',
    opens: 'combo',
    title: { standard: 'Four Cuts', simple: 'Four Cuts' },
    pages: [
      { scene: 'chain', text: { standard: 'Each attack carries on from the last one. The fourth cut turns all the way around you.', simple: 'Keep attacking. Cut number four hits all around you.' } },
      { scene: 'rhythm', text: { standard: 'Wait longer than {restart}s and the chain starts over. A dash in between never breaks it.', simple: 'Do not wait too long, or you start at cut one again. Dashing is fine.' } },
      { scene: 'drop', text: { standard: 'Land the third or the fourth cut and a drop of light falls into the moon beside you.', simple: 'Hit with cut three and cut four to put light in your moon.' } },
    ],
    goal: { event: 'combo', count: 5, text: { standard: 'Land the fourth cut {count} times', simple: 'Hit with cut four, {count} times' } },
    yard: { attack: false },
  },
  {
    id: 'moon',
    opens: 'crescent',
    title: { standard: 'The Moon', simple: 'The Moon' },
    pages: [
      { scene: 'phases', text: { standard: 'Two drops make a crescent, four a half moon and six a full moon.', simple: 'More light makes your moon bigger. Six drops fill it.' } },
      { scene: 'drawCrescent', text: { standard: 'Hold attack to charge, then let go. Moon Draw spends the moon in one wide cut.', simple: 'Hold attack, then let go. Your moon turns into one big cut.' } },
      { scene: 'drawPhases', text: { standard: 'The brighter the moon, the wider and stronger the cut: x{crescentCut}, x{halfCut} or x{fullCut} damage.', simple: 'A bigger moon makes a bigger cut.' } },
    ],
    goal: { event: 'draw', phase: 1, count: 3, text: { standard: 'Draw with a crescent or more {count} times', simple: 'Make {count} moon cuts' } },
    yard: { attack: false, moon: 2 },
  },
  {
    id: 'patience',
    opens: 'full',
    title: { standard: 'Patience', simple: 'Patience' },
    pages: [
      { scene: 'chargeSteps', bar: 'charge', text: { standard: 'A brighter moon takes longer to draw. Let go early and you spend only the light you reached.', simple: 'A full moon needs a longer hold. You can let go sooner for a smaller cut.' } },
      { scene: 'fullCrowd', text: { standard: 'Nothing reaches as far as a full moon. Save it for a crowd or a stunned enemy.', simple: 'A full moon cuts very far. Use it on many enemies.' } },
      { scene: 'chargeDash', text: { standard: 'Dashing keeps the charge. Dodge in the middle of a draw, then let go.', simple: 'You can dash while you charge. You keep your charge.' } },
    ],
    goal: { event: 'draw', phase: 3, count: 3, text: { standard: 'Draw a full moon {count} times', simple: 'Make {count} full moon cuts' } },
    yard: { attack: false, moon: MOON.points },
    extra: { minor: 'Bright Moon', text: { standard: 'Bright Moon: a full moon now cuts for x{fullCut}.', simple: 'Bright Moon: your full moon cut is stronger now.' } },
  },
  {
    id: 'red',
    opens: 'red',
    title: { standard: 'Red', simple: 'Red' },
    pages: [
      { scene: 'redDodge', bar: 'dodge', text: { standard: 'Dash through a red attack just before it lands. A perfect dodge gives two drops of light.', simple: 'Dash just before red hits you. Your moon gets two drops.' } },
      { scene: 'dashCut', text: { standard: 'Attack within {lungeWindow}s after it. You rush up to {lungeReach}px to the enemy with the cut.', simple: 'Then attack quickly. You fly to the enemy and cut.' } },
    ],
    goal: { event: 'dodge', count: 3, text: { standard: 'Make {count} perfect dodges', simple: 'Make {count} perfect dodges' } },
    yard: { attack: { type: 'red', style: 'slash' } },
  },
  {
    id: 'gold',
    opens: 'gold',
    title: { standard: 'Gold', simple: 'Gold' },
    pages: [
      { scene: 'parry', bar: 'parry', text: { standard: 'Press Space just before a gold attack lands. You cut through the attacker, end up behind them and gain two drops.', simple: 'Press Space just before gold hits you. You cut through them.' } },
      { scene: 'perfectParry', bar: 'perfect', text: { standard: 'In the last {perfectWindow}s it is a perfect parry: four drops, and the attacker is stunned for {perfectStun}s.', simple: 'Press at the very last moment for a perfect parry. It gives four drops.' } },
    ],
    goal: { event: 'perfect', count: 3, text: { standard: 'Make {count} perfect parries', simple: 'Make {count} perfect parries' } },
    yard: { attack: { type: 'gold', style: 'slash' } },
  },
  {
    id: 'losing',
    opens: 'lost',
    title: { standard: 'Losing Light', simple: 'Losing Light' },
    pages: [
      { scene: 'loseRed', text: { standard: 'A red hit takes two drops. A gold hit takes the whole moon.', simple: 'Red takes some of your light. Gold takes all of it.' } },
      { scene: 'safeHits', text: { standard: 'Normal and blue hits only hurt you. They never touch the moon.', simple: 'Other hits do not take your light.' } },
      { scene: 'spendFirst', text: { standard: 'If a hit is coming that you cannot avoid, spend the moon first. Light that is used cannot be lost.', simple: 'In danger? Use your moon before you lose it.' } },
    ],
    goal: { event: 'keptFull', count: 2, text: { standard: 'Fill the moon {count} times without losing light', simple: 'Fill your moon {count} times and lose no light' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' }, moon: 4 },
  },
  {
    id: 'unbroken',
    opens: 'duelist',
    title: { standard: 'Unbroken', simple: 'Unbroken' },
    pages: [
      { scene: 'threads', text: { standard: 'Every perfect dodge or parry ties a thread of light to your katana. Each one adds {threadPct}% damage, up to {threadMost}.', simple: 'Good dodges and parries make you hit harder, up to {threadMost} times.' } },
      { scene: 'threadsCut', text: { standard: 'Threads last {threadTime}s after the newest one. A red hit cuts one, a gold hit cuts three.', simple: 'Red hits take one away, gold hits take three. Waiting too long takes them all.' } },
    ],
    goal: { event: 'threads', count: 1, text: { standard: 'Hold all {threadMost} threads at once', simple: 'Hold all {threadMost} threads' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' } },
    extra: { minor: 'Calm Breath', text: { standard: 'Calm Breath: each thread now adds {threadPct}%.', simple: 'Calm Breath: each thread is stronger now.' } },
  },
  {
    id: 'zanshin',
    opens: 'sensed',
    title: { standard: 'Zanshin', simple: 'Zanshin' },
    pages: [
      { scene: 'sense', text: { standard: 'You feel an attack {senseLead}s before it begins. A line of light runs from your sheath, and the enemy glints.', simple: 'You feel attacks before they start. The enemy glints, and a line of light points at it.' } },
      { scene: 'senseColors', text: { standard: 'The glint has the color of the attack. A faint white one is a normal attack.', simple: 'The color tells you what comes. White is a normal attack.' } },
      { scene: 'senseFeint', text: { standard: 'A feint never glints. If the enemy you face winds up without one, stay calm.', simple: 'No glint means the enemy is only pretending. Do not react.' } },
    ],
    goal: { event: 'foreseen', count: 3, text: { standard: 'Dodge or parry {count} attacks you felt coming', simple: 'Dodge or parry {count} attacks after a glint' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' } },
  },
  {
    id: 'unseen',
    opens: 'duelist',
    title: { standard: 'Unseen', simple: 'Unseen' },
    pages: [
      { scene: 'unseenPass', text: { standard: 'No enemy notices you until you strike. Only bosses and quest attackers still come for you.', simple: 'Enemies do not see you until you attack. Bosses and some quest enemies still do.' } },
      { scene: 'unseenFirst', text: { standard: 'The first cut is always yours. The one you hit wakes everyone within {unseenReach}px of it.', simple: 'You always strike first. Enemies near the one you hit will join in.' } },
    ],
    goal: { event: 'firstStrike', count: 3, text: { standard: 'Begin {count} fights with your own strike', simple: 'Start {count} fights yourself' } },
    yard: { attack: false },
  },
  {
    id: 'petal',
    opens: 'drifted',
    title: { standard: 'Falling Petal', simple: 'Falling Petal' },
    pages: [
      { scene: 'petalOne', text: { standard: 'Two petals float beside the moon while you charge. Each one lets a hit pass you by, and you keep the charge.', simple: 'You have two petals while you charge. Each one dodges a hit for you.' } },
      { scene: 'petalNew', text: { standard: 'Every new charge brings two new petals. They give you no light, so a dodge of your own is worth more.', simple: 'Each new charge gives two new petals. Your own dodges still give more.' } },
    ],
    goal: { event: 'drawAfterPetal', count: 2, text: { standard: 'Hit with Moon Draw {count} times after a petal has fallen', simple: 'Lose a petal, then hit with a moon cut, {count} times' } },
    yard: { attack: { types: ['normal', 'red'], style: 'slash' }, moon: MOON.points },
  },
  {
    id: 'flicker',
    opens: 'blademaster',
    title: { standard: 'Flicker', simple: 'Flicker' },
    pages: [
      { scene: 'flicker', text: { standard: 'Press E to blink up to {flickerReach}px toward your target, or the cursor when you have none. Your target is cut for x{flickerCut}, others for less, and a hit gives two drops of light.', simple: 'Press E to jump through enemies and cut them. A hit gives your moon two drops.' } },
      { scene: 'flickerSlip', bar: 'slip', text: { standard: 'Slip through red or gold, or hit a collapsed boss, to cut twice for x{flickerSlipCut} and get {flickerUses} more uses for {flickerWindow}s.', simple: 'Use E through red or gold, or on a boss that fell down, to hit twice and get {flickerUses} more E.' } },
    ],
    goal: { event: 'slip', count: 3, text: { standard: 'Slip through {count} hits with Flicker', simple: 'Dodge {count} hits with E' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' }, cooldown: 3 },
    extra: [
      { minor: 'Long Shadow', text: { standard: 'Long Shadow: Flicker now reaches {flickerReach}px.', simple: 'Long Shadow: E goes farther now.' } },
      { minor: 'Clean Cut', text: { standard: 'Clean Cut: Flicker now cuts for x{flickerCut}, or x{flickerSlipCut} when you slip.', simple: 'Clean Cut: E hits harder now.' } },
    ],
  },
  {
    id: 'combo',
    opens: 'blademaster',
    listed: true,
    title: { standard: 'Combo', simple: 'Combo' },
    pages: [
      { scene: 'flickerCombo', bar: 'combo', text: { standard: 'Flicker through a red or gold hit, or into a collapsed boss, then Flicker again. Hit with a Moon Draw before the next one: it gives back one use and adds {flickerAdded}s. Then Flicker twice more.', simple: 'Use E on red or gold, or on a boss that fell down, then E again. Hit with a moon cut to get one more E. Then use E two more times.' } },
    ],
    goal: { event: 'phrase', count: 2, text: { standard: 'Finish the whole combo {count} times', simple: 'Do the whole combo {count} times' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' }, cooldown: 3 },
  },
  {
    id: 'night',
    opens: 'kensei',
    title: { standard: 'Moonless Night', simple: 'Moonless Night' },
    pages: [
      { scene: 'night', text: { standard: 'Press Q and draw once in the dark. Everyone within {nightReach}px is cut for x{nightCut}.', simple: 'Press Q to cut everyone around you.' } },
      { scene: 'nightMoon', text: { standard: 'When the light returns, your moon is full. Spend the old one first, then draw twice.', simple: 'After it, your moon is full. Use your old moon before you press Q.' } },
    ],
    goal: { event: 'afterNight', count: 1, text: { standard: 'Draw a full moon right after Moonless Night', simple: 'Make a full moon cut right after Q' } },
    yard: { attack: false, moon: MOON.points, ultimate: true },
  },
  {
    id: 'breath',
    opens: 'oneBreath',
    title: { standard: 'One Breath', simple: 'One Breath' },
    pages: [
      { scene: 'breath', text: { standard: 'A dodge and a perfect parry fill the whole moon. Every answer opens the next move.', simple: 'One dodge and one perfect parry fill your moon.' } },
      { scene: 'breathFlow', text: { standard: 'Dodge, cut, parry, draw. Do not think of them as four moves, but as one breath.', simple: 'Dodge, cut, parry, draw. Do it all in one go.' } },
    ],
    goal: { event: 'oneBreath', count: 1, text: { standard: 'Do all three in one fight without being hit by red or gold', simple: 'Do all three in one fight. Do not get hit by red or gold.' } },
    yard: { attack: { types: ['red', 'gold'], style: 'slash' } },
  },
];

export const SCROLL_FLOW = { firstChapter: 'cuts', gap: 3, fightEnds: 6, nightWindow: 6 };

export const SCROLL_TEXT = {
  name: { standard: 'Moon Scroll', simple: 'Moon Scroll' },
  practice: { standard: 'Training yard', simple: 'Practice' },
  fighting: { standard: 'Not while fighting', simple: 'Not while fighting' },
};
