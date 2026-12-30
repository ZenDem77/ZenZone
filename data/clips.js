const FOLDER = 'assets/audio/combat';

const one = (name) => [`${FOLDER}/${name}.wav`];
const many = (name, count) => Array.from({ length: count }, (_, index) => `${FOLDER}/${name}-${index + 1}.wav`);

const takes = (name, count) => Array.from({ length: count }, (_, index) => `assets/audio/reaper/${name}-${index + 1}.wav`);
const lake = (name, count) => Array.from({ length: count }, (_, index) => `assets/audio/kiyo/${name}-${index + 1}.wav`);
const blade = (name, count) => Array.from({ length: count }, (_, index) => `assets/audio/ronin/${name}-${index + 1}.wav`);

const links = (name, count) => Array.from({ length: count }, (_, index) => `assets/audio/dagger/${name}-${index + 1}.wav`);

export const CLIPS = {
  slash: many('blade/slash', 4), bladeSweep: many('blade/sweep', 2), clash: many('blade/clash', 4), bladeDraw: many('blade/draw', 2), slice: many('blade/slice', 2), bladeRing: one('blade/ring'),
  swing: many('air/swing', 4), airSweep: many('air/sweep', 3), gust: one('air/gust'), airRise: one('air/rise'),
  bowShot: one('bow/shot'), bowString: one('bow/string'), arrowStick: many('bow/stick', 2),
  body: many('impact/body', 4), slam: many('impact/slam', 2),
  block: many('metal/block', 3), metalBreak: many('metal/break', 2), chain: many('metal/chain', 3),
  woodCrack: many('wood/crack', 3), woodCreak: many('wood/creak', 2), woodFall: many('wood/fall', 2), woodKnock: many('wood/knock', 2),
  rockBreak: many('stone/break', 3), rockFall: many('stone/fall', 2), stoneGrind: one('stone/grind'), sandLoop: one('stone/sand-loop'),
  iceBurst: one('ice/burst'), iceCrack: one('ice/crack'), iceFreeze: one('ice/freeze'), shatter: many('ice/shatter', 3), tinkle: many('ice/tinkle', 2),
  flare: many('fire/flare', 2), fireBurst: many('fire/burst', 2), fireRoar: one('fire/roar'), fireSurge: one('fire/surge'), ember: one('fire/ember'), fireLoop: one('fire/loop'),
  blast: many('blast/blast', 2), boom: one('blast/boom'), pop: one('blast/pop'),
  magicRise: one('magic/rise'), magicSwell: one('magic/swell'), shimmer: one('magic/shimmer'), magicDeep: many('magic/deep', 2), magicPulse: one('magic/pulse'), cast: one('magic/cast'), glint: one('magic/glint'), warp: one('magic/warp'), moan: many('magic/moan', 2),
  spark: many('storm/spark', 2), crackle: one('storm/crackle'),
  growl: many('beast/growl', 3), snarl: many('beast/snarl', 2), giant: one('beast/giant'), beastRoar: one('beast/roar'), troll: one('beast/troll'), beastDie: many('beast/die', 2),
  thunderCrack: ['assets/audio/worldEnd/thunder-crack.wav'], thunderRoll: ['assets/audio/worldEnd/thunder-roll.wav'],
  rockslide: ['assets/audio/worldEnd/rockslide.wav'], glacierBreak: ['assets/audio/worldEnd/ice-break.wav'], glacierCracks: ['assets/audio/worldEnd/ice-cracks.wav'], glacierGroan: ['assets/audio/worldEnd/ice-groan.wav'],
  seaRumble: ['assets/audio/worldEnd/sea-rumble.wav'], steamRoar: ['assets/audio/worldEnd/steam-roar.wav'],
  coldWind: ['assets/audio/ending/wind.wav'],
  dawnBirds: ['assets/audio/ending/birds.wav'],
  wolfHowl: ['assets/audio/summoner/howl-1.wav', 'assets/audio/summoner/howl-2.wav'], wolfPack: ['assets/audio/summoner/pack.wav'], handBell: ['assets/audio/summoner/bell.wav'],
  katanaDraw: blade('draw', 4), katanaSlide: ['assets/audio/ronin/draw-long.wav'], katanaSlow: ['assets/audio/ronin/draw-slow.wav'], katanaHome: blade('home', 3), katanaClick: blade('click', 3), katanaSwing: blade('swing', 8), katanaClash: blade('clash', 5), katanaThumb: blade('thumb', 3),
  moonStrike: ['assets/audio/moonless/strike.wav'], moonBolt: ['assets/audio/moonless/bolt.wav'], deepThunder: ['assets/audio/moonless/thunder.wav'],
  reaperLaugh: takes('laugh', 3), reaperWild: takes('wild', 3), reaperGasp: ['assets/audio/reaper/gasp.wav'], reaperScream: takes('scream', 2), reaperGrowl: takes('growl', 3), reaperEffort: takes('effort', 3),
  clothSnap: ['assets/audio/moonless/cloth-1.wav', 'assets/audio/moonless/cloth-2.wav'], wetDrop: ['assets/audio/moonless/drop.wav'],
  bigSplash: lake('splash', 3), waterRoll: lake('roll', 2), waterPour: ['assets/audio/kiyo/pour.wav'], waterGulp: ['assets/audio/kiyo/gulp.wav'], swimLoop: ['assets/audio/kiyo/swim-loop.wav'], bigBubbles: ['assets/audio/kiyo/bubbles.wav'],
  snakeHiss: lake('hiss', 2), snakeHissLong: ['assets/audio/kiyo/hiss-long.wav'], snakeLunge: lake('lunge', 3), snakeSnarl: lake('snarl', 2), snakeBreath: lake('breath', 2),
  oldLaugh: ['assets/audio/pash/laugh-1.wav'], oldChuckle: ['assets/audio/pash/laugh-2.wav'], oldCough: ['assets/audio/pash/cough-1.wav', 'assets/audio/pash/cough-2.wav'], oldInhale: ['assets/audio/pash/inhale.wav'], oldExhale: ['assets/audio/pash/exhale.wav'],
  wetFall: ['assets/audio/moonless/fall-1.wav', 'assets/audio/moonless/fall-2.wav', 'assets/audio/moonless/fall-3.wav'],
  chainSlam: links('slam', 3), chainRattle: links('rattle', 3), chainClink: links('clink', 4), chainTight: ['assets/audio/dagger/tight.wav'], arc: links('arc', 3), arcLong: ['assets/audio/dagger/arc-long.wav'],
};

export const clip = (name, gain = 1, shape = {}) => ({ clip: name, gain, ...shape });
export const record = (level, synth, ...clips) => ({ level, synth, clips });
