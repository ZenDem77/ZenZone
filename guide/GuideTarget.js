export class GuideTarget {
  static circle(x, y, radius) {
    return { x, y, radius };
  }

  static rect(x, y, width, height) {
    return { x, y, width, height };
  }

  static isCircle(shape) {
    return shape.radius !== undefined;
  }

  static bounds(shape, padding = 0) {
    if (GuideTarget.isCircle(shape)) {
      const radius = shape.radius + padding;
      return { left: shape.x - radius, top: shape.y - radius, right: shape.x + radius, bottom: shape.y + radius };
    }
    return { left: shape.x - padding, top: shape.y - padding, right: shape.x + shape.width + padding, bottom: shape.y + shape.height + padding };
  }

  static frame(shape, padding, cornerRadius) {
    if (GuideTarget.isCircle(shape)) {
      const radius = shape.radius + padding;
      return { x: shape.x, y: shape.y, width: radius * 2, height: radius * 2, corner: radius };
    }
    const box = GuideTarget.bounds(shape, padding);
    return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2, width: box.right - box.left, height: box.bottom - box.top, corner: cornerRadius };
  }

  static fullFrame(x, y, screenWidth, screenHeight) {
    const size = Math.hypot(screenWidth, screenHeight) * 2.2;
    return { x, y, width: size, height: size, corner: size / 2 };
  }

  static blendFrames(from, to, t) {
    const mix = (key) => from[key] + (to[key] - from[key]) * t;
    return { x: mix('x'), y: mix('y'), width: mix('width'), height: mix('height'), corner: mix('corner') };
  }

  static traceFrame(ctx, frame, offsetX = 0) {
    const corner = Math.max(0, Math.min(frame.corner, frame.width / 2, frame.height / 2));
    ctx.beginPath();
    ctx.roundRect(frame.x - frame.width / 2 + offsetX, frame.y - frame.height / 2, frame.width, frame.height, corner);
  }

  static overlaps(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
}
