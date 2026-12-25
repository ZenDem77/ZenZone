export const PATH_HINTS = {
  1: {
    needs: 'snow',
    text: {
      standard: 'The door is quiet. But something small is chiming, somewhere on this map…',
      simple: 'Listen… something small is chiming on this map.',
    },
  },
  2: {
    needs: 'matt',
    text: {
      standard: 'The door is quiet. Someone is laughing behind a dungeon gate, and it smells of a campfire…',
      simple: 'Listen… someone is laughing behind a dungeon gate.',
    },
  },
};

export const PATH_HINT_RULES = { every: 7, quietOpacity: 0.5, quietSpin: 0.25 };

export const CHIME_TEXT = {
  name: { standard: 'Something chiming', simple: 'A small sound' },
  text: { standard: 'A tiny light, blinking. It sounds like it’s waiting for someone.', simple: 'A tiny light. Go and look!' },
};
