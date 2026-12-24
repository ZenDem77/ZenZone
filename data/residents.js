export const RESIDENTS = [
  {
    id: 'maren', home: 'evermoor', name: 'Maren', hat: 'crown', tool: 'staff', color: '#7a62b5', skin: 0, x: 0, y: -165, facing: 1.57, activity: 'stand',
    role: { standard: 'Regent of Evermoor', simple: 'Leader of Evermoor' },
    lines: [
      { standard: 'So you walked in from the wilds with your blade still warm. Good. Evermoor has room for people like that.', simple: 'You look strong. Welcome to Evermoor!' },
      { standard: 'These walls have never fallen, because {bossName} never thought them worth the walk. I would rather not wait until that changes.', simple: '{bossName} has never come here. I hope it stays that way.' },
    ],
    again: { standard: 'Rest while you can. The road north doesn’t get any kinder.', simple: 'Rest here. The north is dangerous.' },
  },
  {
    id: 'tobin', home: 'evermoor', name: 'Tobin', hat: 'helmet', tool: 'spear', color: '#50639f', skin: 1, x: -415, y: -62, facing: 0, activity: 'guard',
    role: { standard: 'Gate guard', simple: 'Guard' },
    lines: [
      { standard: 'Halt! … Right, you’re one of us. Sorry. Everything else out there wants to eat me.', simple: 'Stop! Oh, you are a friend. Sorry!' },
      { standard: 'Nothing with claws gets past this gate. If something is chasing you, run in here and it will give up.', simple: 'Enemies can’t come in. Run here if you need help.' },
    ],
    again: { standard: 'Still standing. Still guarding. Still hungry.', simple: 'I am still guarding. And hungry.' },
  },
  {
    id: 'brannoc', home: 'evermoor', name: 'Brannoc', hat: 'bandana', tool: 'hammer', color: '#a5583f', skin: 2, x: 200, y: 205, facing: -0.4, activity: 'work',
    role: { standard: 'Blacksmith', simple: 'Blacksmith' },
    lines: [
      { standard: 'Hear that ring? Good steel sings. Bad steel just complains.', simple: 'Listen! Good steel sings.' },
      { standard: 'Those shield brutes in the dungeons? One full-charged heavy and the shield is scrap. Or walk around it. People always forget they can walk.', simple: 'Break a shield with a heavy attack. Or go behind it.' },
    ],
    again: { standard: 'Mind the sparks. And the hammer. Mostly the hammer.', simple: 'Careful! The hammer is heavy.' },
  },
  {
    id: 'odile', home: 'evermoor', name: 'Odile', hat: 'straw', tool: 'basket', color: '#5f9468', skin: 3, x: -225, y: -45, facing: 1.4, activity: 'chat',
    role: { standard: 'Market keeper', simple: 'Shopkeeper' },
    lines: [
      { standard: 'Fresh apples! Yesterday’s apples! Apples of an age I won’t discuss!', simple: 'Apples! New ones and old ones!' },
      { standard: 'The carts from Sandrest come late these days. The desert road runs right past a training camp.', simple: 'The carts from Sandrest are late. Enemies are near the road.' },
    ],
    again: { standard: 'No, you can’t pay with crystals. What would I even do with one?', simple: 'I only sell apples!' },
  },
  {
    id: 'wick', home: 'evermoor', name: 'Wick', hat: 'cap', tool: 'none', color: '#d49a4a', skin: 0, x: -70, y: 175, facing: 0, activity: 'laugh', size: 0.78,
    role: { standard: 'Fastest kid in Evermoor', simple: 'A fast kid' },
    lines: [
      { standard: 'I can run around the fountain eleven times without falling over. Twelve is where it goes wrong.', simple: 'I can run around the fountain eleven times!' },
      { standard: 'When I’m big I’m going to dash through a red attack too. Do they tickle?', simple: 'I want to dash like you one day!' },
    ],
    again: { standard: 'Race you to the gate! … You blinked. I won.', simple: 'Race me! I won!' },
    route: [[-70, 175], [105, 80], [75, -85], [-105, -70], [-110, 60]],
  },
  {
    id: 'ysolde', home: 'evermoor', name: 'Ysolde', hat: 'wizard', tool: 'book', color: '#47748c', skin: 1, x: 210, y: -30, facing: 2.6, activity: 'stand',
    role: { standard: 'Keeper of records', simple: 'Book keeper' },
    lines: [
      { standard: 'Gates have been opening again. I write down each one: where it stood, how it glowed, and who didn’t come back.', simple: 'Dungeon gates are opening. I write about all of them.' },
      { standard: 'Every dungeon has one master. When it swells with blue light, don’t dodge. Hit it, hard, before it finishes.', simple: 'When a boss glows blue, hit it fast!' },
    ],
    again: { standard: 'If you find a gate I haven’t listed, tell me everything. Slowly. I write with a quill.', simple: 'Tell me about the gates you find!' },
    route: [[210, -30], [150, 210], [-150, 215], [210, -30]],
  },
  {
    id: 'pell', home: 'evermoor', name: 'Pell', hat: 'hood', tool: 'lantern', color: '#6c5a63', skin: 2, x: 70, y: 240, facing: 3.1, activity: 'stand',
    role: { standard: 'Lamplighter', simple: 'Lamp keeper' },
    lines: [
      { standard: 'It’s always night on the highlands, so I’m always on time.', simple: 'It is always night here. I am never late!' },
      { standard: 'See the stone on the plaza? Wake it, and you can come back here from the map, wherever you wander.', simple: 'Wake the stone here. Then you can travel back.' },
    ],
    again: { standard: 'One lamp out by the west wall. There’s always one.', simple: 'One lamp is out again.' },
    route: [[70, 240], [70, 330], [-75, 330], [-180, 60], [-370, 60], [-180, 60], [-75, 330]],
  },
  {
    id: 'hroald', home: 'frosthollow', name: 'Hroald', hat: 'fur', tool: 'axe', color: '#5b6a80', skin: 3, x: 95, y: 20, facing: 3.14, activity: 'laugh',
    role: { standard: 'Elder of Frosthollow', simple: 'Village elder' },
    lines: [
      { standard: 'Sit. The fire is free, the stories are not. You pay by listening to all of them.', simple: 'Sit by the fire! I will tell you a story.' },
      { standard: 'Under this snow sleeps a place where the ice breathes. Someone in there calls himself a lord of it.', simple: 'There is an ice dungeon here. A strong boss lives in it.' },
    ],
    again: { standard: 'Did I tell you about the winter of the two moons? … Sit back down.', simple: 'I have one more story!' },
  },
  {
    id: 'sunniva', home: 'frosthollow', name: 'Sunniva', hat: 'hood', tool: 'none', color: '#9c5f78', skin: 0, x: -35, y: 22, facing: 0, activity: 'chat',
    role: { standard: 'Soup cook', simple: 'Cook' },
    lines: [
      { standard: 'Hroald’s stories get longer every year. My soup gets thicker to keep up.', simple: 'I make soup. Hroald tells long stories.' },
      { standard: 'Never fight with frozen fingers. Step back, heal, then go again. That’s an order from the kitchen.', simple: 'If you are hurt, step back and heal.' },
    ],
    again: { standard: 'Soup? It’s turnip. It’s always turnip.', simple: 'Do you want turnip soup?' },
  },
  {
    id: 'eskil', home: 'frosthollow', name: 'Eskil', hat: 'fur', tool: 'rod', color: '#4f8577', skin: 1, x: 165, y: 95, facing: 2, activity: 'stand',
    role: { standard: 'Ice fisher', simple: 'Fisher' },
    lines: [
      { standard: 'Caught nothing today. Caught nothing yesterday. I’m starting to think the fish have a meeting about me.', simple: 'I caught no fish. Again.' },
      { standard: 'The river is slow going on foot. Use the stones and the bridge if something is after you.', simple: 'Rivers make you slow. Use the bridges.' },
    ],
    again: { standard: 'Shh. … No. Nothing.', simple: 'Shh! Fish! … No.' },
    route: [[165, 95], [285, 45], [165, 95], [60, 200], [-75, 160]],
  },
  {
    id: 'ebba', home: 'frosthollow', name: 'Ebba', hat: 'hood', tool: 'none', color: '#8a7a9c', skin: 1, x: 30, y: 84, facing: -1.57, activity: 'chat', after: 'witness', size: 0.92,
    role: { standard: 'The last witness', simple: 'Grandmother' },
    lines: [
      { standard: 'You’re the one who opened the cage. Sit, sit. These old bones remember every kindness.', simple: 'You saved me! Thank you, dear.' },
      { standard: 'I still lay flowers where the gate stood. Four of them, every year. My knees complain. I tell them to be quiet.', simple: 'I still bring flowers to the old gate. Four, every year.' },
    ],
    again: { standard: 'Listen to the snow for a while. It’s quieter than people think, and kinder.', simple: 'Sit with me. The snow is quiet today.' },
  },
  {
    id: 'liv', home: 'frosthollow', name: 'Liv', hat: 'cap', tool: 'none', color: '#6f7fc0', skin: 3, x: -105, y: -55, facing: 1.2, activity: 'dance', size: 0.78,
    role: { standard: 'Snowball champion', simple: 'Snowball champion' },
    lines: [
      { standard: 'I built a snow knight and a monster ran away from it. I saw it. Hroald says I didn’t, but I did.', simple: 'I made a snow knight. A monster ran away from it!' },
      { standard: 'If you sneak up on the sleepy ones they go “whuh?” It’s the best sound in the world.', simple: 'Sneak up on the sleeping ones. It is funny!' },
    ],
    again: { standard: 'Duck! … Hah. No snowball. This time.', simple: 'Duck! Haha!' },
  },
  {
    id: 'zahra', home: 'sandrest', name: 'Zahra', hat: 'turban', tool: 'staff', color: '#3f8f8b', skin: 2, x: -55, y: 55, facing: 0, activity: 'chat',
    role: { standard: 'Well warden', simple: 'Keeper of the well' },
    lines: [
      { standard: 'This well was here before the dunes. We only built the village around its patience.', simple: 'This well is very old. We live around it.' },
      { standard: 'There’s a temple under the sand where the sun never set. Its keeper burns brighter the angrier you make him.', simple: 'There is a fire dungeon under the sand. Be careful!' },
    ],
    again: { standard: 'Drink before you’re thirsty. That’s the whole secret of the desert.', simple: 'Drink some water!' },
  },
  {
    id: 'idris', home: 'sandrest', name: 'Idris', hat: 'turban', tool: 'basket', color: '#b5653f', skin: 1, x: 62, y: 58, facing: 3.14, activity: 'laugh',
    role: { standard: 'Spice trader', simple: 'Spice seller' },
    lines: [
      { standard: 'Cinnamon, cumin, and something red that made my last customer see their grandmother.', simple: 'I sell spice! The red one is very hot.' },
      { standard: 'You smell of camp smoke. Cleared one? Their chests hold more than they deserve.', simple: 'Clear a camp and you get its chest.' },
    ],
    again: { standard: 'Come back with a braver tongue.', simple: 'Come back soon!' },
  },
  {
    id: 'samir', home: 'sandrest', name: 'Samir', hat: 'straw', tool: 'pickaxe', color: '#8c7048', skin: 2, x: -120, y: 130, facing: 0.6, activity: 'stand',
    role: { standard: 'Ruin digger', simple: 'Digger' },
    lines: [
      { standard: 'East of here lies the Sunken Court. It had a roof once. I’ve found half of it and tripped over the rest.', simple: 'There are old ruins to the east.' },
      { standard: 'The big ones, the legends, sometimes carry a crystal with five sides. Beat enough of them and one is bound to drop it.', simple: 'Legends can drop a Penta Crystal. Keep trying!' },
    ],
    again: { standard: 'Watch your step. History is sharp.', simple: 'Watch your step!' },
    route: [[-120, 130], [-120, -20], [-60, -110], [90, -115], [110, 120], [-60, 125]],
  },
  {
    id: 'noor', home: 'sandrest', name: 'Noor', hat: 'hood', tool: 'none', color: '#c98a4a', skin: 3, x: 0, y: -200, facing: 1.57, activity: 'doze',
    role: { standard: 'Night watch', simple: 'Night guard' },
    lines: [
      { standard: 'Zzz— I’m awake! I was guarding with my ears.', simple: 'Zzz… I am awake!' },
      { standard: 'It’s quiet inside the fence. Out there the sand walks. I prefer the inside.', simple: 'It is safe in here. I like it here.' },
    ],
    again: { standard: 'Five more minutes…', simple: 'Five more minutes…' },
  },
];
