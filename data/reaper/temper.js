export const TEMPER = {
  stages: 3,
  calm: 9,
  patience: 3,
  forgets: 14,
  near: 420,
  every: 12,
  size: 19,
  lift: 30,
  word: 'reaperGrowl',
  shaking: [0, 0.4, 1.1, 2.1],
  lines: {
    dropped: [
      { text: { standard: 'I bled for THAT?', simple: 'I bled for THAT?' } },
      { text: { standard: 'Press the damn button!', simple: 'Press the damn button!' }, mild: { standard: 'Press the button!', simple: 'Press the button!' } },
      { text: { standard: 'My blood. MY blood. And you wasted it.', simple: 'My blood! And you wasted it!' } },
      { text: { standard: 'This bitch fucking sucks.', simple: 'This bitch fucking sucks.' }, mild: { standard: 'This one sucks.', simple: 'This one sucks.' } },
    ],
    hurt: [
      { text: { standard: 'Who the fuck is holding the controls?', simple: 'Who the fuck is holding the controls?' }, mild: { standard: 'Who is holding the controls?', simple: 'Who is holding the controls?' } },
      { text: { standard: 'This bitch fucking sucks.', simple: 'This bitch fucking sucks.' }, mild: { standard: 'This one sucks.', simple: 'This one sucks.' } },
      { text: { standard: 'You SAW that coming. I know you did.', simple: 'You SAW that coming!' } },
    ],
    pleased: [
      { text: { standard: '...Okay. Again. AGAIN!', simple: '...Okay. Again. AGAIN!' } },
    ],
  },
};

export const TEMPER_TEXT = {
  strong: { standard: 'Strong language: {state}', simple: 'Bad words: {state}' },
};
