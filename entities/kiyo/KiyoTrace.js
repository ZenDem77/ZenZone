export class KiyoTrace {
  constructor(points, neck) {
    this.neck = neck;
    this.gone = 0;
    this.points = points.map(({ x, y }) => ({ x, y }));
    this.marks = [0];
    for (let index = 1; index < points.length; index++) this.marks.push(this.marks[index - 1] + Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y));
  }

  point(along) {
    const { points, marks } = this;
    let index = 1;
    while (index < points.length - 1 && marks[index] < along) index++;
    const [from, to] = [points[index - 1], points[index]];
    const share = (along - marks[index - 1]) / (marks[index] - marks[index - 1] || 1);
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  }

  at(gone) {
    this.gone = gone;
    const nape = this.point(gone);
    const behind = this.point(gone + this.neck);
    const angle = Math.atan2(nape.y - behind.y, nape.x - behind.x);
    return { x: nape.x + Math.cos(angle) * this.neck, y: nape.y + Math.sin(angle) * this.neck, angle };
  }
}
