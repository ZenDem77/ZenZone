import { CONFIG } from '../data/config.js';

export class AttackPreview {
  static render(ctx, enemy, pose, body) {
    const windup = pose?.windup;
    if (!windup || windup.telegraphed || enemy.state !== 'windup') return;
    const settings = CONFIG.windupAnimation.preview;
    ctx.save();
    ctx.strokeStyle = settings.color;
    ctx.fillStyle = settings.color;
    if (windup.style === 'projectile') AttackPreview.renderProjectile(ctx, enemy, pose, body, settings.projectile);
    if (windup.style === 'slash') AttackPreview.renderSlash(ctx, enemy, pose, settings.slash);
    ctx.restore();
  }

  static renderProjectile(ctx, enemy, pose, body, settings) {
    const dirX = Math.cos(enemy.angle);
    const dirY = Math.sin(enemy.angle);
    const radius = settings.orbRadius * Math.max(0, pose.orb);
    const frontX = body.x + dirX * enemy.radius * pose.along;
    const frontY = body.y + dirY * enemy.radius * pose.along;
    if (radius <= 0) return;
    ctx.globalAlpha = settings.orbOpacity;
    ctx.beginPath();
    ctx.arc(frontX, frontY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  static renderSlash(ctx, enemy, pose, settings) {
    const { radius, arcDegrees } = enemy.attackSettings();
    const halfArc = (arcDegrees * Math.PI) / 360;
    ctx.globalAlpha = settings.opacity;
    ctx.lineWidth = settings.lineWidth;
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.arc(enemy.x, enemy.y, radius * pose.grow, enemy.angle - halfArc, enemy.angle + halfArc);
    ctx.closePath();
    ctx.stroke();
  }
}
