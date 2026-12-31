const COUNT = 12;
const RATIO = 0.89;
const whole = (1 - RATIO ** (COUNT - 1)) / (1 - RATIO);
const shares = Array.from({ length: COUNT }, (_, index) => (1 - RATIO ** index) / (1 - RATIO) / whole);

export const VOLLEY = { count: COUNT, shadows: [4, 6, 8, 10, 12], steps: [1, 5, 3, 3, 5], grow: [0.55, 0.66, 0.78, 0.9, 1] };

export const volley = (from, to) => shares.map((share) => from + (to - from) * share);
export const jumps = (strikes, settle) => VOLLEY.shadows.map((count) => (count < COUNT ? [strikes[count - 1] + settle, strikes.at(-1) + settle] : null));
