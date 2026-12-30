const shake = (magnitude, duration) => ({ magnitude, duration, decay: true });

export const DAGGER_SLIP = {
  beats: { still: [0, 0.16], cut: [0.16, 0.34], vanish: 0.2, chain: [0.4, 0.72], appear: 0.74, crawl: [0.78, 1.04], land: 1.18, back: 1.26, end: 1.56 },
  cues: [{ at: 0, sound: 'slipStill' }, { at: 0.17, sound: 'slipSmoke' }, { at: 0.4, sound: 'slipChain' }, { at: 0.78, sound: 'slipCrawl' }, { at: 1.18, sound: 'slipBreak' }],
  tones: { red: '#ff5a4d', gold: '#ffc83d' },
  zoom: { near: 1.75, wrap: 2, both: 1.85, hit: 1.6, room: 330 },
  veil: { color: '#04060f', opacity: 0.86, light: 70, wide: 330 },
  smoke: { count: 13, size: [20, 44], reach: 46, life: 0.6, colors: ['#0b1230', '#1f3672'], split: 34, seed: 61 },
  arc: { span: 1.9, wide: 30, tail: 0.75, core: '#ffffff', opacity: 0.9 },
  chain: { size: 5.4, spacing: 8.4, turns: 2.4, from: 120, slack: 1.42, tight: 0.98, flat: 0.52, rise: 0.75, lead: 0.34, wave: 16, colors: { color: '#7f9ecf', ink: '#070a14' }, lit: { color: '#f2f9ff', ink: '#2c5596' } },
  spark: { every: 0.05, long: 0.3, size: 1.7 },
  burst: { count: 9, long: [60, 150], size: 2.6, slow: 0.8 },
  flash: { opacity: 0.34, time: 0.1 },
  shake: shake(11, 0.2),
  kick: { peak: 1.06, inTime: 0.04, outTime: 0.24 },
};
