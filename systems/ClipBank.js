export class ClipBank {
  constructor(paths, load) {
    this.buffers = new Map();
    this.last = new Map();
    const files = new Map();
    const once = (path) => {
      if (!files.has(path)) files.set(path, load(path));
      return files.get(path);
    };
    this.loading = Promise.all(Object.entries(paths).map(async ([name, list]) => {
      const buffers = (await Promise.all(list.map(once))).filter(Boolean);
      if (buffers.length) this.buffers.set(name, buffers);
    }));
  }

  pick(name) {
    const buffers = this.buffers.get(name);
    const last = this.last.get(name) ?? Math.floor(Math.random() * buffers.length);
    const step = buffers.length > 1 ? 1 + Math.floor(Math.random() * (buffers.length - 1)) : 0;
    const index = (last + step) % buffers.length;
    this.last.set(name, index);
    return buffers[index];
  }

  prepare(recording) {
    if (!recording?.clips.every(({ clip }) => this.buffers.has(clip))) return null;
    return { ...recording, clips: recording.clips.map((layer) => ({ ...layer, buffer: this.pick(layer.clip) })) };
  }
}
