import { YORI_LOOK } from '../../data/yori/look.js';

const CRACK = [[0.13, -0.74], [-0.02, -0.42], [0.15, -0.16], [-0.03, 0.12], [0.11, 0.38], [0.02, 0.74]];

export class MaskArt {
  static shape(ctx) {
    ctx.beginPath();
    ctx.moveTo(-0.6, -0.5);
    ctx.quadraticCurveTo(0, -0.86, 0.6, -0.5);
    ctx.quadraticCurveTo(0.66, 0.2, 0.2, 0.58);
    ctx.quadraticCurveTo(0, 0.72, -0.2, 0.58);
    ctx.quadraticCurveTo(-0.66, 0.2, -0.6, -0.5);
    ctx.closePath();
  }

  static side(ctx, sign) {
    ctx.beginPath();
    CRACK.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(sign, 0.9);
    ctx.lineTo(sign, -0.9);
    ctx.closePath();
    ctx.clip();
  }

  static crack(ctx, width) {
    ctx.beginPath();
    CRACK.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.strokeStyle = YORI_LOOK.ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static iron(ctx, { shut = false, glow = 0.8 } = {}) {
    const { mask, maskLight, maskShade, slit, slitDark, ink } = YORI_LOOK;
    MaskArt.shape(ctx);
    ctx.fillStyle = mask;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = maskShade;
    ctx.beginPath();
    [[0.7, -0.7], [0.3, -0.06], [0.06, 0.12], [0.1, 0.8], [0.8, 0.8]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
    ctx.fillStyle = maskLight;
    ctx.beginPath();
    [[-0.62, -0.62], [0, -0.84], [0.4, -0.66], [0, -0.44], [-0.44, -0.26]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.globalAlpha *= 0.5;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(0, 0.1);
    ctx.lineTo(0, 0.7);
    ctx.stroke();
    ctx.restore();
    MaskArt.shape(ctx);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.08;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -0.11, 0.47, shut ? 0.045 : 0.115, 0, 0, Math.PI * 2);
    ctx.fillStyle = slitDark;
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= shut ? 0.35 : glow;
    ctx.beginPath();
    ctx.ellipse(0, -0.11, 0.41, shut ? 0.016 : 0.05, 0, 0, Math.PI * 2);
    ctx.fillStyle = slit;
    ctx.fill();
    ctx.restore();
  }

  static face(ctx, shut) {
    const { skin, skinShade, hair, eye, ink } = YORI_LOOK;
    MaskArt.shape(ctx);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = skinShade;
    ctx.beginPath();
    ctx.moveTo(0.7, -0.3);
    ctx.quadraticCurveTo(0.46, 0.3, 0.12, 0.72);
    ctx.lineTo(0.8, 0.72);
    ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(0, -0.9);
    ctx.quadraticCurveTo(0.12, -0.52, 0.36, -0.42);
    ctx.quadraticCurveTo(0.5, -0.38, 0.54, -0.14);
    ctx.quadraticCurveTo(0.6, -0.3, 0.72, -0.34);
    ctx.lineTo(0.7, -0.9);
    ctx.fill();
    ctx.restore();
    ctx.lineCap = 'round';
    ctx.strokeStyle = eye;
    ctx.lineWidth = 0.055;
    ctx.beginPath();
    ctx.moveTo(0.2, -0.27);
    ctx.quadraticCurveTo(0.34, -0.33, 0.47, -0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.2, -0.1);
    ctx.quadraticCurveTo(0.34, shut ? -0.04 : -0.19, 0.47, -0.09);
    ctx.stroke();
    if (!shut) {
      ctx.beginPath();
      ctx.ellipse(0.335, -0.075, 0.055, 0.07, 0, 0, Math.PI * 2);
      ctx.fillStyle = eye;
      ctx.fill();
    }
    ctx.lineWidth = 0.045;
    ctx.beginPath();
    ctx.moveTo(0.1, 0.36);
    ctx.quadraticCurveTo(0.2, 0.38, 0.29, 0.34);
    ctx.stroke();
    MaskArt.shape(ctx);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.08;
    ctx.stroke();
  }

  static fallen(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.translate(-0.3, 0);
    MaskArt.side(ctx, 1);
    MaskArt.iron(ctx, { shut: true });
    MaskArt.crack(ctx, 0.12);
    ctx.restore();
  }

  static render(ctx, boss, { x, y }) {
    const shut = boss.state === 'staggered';
    const look = boss.maskLook;
    const glow = boss.state === 'windup' || boss.script ? 1 : 0.72 + 0.1 * Math.sin(boss.time * 1.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(boss.radius, boss.radius);
    ctx.translate(Math.cos(boss.angle) * 0.14, Math.sin(boss.angle) * 0.1 + (shut ? 0.14 : 0));
    ctx.lineJoin = 'round';
    if (look === 'half') {
      MaskArt.face(ctx, shut || boss.time % 4.3 < 0.12);
      ctx.save();
      MaskArt.side(ctx, -1);
      MaskArt.iron(ctx, { shut, glow });
      ctx.restore();
      MaskArt.crack(ctx, 0.07);
    } else {
      MaskArt.iron(ctx, { shut, glow });
      if (look === 'cracked') MaskArt.crack(ctx, 0.05);
    }
    ctx.restore();
  }
}
