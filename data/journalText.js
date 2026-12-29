const same = (text) => ({ standard: text, simple: text });
const both = (standard, simple) => ({ standard, simple });

export const JOURNAL_TEXT = {
  title: same('Journal'),
  parts: { list: both('Active', 'Now'), story: same('Story'), trust: same('Trust'), bond: same('Bond'), keepsakes: same('Keepsakes') },
  quests: {
    free: both('Free: look for a gold ! in a town', 'Look for a gold ! in a town'),
    done: same('Done'),
    now: same('Now'),
    more: both('{progress} / {need} trust to {trust}', '{progress} / {need} to {trust}'),
    most: both('They trust you completely', 'Best friends!'),
    bonus: same('Rewards +{bonusPct}%'),
  },
};
