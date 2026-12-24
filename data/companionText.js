export const COMPANION_TEXT = {
  unnamed: { standard: '???', simple: '???' },
  name: { standard: 'Snow', simple: 'Snow' },
  page: { standard: 'Companion', simple: 'Companion' },
  absent: { standard: 'No one is with you. Yet.', simple: 'You are alone. For now.' },
  absentNote: { standard: 'Something small is chiming not far from where you arrived.', simple: 'Look for a soft light near your start.' },
  met: { standard: 'Something small decided to follow you.', simple: 'You have a new friend!' },
  named: { standard: 'Her name is Snow.', simple: 'Her name is Snow!' },
  hide: { standard: 'Companion: {state}', simple: 'Companion: {state}' },
  shown: { standard: 'Shown', simple: 'Shown' },
  hidden: { standard: 'Hidden', simple: 'Hidden' },
  rankUp: { standard: '{friend} trusts you more: {bond}.', simple: '{friend} likes you more: {bond}!' },
  ranks: {
    stranger: { standard: 'Stranger', simple: 'New friend' },
    friend: { standard: 'Friend', simple: 'Friend' },
    partner: { standard: 'Partner', simple: 'Partner' },
    soulbound: { standard: 'Soulbound', simple: 'Best friend' },
  },
  points: { standard: '{progress} / {goal} to {bond}', simple: '{progress} / {goal}' },
  full: { standard: 'She will never leave your side.', simple: 'Friends forever!' },
  waiting: { standard: 'Her heart is ready. The charm isn’t mended yet.', simple: 'Now mend her charm.' },
  helpTitle: { standard: 'How she helps', simple: 'How she helps' },
  help: {
    pickup: { standard: 'Drops fly to you from {pickup} px away', simple: 'Items come to you from far away' },
    campfire: { standard: 'A Campfire Kit heals up to {campfirePct}%', simple: 'Campfires heal you more' },
    point: { standard: 'Leans toward hidden camps and waypoints', simple: 'She points to hidden places' },
  },
  raises: {
    title: { standard: 'What brings you closer', simple: 'What makes her happy' },
    waypoint: { standard: 'A new waypoint: +{points}', simple: 'New waypoint: +{points}' },
    camp: { standard: 'A camp cleared for the first time: +{points}', simple: 'New camp: +{points}' },
    legend: { standard: 'A corner Legend, first time: +{points}', simple: 'New corner Legend: +{points}' },
    dungeon: { standard: 'A dungeon cleared: +{points}', simple: 'Dungeon: +{points}' },
    quest: { standard: 'A quest finished: +{points}', simple: 'Quest: +{points}' },
    keepsake: { standard: 'A keepsake found: +{points}', simple: 'Keepsake: +{points}' },
    zen: { standard: '{bossName} beaten, once per difficulty: +{points}', simple: 'Beat {bossName}: +{points}' },
  },
  charm: {
    title: { standard: 'Her charm', simple: 'Her charm' },
    cracked: { standard: 'Cracked, like something was torn out of it.', simple: 'It is broken.' },
    ready: { standard: 'A Hexa Crystal could close the crack.', simple: 'A Hexa Crystal can fix it.' },
    needed: { standard: 'You still need your Hexa Crystal for a class upgrade.', simple: 'Keep your Hexa Crystal for your class.' },
    none: { standard: 'You need a Hexa Crystal to mend it.', simple: 'You need a Hexa Crystal.' },
    whole: { standard: 'Whole again. It hums when she’s happy.', simple: 'It is fixed!' },
    mend: { standard: 'Mend ({cost} Hexa)', simple: 'Fix it ({cost} Hexa)' },
  },
  wearNote: { standard: 'Click to let her wear it', simple: 'Click to put it on her' },
  wornNote: { standard: 'She’s wearing it. Click to take it off', simple: 'Click to take it off' },
  friendNote: { standard: 'She’ll wear it once you’re friends', simple: 'Become friends first' },
  fearless: { standard: 'She isn’t afraid of him anymore.', simple: 'She is not afraid of him now.' },
};

export const NAMING_TEXT = {
  interrupted: { standard: 'You’re the one who opened the cage. Sit, sit. These old bones remember every—', simple: 'You saved me! Sit down. I remember—' },
  pages: [
    { standard: 'He hardly ever laughed, that one. So when he did, his friends would stop and say, “Look. Snow.”', simple: 'He almost never laughed. When he did, his friends said, “Look. Snow.”' },
    { standard: '… I’d know that sound anywhere.', simple: '… I know that sound.' },
  ],
};

export const SNOW_LINES = {
  hroald: { standard: 'That little light of yours sat through my whole story. Nobody has ever done that.', simple: 'Your little friend likes my stories!' },
  sunniva: { standard: 'Does she eat? No? I’ll put out a small bowl anyway. It’s rude not to.', simple: 'I made a small bowl of soup for her.' },
  zahra: { standard: 'She looked into the well for a long time. Whatever she lost, it isn’t down there.', simple: 'She looked into my well. What is she looking for?' },
  ysolde: { standard: 'I tried to write her down. The page stayed white, like fresh snow. I think I’ll leave it that way.', simple: 'I can’t write about her. The page stays white.' },
};

export const YSOLDE_AFTER = { standard: 'I added a line at the end, under all five names. “Two walked out.” … I had to stop for a moment after that.', simple: 'I wrote a new line in my book: “Two walked out.”' };
