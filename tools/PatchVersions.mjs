const parts = (version) => version.split('.').map(Number);

export class PatchVersions {
  static compare(one, other) {
    const [a, b] = [parts(one), parts(other)];
    const index = a.findIndex((value, place) => value !== b[place]);
    return index === -1 ? 0 : a[index] - b[index];
  }

  static missing(branches, notes) {
    const known = notes.map(({ version }) => version);
    const first = [...known].sort(PatchVersions.compare)[0];
    const named = branches.map((name) => name.trim().match(/^(?:origin\/)?v(\d+\.\d+\.\d+)$/)?.[1]).filter(Boolean);
    return [...new Set(named)].filter((version) => PatchVersions.compare(version, first) >= 0 && !known.includes(version));
  }
}
