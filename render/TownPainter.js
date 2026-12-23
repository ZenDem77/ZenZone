const TAU = Math.PI * 2;

export class TownPainter {
  static polygon(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static box(ctx, color, x, y, width, height, corner = 2) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, corner);
    ctx.fill();
    ctx.stroke();
  }

  static bricks(ctx, style, x, y, width, height) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.strokeStyle = style.brick;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let row = 0; row * 13 < height; row++) {
      ctx.moveTo(x, y + row * 13);
      ctx.lineTo(x + width, y + row * 13);
      for (let at = row % 2 ? 13 : 0; at < width; at += 26) {
        ctx.moveTo(x + at, y + row * 13);
        ctx.lineTo(x + at, y + row * 13 + 13);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  static window(ctx, style, x, y, width = 18, height = 20) {
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    TownPainter.box(ctx, style.window, x - width / 2, y - height, width, height, 3);
    ctx.strokeStyle = style.beam;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - height + 1);
    ctx.lineTo(x, y - 1);
    ctx.moveTo(x - width / 2 + 1, y - height / 2);
    ctx.lineTo(x + width / 2 - 1, y - height / 2);
    ctx.stroke();
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
  }

  static door(ctx, style, x, width = 26, height = 40) {
    ctx.strokeStyle = style.outline;
    ctx.fillStyle = style.door;
    ctx.beginPath();
    ctx.moveTo(x - width / 2, 0);
    ctx.lineTo(x - width / 2, -height + width / 2);
    ctx.arc(x, -height + width / 2, width / 2, Math.PI, 0);
    ctx.lineTo(x + width / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = style.window;
    ctx.beginPath();
    ctx.arc(x + width * 0.24, -height * 0.42, 2.2, 0, TAU);
    ctx.fill();
  }

  static snowCap(ctx, style, left, right, y, depth) {
    if (!style.snow) return;
    const bumps = Math.max(3, Math.round((right - left) / 26));
    const step = (right - left) / bumps;
    ctx.fillStyle = style.snow;
    ctx.beginPath();
    ctx.moveTo(left, y);
    for (let index = 0; index < bumps; index++) {
      const from = left + index * step;
      ctx.quadraticCurveTo(from + step / 2, y + depth * (index % 2 ? 1.7 : 1.1), from + step, y);
    }
    ctx.quadraticCurveTo(right + 2, y - depth, right - 6, y - depth);
    ctx.lineTo(left + 6, y - depth);
    ctx.quadraticCurveTo(left - 2, y - depth, left, y);
    ctx.fill();
  }

  static house(ctx, style, variant) {
    if (style.flat) TownPainter.adobe(ctx, style, variant);
    else TownPainter.cottage(ctx, style, variant);
  }

  static cottage(ctx, style, variant) {
    const side = variant === 1 ? -1 : 1;
    TownPainter.box(ctx, style.wallSide, side * 34 - 9, -152, 18, 44);
    TownPainter.snowCap(ctx, style, side * 34 - 11, side * 34 + 11, -150, 7);
    TownPainter.box(ctx, style.wall, -64, -66, 128, 66);
    TownPainter.bricks(ctx, style, -62, -60, 124, 58);
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    for (const x of [-64, 57]) TownPainter.box(ctx, style.beam, x, -66, 7, 66);
    TownPainter.door(ctx, style, side * -26);
    TownPainter.window(ctx, style, side * 24, -18, 24, 22);
    TownPainter.polygon(ctx, style.roofs[variant], [[-80, -58], [-50, -132], [50, -132], [80, -58]]);
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    for (const [y, half] of [[-76, 72], [-94, 65], [-112, 58]]) {
      ctx.beginPath();
      ctx.moveTo(-half, y);
      ctx.lineTo(half, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = style.roofLight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-48, -129);
    ctx.lineTo(48, -129);
    ctx.stroke();
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    TownPainter.snowCap(ctx, style, -58, 58, -112, 24);
    TownPainter.snowCap(ctx, style, -79, 79, -58, 6);
  }

  static adobe(ctx, style, variant) {
    if (variant === 1) {
      ctx.fillStyle = style.roofLight;
      ctx.beginPath();
      ctx.arc(0, -98, 36, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      TownPainter.box(ctx, style.cloth[0], -3, -146, 6, 14);
    }
    if (variant === 2) TownPainter.box(ctx, style.wallSide, -6, -140, 58, 50, 5);
    TownPainter.box(ctx, style.wall, -65, -92, 130, 92, 7);
    TownPainter.box(ctx, style.roofs[variant], -70, -106, 140, 18, 6);
    ctx.fillStyle = style.beam;
    for (let x = -50; x <= 50; x += 25) {
      ctx.beginPath();
      ctx.arc(x, -78, 4, 0, TAU);
      ctx.fill();
    }
    TownPainter.door(ctx, style, variant === 0 ? -30 : 28);
    TownPainter.window(ctx, style, variant === 0 ? 28 : -30, -32, 18, 20);
    const awning = variant === 0 ? 28 : -30;
    TownPainter.polygon(ctx, style.cloth[0], [[awning - 20, -70], [awning + 20, -70], [awning + 26, -56], [awning - 26, -56]]);
  }

  static keep(ctx, style) {
    const battlement = (x, y, width) => {
      TownPainter.box(ctx, style.wallSide, x - 5, y, width + 10, 14);
      for (let at = 0; at < width + 6; at += 22) TownPainter.box(ctx, style.wall, x - 5 + at, y - 13, 13, 14);
    };
    TownPainter.box(ctx, style.wall, -58, -236, 116, 236);
    TownPainter.bricks(ctx, style, -56, -230, 112, 150);
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    battlement(-58, -240, 116);
    TownPainter.polygon(ctx, style.roofs[0], [[-42, -252], [0, -322], [42, -252]]);
    for (const x of [-30, 30]) TownPainter.window(ctx, style, x, -168, 18, 34);
    TownPainter.box(ctx, style.wall, -118, -96, 236, 96);
    TownPainter.bricks(ctx, style, -116, -90, 232, 88);
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    battlement(-118, -98, 236);
    for (const side of [-1, 1]) {
      const x = side * 112;
      TownPainter.box(ctx, style.wall, x - 27, -176, 54, 176);
      TownPainter.bricks(ctx, style, x - 25, -168, 50, 164);
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = 2.5;
      TownPainter.polygon(ctx, style.roofs[1], [[x - 36, -172], [x, -254], [x + 36, -172]]);
      TownPainter.window(ctx, style, x, -112, 16, 28);
      TownPainter.window(ctx, style, x, -44, 16, 28);
      TownPainter.banner(ctx, style, side * 58, -92, 24, 58);
    }
    TownPainter.door(ctx, style, 0, 56, 74);
    TownPainter.box(ctx, style.beam, -2, -372, 4, 52);
    TownPainter.polygon(ctx, style.cloth[0], [[2, -371], [44, -362], [2, -347]]);
  }

  static banner(ctx, style, x, y, width, height) {
    TownPainter.polygon(ctx, style.cloth[0], [[x - width / 2, y], [x + width / 2, y], [x + width / 2, y + height], [x, y + height - 11], [x - width / 2, y + height]]);
    ctx.fillStyle = style.cloth[1];
    ctx.beginPath();
    ctx.arc(x, y + height * 0.38, width * 0.24, 0, TAU);
    ctx.fill();
  }

  static fountain(ctx, style) {
    const basin = (y, x, height, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, y, x, height, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    };
    basin(-20, 60, 30, style.wallSide);
    basin(-28, 58, 27, style.wall);
    basin(-28, 47, 20, '#5fb4d6');
    TownPainter.box(ctx, style.wallSide, -7, -74, 14, 48);
    basin(-72, 24, 9, style.wall);
    basin(-74, 18, 6, '#8fd6ee');
    ctx.strokeStyle = '#c9f0fb';
    ctx.lineWidth = 3;
    for (const reach of [-34, -20, 20, 34]) {
      ctx.beginPath();
      ctx.moveTo(reach * 0.3, -80);
      ctx.quadraticCurveTo(reach * 0.8, -94, reach, -34);
      ctx.stroke();
    }
  }

  static stall(ctx, style, variant) {
    for (const x of [-44, 40]) TownPainter.box(ctx, style.beam, x, -78, 5, 78);
    TownPainter.box(ctx, style.beam, -48, -34, 96, 34, 3);
    TownPainter.box(ctx, style.wallSide, -52, -40, 104, 10, 3);
    const goods = variant ? ['#d99a3d', '#b85c3a', '#7b9b45'] : ['#c4504a', '#8fb04e', '#e0b04f'];
    ctx.lineWidth = 1.8;
    for (let index = 0; index < 9; index++) {
      ctx.fillStyle = goods[Math.floor(index / 3)];
      ctx.beginPath();
      ctx.arc(-40 + index * 10, -44 - (index % 2) * 5, 6, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 2.5;
    for (let index = 0; index < 6; index++) {
      const from = -57 + index * 19;
      TownPainter.polygon(ctx, style.cloth[index % 2], [[from * 0.86, -100], [(from + 19) * 0.86, -100], [from + 19, -74], [from + 9.5, -67], [from, -74]]);
    }
    TownPainter.snowCap(ctx, style, -48, 48, -94, 8);
  }

  static well(ctx, style) {
    ctx.fillStyle = style.wallSide;
    ctx.beginPath();
    ctx.ellipse(0, -10, 32, 16, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    TownPainter.box(ctx, style.wall, -32, -28, 64, 20, 4);
    ctx.fillStyle = '#4f9fb0';
    ctx.beginPath();
    ctx.ellipse(0, -28, 32, 13, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    for (const x of [-30, 25]) TownPainter.box(ctx, style.beam, x, -80, 5, 54);
    TownPainter.box(ctx, style.beam, -28, -66, 56, 5);
    ctx.beginPath();
    ctx.moveTo(0, -61);
    ctx.lineTo(0, -44);
    ctx.stroke();
    TownPainter.box(ctx, style.door, -7, -46, 14, 13, 3);
    TownPainter.polygon(ctx, style.cloth[0], [[-42, -76], [0, -104], [42, -76]]);
  }

  static anvil(ctx, style) {
    TownPainter.box(ctx, style.beam, -14, -14, 28, 14, 3);
    TownPainter.polygon(ctx, '#6d7284', [[-9, -14], [-6, -22], [-24, -30], [-24, -34], [20, -34], [20, -28], [7, -22], [10, -14]]);
  }

  static lamp(ctx, style) {
    TownPainter.box(ctx, style.beam, -3, -66, 6, 66);
    TownPainter.box(ctx, style.beam, -8, -5, 16, 5);
    const glow = ctx.createRadialGradient(0, -76, 3, 0, -76, 30);
    glow.addColorStop(0, '#ffe39c');
    glow.addColorStop(1, '#ffe39c00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -76, 30, 0, TAU);
    ctx.fill();
    TownPainter.box(ctx, '#ffedb8', -8, -86, 16, 20, 4);
    TownPainter.polygon(ctx, style.beam, [[-12, -84], [0, -95], [12, -84]]);
    TownPainter.snowCap(ctx, style, -11, 11, -87, 5);
  }

  static wallRow(ctx, style) {
    TownPainter.box(ctx, style.wallSide, -51, -62, 102, 62, 0);
    TownPainter.bricks(ctx, style, -50, -58, 100, 57);
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    TownPainter.box(ctx, style.wall, -51, -74, 102, 18, 0);
    for (let x = -46; x < 50; x += 33) TownPainter.box(ctx, style.wall, x, -86, 19, 15);
  }

  static wallColumn(ctx, style, variant) {
    const top = variant ? -98 : -174;
    TownPainter.box(ctx, style.wallSide, -15, -62, 30, 62, 0);
    TownPainter.box(ctx, style.wall, -15, top, 30, -60 - top, 0);
    for (const y of variant ? [-90] : [-172, -138, -104]) {
      TownPainter.box(ctx, style.wall, -18, y, 10, 19);
      TownPainter.box(ctx, style.wall, 8, y, 10, 19);
    }
  }

  static wallTower(ctx, style, variant) {
    TownPainter.box(ctx, style.wall, -29, -118, 58, 118, 3);
    TownPainter.bricks(ctx, style, -27, -112, 54, 110);
    ctx.strokeStyle = style.outline;
    ctx.lineWidth = 2.5;
    TownPainter.box(ctx, style.wallSide, -34, -126, 68, 16);
    if (variant) {
      for (const x of [-34, -9, 16]) TownPainter.box(ctx, style.wall, x, -140, 18, 16);
      TownPainter.banner(ctx, style, 0, -104, 26, 62);
      return;
    }
    TownPainter.polygon(ctx, style.roofs[0], [[-40, -124], [0, -188], [40, -124]]);
  }

  static fenceRow(ctx, style) {
    for (const y of [-26, -13]) TownPainter.box(ctx, style.beam, -51, y, 102, 7);
    for (const x of [-40, -8, 24]) {
      TownPainter.polygon(ctx, style.wallSide, [[x, 0], [x, -33], [x + 7, -40], [x + 14, -33], [x + 14, 0]]);
      if (style.snow) TownPainter.snowCap(ctx, style, x - 1, x + 15, -34, 5);
    }
  }

  static fenceColumn(ctx, style, variant) {
    const top = variant ? -96 : -128;
    TownPainter.box(ctx, style.beam, -4, top, 8, -12 - top);
    for (const y of [-68, -34, 0]) {
      TownPainter.polygon(ctx, style.wallSide, [[-7, y], [-7, y - 33], [0, y - 40], [7, y - 33], [7, y]]);
      if (style.snow) TownPainter.snowCap(ctx, style, -8, 8, y - 34, 5);
    }
  }

  static fencePost(ctx, style, variant) {
    TownPainter.box(ctx, style.beam, -9, -72, 18, 72, 3);
    TownPainter.box(ctx, style.wallSide, -13, -80, 26, 12, 3);
    if (variant) TownPainter.banner(ctx, style, 0, -62, 22, 44);
    TownPainter.snowCap(ctx, style, -13, 13, -79, 7);
  }
}
