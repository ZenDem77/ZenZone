import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { TutorialHub } from '../tutorial/TutorialHub.js';

export class TutorialHubState extends State {
  constructor(game) {
    super(game);
    this.hub = new TutorialHub(game.tutorialProgress);
    this.params = { returnTo: 'menu' };
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  enter(params = {}) {
    this.params = { returnTo: 'menu', classId: null, ...params };
    this.hub.open({ classId: this.params.classId });
  }

  update() {
    const { input } = this.game;
    const action = this.hub.update(this.game.step, input);
    this.game.setPointer(this.hub.isHovering(input.mouse));
    if (action?.type === 'start') {
      const hubParams = { ...this.params, classId: action.classId };
      this.game.changeState('Tutorial', { lessonId: action.lessonId, classId: action.classId, returnTo: 'hub', hubParams });
      return;
    }
    if (action?.type === 'close') this.game.changeState('Menu');
  }

  render(ctx) {
    this.hub.render(ctx, this.game.input.mouse);
  }
}
