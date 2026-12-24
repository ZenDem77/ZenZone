import { ENDING_SCENES } from '../../data/ending.js';
import { MorningScene } from '../morning/MorningScene.js';
import { FallScene } from './FallScene.js';
import { LaughScene } from './LaughScene.js';
import { LettingGoScene } from './LettingGoScene.js';
import { TitleAgainScene } from './TitleAgainScene.js';
import { TitleScene } from './TitleScene.js';
import { WalkOutScene } from './WalkOutScene.js';

const CLASSES = { fall: FallScene, laugh: LaughScene, lettingGo: LettingGoScene, walkOut: WalkOutScene, morning: MorningScene, title: TitleScene, titleAgain: TitleAgainScene };

export class EndingDirector {
  constructor(stage, { scenes = ENDING_SCENES, classes = CLASSES } = {}) {
    this.stage = stage;
    this.classes = classes;
    this.takes = scenes.map(({ id, versions }) => ({ id, scenes: this.build(versions) }));
    this.index = -1;
    this.scene = null;
    this.next();
  }

  attempt(action) {
    try {
      return action();
    } catch (error) {
      console.warn(error);
      return null;
    }
  }

  build(versions) {
    return versions.flatMap((version) => this.attempt(() => {
      const Scene = this.classes[version];
      if (!Scene?.supported) return [];
      const scene = new Scene(this.stage);
      scene.prepare();
      return [scene];
    }) ?? []);
  }

  get id() {
    return this.takes[this.index]?.id ?? null;
  }

  get score() {
    return this.scene?.score ?? null;
  }

  get beds() {
    return this.scene?.beds ?? {};
  }

  get finished() {
    return this.index >= this.takes.length;
  }

  next() {
    this.close();
    this.index++;
    this.open();
  }

  open() {
    while (!this.finished) {
      const scene = this.takes[this.index].scenes.shift();
      if (!scene) {
        this.index++;
        continue;
      }
      const started = this.attempt(() => {
        if (!scene.ready) return false;
        scene.start();
        return true;
      });
      if (started) {
        this.scene = scene;
        return;
      }
      this.attempt(() => scene.dispose());
    }
  }

  close() {
    const { scene } = this;
    this.scene = null;
    if (scene) this.attempt(() => scene.dispose());
    this.takes[this.index]?.scenes.splice(0).forEach((spare) => this.attempt(() => spare.dispose()));
  }

  recover() {
    const { scene } = this;
    this.scene = null;
    this.attempt(() => scene.dispose());
    this.open();
  }

  update(dt) {
    if (this.finished) return;
    this.stage.update(dt);
    const { scene } = this;
    if (!this.attempt(() => { scene.update(dt); return true; })) this.recover();
    else if (scene.finished) this.next();
  }

  skip() {
    if (this.stage.canSkip) this.scene?.skip();
  }

  render(ctx) {
    if (!this.scene) return;
    ctx.save();
    const drawn = this.attempt(() => { this.scene.render(ctx); return true; });
    ctx.restore();
    if (!drawn) this.recover();
  }

  dispose() {
    this.close();
    this.takes.forEach(({ scenes }) => scenes.splice(0).forEach((scene) => this.attempt(() => scene.dispose())));
    this.index = this.takes.length;
    ['endingWind', 'endingSnow'].forEach((name) => this.stage.stopSound(name));
  }
}
