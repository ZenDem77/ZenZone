import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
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
    this.hub.open({
      classId: this.params.classId,
      allowClassChange: true,
      closeLabel: TUTORIAL_UI.back,
    });
  }

  update() {
    const { input } = this.game;
    this.game.setPointer(this.hub.isHovering(input.mouse));
    const action = this.hub.handleInput(input);
    if (action?.type === 'start') {
      const hubParams = { ...this.params, classId: action.classId };
      this.game.changeState('Tutorial', { lessonId: action.lessonId, classId: action.classId, returnTo: 'hub', hubParams });
      return;
    }
    if (action?.type === 'close') this.game.changeState('Menu');
  }

  updateRealtime(realDt) {
    this.hub.update(realDt, this.game.input.mouse);
  }

  render(ctx) {
    this.hub.render(ctx, this.game.input.mouse);
  }
}
