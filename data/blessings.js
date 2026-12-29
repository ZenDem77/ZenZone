const EDGE = [{ type: 'fill', points: [[0, -0.95], [0.28, -0.4], [0.2, 0.35], [-0.2, 0.35], [-0.28, -0.4]] }, { type: 'line', points: [[-0.45, 0.45], [0.45, 0.45]] }, { type: 'line', points: [[0, 0.45], [0, 0.9]] }];
const STONE = [{ type: 'fill', points: [[0, -0.9], [0.75, -0.55], [0.65, 0.3], [0, 0.95], [-0.65, 0.3], [-0.75, -0.55]] }];
const HEART = [{ type: 'fill', points: [[0, 0.85], [-0.85, 0], [-0.8, -0.5], [-0.4, -0.75], [0, -0.4], [0.4, -0.75], [0.8, -0.5], [0.85, 0]] }];
const WIND = [-0.45, 0.05, 0.55].map((y, index) => ({ type: 'line', points: [[-0.8 + index * 0.15, y], [0.35, y], [0.75 - index * 0.1, y - 0.3]] }));
const HANDS = [-0.55, 0, 0.55].map((x) => ({ type: 'line', points: [[x - 0.2, 0.7], [x + 0.25, 0], [x - 0.2, -0.7]] }));
const WEIGHT = [{ type: 'fill', points: [[-0.8, -0.6], [0.8, -0.6], [0.8, 0], [-0.8, 0]] }, { type: 'line', points: [[0, 0], [0, 0.9]] }];
const DROP = [{ type: 'line', points: [[0, -0.9], [0.55, 0.1], [0.35, 0.7], [0, 0.85], [-0.35, 0.7], [-0.55, 0.1], [0, -0.9]] }, { type: 'line', points: [[-0.25, 0.25], [0.25, 0.25]] }, { type: 'line', points: [[0, 0], [0, 0.5]] }];
const AXE = [{ type: 'line', points: [[-0.5, 0.9], [0.3, -0.7]] }, { type: 'fill', points: [[0, -0.75], [0.8, -0.75], [0.85, 0.15], [0.1, -0.15]] }];
const EYE = [{ type: 'line', points: [[-0.9, 0], [-0.4, -0.5], [0.4, -0.5], [0.9, 0], [0.4, 0.5], [-0.4, 0.5], [-0.9, 0]] }, { type: 'circle', cx: 0, cy: 0, r: 0.24, fill: true }];
const BOLT = [{ type: 'fill', points: [[0.25, -0.95], [-0.55, 0.15], [-0.05, 0.15], [-0.25, 0.95], [0.55, -0.2], [0.05, -0.2]] }];
const SUNRISE = [{ type: 'arc', cx: 0, cy: 0.35, r: 0.45, start: Math.PI, end: Math.PI * 2 }, { type: 'line', points: [[-0.9, 0.4], [0.9, 0.4]] }, { type: 'line', points: [[0, -0.35], [0, -0.85]] }, { type: 'line', points: [[-0.55, -0.15], [-0.85, -0.45]] }, { type: 'line', points: [[0.55, -0.15], [0.85, -0.45]] }];
const FOCUS = [{ type: 'circle', cx: 0, cy: 0, r: 0.75 }, { type: 'line', points: [[0, -0.45], [0, 0], [0.35, 0.2]] }];
const OVER = [{ type: 'line', points: [[-0.6, 0.2], [0, -0.35], [0.6, 0.2]] }, { type: 'line', points: [[-0.6, 0.75], [0, 0.2], [0.6, 0.75]] }, { type: 'line', points: [[-0.6, -0.35], [0, -0.9], [0.6, -0.35]] }];

export const BLESSINGS = {
  keenEdge: { glyph: EDGE, max: 3, stat: 'damage', amount: 0.12, name: { standard: 'Keen Edge', simple: 'Sharp' }, text: { standard: '+{amountPct}% damage', simple: 'You hit harder' } },
  stoneSkin: { glyph: STONE, max: 3, stat: 'defense', amount: 0.15, name: { standard: 'Stone Skin', simple: 'Tough' }, text: { standard: '+{amountPct}% defense', simple: 'You take less damage' } },
  heartwood: { glyph: HEART, max: 3, stat: 'maxHp', amount: 0.12, name: { standard: 'Heartwood', simple: 'Big heart' }, text: { standard: '+{amountPct}% max HP', simple: 'You have more HP' } },
  swiftWind: { glyph: WIND, max: 3, stat: 'moveSpeed', amount: 0.06, name: { standard: 'Swift Wind', simple: 'Fast feet' }, text: { standard: '+{amountPct}% movement speed', simple: 'You run faster' } },
  quickHands: { glyph: HANDS, max: 3, stat: 'attackSpeed', amount: -0.08, name: { standard: 'Quick Hands', simple: 'Fast hands' }, text: { standard: 'Attack {amountPct}% faster', simple: 'You attack faster' } },
  giantsWeight: { glyph: WEIGHT, max: 3, amount: 0.25, name: { standard: 'Giant’s Weight', simple: 'Heavy hands' }, text: { standard: 'Heavy attacks deal +{amountPct}% damage', simple: 'Your big hit is stronger' } },
  bloodPact: { glyph: DROP, max: 2, amount: 0.04, name: { standard: 'Blood Pact', simple: 'Life drink' }, text: { standard: 'Each kill restores {amountPct}% of your max HP', simple: 'Beating an enemy heals you' } },
  executioner: { glyph: AXE, max: 2, amount: 0.25, below: 0.35, name: { standard: 'Executioner', simple: 'Finisher' }, text: { standard: '+{amountPct}% damage to enemies below {belowPct}% HP', simple: 'Hit weak enemies harder' } },
  firstStrike: { glyph: EYE, max: 2, amount: 0.3, name: { standard: 'First Strike', simple: 'First hit' }, text: { standard: '+{amountPct}% damage to enemies at full HP', simple: 'Your first hit is stronger' } },
  thunderAnswer: { glyph: BOLT, max: 2, amount: 2, radius: 190, color: '#bfe3ff', ring: { startRadius: 30, endRadius: 190, duration: 0.3, lineWidth: 6 }, sparks: { count: 16, duration: 0.35, speed: 520, size: 6 }, name: { standard: 'Thunder Answer', simple: 'Thunder' }, text: { standard: 'A parry or perfect dodge strikes everything near you for {amount%} damage', simple: 'Block or dodge to call thunder' } },
  secondDawn: { glyph: SUNRISE, max: 1, amount: 0.3, guard: 1.5, color: '#ffd9ec', ring: { startRadius: 20, endRadius: 240, duration: 0.5, lineWidth: 9 }, name: { standard: 'Second Dawn', simple: 'Second chance' }, text: { standard: 'Once per dungeon, survive a deadly hit with {amountPct}% HP', simple: 'You get one more chance' } },
  deepFocus: { glyph: FOCUS, max: 2, amount: 0.15, needs: 'pathSkill', name: { standard: 'Deep Focus', simple: 'Focus' }, text: { standard: 'Your class skill recovers {amountPct}% faster', simple: 'Use your skill more often' } },
  overflow: { glyph: OVER, max: 2, amount: 0.25, needs: 'ultimate', name: { standard: 'Overflow', simple: 'Overflow' }, text: { standard: 'Your ultimate charges {amountPct}% faster', simple: 'Your ultimate fills faster' } },
};

export const BLESSING_VIEW = {
  offers: 3,
  keys: ['Digit1', 'Digit2', 'Digit3'],
  dim: '#0a0716',
  dimOpacity: 0.68,
  fadeIn: 0.25,
  grace: 0.35,
  stagger: 0.07,
  rise: 36,
  titleY: 150,
  titleSize: 34,
  subtitleSize: 16,
  take: { y: 590, width: 340, height: 58, gap: 20, fontSize: 22 },
  card: { y: 226, width: 250, height: 320, gap: 28, radius: 16, padding: 20, fill: '#221d3d', hover: '#332b5c', edge: '#8d7fd0', edgeHover: '#e9ddff', edgeWidth: 3, chosen: { edge: '#ffe08a', width: 6, lift: 12, mark: { radius: 19, inset: 4, line: 4, fill: '#8a5a24' } }, glyphY: 92, glyph: 40, nameY: 176, name: 21, textY: 208, text: 15, footer: 13, footerY: 294, color: '#f1e6ff', muted: '#b9b0dc' },
  bar: { x: 24, bottom: 34 },
};
