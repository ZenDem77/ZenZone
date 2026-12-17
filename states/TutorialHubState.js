import { State } from './State.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { TutorialHub } from '../tutorial/TutorialHub.js';

export class TutorialHubState extends State {
  constructor(game) {
    super(game);
    this.hub = new TutorialHub(game.tutorialProgress);
    this.params = { returnTo: 'menu' };
  }

  enter(params = {}) {
    this.params = { returnTo: 'menu', classId: null, ...params };
    const fromNewGame = this.params.returnTo === 'newGame';
    this.hub.open({
      classId: this.params.classId,
      allowClassChange: !fromNewGame,
      closeLabel: fromNewGame ? TUTORIAL_UI.continueGame : TUTORIAL_UI.back,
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
    if (action?.type !== 'close') return;
    if (this.params.returnTo === 'newGame') this.game.changeState('SlotSelect', { mode: 'new', classId: this.params.classId });
    else this.game.changeState('Menu');
  }

  updateRealtime(realDt) {
    this.hub.update(realDt, this.game.input.mouse);
  }

  render(ctx) {
    this.hub.render(ctx, this.game.input.mouse);
  }
}
