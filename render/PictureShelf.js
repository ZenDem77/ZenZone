export class PictureShelf {
  static round = 0;
  static whole = new WeakMap();

  constructor(limit = Infinity) {
    this.limit = limit;
    this.pictures = new Map();
  }

  static renew() {
    PictureShelf.round++;
  }

  static guard(picture) {
    PictureShelf.whole.set(picture, PictureShelf.round);
    picture.addEventListener('contextlost', () => PictureShelf.whole.delete(picture));
    return picture;
  }

  static isWhole(picture) {
    return PictureShelf.whole.get(picture) === PictureShelf.round;
  }

  take(key, paint) {
    const { pictures, limit } = this;
    const held = pictures.get(key);
    const picture = held && PictureShelf.isWhole(held) ? held : PictureShelf.guard(paint());
    pictures.delete(key);
    pictures.set(key, picture);
    if (pictures.size > limit) pictures.delete(pictures.keys().next().value);
    return picture;
  }
}
