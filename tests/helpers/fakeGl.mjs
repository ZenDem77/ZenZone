const numbers = new Map();
const number = (name) => {
  if (!numbers.has(name)) numbers.set(name, numbers.size + 1);
  return numbers.get(name);
};
const check = (name, values, size) => {
  const list = typeof values === 'number' ? [values] : [...values ?? []];
  if (list.length === 0 || list.length % size !== 0 || !list.every(Number.isFinite)) throw new RangeError(`${name} got ${list.slice(0, 20)}`);
};

export const fakeGl = (options = {}) => {
  const living = new Map();
  const state = { lost: false, drawn: 0, options, living };
  const place = (program, name) => ({ name });
  const own = {
    fake: state,
    getExtension: () => ({ COMPLETION_STATUS_KHR: 0, loseContext: () => { state.lost = true; } }),
    getInternalformatParameter: () => [4, 2],
    checkFramebufferStatus: () => number('FRAMEBUFFER_COMPLETE'),
    getProgramParameter: () => true,
    getUniformLocation: place,
    isContextLost: () => state.lost,
    uniformMatrix4fv: ({ name }, flipped, values) => check(name, values, 16),
    bufferData: (target, data) => (typeof data === 'number' ? undefined : check('bufferData', data, 1)),
    bufferSubData: (target, offset, data) => check('bufferSubData', data, 1),
    drawArrays: () => { state.drawn++; },
    drawElements: () => { state.drawn++; },
    drawArraysInstanced: () => { state.drawn++; },
    drawElementsInstanced: () => { state.drawn++; },
  };
  return new Proxy(own, {
    get(target, key) {
      if (key in target) return target[key];
      if (/^[A-Z][A-Z\d_]+$/.test(key)) return number(key);
      if (key.startsWith('create')) return () => {
        const kind = key.slice(6);
        living.set(kind, (living.get(kind) ?? 0) + 1);
        return { kind };
      };
      if (key.startsWith('delete')) return (thing) => living.set(thing.kind, living.get(thing.kind) - 1);
      const [, size] = key.match(/^uniform(\d)fv?$/) ?? [];
      if (size) return ({ name }, ...values) => check(name, values.length > 1 ? values : values[0], Number(size));
      return () => undefined;
    },
  });
};
