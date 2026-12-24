export const FRIEND_LOOKS = {
  matt: { name: 'Matt', hat: 'bandana', tool: 'none', color: '#cf7d3c', skin: 0, light: '#ffc27a', pitch: 0.9 },
  qyrie: { name: 'Qyrie', hat: 'hood', tool: 'none', color: '#aeb4cf', skin: 1, light: '#f4efdb', pitch: 1.15 },
  terence: { name: 'Terence', hat: 'fur', tool: 'none', color: '#4f9a8b', skin: 2, light: '#a9ead8', pitch: 0.78 },
  frank: { name: 'Frank', hat: 'straw', tool: 'none', color: '#c9a83c', skin: 3, light: '#f3dc8f', pitch: 1.05 },
};

export const FIFTH_LOOK = { coat: '#3b3260', hood: '#2c2549', trim: '#8d7bd0', outline: '#15102a', clasp: '#f4efdb', light: '#ffffff', wound: '#8d4a5c', pitch: 0.6 };

export const FLOWER_LOOK = { stem: '#5f8f6d', leaf: '#7fb08a', petal: '#ffffff', shade: '#cfdcf0', heart: '#ffe39a', petals: 6, size: 9, stemLength: 26 };

export const DIALOGUE = {
  rate: 26,
  simpleRate: 22,
  hushWait: 1.6,
  blip: 0.17,
  panel: { height: 250, color: '#07060f', opacity: 0.86 },
  portrait: { x: 200, y: 606, scale: 4.1, slide: 60, time: 0.35 },
  text: { x: 372, y: 588, width: 800, height: 92, size: 27, color: '#fff6e2' },
  name: { y: 556, size: 22, color: '#ffd88a' },
  hint: { right: 60, bottom: 24, size: 15, color: '#b9b0cf' },
  zoom: 1.55,
};

export const SUBTITLE = { y: 566, size: 24, name: 17, width: 860, lineHeight: 30, color: '#fff6e2', outline: '#120d1f', outlineWidth: 6, fade: 0.25, base: 1.7, perLetter: 0.052 };

export const PAGE_NOTE = {
  x: 16, y: 352, width: 270, padding: 18, seed: 611, time: 8, fade: 0.4, slide: 40, size: 18, lineHeight: 22,
  ink: { matt: '#7a3d14', qyrie: '#3d4670', terence: '#1f5c50', frank: '#6f560d' },
  small: '#4a3a63',
};

export const OLD_GATE = { x: 1330, y: 2230, radius: 60 };

export const WALKER = { speed: 96, wait: 300, resume: 210, arrive: 34, talkAt: [1.2, 9, 18], fade: 1.2 };

export const FIRE_SPOTS = {
  matt: { x: 4700, y: 2350 },
  qyrie: { x: 2650, y: 3690 },
  terence: { x: 620, y: 2350 },
  frank: { x: 8220, y: 5680 },
};

export const NIGHT_SPOT = { x: 4250, y: 900 };

export const STORY_SPOT = { reach: 92, clearance: 46, label: 17, hint: 14, glow: 130, drop: 112 };
