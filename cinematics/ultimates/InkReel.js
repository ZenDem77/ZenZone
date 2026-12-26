export class InkReel {
  constructor(frames) {
    let from = 0;
    this.frames = frames.map(({ hold, style }, index) => {
      const frame = { index, style: style ?? index, from };
      from += hold;
      return frame;
    });
    this.length = from;
  }

  at(age) {
    const { index, style, from } = this.frames.findLast((frame) => age >= frame.from) ?? this.frames[0];
    return { index, style, held: age - from };
  }
}
