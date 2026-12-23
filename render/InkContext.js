export class InkContext {
  static wrap(ctx, { paper, ink }) {
    return new Proxy(ctx, {
      get(target, key) {
        const value = target[key];
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, key, value) {
        if (key === 'fillStyle') target.fillStyle = typeof value === 'string' ? paper : 'rgba(0, 0, 0, 0)';
        else if (key === 'strokeStyle') target.strokeStyle = ink;
        else target[key] = value;
        return true;
      },
    });
  }
}
