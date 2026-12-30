import { AudioSystem } from '../../systems/AudioSystem.js';
import { RECORDING_GROUPS } from '../../data/recordings.js';

const TITLES = { player: 'Player', summoner: 'Summoner', mage: 'Mage', ronin: 'Ronin', reaper: 'Reaper', assassin: 'Assassin', enemies: 'Enemies', bosses: 'Dungeon bosses', zen: "Zen's skills", ultimates: 'Class ultimates in 3D', cutscenes: 'Cutscenes' };

const audio = new AudioSystem({ volume: 0.6, muted: false });
const message = document.getElementById('message');

const play = async (name, recorded) => {
  audio.unlock();
  await audio.context.resume();
  message.textContent = 'Loading the recordings…';
  await audio.clips.loading;
  message.textContent = `${name}: ${recorded ? 'new' : 'old'}`;
  const { clips } = audio;
  if (!recorded) audio.clips = null;
  audio.play(name);
  audio.clips = clips;
};

const button = (label, action, style = '') => {
  const element = document.createElement('button');
  element.textContent = label;
  element.className = style;
  element.addEventListener('click', action);
  return element;
};

for (const [group, sounds] of Object.entries(RECORDING_GROUPS)) {
  const title = document.createElement('h2');
  const list = document.createElement('div');
  title.textContent = TITLES[group];
  list.className = 'sounds';
  for (const name of Object.keys(sounds)) {
    const row = document.createElement('div');
    const label = document.createElement('span');
    row.className = 'sound';
    label.textContent = name;
    row.append(label, button('New', () => play(name, true)), button('Old', () => play(name, false), 'old'));
    list.append(row);
  }
  document.getElementById('groups').append(title, list);
}
